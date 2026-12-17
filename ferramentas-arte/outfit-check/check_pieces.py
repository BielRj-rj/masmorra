#!/usr/bin/env python3
"""Checks the files of every piece the outfits wear, without opening a window.

Usage: check_pieces.py [outfit...]
Clothes: the .glb and its .json are there and agree, every vertex follows the hero's 65-bone skeleton, the contact shade
(COLOR_0) came along, and textures keep to the slot's limit. Rigid plates: present and not skinned.
"""
import argparse
import json
import struct

from lineup import CLIENT, command_line, outfits

CLOTHES = CLIENT / "assets/characters/wearables_planar"
RIGID = CLIENT / "assets/characters/rigid_pieces"
HERO = CLIENT / "assets/model_studio/models/heroi_masculino_planar/model.glb"
LARGE_SLOTS = {"Torso", "Legs"}
TEXTURE_LIMIT = {True: 2048, False: 1024}  # by "is a large slot", docs/BIBLIA_ESTILO_3D.md
JSON_CHUNK = 0x4E4F534A
FLOAT, UNSIGNED_BYTE, UNSIGNED_SHORT = 5126, 5121, 5123
COMPONENTS = {FLOAT: ("f", 4), UNSIGNED_BYTE: ("B", 1), UNSIGNED_SHORT: ("H", 2)}  # struct code, bytes


class Model:
    def __init__(self, path):
        data = path.read_bytes()
        length, kind = struct.unpack_from("<II", data, 12)
        if data[:4] != b"glTF" or kind != JSON_CHUNK:
            raise ValueError("não é um .glb válido")
        self.tree = json.loads(data[20:20 + length])
        self.binary = data[20 + length + 8:]
        self.primitives = [p for mesh in self.tree["meshes"] for p in mesh["primitives"]]

    def joints(self):
        return {self.tree["nodes"][joint]["name"] for skin in self.tree.get("skins", []) for joint in skin["joints"]}

    def triangles(self):
        return sum(self.tree["accessors"][p["indices"]]["count"] // 3 for p in self.primitives)

    def loose_vertices(self):
        """Vertices whose weights add up to nothing: they stay behind when the hero moves."""
        loose = 0
        for primitive in self.primitives:
            accessor = self.tree["accessors"][primitive["attributes"]["WEIGHTS_0"]]
            view = self.tree["bufferViews"][accessor["bufferView"]]
            code, size = COMPONENTS[accessor["componentType"]]
            start, stride = view.get("byteOffset", 0) + accessor.get("byteOffset", 0), view.get("byteStride", size * 4)
            loose += sum(1 for i in range(accessor["count"]) if not any(struct.unpack_from(f"<4{code}", self.binary, start + i * stride)))
        return loose

    def largest_texture(self):
        largest = 0
        for image in self.tree.get("images", []):
            start = self.tree["bufferViews"][image["bufferView"]].get("byteOffset", 0)
            if self.binary[start:start + 4] == b"\x89PNG":
                largest = max(largest, *struct.unpack_from(">II", self.binary, start + 16))
        return largest


def cloth_problems(slot, slug, hero_joints):
    path = CLOTHES / slot / f"{slug}.glb"
    sidecar = path.with_suffix(".json")
    if not path.is_file():
        return [f"falta {path.relative_to(CLIENT)}"], 0
    if not sidecar.is_file():
        return [f"falta {sidecar.relative_to(CLIENT)} (sem ele o jogo não vê a peça)"], 0
    entry, problems = json.loads(sidecar.read_text(encoding="utf-8")), []
    if (entry.get("slug"), entry.get("slot")) != (slug, slot):
        problems.append(f"o .json diz {entry.get('slot')}/{entry.get('slug')}")
    model = Model(path)
    if not all({"WEIGHTS_0", "JOINTS_0"} <= p["attributes"].keys() for p in model.primitives):
        problems.append("sem pesos de esqueleto")
    elif model.loose_vertices():
        problems.append(f"{model.loose_vertices()} vértices sem peso")
    strangers = model.joints() - hero_joints
    if strangers:
        problems.append(f"ossos que o herói não tem: {', '.join(sorted(strangers)[:5])}")
    if not all("COLOR_0" in p["attributes"] for p in model.primitives):
        problems.append("sem a sombra de contato (COLOR_0): passe pelo planar_sculpt.py")
    limit = TEXTURE_LIMIT[slot in LARGE_SLOTS]
    if model.largest_texture() > limit:
        problems.append(f"textura de {model.largest_texture()} px, limite {limit}")
    return problems, model.triangles()


def rigid_problems(name):
    path = RIGID / f"{name}.glb"
    if not path.is_file():
        return [f"falta {path.relative_to(CLIENT)}"], 0
    model = Model(path)
    return (["peça rígida com esqueleto: exporte sem skin"] if model.joints() else []), model.triangles()


def check(chosen=None):
    """Outfit id -> the problems of its pieces."""
    hero_joints = Model(HERO).joints()
    problems = {}
    for outfit, look in outfits(chosen).items():
        pieces = {f"{slot}/{slug}": cloth_problems(slot, slug, hero_joints) for slot, slug in {**look["clothes"], "Hair": look["hair"]}.items()}
        pieces |= {f"rígida/{name}": rigid_problems(name) for name in look["rigid"]}
        problems[outfit] = [f"{piece}: {problem}" for piece, (found, _) in pieces.items() for problem in found]
        print(f"PEÇAS {outfit}: {'OK' if not problems[outfit] else 'FALHOU'} — " + ", ".join(f"{piece} {triangles}" for piece, (_, triangles) in pieces.items()) + " triângulos")
        for problem in problems[outfit]:
            print(f"    {problem}")
    return problems


if __name__ == "__main__":
    command_line(argparse.ArgumentParser(description="Confere os arquivos das peças de cada traje."), lambda arguments: not any(check(arguments.outfits).values()))
