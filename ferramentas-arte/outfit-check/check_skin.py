#!/usr/bin/env python3
"""Finds skin that comes through the clothes: every outfit in 8 moments of idle, run and raised arms, from 8 sides.

Usage: check_skin.py [outfit...] [--output <folder>] [--reuse]

Godot draws the skin in one flat colour per zone, at half brightness where cloth covers it at rest (skin_map.gd).
An outfit fails when
- a zone that is not in expected_skin.json for it shows (legs through trousers, chest through a vest);
- skin or hair that the cloth covers at rest shows up in motion as a patch almost surrounded by cloth. Skin that slides
  out of a collar or a cuff borders the skin outside it, so that one passes.
"""
import argparse
import collections
import json
import pathlib

from lineup import OUTPUT, command_line, emptied, image_libraries, outfits, run_lineup

ZONES = {"head": (0, 255, 0), "chest": (255, 0, 255), "arms": (0, 255, 255), "hands": (0, 0, 255), "lower": (255, 255, 0)}
ZONE_LABELS = {"head": "cabeça e pescoço", "chest": "tronco", "arms": "braços", "hands": "mãos", "lower": "pernas e pés", "hair": "cabelo"}
CLOTH = (255, 0, 0)
COVERED_HAIR = (128, 128, 128)
COVERED_LEVEL = 128
MIN_PATCH = 4  # pixels, about 5 mm of the hero: smaller than this does not show in the game
MIN_TONGUE = 12  # the same for a patch joined to open skin: the tip of a collar that slid is smaller
JOINED = 2  # pixels between a patch and open skin across which they still count as one (a collar's edge in front)
SMALL_OPENINGS = {"chest"}  # a neckline seen from the side is all edge: never a fault next to open skin
CLOTH_AROUND = 0.75  # share of a covered patch's border that is cloth when it comes through it
EXPECTED = pathlib.Path(__file__).with_name("expected_skin.json")

Patch = collections.namedtuple("Patch", "zone kind pixels picture x y")


def half(colour):
    return tuple(COVERED_LEVEL if channel else 0 for channel in colour)


def colour_code(red, green, blue):
    """One number per colour of the pictures, whose channels are only ever 0, 128 or 255."""
    return (red + 1) // 128 * 9 + (green + 1) // 128 * 3 + (blue + 1) // 128


def patches_of(picture, expected, np, image, ndimage):
    pixels = np.asarray(image.open(picture).convert("RGB")).astype(np.int16)
    codes = colour_code(pixels[..., 0], pixels[..., 1], pixels[..., 2]).astype(np.uint8)
    rows, columns = np.flatnonzero(codes.any(axis=1)), np.flatnonzero(codes.any(axis=0))
    if len(rows) == 0:
        return [Patch("head", "figura vazia", 0, picture.stem, 0, 0)]
    top, left = max(rows[0] - 1, 0), max(columns[0] - 1, 0)
    codes = codes[top:rows[-1] + 2, left:columns[-1] + 2]

    def painted(colour):
        return codes == colour_code(*colour)

    cloth = painted(CLOTH)
    found = []

    def collect(mask, zone, kind, is_fault=lambda patch, border, box: True):
        labels, _ = ndimage.label(mask, np.ones((3, 3)))
        for index, box in enumerate(ndimage.find_objects(labels), start=1):
            box = tuple(slice(max(0, side.start - 1), side.stop + 1) for side in box)
            patch = labels[box] == index
            border = ndimage.binary_dilation(patch, np.ones((3, 3))) & ~patch
            if patch.sum() >= MIN_PATCH and is_fault(patch, border, box):
                found.append(Patch(zone, kind, int(patch.sum()), picture.stem, int(left + box[1].start), int(top + box[0].start)))

    def comes_through(open_skin):
        def is_fault(patch, border, box):
            near = ndimage.binary_dilation(patch, np.ones((3, 3)), iterations=JOINED + 1)
            joined = (open_skin[box] & near).any()
            return (patch.sum() >= MIN_TONGUE or not joined) and (cloth[box] & border).sum() >= CLOTH_AROUND * border.sum()
        return is_fault

    seen = np.logical_or.reduce([painted(colour) for colour in ZONES.values()])
    for zone, colour in ZONES.items():
        open_skin, covered_skin = painted(colour), painted(half(colour))
        if zone not in expected:
            collect(open_skin | covered_skin, zone, "não devia aparecer")
        elif zone in SMALL_OPENINGS:
            collect(open_skin | covered_skin, zone, "fura a roupa", lambda patch, border, box: not (seen[box] & (patch | border)).any())
        else:
            collect(covered_skin, zone, "fura a roupa", comes_through(open_skin))
    collect(painted(COVERED_HAIR), "hair", "fura o capuz")
    return found


def check(chosen=None, folder=OUTPUT / "skin", reuse=False):
    """Outfit id -> its faulty patches, the largest first."""
    np, image, ndimage = image_libraries()
    worn = outfits(chosen)
    if not reuse:
        run_lineup(SKIN=emptied(folder).resolve(), BODIES=",".join(worn))
    rules = json.loads(EXPECTED.read_text(encoding="utf-8"))
    faults = {}
    for outfit in worn:
        expected = {*rules["always"], *rules["outfits"].get(outfit, [])}
        pictures = sorted(folder.glob(f"{outfit}_*.png"))
        found = [patch for picture in pictures for patch in patches_of(picture, expected, np, image, ndimage)]
        if not pictures:
            found = [Patch("head", "nenhuma foto gerada", 0, "-", 0, 0)]
        faults[outfit] = sorted(found, key=lambda patch: -patch.pixels)
        print(f"PELE {outfit}: {'OK' if not found else 'FALHOU'} — {len(pictures)} fotos, {len(found)} manchas, {sum(p.pixels for p in found)} px"
              f" (pele esperada: {', '.join(ZONE_LABELS[zone] for zone in ZONES if zone in expected)})")
        for patch in faults[outfit][:8]:
            print(f"    {patch.picture}.png x={patch.x} y={patch.y}: {ZONE_LABELS[patch.zone]} {patch.kind} ({patch.pixels} px)")
    return faults


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Procura pele e cabelo furando a roupa.")
    parser.add_argument("--output", type=pathlib.Path, default=OUTPUT / "skin", help="pasta das fotos")
    parser.add_argument("--reuse", action="store_true", help="analisa as fotos que já estão na pasta")
    command_line(parser, lambda arguments: not any(check(arguments.outfits, arguments.output, arguments.reuse).values()))
