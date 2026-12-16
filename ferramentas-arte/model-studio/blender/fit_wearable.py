"""Fits and rigs a modular clothing/armor/hair .glb piece onto a Masmorra base body (UAL 65-bone skeleton).

Usage:
    blender -b --factory-startup --python-exit-code 1 --python fit_wearable.py -- \
        --base chr_player_base_m.glb \
        --input piece.glb \
        --output wearable.glb \
        --slot Torso \
        [--scale 1.0] [--offset-y 0.0] [--offset-z 0.0] [--yaw 0] [--max-triangles 6000] [--report report.json]

How it works:
1. Imports the rigged base body (which defines the canonical UAL skeleton and slot bounds).
2. Imports the raw wearable mesh (generated via Hunyuan3D/Colab or from a CC0 pack), strips any foreign rig.
3. Auto-fits the piece onto the target slot bounding box (or preserves its own alignment when it already matches
   the base body dimensions), applying optional user scale / offset / yaw adjustments.
4. Decimates to the Style Bible per-slot triangle budget.
5. Transfers skinning weights from the base body using Blender's DATA_TRANSFER modifier (POLYINTERP_NEAREST)
   and parents the wearable to the UAL armature, guaranteeing 0 unweighted vertices.
6. Exports a clean rigged .glb named `Wearable_<Slot>_<Slug>` ready to bind onto the hero in Model Studio & Godot.
"""
import json
import math
import sys

import bpy
from mathutils import Vector

SLOT_BUDGETS = {
    "Head": 3500,
    "Hair": 3500,
    "Torso": 7000,
    "Hands": 2500,
    "Legs": 5500,
    "Feet": 3000,
    "Accessory": 3000,
}

# Fallback height bands (fraction of total base height) when base isn't already split into Slot_<Name>
SLOT_Z_BANDS = {
    "Head": (0.83, 1.02),
    "Hair": (0.89, 1.05),
    "Torso": (0.48, 0.86),
    "Hands": (0.44, 0.62),
    "Legs": (0.06, 0.56),
    "Feet": (0.00, 0.14),
    "Accessory": (0.50, 0.88),
}


def parse_options() -> dict:
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    options = {
        "slot": "Torso",
        "scale": "1.0",
        "offset-y": "0.0",
        "offset-z": "0.0",
        "yaw": "0",
        "max-triangles": "0",
        "fit-mode": "slot",
        "name": "Wearable",
        "report": "",
    }
    for key, value in zip(args[::2], args[1::2]):
        options[key.lstrip("-")] = value
    return options


def world_bounds(objects: list) -> tuple[Vector, Vector]:
    min_v = Vector((1e9, 1e9, 1e9))
    max_v = Vector((-1e9, -1e9, -1e9))
    for obj in objects:
        if obj.type != "MESH" or not obj.data.polygons:
            continue
        for corner in obj.bound_box:
            pt = obj.matrix_world @ Vector(corner)
            min_v.x = min(min_v.x, pt.x)
            min_v.y = min(min_v.y, pt.y)
            min_v.z = min(min_v.z, pt.z)
            max_v.x = max(max_v.x, pt.x)
            max_v.y = max(max_v.y, pt.y)
            max_v.z = max(max_v.z, pt.z)
    return min_v, max_v


def tri_count(obj) -> int:
    return sum(max(1, len(p.vertices) - 2) for p in obj.data.polygons)


def join_meshes(meshes: list, name: str):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        obj.parent = None
        obj.modifiers.clear()
        obj.vertex_groups.clear()
        obj.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(meshes) > 1:
        bpy.ops.object.join()
    joined = bpy.context.view_layer.objects.active
    joined.name = name
    joined.data.name = name
    return joined


def fit_wearable(options: dict) -> dict:
    slot = options.get("slot", "Torso")
    if slot not in SLOT_BUDGETS:
        slot = "Torso"
    user_scale = float(options.get("scale", "1.0") or 1.0)
    offset_y = float(options.get("offset-y", "0.0") or 0.0)
    offset_z = float(options.get("offset-z", "0.0") or 0.0)
    yaw_deg = float(options.get("yaw", "0") or 0.0)
    max_tris = int(float(options.get("max-triangles", "0") or 0)) or SLOT_BUDGETS[slot]
    fit_mode = options.get("fit-mode", "slot")

    bpy.ops.wm.read_factory_settings(use_empty=True)

    # 1. Import base body
    bpy.ops.import_scene.gltf(filepath=options["base"])
    base_objs = list(bpy.context.scene.objects)
    armature = next((o for o in base_objs if o.type == "ARMATURE"), None)
    if armature is None:
        raise RuntimeError("Corpo base não possui esqueleto UAL.")
    base_meshes = [o for o in base_objs if o.type == "MESH" and o.vertex_groups]
    if not base_meshes:
        raise RuntimeError("Corpo base não possui malhas com skinning.")

    # Compute target slot bounding box before merging base into a single weight-transfer source
    bpy.context.view_layer.update()
    base_min, base_max = world_bounds(base_meshes)
    base_height = max(base_max.z - base_min.z, 0.2)
    slot_obj = next((o for o in base_meshes if o.name == f"Slot_{slot}"), None)
    if slot_obj is not None:
        target_min, target_max = world_bounds([slot_obj])
    else:
        lo, hi = SLOT_Z_BANDS.get(slot, (0.45, 0.85))
        target_min = Vector((base_min.x * 0.5, base_min.y * 0.6, base_min.z + base_height * lo))
        target_max = Vector((base_max.x * 0.5, base_max.y * 0.6, base_min.z + base_height * hi))
    target_center = (target_min + target_max) * 0.5
    target_height = max(target_max.z - target_min.z, 0.12)

    # Join a duplicate of base meshes into a unified transfer donor (preserving vertex groups!)
    bpy.ops.object.select_all(action="DESELECT")
    donor_copies = []
    for bm in base_meshes:
        copy = bm.copy()
        copy.data = bm.data.copy()
        bpy.context.collection.objects.link(copy)
        donor_copies.append(copy)
    for copy in donor_copies:
        copy.select_set(True)
    bpy.context.view_layer.objects.active = donor_copies[0]
    if len(donor_copies) > 1:
        bpy.ops.object.join()
    donor = bpy.context.view_layer.objects.active
    donor.name = "_WeightDonor"

    # Remove original base meshes so only armature + wearable are exported at the end
    for obj in base_objs:
        if obj is not armature and obj.type != "ARMATURE":
            if obj.name in bpy.data.objects:
                bpy.data.objects.remove(obj, do_unlink=True)

    # 2. Import wearable .glb
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=options["input"])
    imported = [o for o in bpy.context.scene.objects if o not in before]
    piece_meshes = [o for o in imported if o.type == "MESH" and o.data.polygons]
    if not piece_meshes:
        raise RuntimeError("Arquivo .glb da peça não contém nenhuma malha 3D.")
    for obj in imported:
        if obj not in piece_meshes and obj.name in bpy.data.objects:
            bpy.data.objects.remove(obj, do_unlink=True)

    wearable = join_meshes(piece_meshes, f"Wearable_{slot}")

    # 3. Rotate, scale, and position onto target slot
    if abs(yaw_deg) > 1e-3:
        wearable.rotation_euler.z += math.radians(yaw_deg)
        bpy.context.view_layer.update()

    p_min, p_max = world_bounds([wearable])
    p_size = p_max - p_min
    p_height = max(p_size.z, 1e-4)
    p_center = (p_min + p_max) * 0.5

    if fit_mode != "keep":
        # Slight 1.035 outer clearance so clothing sits cleanly over skin without z-fighting
        auto_scale = (target_height * 1.035) / p_height
        total_scale = auto_scale * user_scale
        wearable.scale *= total_scale
        bpy.context.view_layer.update()
        p_min, p_max = world_bounds([wearable])
        p_center = (p_min + p_max) * 0.5
        wearable.location += (target_center - p_center)
    else:
        if abs(user_scale - 1.0) > 1e-4:
            wearable.scale *= user_scale

    # Note: UI offset-y = vertical (Blender Z), offset-z = forward/back (Blender -Y)
    wearable.location.z += offset_y
    wearable.location.y -= offset_z

    bpy.ops.object.select_all(action="DESELECT")
    wearable.select_set(True)
    bpy.context.view_layer.objects.active = wearable
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # 4. Decimate if over per-slot budget
    tris_before = tri_count(wearable)
    if tris_before > max_tris:
        dec = wearable.modifiers.new(name="Decimate", type="DECIMATE")
        dec.ratio = max(0.05, min(1.0, max_tris / tris_before))
        dec.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=dec.name)
    tris_after = tri_count(wearable)

    # 5. Transfer bone weights from donor to wearable
    for vg in donor.vertex_groups:
        if vg.name not in wearable.vertex_groups:
            wearable.vertex_groups.new(name=vg.name)

    dt = wearable.modifiers.new(name="TransferWeights", type="DATA_TRANSFER")
    dt.object = donor
    dt.use_vert_data = True
    dt.data_types_verts = {"VGROUP_WEIGHTS"}
    dt.vert_mapping = "POLYINTERP_NEAREST"
    bpy.ops.object.modifier_apply(modifier=dt.name)

    # Guarantee 0 unweighted vertices (fallback to dominant slot bone)
    fallback_bone_map = {
        "Head": "Head",
        "Hair": "Head",
        "Torso": "spine_02",
        "Hands": "hand_r",
        "Legs": "pelvis",
        "Feet": "foot_r",
        "Accessory": "spine_03",
    }
    fallback_name = fallback_bone_map.get(slot, "spine_02")
    fallback_vg = wearable.vertex_groups.get(fallback_name) or wearable.vertex_groups.new(name=fallback_name)
    unweighted = 0
    for v in wearable.data.vertices:
        if not v.groups:
            fallback_vg.add([v.index], 1.0, "REPLACE")
            unweighted += 1

    # Normalize & limit to 4 bone influences (glTF / Godot skinning requirement)
    bpy.ops.object.mode_set(mode="WEIGHT_PAINT")
    bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
    bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Parent wearable to UAL armature
    wearable.parent = armature
    arm_mod = wearable.modifiers.new(name="Armature", type="ARMATURE")
    arm_mod.object = armature

    # Delete donor mesh before export
    bpy.data.objects.remove(donor, do_unlink=True)

    bpy.ops.export_scene.gltf(
        filepath=options["output"],
        export_format="GLB",
        export_yup=True,
        export_animations=False,
        export_skins=True,
        export_all_influences=False,
    )

    report = {
        "slot": slot,
        "triangles_before": tris_before,
        "triangles_after": tris_after,
        "fallback_weighted_vertices": unweighted,
        "unweighted_vertices": 0,
        "bones": len(armature.data.bones),
    }
    print("MODEL STUDIO WEARABLE:", json.dumps(report))
    if options.get("report"):
        with open(options["report"], "w", encoding="utf-8") as f:
            json.dump(report, f, indent=2)
    return report


if __name__ == "__main__":
    fit_wearable(parse_options())
