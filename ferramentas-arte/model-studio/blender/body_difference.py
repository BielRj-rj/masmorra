"""Moves a pack garment by the difference between the body it was made on and the Masmorra base (fit_wearable.py
--fit-mode rig --source-body <glb>).

Posing a pack piece onto the base's joints (rig_retarget.py) fixes the bone lengths, but not the flesh around them:
our base has a slimmer chest and a fuller neck than the Quaternius body, so pushing the cloth out of the skin
inflated the shirt and lifted the collar up to the mouth. Instead, the body the pack was authored on is posed onto
the base's joints the same way, each of its skin points learns how far our skin is from it (along its normal), and
every garment vertex moves by that offset at its closest point of the source skin. The cloth keeps the gap it had
over its own body, the way wrap/proxy tools in DCC apps transfer clothing between bodies.
"""

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from rig_retarget import find_piece_armature, retarget_to_base
from template_bind import TEMPLATE_BODY_PREFIX

SKIN_REACH = 0.08  # meters searched along the source skin normal for our skin
FACING_DOT = 0.4  # our skin must face the same way, or the ray found the other side of a limb
WELD_DISTANCE = 1e-4  # glTF splits vertices at UV seams; welded so the smoothing crosses them
SMOOTH_FACTOR = 0.5
SMOOTH_REPEAT = 6  # skin offsets change slowly; a few passes remove ray noise at creases (armpit, crotch)


def load_source_body(path: str, base_armature):
    """Imports the source body and bakes it onto the base skeleton's joints; returns a triangulated bmesh in world space."""
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    imported = [obj for obj in bpy.context.scene.objects if obj not in before]
    armature = find_piece_armature(imported)
    meshes = [obj for obj in imported if obj.type == "MESH" and obj.name.lower().startswith(TEMPLATE_BODY_PREFIX)]
    if armature is None or not meshes:
        raise RuntimeError(f"Corpo de origem sem esqueleto UAL ou malha {TEMPLATE_BODY_PREFIX}*: {path}")
    for mesh in meshes:
        if mesh.data.shape_keys:
            mesh.shape_key_clear()
    retarget_to_base(armature, meshes, base_armature)

    body = bmesh.new()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for mesh in meshes:
        part = bmesh.new()
        part.from_object(mesh, depsgraph)
        part.transform(mesh.matrix_world)
        scratch = bpy.data.meshes.new("_SourceBodyPart")
        part.to_mesh(scratch)
        body.from_mesh(scratch)
        bpy.data.meshes.remove(scratch)
        part.free()
    for obj in imported:
        if obj.name in bpy.data.objects:
            bpy.data.objects.remove(obj, do_unlink=True)
    bmesh.ops.remove_doubles(body, verts=body.verts, dist=WELD_DISTANCE)
    bmesh.ops.triangulate(body, faces=body.faces)
    body.normal_update()
    body.verts.ensure_lookup_table()
    return body


def skin_offsets(source: bmesh.types.BMesh, skin: BVHTree) -> list:
    """For each source skin vertex, the offset to our skin: along its normal both ways, else the nearest point."""
    offsets = []
    for vertex in source.verts:
        best, best_distance = None, SKIN_REACH
        for direction in (vertex.normal, -vertex.normal):
            hit, normal, _, distance = skin.ray_cast(vertex.co, direction, best_distance)
            if hit is not None and normal.dot(vertex.normal) > FACING_DOT and distance < best_distance:
                best, best_distance = hit, distance
        if best is None:
            nearest = skin.find_nearest(vertex.co, SKIN_REACH)
            best = nearest[0] if nearest and nearest[0] is not None else vertex.co
        offsets.append(best - vertex.co)
    for _ in range(SMOOTH_REPEAT):
        averaged = []
        for vertex, offset in zip(source.verts, offsets):
            neighbours = [edge.other_vert(vertex).index for edge in vertex.link_edges]
            if not neighbours:
                averaged.append(offset)
                continue
            mean = sum((offsets[i] for i in neighbours), Vector()) / len(neighbours)
            averaged.append(offset.lerp(mean, SMOOTH_FACTOR))
        offsets = averaged
    return offsets


def _barycentric(point: Vector, a: Vector, b: Vector, c: Vector) -> tuple:
    v0, v1, v2 = b - a, c - a, point - a
    d00, d01, d11 = v0.dot(v0), v0.dot(v1), v1.dot(v1)
    d20, d21 = v2.dot(v0), v2.dot(v1)
    denominator = d00 * d11 - d01 * d01
    if abs(denominator) < 1e-12:
        return 1.0, 0.0, 0.0
    v = (d11 * d20 - d01 * d21) / denominator
    w = (d00 * d21 - d01 * d20) / denominator
    return 1.0 - v - w, v, w


def follow_body_difference(wearable, source_path: str, base_armature, donor) -> dict:
    """Moves every wearable vertex by the source-to-base skin offset at its closest source skin point."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    base = bmesh.new()
    base.from_object(donor, depsgraph)
    base.transform(donor.matrix_world)
    skin = BVHTree.FromBMesh(base)
    source = load_source_body(source_path, base_armature)
    offsets = skin_offsets(source, skin)
    source_tree = BVHTree.FromBMesh(source)
    source.faces.ensure_lookup_table()

    to_world = wearable.matrix_world
    to_local = to_world.inverted()
    moved = 0.0
    largest = 0.0
    for vertex in wearable.data.vertices:
        position = to_world @ vertex.co
        location, _, face_index, _ = source_tree.find_nearest(position)
        if face_index is None:
            continue
        corners = source.faces[face_index].verts
        weights = _barycentric(location, *(corner.co for corner in corners))
        offset = sum((offsets[corner.index] * max(weight, 0.0) for corner, weight in zip(corners, weights)), Vector())
        total = sum(max(weight, 0.0) for weight in weights)
        if total > 1e-9:
            offset /= total
        vertex.co = to_local @ (position + offset)
        moved += offset.length
        largest = max(largest, offset.length)
    wearable.data.update()
    # Importing and retargeting the source body changed the selection; the fit goes on with the wearable active
    bpy.ops.object.select_all(action="DESELECT")
    wearable.select_set(True)
    bpy.context.view_layer.objects.active = wearable
    count = max(len(wearable.data.vertices), 1)
    source.free()
    base.free()
    return {"mean_offset_cm": round(100 * moved / count, 2), "max_offset_cm": round(100 * largest, 2)}
