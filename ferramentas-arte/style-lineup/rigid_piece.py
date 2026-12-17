"""Cuts a pair of rigid armour plates out of a pack character, ready to hang on the hero's bones without skinning
(BoneAttachment3D: PlayerBody "rigid" pieces).

Run: blender -b --factory-startup -P rigid_piece.py -- <characters.json> <id> <packs folder> <hero.glb> <mesh>
     <pack joint> <hero joint> <out folder> <piece name>
Joints are named without their side; the pack's end in .L/.R, the hero's in _l/_r.

The pack's character is brought to the hero's height, so plates keep the proportion they were drawn with. Each side
goes to its own <piece>_l.glb / <piece>_r.glb with the origin on the hero's joint and the axes of the rest T-pose.
"""
import json
import os
import sys

import bmesh
import bpy
from mathutils import Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from palette_paint import ANY, paint  # noqa: E402

HERO_HEIGHT = 1.80
SIDES = {"l": 1.0, "r": -1.0}


def import_glb(path):
    known = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.data.objects if o not in known]


def joint_position(armature, bone):
    return armature.matrix_world @ armature.data.bones[bone].head_local


def top_of(obj):
    return max((obj.matrix_world @ v.co).z for v in obj.data.vertices)


def one_side(obj, sign):
    """A copy of the plates with only those on that side of the body (+X is the left), in world space."""
    half = obj.copy()
    half.data = obj.data.copy()
    half.parent = None
    half.modifiers.clear()
    half.vertex_groups.clear()
    bpy.context.collection.objects.link(half)
    half.data.transform(obj.matrix_world)
    half.matrix_world = Matrix.Identity(4)
    mesh = bmesh.new()
    mesh.from_mesh(half.data)
    bmesh.ops.delete(mesh, geom=[v for v in mesh.verts if v.co.x * sign < 0.0], context="VERTS")
    mesh.to_mesh(half.data)
    mesh.free()
    return half


config_path, character, packs, hero_path, mesh_name, pack_joint, hero_joint, folder, piece = sys.argv[sys.argv.index("--") + 1:]
with open(config_path, encoding="utf-8") as file:
    config = json.load(file)[character]
bpy.ops.wm.read_factory_settings(use_empty=True)
hero_armature = next(o for o in import_glb(hero_path) if o.type == "ARMATURE")
hero_joints = {side: joint_position(hero_armature, f"{hero_joint}_{side}") for side in SIDES}
pack_armature = next(o for o in import_glb(os.path.join(packs, config["source"])) if o.type == "ARMATURE")
bpy.context.view_layer.update()
plates = bpy.data.objects[mesh_name]
paint(plates, config["paint"].get(mesh_name, config["paint"].get(ANY)), config["colors"], {})
factor = HERO_HEIGHT / top_of(bpy.data.objects[config["crown"][0]])
for side, sign in SIDES.items():
    half = one_side(plates, sign)
    joint = joint_position(pack_armature, f"{pack_joint}.{side.upper()}")
    half.data.transform(Matrix.Scale(factor, 4) @ Matrix.Translation(-joint))
    half.name = half.data.name = f"{piece}_{side}"
    target = os.path.join(folder, f"{piece}_{side}.glb")
    bpy.ops.object.select_all(action="DESELECT")
    half.select_set(True)
    bpy.ops.export_scene.gltf(filepath=target, export_format="GLB", use_selection=True, export_animations=False)
    gap = hero_joints[side] - joint * factor
    print(f"RIGID {piece}_{side}: {sum(len(p.vertices) - 2 for p in half.data.polygons)} triangles, scale x{factor:.3f}, the pack's joint was {gap.length * 100:.1f} cm from the hero's")
