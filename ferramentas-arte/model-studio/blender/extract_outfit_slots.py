"""Cuts a full outfit, generated worn on the base body, into loose wearable pieces (one .glb per slot).

Usage:
    blender -b --factory-startup --python-exit-code 1 --python extract_outfit_slots.py -- \
        --input outfit_split.glb --out-dir pieces/ --slots Torso,Legs,Feet [--report report.json]

The input is the dressed model after process_model.py (scaled to the base height, rigged in T-pose) and
split_body_slots.py (Slot_Head, Slot_Torso, ... meshes). The bone split is right for a body but not for cloth:
a high collar weighs on the neck (Slot_Head) and a wide cuff on the hand (Slot_Hands), while the generated
body's own skin (neck, forearms, hands, face) is not clothing at all. So before export:
- faces with the generated skin color (sampled from its face) are dropped from Head, Hands and Torso, and so is
  everything above the head bone and, in Head, the front of the neck up (chin, lips and teeth sit below the head
  bone and are not skin-colored): the base body shows there instead;
- the cloth left in Head and Hands joins Torso;
- loose islands of a few faces left by those cuts are removed.
Each requested Slot_<Name> is then exported alone, in the same space as the base body, without skeleton or shape
keys, so fit_wearable.py (fit mode "keep") binds it to the base skeleton where it already sits.
"""
import json
import os
import statistics
import sys

import bmesh
import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from split_body_slots import TextureSampler, base_color_image, face_uv_center  # noqa: E402

SLOT_NODE_PREFIX = "Slot_"
SKIN_SLOTS = ("Head", "Hands", "Torso")  # legs and feet keep their colors: straw sandals look like skin
CLOTH_JOINS_TORSO = ("Head", "Hands")
SKIN_COLOR_DISTANCE = 0.12  # sRGB distance to the generated face's median color
MIN_ISLAND_FACES = 24


def parse_options() -> dict:
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    options = {"slots": "Torso,Legs,Feet"}
    for index in range(0, len(args) - 1, 2):
        options[args[index].lstrip("-")] = args[index + 1]
    return options


def select_only(objects: list) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]


def face_color(face, sampler, uv_layer) -> tuple:
    return sampler.color(face_uv_center(face, uv_layer))


def generated_skin_color(head_mesh) -> tuple | None:
    """Median color of the generated face: the skin every other part of that body shares."""
    image = base_color_image(head_mesh)
    if image is None or not head_mesh.data.uv_layers:
        return None
    sampler = TextureSampler(image)
    bm = bmesh.new()
    bm.from_mesh(head_mesh.data)
    uv_layer = bm.loops.layers.uv.active
    colors = [face_color(f, sampler, uv_layer) for f in bm.faces]
    bm.free()
    return tuple(statistics.median(c[i] for c in colors) for i in range(3)) if colors else None


def strip_non_cloth(mesh, skin_color, head_z: float, drop_skin: bool, face_cut=None) -> int:
    """Deletes the generated body's skin and anything above the head bone; returns the faces removed.
    face_cut = (neck_z, neck_y): faces above the neck base and in front of it are the generated face."""
    image = base_color_image(mesh)
    bm = bmesh.new()
    bm.from_mesh(mesh.data)
    uv_layer = bm.loops.layers.uv.active
    sampler = TextureSampler(image) if (image and uv_layer and skin_color and drop_skin) else None
    world = mesh.matrix_world
    doomed = []
    for face in bm.faces:
        center = world @ face.calc_center_median()
        if center.z > head_z or (face_cut and center.z > face_cut[0] and center.y < face_cut[1]):
            doomed.append(face)
            continue
        if sampler is not None:
            color = face_color(face, sampler, uv_layer)
            if sum((a - b) ** 2 for a, b in zip(color, skin_color)) ** 0.5 < SKIN_COLOR_DISTANCE:
                doomed.append(face)
    bmesh.ops.delete(bm, geom=doomed, context="FACES")
    removed = len(doomed) + remove_small_islands(bm)
    bm.to_mesh(mesh.data)
    bm.free()
    mesh.data.update()
    return removed


def remove_small_islands(bm) -> int:
    bm.faces.ensure_lookup_table()
    seen = set()
    doomed = []
    for start in bm.faces:
        if start in seen:
            continue
        island = [start]
        seen.add(start)
        stack = [start]
        while stack:
            face = stack.pop()
            for edge in face.edges:
                for neighbor in edge.link_faces:
                    if neighbor not in seen:
                        seen.add(neighbor)
                        island.append(neighbor)
                        stack.append(neighbor)
        if len(island) < MIN_ISLAND_FACES:
            doomed.extend(island)
    bmesh.ops.delete(bm, geom=doomed, context="FACES")
    return len(doomed)


def export_piece(mesh, path: str) -> int:
    """Exports one slot mesh in world space as a plain mesh (no rig, no shape keys) and returns its triangles."""
    select_only([mesh])
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    for modifier in list(mesh.modifiers):
        mesh.modifiers.remove(modifier)
    if mesh.data.shape_keys:
        mesh.shape_key_clear()
    mesh.vertex_groups.clear()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_yup=True, export_animations=False)
    return sum(len(polygon.vertices) - 2 for polygon in mesh.data.polygons)


def main() -> None:
    options = parse_options()
    out_dir = options["out-dir"]
    os.makedirs(out_dir, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=options["input"])
    armature = next((o for o in bpy.context.scene.objects if o.type == "ARMATURE"), None)
    slot_meshes = {
        obj.name[len(SLOT_NODE_PREFIX):].split(".")[0]: obj
        for obj in bpy.context.scene.objects
        if obj.type == "MESH" and obj.name.startswith(SLOT_NODE_PREFIX)
    }
    head_z = (armature.matrix_world @ armature.data.bones["Head"].head_local).z if armature else float("inf")
    neck = armature.matrix_world @ armature.data.bones["neck_01"].head_local if armature else None
    face_cut = (neck.z, neck.y) if neck is not None else None  # Blender -Y is the front
    skin_color = generated_skin_color(slot_meshes["Head"]) if "Head" in slot_meshes else None

    removed = {}
    for slot, mesh in slot_meshes.items():
        if slot != "Hair":
            removed[slot] = strip_non_cloth(
                mesh, skin_color, head_z, drop_skin=slot in SKIN_SLOTS, face_cut=face_cut if slot == "Head" else None,
            )
    torso = slot_meshes.get("Torso")
    joined = [slot_meshes[s] for s in CLOTH_JOINS_TORSO if s in slot_meshes and slot_meshes[s].data.polygons]
    if torso is not None and joined:
        select_only([torso, *joined])
        bpy.context.view_layer.objects.active = torso
        bpy.ops.object.join()

    pieces = {}
    for slot in [name.strip() for name in options["slots"].split(",") if name.strip()]:
        mesh = slot_meshes.get(slot)
        if mesh is None or mesh.name not in bpy.data.objects or not mesh.data.polygons:
            continue
        pieces[slot] = export_piece(mesh, os.path.join(out_dir, f"{slot}.glb"))
    if not pieces:
        raise SystemExit("no Slot_<Name> mesh found in " + options["input"])
    report = {
        "pieces": pieces,
        "available_slots": sorted(slot_meshes),
        "removed_faces": removed,
        "skin_color": [round(c, 3) for c in skin_color] if skin_color else None,
    }
    if options.get("report"):
        with open(options["report"], "w", encoding="utf-8") as report_file:
            json.dump(report, report_file, indent=2)
    print("OUTFIT SLOTS:", json.dumps(report))


main()
