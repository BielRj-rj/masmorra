"""Imports a third-party character with its OWN skeleton and mesh, ready for the "Estilizado Planar (PBR leve)" look:
nothing is refitted to the Quaternius body and nothing is decimated.

Run: blender -b --factory-startup -P native_character.py -- <characters.json> <id> <packs folder> <out.glb>

1. keeps only the chosen pieces of the file ("pieces"; all of them when left out);
2. scales skeleton and pieces so the crown of the head ("crown" meshes) stands HEIGHT metres tall, feet at 0;
3. these packs colour every face with a swatch of a shared palette image, which bleeds into its neighbours in the
   game's mipmaps (the pink armour reported on Godot). Each swatch becomes a plain material instead ("paint":
   piece -> swatch -> part), named after its surface: "Planar_<surface>_<part>" (see PlanarMatte.SURFACES).
planar_sculpt.py --crease then firms the real edges and paints the contact shade (build.sh).
"""
import json
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from palette_paint import ANY, MATERIAL_PREFIX, paint  # noqa: E402

HEIGHT = 1.80


def meshes():
    return [o for o in bpy.data.objects if o.type == "MESH"]


def import_glb(path):
    known = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    added = [o for o in bpy.data.objects if o not in known]
    for helper in [o for o in added if o.name.startswith("Icosphere")]:  # what Blender draws the bones with
        added.remove(helper)
        bpy.data.objects.remove(helper)
    return added


def heights(objects):
    values = [(o.matrix_world @ v.co).z for o in objects for v in o.data.vertices]
    return min(values), max(values)


def stand_at_height(armature, crown):
    scene = bpy.context.view_layer
    scene.update()
    factor = HEIGHT / (heights(crown)[1] - heights(meshes())[0])
    armature.scale *= factor
    scene.update()
    armature.location.z -= heights(meshes())[0]
    scene.update()
    return factor


config_path, character, packs, target = sys.argv[sys.argv.index("--") + 1:]
with open(config_path, encoding="utf-8") as file:
    config = json.load(file)[character]
bpy.ops.wm.read_factory_settings(use_empty=True)
import_glb(os.path.join(packs, config["source"]))
armature = next(o for o in bpy.data.objects if o.type == "ARMATURE")
if "pieces" in config:
    missing = set(config["pieces"]) - {o.name for o in meshes()}
    if missing:
        raise SystemExit(f"native_character.py: Error, not in the pack: {sorted(missing)}")
    for spare in [o for o in meshes() if o.name not in config["pieces"]]:
        bpy.data.objects.remove(spare)
pixels_of = {}
for obj in meshes():
    paint(obj, config["paint"].get(obj.name, config["paint"].get(ANY)), config["colors"], pixels_of)
factor = stand_at_height(armature, [bpy.data.objects[name] for name in config["crown"]])
bpy.ops.export_scene.gltf(filepath=target, export_format="GLB", export_animations=False, export_rest_position_armature=False)
triangles = sum(len(p.vertices) - 2 for o in meshes() for p in o.data.polygons)
low, high = heights(meshes())
print(f"NATIVE {character}: {triangles} triangles, {len(meshes())} pieces, {len(armature.data.bones)} bones, scale x{factor:.3f}, from {low:.3f} to {high:.3f} m, materials {sorted(m.name for m in bpy.data.materials if m.name.startswith(MATERIAL_PREFIX))}")
