"""Fits and rigs a modular clothing/armor/hair .glb piece onto a Masmorra base body (UAL 65-bone skeleton).

Usage:
    blender -b --factory-startup --python-exit-code 1 --python fit_wearable.py -- \
        --base chr_player_base_m.glb \
        --input piece.glb \
        --output wearable.glb \
        --slot Torso \
        [--scale 1.0] [--offset-y 0.0] [--offset-z 0.0] [--yaw 0] [--max-triangles 6000] [--report report.json]
        [--fit-mode slot|keep|rig] [--meshes Name_A,Name_B] [--source-body quaternius_male.glb]

Fit modes: "slot" fits the piece to the slot (Hair/Head to the skull); "keep" leaves it where it is (outfits cut
from a model already at the base's size); "rig" poses the piece's own UAL armature onto the base's joints and keeps
its authored weights (armor packs skinned to another UAL body, see rig_retarget.py). --meshes keeps only the named
meshes of a multi-part file (one outfit .glb holding the shirt, sleeves, belts...). With --source-body (the rigged
body the pack was made on), a rig piece also moves by the difference between that body and the base, so it keeps
the gap it had over its own skin (see body_difference.py) instead of being pushed out of ours.

How it works:
1. Imports the rigged base body (which defines the canonical UAL skeleton and slot bounds).
2. Imports the raw wearable mesh (generated via Hunyuan3D/Colab or from a CC0 pack), strips any foreign rig.
3. Auto-fits the piece onto the target slot bounding box (or preserves its own alignment when it already matches
   the base body dimensions), applying optional user scale / offset / yaw adjustments. Hair and Head pieces fit the
   skull instead (the base's bald Slot_Hair is only the crown cap): width to the skull width, top just above the
   crown, centered on the skull; a ponytail or a helmet's neck guard simply hangs below. A helmet with a hollow
   fits by its inside (inner width just over the skull, inner top on the crown), so horns and crests keep their size.
4. Decimates to the Style Bible per-slot triangle budget, caps textures (Torso/Legs 2048, other slots 1024), then conforms it to the body: every vertex that sits
   inside the base skin (or closer than its slot's clearance: boots and gloves sit outside trousers and sleeves) is
   pushed out along the skin normal, and each push carries over the vertices around it with falloff, so a whole
   layered part (boot cuff and shaft) moves together instead of the inner layer passing the outer one. The base body
   can then stay visible under the piece (no holes at the neck or wrists) without skin poking through.
5. Transfers skinning weights from the base body using Blender's DATA_TRANSFER modifier (POLYINTERP_NEAREST)
   and parents the wearable to the UAL armature, guaranteeing 0 unweighted vertices.
6. Exports a clean rigged .glb named `Wearable_<Slot>_<Slug>` ready to bind onto the hero in Model Studio & Godot.
"""
import json
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rig_retarget import find_piece_armature, retarget_to_base  # noqa: E402
from body_difference import follow_body_difference  # noqa: E402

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

# Texture ceiling per slot (Style Bible: playable 2048); small pieces do not need more than 1024
SLOT_MAX_TEXTURE = {"Torso": 2048, "Legs": 2048}
DEFAULT_MAX_TEXTURE = 1024
SKULL_SLOTS = ("Hair", "Head")
SKULL_WIDTH_FACTOR = {"Hair": 1.10, "Head": 1.22}  # hair volume / helmet shell around the skull
SKULL_TOP_GAP = {"Hair": 0.012, "Head": 0.03}  # meters above the crown
# Helmets with a hollow fit by their inside instead (horns and crests do not count): inner width just over the skull
CAVITY_WIDTH_FACTOR = 1.04
CAVITY_TOP_GAP = 0.004  # meters between the crown and the inside of the shell
CAVITY_SAMPLES = 24  # grid steps per axis when searching the hollow
CAVITY_RAYS = {"left": (-1, 0, 0), "right": (1, 0, 0), "front": (0, -1, 0), "back": (0, 1, 0), "up": (0, 0, 1)}
CONFORM_CLEARANCE = 0.006  # meters of cloth thickness kept above the skin
# Outer layers sit further out: boots over trousers, a tunic over a waistband, gloves over sleeves. With one
# clearance, the trousers tucked into a boot were pushed to the same height as the boot and poked through it.
SLOT_CLEARANCE = {"Legs": 0.006, "Torso": 0.010, "Feet": 0.014, "Hands": 0.014, "Head": 0.010}
# Pack hair and beards are thin shells on the head: following the body difference is not enough where our sculpted lips and jaw
# stand out between its own vertices, so it is then lifted just above the skin (lift_hair).
HAIR_CLEARANCE = 0.0025
HAIR_SUBDIVIDE_BELOW = 1500  # triangles; denser hair already follows the skin
HAIR_MAX_LIFT = 0.02
HAIR_LIFT_SPREAD = 0.012  # meters over which a lift fades around it, so the strands keep their shape
CONFORM_MAX_PUSH = 0.12  # deeper vertices are generator debris inside the body; moved no further than this
# A push's depth fades over CONFORM_REACH times its own length on every vertex around it, whatever the mesh
# topology; each vertex moves that depth along its own direction (out from its bone). The slope stays below 1, so a
# layer pushed out never passes the layer outside it on the same ray (boot cuffs over the shaft, a belt over the
# tunic): pushing each vertex alone left inner layers poking through outer ones, which looked torn.
CONFORM_REACH = 2.0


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
        "meshes": "",
        "source-body": "",
        "is-hair": "0",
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


def join_meshes(meshes: list, name: str, keep_weights: bool = False):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        world = obj.matrix_world.copy()
        obj.parent = None
        obj.matrix_world = world
        obj.modifiers.clear()
        if not keep_weights:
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


def bone_segments(armature) -> list:
    return [
        (armature.matrix_world @ bone.head_local, armature.matrix_world @ bone.tail_local)
        for bone in armature.data.bones
        if bone.use_deform
    ]


def closest_on_skeleton(point: Vector, segments: list) -> Vector:
    best, best_distance = None, float("inf")
    for head, tail in segments:
        axis = tail - head
        t = max(0.0, min(1.0, (point - head).dot(axis) / max(axis.length_squared, 1e-12)))
        candidate = head + axis * t
        distance = (point - candidate).length_squared
        if distance < best_distance:
            best, best_distance = candidate, distance
    return best


def limit_texture_size(max_size: int) -> int:
    """Shrinks the piece's textures above the slot ceiling (packs ship 4K maps for a 1000-triangle hairpiece)."""
    resized = 0
    for image in bpy.data.images:
        width, height = image.size
        if max(width, height) <= max_size:
            continue
        ratio = max_size / max(width, height)
        image.scale(max(1, round(width * ratio)), max(1, round(height * ratio)))
        image.pack()  # the exporter would otherwise write the original bytes
        resized += 1
    return resized


def skull_bounds(base_meshes: list, armature) -> tuple[Vector, Vector]:
    """Bounds of the base head above the Head bone (the cranium, ears included)."""
    head_z = (armature.matrix_world @ armature.data.bones["Head"].head_local).z
    points = [
        obj.matrix_world @ vertex.co
        for obj in base_meshes
        if obj.name.startswith(("Slot_Head", "Slot_Hair"))
        for vertex in obj.data.vertices
    ]
    points = [p for p in points if p.z > head_z] or points
    return (
        Vector((min(p.x for p in points), min(p.y for p in points), min(p.z for p in points))),
        Vector((max(p.x for p in points), max(p.y for p in points), max(p.z for p in points))),
    )


def find_head_cavity(wearable):
    """Finds the hollow a helmet's wearer's head goes into: (center, inner width, inner top) or None.

    Horns, crests and neck guards make the outer bounds useless for sizing, but the inside of the shell is the head's
    shape. Candidate points on the piece's middle plane are scored by how roomy they are while still enclosed on the
    sides, the front, the back and above; the roomiest one is the cavity."""
    bm = bmesh.new()
    bm.from_mesh(wearable.data)
    bm.transform(wearable.matrix_world)
    shell = BVHTree.FromBMesh(bm)
    bm.free()
    p_min, p_max = world_bounds([wearable])
    size = p_max - p_min
    reach = size.length
    center_x = (p_min.x + p_max.x) / 2
    best = None
    for zi in range(1, CAVITY_SAMPLES):
        for yi in range(1, CAVITY_SAMPLES):
            point = Vector((center_x, p_min.y + size.y * yi / CAVITY_SAMPLES, p_min.z + size.z * zi / CAVITY_SAMPLES))
            hits = {}
            for name, direction in CAVITY_RAYS.items():
                hit = shell.ray_cast(point, Vector(direction), reach)
                if hit[0] is None:
                    break
                hits[name] = hit[3]
            else:
                roominess = min(hits["left"] + hits["right"], hits["front"] + hits["back"])
                if best is None or roominess > best[0]:
                    best = (roominess, point, hits)
    if best is None:
        return None
    _, point, hits = best
    center = Vector((
        point.x + (hits["right"] - hits["left"]) / 2,
        point.y + (hits["back"] - hits["front"]) / 2,
        point.z,
    ))
    return center, hits["left"] + hits["right"], point.z + hits["up"]


def fit_to_skull(wearable, slot: str, skull_min: Vector, skull_max: Vector, user_scale: float) -> None:
    skull_center = (skull_min + skull_max) / 2
    cavity = find_head_cavity(wearable) if slot == "Head" else None
    if cavity:
        _, cavity_width, _ = cavity
        wearable.scale *= (skull_max.x - skull_min.x) * CAVITY_WIDTH_FACTOR / max(cavity_width, 1e-4) * user_scale
        bpy.context.view_layer.update()
        center, _, inner_top = find_head_cavity(wearable)
        wearable.location += Vector((
            skull_center.x - center.x,
            skull_center.y - center.y,
            skull_max.z + CAVITY_TOP_GAP - inner_top,
        ))
        bpy.context.view_layer.update()
        return
    p_min, p_max = world_bounds([wearable])
    width = max(p_max.x - p_min.x, 1e-4)
    wearable.scale *= (skull_max.x - skull_min.x) * SKULL_WIDTH_FACTOR[slot] / width * user_scale
    bpy.context.view_layer.update()
    p_min, p_max = world_bounds([wearable])
    # Front/back centering uses the top quarter of the piece, so a ponytail or neck guard does not pull it forward
    top_band = p_max.z - 0.25 * (p_max.z - p_min.z)
    top_ys = [(wearable.matrix_world @ v.co).y for v in wearable.data.vertices if (wearable.matrix_world @ v.co).z >= top_band]
    piece_y = (min(top_ys) + max(top_ys)) / 2 if top_ys else (p_min.y + p_max.y) / 2
    wearable.location += Vector((
        skull_center.x - (p_min.x + p_max.x) / 2,
        skull_center.y - piece_y,
        skull_max.z + SKULL_TOP_GAP[slot] - p_max.z,
    ))
    bpy.context.view_layer.update()


def lift_hair(hair, donor) -> int:
    """Lifts pack hair or a beard out of the head along the skin's own normals; returns how many vertices were under it.

    conform_to_body pushes away from the bones, and the head bone sits so far behind the mouth that the whole beard
    would be thrown forward. Coarse hair is subdivided first: its triangles are longer than a lip is high."""
    if tri_count(hair) < HAIR_SUBDIVIDE_BELOW:
        bm = bmesh.new()
        bm.from_mesh(hair.data)
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
        bm.to_mesh(hair.data)
        bm.free()
    body = bmesh.new()
    body.from_object(donor, bpy.context.evaluated_depsgraph_get())
    body.transform(donor.matrix_world)
    skin = BVHTree.FromBMesh(body)
    positions = [hair.matrix_world @ vertex.co for vertex in hair.data.vertices]
    tree = KDTree(len(positions))
    lifts = []
    for index, position in enumerate(positions):
        tree.insert(position, index)
        surface, normal, _, _ = skin.find_nearest(position)
        missing = HAIR_CLEARANCE - (position - surface).dot(normal)
        lifts.append(normal * min(missing, HAIR_MAX_LIFT) if missing > 0.0 else Vector())
    tree.balance()
    to_local = hair.matrix_world.inverted()
    for index, vertex in enumerate(hair.data.vertices):
        spread = Vector()
        for _, other, distance in tree.find_range(positions[index], HAIR_LIFT_SPREAD):
            faded = lifts[other] * (1.0 - distance / HAIR_LIFT_SPREAD)
            spread = faded if faded.length > spread.length else spread
        vertex.co = to_local @ (positions[index] + spread)
    hair.data.update()
    body.free()
    return sum(lift.length > 0.0 for lift in lifts)


def conform_to_body(wearable, donor, armature, clearance: float = CONFORM_CLEARANCE) -> int:
    """Pushes the piece out of the base skin; returns how many vertices were inside it.

    Inside/outside is read along the ray from the closest bone through the vertex: the outermost skin hit on that
    ray is the body's surface there. Nearest-point tests fail on these bodies (inner shells at the slot seams)."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    body = bmesh.new()
    body.from_object(donor, depsgraph)
    body.transform(donor.matrix_world)
    skin = BVHTree.FromBMesh(body)
    segments = bone_segments(armature)
    to_world = wearable.matrix_world
    to_local = to_world.inverted()
    mesh = wearable.data
    positions = [to_world @ v.co for v in mesh.vertices]

    def outward(position: Vector) -> tuple[Vector, float]:
        offset = position - closest_on_skeleton(position, segments)
        reach = offset.length
        return (offset / reach if reach >= 1e-6 else Vector()), reach

    def required_push(position: Vector) -> Vector:
        direction, reach = outward(position)
        if reach < 1e-6:
            return Vector()
        origin = position - direction * reach
        outermost, travelled, start = None, 0.0, origin
        limit = reach + CONFORM_MAX_PUSH
        while travelled < limit:
            hit, _, _, distance = skin.ray_cast(start, direction, limit - travelled)
            if hit is None:
                break
            travelled += distance
            outermost = travelled
            start = hit + direction * 1e-4
            travelled += 1e-4
        if outermost is None or outermost + clearance <= reach:
            return Vector()
        return direction * min(outermost + clearance - reach, CONFORM_MAX_PUSH)

    required = [required_push(p) for p in positions]
    inside = sum(r.length > 0 for r in required)
    tree = KDTree(len(positions))
    for index, position in enumerate(positions):
        tree.insert(position, index)
    tree.balance()
    depth = [r.length for r in required]
    for source in (i for i, r in enumerate(required) if r.length > 0):
        own = required[source].length
        reach = own * CONFORM_REACH
        for _, index, distance in tree.find_range(positions[source], reach):
            depth[index] = max(depth[index], own * (1.0 - distance / reach))
    push = [required[i] if required[i].length >= depth[i] else outward(p)[0] * depth[i] for i, p in enumerate(positions)]
    for vertex, position, offset in zip(mesh.vertices, positions, push):
        moved = position + offset
        moved += required_push(moved)  # a carried push follows another vertex's direction and may still fall short
        vertex.co = to_local @ moved
    mesh.update()
    body.free()
    return inside


HEAD_BONE = "Head"
NECK_BONE = "neck_01"


def move_head_weights_to_neck(wearable) -> int:
    """Body clothing never follows the head: a collar weighted to the chin's nearest bone stretches up into a
    beard-like wedge when the head bows. Its Head weight goes to the neck. Returns the vertices changed."""
    head = wearable.vertex_groups.get(HEAD_BONE)
    if head is None:
        return 0
    neck = wearable.vertex_groups.get(NECK_BONE) or wearable.vertex_groups.new(name=NECK_BONE)
    moved = 0
    for vertex in wearable.data.vertices:
        weight = next((g.weight for g in vertex.groups if g.group == head.index), 0.0)
        if weight > 0.0:
            current = next((g.weight for g in vertex.groups if g.group == neck.index), 0.0)
            neck.add([vertex.index], current + weight, "REPLACE")
            head.remove([vertex.index])
            moved += 1
    return moved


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
    skull_min, skull_max = skull_bounds(base_meshes, armature)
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
    # Bone display shapes ("Icosphere") are not part of the piece
    piece_meshes = [o for o in imported if o.type == "MESH" and o.data.polygons and not o.name.startswith("Icosphere")]
    wanted = [name.strip() for name in options.get("meshes", "").split(",") if name.strip()]
    if wanted:
        piece_meshes = [o for o in piece_meshes if any(o.name == w or o.name.startswith(w + ".") for w in wanted)]
    if not piece_meshes:
        raise RuntimeError("Arquivo .glb da peça não contém nenhuma malha 3D" + (f" chamada {', '.join(wanted)}." if wanted else "."))
    for obj in piece_meshes:
        if obj.data.shape_keys:
            obj.shape_key_clear()  # pack morphs (boot flex, cloth tweaks) would block applying the fit modifiers
    retarget = None
    if fit_mode == "rig":
        piece_armature = find_piece_armature(imported)
        if piece_armature is None:
            raise RuntimeError("fitMode=rig precisa de uma peça com esqueleto UAL próprio.")
        retarget = retarget_to_base(piece_armature, piece_meshes, armature)
    for obj in imported:
        if obj not in piece_meshes and obj.name in bpy.data.objects:
            bpy.data.objects.remove(obj, do_unlink=True)

    wearable = join_meshes(piece_meshes, f"Wearable_{slot}", keep_weights=fit_mode == "rig")

    # 3. Rotate, scale, and position onto target slot
    if abs(yaw_deg) > 1e-3:
        wearable.rotation_euler.z += math.radians(yaw_deg)
        bpy.context.view_layer.update()

    p_min, p_max = world_bounds([wearable])
    p_size = p_max - p_min
    p_height = max(p_size.z, 1e-4)
    p_center = (p_min + p_max) * 0.5

    if fit_mode == "slot" and slot in SKULL_SLOTS:
        fit_to_skull(wearable, slot, skull_min, skull_max, user_scale)
    elif fit_mode == "slot":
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
    textures_resized = limit_texture_size(SLOT_MAX_TEXTURE.get(slot, DEFAULT_MAX_TEXTURE))
    # A pack piece moved by the body difference keeps the gap it was made with, layers included (boots over
    # trousers made together stay in order); pushing it out of the skin as well inflated shirts and lifted collars
    # to the mouth. Where its own body poked through it, the skin under it is hidden in the game (CoveredSkin).
    body_difference = None
    if fit_mode == "rig" and options.get("source-body"):
        body_difference = follow_body_difference(wearable, options["source-body"], armature, donor)
    is_pack_hair = options["is-hair"] == "1" and body_difference is not None
    conform_wanted = options.get("conform", "1") != "0" and body_difference is None
    if is_pack_hair:
        conformed = lift_hair(wearable, donor)
    else:
        conformed = conform_to_body(wearable, donor, armature, SLOT_CLEARANCE.get(slot, CONFORM_CLEARANCE)) if conform_wanted else 0

    # 5. Transfer bone weights from donor to wearable (a retargeted rig keeps the pack's own cloth weights)
    if fit_mode != "rig":
        for vg in donor.vertex_groups:
            if vg.name not in wearable.vertex_groups:
                wearable.vertex_groups.new(name=vg.name)
        dt = wearable.modifiers.new(name="TransferWeights", type="DATA_TRANSFER")
        dt.object = donor
        dt.use_vert_data = True
        dt.data_types_verts = {"VGROUP_WEIGHTS"}
        dt.vert_mapping = "POLYINTERP_NEAREST"
        bpy.ops.object.modifier_apply(modifier=dt.name)
    for group in list(wearable.vertex_groups):
        if group.name not in armature.data.bones:
            wearable.vertex_groups.remove(group)

    if slot not in SKULL_SLOTS and options["is-hair"] != "1":  # a beard turns with the head
        move_head_weights_to_neck(wearable)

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
    # The base armature node is scaled (UAL bones at library size); without this inverse the piece would take
    # that scale and shrink toward the origin (about 4 cm low at the shoulders)
    wearable.matrix_parent_inverse = armature.matrix_world.inverted()
    arm_mod = wearable.modifiers.new(name="Armature", type="ARMATURE")
    arm_mod.object = armature

    # Delete donor mesh before export, and any other mesh (bone display shapes such as "Icosphere" would ship
    # as a stray ball on the hero)
    bpy.data.objects.remove(donor, do_unlink=True)
    for obj in list(bpy.context.scene.objects):
        if obj.type == "MESH" and obj is not wearable:
            bpy.data.objects.remove(obj, do_unlink=True)

    # Cloth is seen from inside too (open sleeves, hakama hems, the back of a collar): exported double-sided, or
    # those faces vanish and the piece looks torn
    for material_slot in wearable.material_slots:
        if material_slot.material is not None:
            material_slot.material.use_backface_culling = False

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
        "conformed_vertices": conformed,
        "textures_resized": textures_resized,
        "unweighted_vertices": 0,
        "bones": len(armature.data.bones),
        "fit_mode": fit_mode,
    }
    if retarget is not None:
        report["retarget"] = retarget
    if body_difference is not None:
        report["body_difference"] = body_difference
    print("MODEL STUDIO WEARABLE:", json.dumps(report))
    if options.get("report"):
        with open(options["report"], "w", encoding="utf-8") as f:
            json.dump(report, f, indent=2)
    return report


if __name__ == "__main__":
    fit_wearable(parse_options())
