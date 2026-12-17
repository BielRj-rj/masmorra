"""Splits a rigged one-piece body (UAL skeleton) into the six modular slots of docs/ARQUITETURA_PERSONAGEM_MODULAR.md
(Slot_Head, Slot_Hair, Slot_Torso, Slot_Hands, Slot_Legs, Slot_Feet, all skinned to the same skeleton).

Usage:
    blender -b -P split_body_slots.py -- --input model.glb --output model.glb --report slots.json

Each face goes to the slot of the bone that weighs most on it (Head: neck base up; Torso: neck, wrists and
waist; Hands: wrists down; Legs: waist to ankles; Feet: ankles down). Hair is read from the texture: dark faces
on the skull. Generated bodies have no scalp under the hair, so a skull-hugging scalp cap (same skin weights)
is added to Head; hiding Hair then leaves a shaved head instead of a hole.
"""
import json
import math
import statistics
import sys

import bmesh
import bpy
from mathutils import Vector

SLOT_NAMES = ("Head", "Hair", "Torso", "Hands", "Legs", "Feet")
SLOT_NODE_PREFIX = "Slot_"  # node names from the doc: Skeleton3D > Slot_Head, Slot_Hair, ...
BONE_SLOTS = {
    "Head": ("Head", "neck_01"),
    "Torso": ("spine_01", "spine_02", "spine_03", "clavicle_", "upperarm_", "lowerarm_"),
    "Hands": ("hand_", "index_", "middle_", "ring_", "pinky_", "thumb_"),
    "Legs": ("pelvis", "thigh_", "calf_", "root"),
    "Feet": ("foot_", "ball_"),
}
HAIR_MAX_LUMINANCE = 0.22  # sRGB value; skin on these bodies sits around 0.45-0.7
FOREHEAD_HAIRLINE = 0.30  # fraction of the skull (from its top) where front-facing dark faces still count as hair
CROWN_BAND = 0.3  # top 30% of the skull above the head bone
BALD_CROWN_MAX_DARK = 0.25  # a haired head darkens most of its crown
SCALP_INSET = 0.004  # meters under the hair surface
SCALP_DARKEN = 0.8
SKULL_RADIUS_FACTOR = 0.46  # of the height from the Head bone to the top of the head


def parse_options() -> dict:
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    options = {"report": ""}
    for key, value in zip(args[::2], args[1::2]):
        options[key.lstrip("-")] = value
    return options


def slot_for_bone(bone_name: str) -> str:
    for slot, prefixes in BONE_SLOTS.items():
        if any(bone_name == prefix or bone_name.startswith(prefix) for prefix in prefixes):
            return slot
    return "Torso"


def srgb_to_linear(value: float) -> float:
    """Texture pixels are sRGB; the Principled base color is linear."""
    return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4


def find_body() -> tuple:
    armature = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
    skinned = [o for o in bpy.context.scene.objects if o.type == "MESH" and o.vertex_groups]
    body = max(skinned, key=lambda o: len(o.data.polygons))
    for helper in [o for o in bpy.context.scene.objects if o.type == "MESH" and o not in skinned]:
        bpy.data.objects.remove(helper, do_unlink=True)  # importer bone-shape helpers, not part of the asset
    return armature, body


def base_color_image(body):
    for material in body.data.materials:
        if material and material.use_nodes:
            shader = next((node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED"), None)
            links = shader.inputs["Base Color"].links if shader else []
            if links and links[0].from_node.type == "TEX_IMAGE" and links[0].from_node.image:
                return links[0].from_node.image  # not the normal or roughness map, which may come first
            for node in material.node_tree.nodes:
                if node.type == "TEX_IMAGE" and node.image:
                    return node.image
    return None


class TextureSampler:
    def __init__(self, image):
        self.width, self.height = image.size
        self.pixels = image.pixels[:]

    def color(self, uv: Vector) -> tuple:
        x = min(self.width - 1, max(0, int((uv.x % 1.0) * self.width)))
        y = min(self.height - 1, max(0, int((uv.y % 1.0) * self.height)))
        index = (y * self.width + x) * 4
        return tuple(self.pixels[index:index + 3])

    def luminance(self, uv: Vector) -> float:
        r, g, b = self.color(uv)
        return 0.2126 * r + 0.7152 * g + 0.0722 * b


def dominant_slot(face, deform_layer, group_names: dict) -> str:
    totals = {}
    for vertex in face.verts:
        for group_index, weight in vertex[deform_layer].items():
            totals[group_index] = totals.get(group_index, 0.0) + weight
    if not totals:
        return "Torso"
    return slot_for_bone(group_names[max(totals, key=totals.get)])


def face_uv_center(face, uv_layer) -> Vector:
    center = Vector((0.0, 0.0))
    for loop in face.loops:
        center += loop[uv_layer].uv
    return center / len(face.loops)


def add_customization_shape_keys(parts: dict, armature) -> list:
    """Adds non-destructive glTF morph targets (shape keys) for real-time Character Creation sliders
    (Muscular, Slim, BroadShoulders, JawStrong, Cheekbones) on the modular slots."""
    created = set()
    world_arm = armature.matrix_world
    head_z = (world_arm @ armature.data.bones["Head"].head_local).z if "Head" in armature.data.bones else 1.55
    pelvis_z = (world_arm @ armature.data.bones["pelvis"].head_local).z if "pelvis" in armature.data.bones else 0.92
    height = max(head_z * 1.12, 1.0)

    def ensure_basis(obj):
        if not obj.data.shape_keys:
            obj.shape_key_add(name="Basis", from_mix=False)

    def add_key(obj, key_name: str, displace_fn):
        ensure_basis(obj)
        key = obj.shape_key_add(name=key_name, from_mix=False)
        mw = obj.matrix_world
        inv = mw.inverted()
        nmat = mw.to_3x3().inverted().transposed()
        for v in obj.data.vertices:
            world_pt = mw @ v.co
            world_n = (nmat @ v.normal).normalized()
            delta = displace_fn(world_pt, world_n)
            if delta.length_squared > 1e-12:
                key.data[v.index].co = inv @ (world_pt + delta)
        created.add(key_name)

    # Torso & Legs body-type morphs (seamless across seam because displacement depends smoothly on world Z)
    for slot_name in ("Torso", "Legs"):
        obj = parts.get(slot_name)
        if not obj:
            continue
        # 1. Muscular: inflates deltoids, pectorals, arms, back and thighs along normals
        def muscular_delta(pt: Vector, n: Vector) -> Vector:
            z_rel = pt.z / height
            # Strongest on chest/shoulders (0.65-0.84) and thighs (0.30-0.52), fades cleanly to 0 at neck/wrists/ankles
            upper = max(0.0, 1.0 - abs(z_rel - 0.74) / 0.14)
            thigh = max(0.0, 1.0 - abs(z_rel - 0.42) / 0.16)
            arm_fade = max(0.0, 1.0 - max(0.0, abs(pt.x) / height - 0.27) / 0.12)
            amount = max(upper, thigh * 0.8) * arm_fade * (height * 0.014)
            return n * amount

        # 2. Slim: gently narrows torso waist and thighs
        def slim_delta(pt: Vector, n: Vector) -> Vector:
            z_rel = pt.z / height
            waist = max(0.0, 1.0 - abs(z_rel - 0.56) / 0.22)
            arm_fade = max(0.0, 1.0 - max(0.0, abs(pt.x) / height - 0.24) / 0.12)
            amount = -waist * arm_fade * (height * 0.011)
            return n * amount

        # 3. BroadShoulders: widens X around shoulder/upper-chest height
        def shoulders_delta(pt: Vector, _n: Vector) -> Vector:
            z_rel = pt.z / height
            band = max(0.0, 1.0 - abs(z_rel - 0.78) / 0.11)
            return Vector((pt.x * 0.11 * band, 0.0, 0.0))

        add_key(obj, "Muscular", muscular_delta)
        add_key(obj, "Slim", slim_delta)
        if slot_name == "Torso":
            add_key(obj, "BroadShoulders", shoulders_delta)

    # Head facial-structure morphs (safe against neck seam because strength fades to 0 below jaw)
    head_obj = parts.get("Head")
    if head_obj:
        # 4. JawStrong: widens & squares lower jaw / chin
        def jaw_delta(pt: Vector, n: Vector) -> Vector:
            rel_h = (pt.z - head_z) / max(height * 0.12, 0.12)
            if rel_h < -0.15 or rel_h > 0.35 or pt.y > 0.02:
                return Vector((0.0, 0.0, 0.0))
            band = max(0.0, 1.0 - abs(rel_h - 0.08) / 0.25)
            return Vector((math.copysign(1.0, pt.x) * band * 0.006 if abs(pt.x) > 0.015 else 0.0, -band * 0.004, 0.0))

        # 5. Cheekbones: lifts & defines upper cheek area
        def cheek_delta(pt: Vector, n: Vector) -> Vector:
            rel_h = (pt.z - head_z) / max(height * 0.12, 0.12)
            if rel_h < 0.20 or rel_h > 0.62 or pt.y > 0.0:
                return Vector((0.0, 0.0, 0.0))
            band = max(0.0, 1.0 - abs(rel_h - 0.40) / 0.20)
            side = min(1.0, abs(pt.x) / 0.05)
            return n * (band * side * 0.0055)

        add_key(head_obj, "JawStrong", jaw_delta)
        add_key(head_obj, "Cheekbones", cheek_delta)

    return sorted(created)


def split(options: dict) -> dict:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=options["input"])
    already_split = sorted(o.name for o in bpy.context.scene.objects if o.type == "MESH" and o.name.startswith(SLOT_NODE_PREFIX))
    if already_split:
        armature = next((o for o in bpy.context.scene.objects if o.type == "ARMATURE"), None)
        parts = {
            o.name[len(SLOT_NODE_PREFIX):]: o
            for o in bpy.context.scene.objects
            if o.type == "MESH" and o.name.startswith(SLOT_NODE_PREFIX)
        }
        has_keys = any(o.data.shape_keys and len(o.data.shape_keys.key_blocks) > 1 for o in parts.values())
        shape_keys = []
        if armature is not None and not has_keys:
            shape_keys = add_customization_shape_keys(parts, armature)
            bpy.ops.export_scene.gltf(
                filepath=options["output"],
                export_format="GLB",
                export_yup=True,
                export_animations=False,
                export_morph=True,
                export_rest_position_armature=False,  # keeps a sculpted-pose bind standing in the T-pose
            )
        else:
            shape_keys = sorted({
                kb.name
                for o in parts.values()
                if o.data.shape_keys
                for kb in o.data.shape_keys.key_blocks
                if kb.name != "Basis"
            })
            if options["output"] != options["input"]:
                import shutil
                shutil.copyfile(options["input"], options["output"])
        report = {"slots": {k: len(v.data.polygons) for k, v in parts.items()}, "already_split": already_split, "shape_keys": shape_keys}
        print("MODEL STUDIO SLOTS:", json.dumps(report))
        if options["report"]:
            with open(options["report"], "w", encoding="utf-8") as report_file:
                json.dump(report, report_file, indent=2)
        return report
    armature, body = find_body()
    group_names = {group.index: group.name for group in body.vertex_groups}
    head_bone_z = (armature.matrix_world @ armature.data.bones["Head"].head_local).z

    bm = bmesh.new()
    bm.from_mesh(body.data)
    bm.faces.ensure_lookup_table()
    deform_layer = bm.verts.layers.deform.verify()
    uv_layer = bm.loops.layers.uv.active
    slot_layer = bm.faces.layers.int.new("slot")
    world = body.matrix_world

    slots = {face: dominant_slot(face, deform_layer, group_names) for face in bm.faces}

    hair_faces = []
    crown_dark_fraction = 0.0
    skull_cap = []
    image = base_color_image(body)
    if image and uv_layer:
        sampler = TextureSampler(image)
        skull = [f for f in bm.faces if slots[f] == "Head" and (world @ f.calc_center_median()).z > head_bone_z]
        top_z = max((world @ v.co).z for f in skull for v in f.verts)
        hairline_z = top_z - FOREHEAD_HAIRLINE * (top_z - head_bone_z)
        skull_cap = [f for f in skull if (world @ f.calc_center_median()).z > hairline_z]
        normal_matrix = world.to_3x3().inverted().transposed()
        for face in skull:
            center_z = (world @ face.calc_center_median()).z
            facing_front = (normal_matrix @ face.normal).normalized().y < -0.5  # glTF +Z forward is Blender -Y
            if sampler.luminance(face_uv_center(face, uv_layer)) > HAIR_MAX_LUMINANCE:
                continue
            if facing_front and center_z < hairline_z:
                continue  # eyebrows, eyes and lashes stay on the face
            hair_faces.append(face)
        # Hair always covers the crown; dark ear folds and brow shading on dense meshes never reach it.
        crown_z = top_z - CROWN_BAND * (top_z - head_bone_z)
        crown = [f for f in skull if (world @ f.calc_center_median()).z > crown_z]
        hair_set = set(hair_faces)
        crown_dark_fraction = sum(f in hair_set for f in crown) / max(len(crown), 1)
        skin = [sampler.color(face_uv_center(f, uv_layer)) for f in skull if f not in hair_set]
        scalp_color = tuple(srgb_to_linear(statistics.median(c[i] for c in skin)) * SCALP_DARKEN for i in range(3)) if skin else (0.2, 0.12, 0.09)
    # Few dark skull faces, or a crown that is mostly skin, means an intentionally BALD modular base: stray
    # eyebrow and ear shading never become hair.
    is_bald_base = len(hair_faces) < 120 or crown_dark_fraction < BALD_CROWN_MAX_DARK
    if is_bald_base:
        # Bald bases still expose Slot_Hair (docs/ARQUITETURA_PERSONAGEM_MODULAR.md): the bare skin cap above the
        # hairline becomes the slot, so a hair wearable hides it and sits on the scalp surface left in Slot_Head.
        hair_faces = skull_cap
    for face in hair_faces:
        slots[face] = "Hair"

    scalp_faces = []
    if hair_faces:
        # The scalp follows the hair surface a few millimeters in, but never leaves a sphere around the skull
        # (buns and tall hair get pulled in). Border vertices stay put so the cap welds onto the skin.
        head_bone = armature.matrix_world @ armature.data.bones["Head"].head_local
        skull_center = Vector((head_bone.x, head_bone.y, (head_bone_z + top_z) / 2))
        skull_radius = SKULL_RADIUS_FACTOR * (top_z - head_bone_z)
        hair_set = set(hair_faces)
        border = {v for f in hair_faces for v in f.verts if any(lf not in hair_set for lf in v.link_faces)}
        hair_verts = {v for f in hair_faces for v in f.verts}
        duplicated = bmesh.ops.duplicate(bm, geom=hair_faces)
        scalp_faces = [g for g in duplicated["geom"] if isinstance(g, bmesh.types.BMFace)]
        to_local = world.inverted()
        for original in hair_verts:
            if original in border:
                continue
            surface = world @ (original.co - original.normal * (SCALP_INSET / (world.to_scale().x or 1.0)))
            offset = surface - skull_center
            if offset.length > skull_radius:
                surface = skull_center + offset.normalized() * skull_radius
            duplicated["vert_map"][original].co = to_local @ surface
        scalp_material = bpy.data.materials.new("Scalp")
        scalp_material.use_nodes = True
        scalp_material.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*scalp_color, 1.0)
        scalp_material.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.7
        body.data.materials.append(scalp_material)
        for face in scalp_faces:
            face.material_index = len(body.data.materials) - 1
            slots[face] = "Head"

    for face in bm.faces:
        face[slot_layer] = SLOT_NAMES.index(slots.get(face, "Torso"))
    bm.to_mesh(body.data)
    bm.free()

    report = {"slots": {}, "hair_faces": len(hair_faces), "scalp_faces": len(scalp_faces), "bald_base": is_bald_base, "crown_dark_fraction": round(crown_dark_fraction, 3)}
    bpy.context.view_layer.objects.active = body
    body.select_set(True)
    bpy.context.tool_settings.mesh_select_mode = (False, False, True)  # face selection survives entering edit mode
    for index, slot in enumerate(SLOT_NAMES):
        face_slots = body.data.attributes["slot"].data
        selected = [i for i, item in enumerate(face_slots) if item.value == index]
        report["slots"][slot] = len(selected)
        if not selected:
            continue
        bpy.ops.object.mode_set(mode="OBJECT")
        bpy.ops.object.select_all(action="DESELECT")  # only the body may enter edit mode, or parts get split again
        body.select_set(True)
        bpy.context.view_layer.objects.active = body
        for vertex in body.data.vertices:
            vertex.select = False
        for edge in body.data.edges:
            edge.select = False
        for polygon in body.data.polygons:
            polygon.select = body.data.attributes["slot"].data[polygon.index].value == index
            if polygon.select:
                for vertex_index in polygon.vertices:
                    body.data.vertices[vertex_index].select = True
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.separate(type="SELECTED")
        bpy.ops.object.mode_set(mode="OBJECT")
        part = next(o for o in bpy.context.selected_objects if o is not body)
        part.name = part.data.name = SLOT_NODE_PREFIX + slot
    if not body.data.polygons:
        bpy.data.objects.remove(body, do_unlink=True)
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH" and "slot" in obj.data.attributes:
            obj.data.attributes.remove(obj.data.attributes["slot"])

    parts = {
        obj.name[len(SLOT_NODE_PREFIX):]: obj
        for obj in bpy.context.scene.objects
        if obj.type == "MESH" and obj.name.startswith(SLOT_NODE_PREFIX)
    }
    report["shape_keys"] = add_customization_shape_keys(parts, armature)

    bpy.ops.export_scene.gltf(
        filepath=options["output"],
        export_format="GLB",
        export_yup=True,
        export_animations=False,
        export_morph=True,
        # a body bound in its sculpted pose stores the T-pose as the bones' own transforms (original_rig.py);
        # exporting the rest position would bake the sculpted pose (arms down) in its place
        export_rest_position_armature=False,
    )
    print("MODEL STUDIO SLOTS:", json.dumps(report))
    if options["report"]:
        with open(options["report"], "w", encoding="utf-8") as report_file:
            json.dump(report, report_file, indent=2)
    return report


if __name__ == "__main__":
    split(parse_options())
