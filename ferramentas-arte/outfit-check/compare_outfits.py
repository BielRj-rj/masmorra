#!/usr/bin/env python3
"""Photographs the outfits in the game's light and puts them side by side, labelled, one sheet per subject.

Usage: compare_outfits.py [outfit...] [--output <folder>] [--reuse]
The sheets go to the folder and the single pictures to its fotos/.
"""
import argparse
import pathlib

from lineup import OUTPUT, ToolError, command_line, emptied, image_libraries, outfits, run_lineup

# sheet -> rows of (label, pose and view of style_lineup.gd, width/height of the cut around the middle)
SHEETS = {
    "1-corpo-inteiro": [("Frente", "idle_front", 0.62), ("Costas", "idle_back", 0.62)],
    "2-rosto-e-tronco": [("Rosto", "idle_face", 0.95), ("Tronco", "idle_torso", 0.95)],
    "3-pernas-e-botas": [("Pernas", "idle_legs", 0.8), ("Botas", "idle_boots", 1.0), ("Mão", "idle_hand", 1.0)],
    "4-isometrica": [("Isométrica", "idle_iso", 0.75)],
    "5-corrida": [("Corrida, frente", "run_front", 0.7), ("Corrida, lado", "run_side", 0.85), ("Corrida, costas", "run_back", 0.7)],
    "6-bracos-erguidos": [("Braços, frente", "arms_front", 1.0), ("Braços, lado", "arms_side", 1.0), ("Braços, costas", "arms_back", 1.0)],
    "7-nuca": [("Nuca parada", "idle_nape", 1.0), ("Nuca, braços", "arms_nape", 1.0)],
}
OVERVIEW = "0-visao-geral"
CELL_HEIGHT = 520
GAP = 8
HEADER = 54
SIDE = 46
FONTS = ["DejaVuSans.ttf", "arial.ttf", "Arial.ttf"]  # Linux, Windows, macOS
PAPER, INK = (24, 26, 30), (236, 236, 232)


def centre_cut(picture, proportion):
    width = min(picture.width, round(picture.height * proportion))
    left = (picture.width - width) // 2
    return picture.crop((left, 0, left + width, picture.height)).resize((round(CELL_HEIGHT * width / picture.height), CELL_HEIGHT))


def label_font(size):
    from PIL import ImageFont
    for name in FONTS:
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    raise ToolError(f"Nenhuma fonte com acentos encontrada ({', '.join(FONTS)}). Instale a DejaVu Sans (pacote fonts-dejavu-core).")


def vertical_label(text, font, image_module, draw_module):
    label = image_module.new("RGB", (CELL_HEIGHT, SIDE), PAPER)
    draw_module.Draw(label).text((CELL_HEIGHT / 2, SIDE / 2), text, font=font, fill=INK, anchor="mm")
    return label.rotate(90, expand=True)


def sheet(rows, names, photos, image_module):
    from PIL import ImageDraw
    font = label_font(26)
    lines = [[centre_cut(image_module.open(photos / f"{outfit}_{shot}.png").convert("RGB"), proportion) for outfit in names] for _, shot, proportion in rows]
    column = max(cell.width for line in lines for cell in line)
    page = image_module.new("RGB", (SIDE + (column + GAP) * len(names), HEADER + (CELL_HEIGHT + GAP) * len(rows)), PAPER)
    draw = ImageDraw.Draw(page)
    for index, name in enumerate(names.values()):
        draw.text((SIDE + (column + GAP) * index + column / 2, HEADER / 2), name, font=font, fill=INK, anchor="mm")
    for number, (line, (label, _, _)) in enumerate(zip(lines, rows)):
        top = HEADER + (CELL_HEIGHT + GAP) * number
        page.paste(vertical_label(label, font, image_module, ImageDraw), (0, top))
        for index, cell in enumerate(line):
            page.paste(cell, (SIDE + (column + GAP) * index + (column - cell.width) // 2, top))
    return page


def compare(chosen=None, folder=OUTPUT / "comparison", reuse=False):
    """The sheets' paths."""
    _, image_module, _ = image_libraries()
    worn = outfits(chosen)
    names = {outfit: look["name"] for outfit, look in worn.items()}
    photos = folder / "fotos"
    if not reuse:
        run_lineup(SHOTS=emptied(photos).resolve(), BODIES=",".join(worn))
    sheets = []
    overview = image_module.new("RGB", (1600, 0))
    for view in ["row_front_idle", "row_back_idle", "row_iso_idle"]:
        row = image_module.open(photos / f"{view}.png").convert("RGB")
        row = row.resize((1600, round(row.height * 1600 / row.width)))
        taller = image_module.new("RGB", (1600, overview.height + row.height))
        taller.paste(overview, (0, 0))
        taller.paste(row, (0, overview.height))
        overview = taller
    for title, page in [(OVERVIEW, overview), *((title, sheet(rows, names, photos, image_module)) for title, rows in SHEETS.items())]:
        path = folder / f"{title}.jpg"
        page.save(path, quality=90)
        sheets.append(path)
        print(f"COMPARATIVO {path}")
    return sheets


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Fotografa os trajes e monta as folhas lado a lado.")
    parser.add_argument("--output", type=pathlib.Path, default=OUTPUT / "comparison", help="pasta das folhas")
    parser.add_argument("--reuse", action="store_true", help="monta as folhas com as fotos que já estão na pasta")
    command_line(parser, lambda arguments: bool(compare(arguments.outfits, arguments.output, arguments.reuse)))
