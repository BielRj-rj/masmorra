"""Prepares a skinned model for the matte "planar" look without recutting it: the topology, the bones, the weights and
the normal map stay as they are. Soft contact shading (ambient occlusion) and broad, faint brush patches are painted
on the vertices.

Run: blender -b --factory-startup -P planar_sculpt.py -- <in.glb> <out.glb> [options]
  (no options)        a body: keeps the author's smooth normals, so cheeks, neck and shoulders have no creases
  --triangles COUNT   hair: recut into this many triangles, so the locks become a few clean blocks
  --crease DEGREES    clothes and hair: firm edges only where the surface folds more than this (collar, cuffs, belt)
  --inflate METRES    clothes: a hair's breadth off the skin; the game removes the skin they cover (CoveredSkin)
  --tuck METRES       clothes: inner sleeves stay this far under the outer sleeve up to its hem, so the layers never cross
  --beside GLB...     pieces worn together with this one: they shade it where they meet (collar, waist, boot tops)
  --sash LOW HIGH     separate parts lying wholly between these heights are the sash: second UV, x = 1
  --bare-hands        clothes with hands of their own (the ranger's): those are cut at the wrists, so the body's
                      hands show with their fingers instead of a flat block of the clothes' colour
"""
import argparse
import math
import sys

import bmesh
import bpy
from mathutils import noise
from mathutils.bvhtree import BVHTree

OCCLUSION = 0.3  # how dark a fully covered fold gets
OCCLUSION_REACH = 0.1  # metres: only close surfaces shade each other, so open areas stay clean
OCCLUSION_RANGE = (0.12, 0.7)  # covered share where the shade begins and where it is full
BRUSH = 0.06  # brightness variation of the broad patches
UNPAINTED = ("Eyes", "Eyebrows")
SKIN_MESHES = "Slot_"  # the base body's parts  # shade from the eyelids would dull them
TUCK_FADE = 0.02  # metres inside the hem over which the inner sleeve is let free
CONTACT = 0.3  # darkest shade of skin touching the clothes
CONTACT_REACH = 0.025  # metres from the clothes where that shade ends
WELD_METRES = 0.0002  # joins the vertices the file format repeats along texture seams
WRIST_OVERLAP = 0.012  # metres past the wrist the cut clothes still reach, over the body's hand


def read_options():
    parser = argparse.ArgumentParser(prog="planar_sculpt.py")
    parser.add_argument("source")
    parser.add_argument("target")
    parser.add_argument("--triangles", type=int)
    parser.add_argument("--crease", type=float)
    parser.add_argument("--inflate", type=float, default=0.0)
    parser.add_argument("--tuck", type=float, default=0.0)
    parser.add_argument("--beside", nargs="+", default=[])
    parser.add_argument("--sash", type=float, nargs=2, metavar=("LOW", "HIGH"))
    parser.add_argument("--bare-hands", action="store_true")
    return parser.parse_args(sys.argv[sys.argv.index("--") + 1:])


def import_objects(path):
    """Every object of the file but the helper spheres its bones are drawn with."""
    known = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    for helper in [o for o in bpy.data.objects if o not in known and o.name.startswith("Icosphere")]:
        bpy.data.objects.remove(helper)
    return [o for o in bpy.data.objects if o not in known]


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()


def select_only(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def firm_real_edges(obj, crease_degrees):
    """Smooth everywhere except where the surface really folds."""
    select_only(obj)
    if obj.data.has_custom_normals:
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    weld = obj.modifiers.new("weld", "WELD")
    weld.merge_threshold = WELD_METRES
    bpy.ops.object.modifier_move_to_index(modifier=weld.name, index=0)
    bpy.ops.object.modifier_apply(modifier=weld.name)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(crease_degrees))


def recut(obj, triangles):
    select_only(obj)
    cut = obj.modifiers.new("cut", "DECIMATE")
    cut.ratio = min(1.0, triangles / max(1, sum(len(p.vertices) - 2 for p in obj.data.polygons)))
    bpy.ops.object.modifier_apply(modifier=cut.name)


def push_out(obj, metres):
    offsets = [vertex.normal * metres for vertex in obj.data.vertices]
    for vertex, offset in zip(obj.data.vertices, offsets):
        vertex.co += offset


def separate_parts(obj):
    """The vertex indices of each part of the mesh that is joined to no other."""
    graph = bmesh.new()
    graph.from_mesh(obj.data)
    parts, seen = [], set()
    for start in graph.verts:
        if start in seen:
            continue
        part, pending = {start}, [start]
        while pending:
            for edge in pending.pop().link_edges:
                for vertex in edge.verts:
                    if vertex not in part:
                        part.add(vertex)
                        pending.append(vertex)
        seen |= part
        parts.append([vertex.index for vertex in part])
    graph.free()
    return parts


def sash_vertices(obj, low, high):
    """The vertices of every separate part that lies wholly between the two heights."""
    found = set()
    for part in separate_parts(obj):
        heights = [(obj.matrix_world @ obj.data.vertices[index].co).z for index in part]
        if low <= min(heights) and max(heights) <= high:
            found |= set(part)
    return found


def tuck_sleeves(obj, clearance):
    """Keeps each inner sleeve (a separate part reaching past the garment's own sleeve, along X at rest) this far
    under the outer sleeve wherever the outer one covers it, fading out at the hem, so the two never cross."""
    parts = sorted(separate_parts(obj), key=len, reverse=True)
    vertices = obj.data.vertices
    outer = set(parts[0])
    hem = max(abs(vertices[index].co.x) for index in outer)
    faces = [list(p.vertices) for p in obj.data.polygons if all(index in outer for index in p.vertices)]
    cover = BVHTree.FromPolygons([v.co.copy() for v in vertices], faces)
    for sleeve in parts[1:]:
        if max(abs(vertices[index].co.x) for index in sleeve) <= hem:
            continue
        for index in sleeve:
            point = vertices[index].co
            weight = min(1.0, max(0.0, (hem - abs(point.x)) / TUCK_FADE))
            nearest, normal, _, _ = cover.find_nearest(point)
            if weight == 0.0 or nearest is None:
                continue
            depth = (point - nearest).dot(normal)
            if depth > -clearance:
                vertices[index].co = point - normal * (depth + clearance) * weight


def contact_shade(obj, neighbours):
    """How much each vertex is darkened by the cloth right next to it: a soft band of shade along every edge of
    the clothes (under a collar, at the wrists, at boot tops). Only meaningful for a body always worn with them."""
    if not neighbours:
        return {}
    points, faces = [], []
    for other in neighbours:
        start = len(points)
        points += [other.matrix_world @ v.co for v in other.data.vertices]
        faces += [[start + index for index in p.vertices] for p in other.data.polygons]
    cloth = BVHTree.FromPolygons(points, faces)
    shade = {}
    for vertex in obj.data.vertices:
        nearest = cloth.find_nearest(obj.matrix_world @ vertex.co, CONTACT_REACH)[0]
        if nearest is not None:
            closeness = 1.0 - (obj.matrix_world @ vertex.co - nearest).length / CONTACT_REACH
            shade[vertex.index] = CONTACT * closeness * closeness
    return shade


def mark_sash(obj, sash):
    """A second UV set whose x only says what is sash: 1 there, 0 elsewhere (the first one stays the texture's)."""
    painted, *unused = [layer.name for layer in obj.data.uv_layers]
    for name in unused:
        obj.data.uv_layers.remove(obj.data.uv_layers[name])
    obj.data.uv_layers.new(name="Sash", do_init=False)
    marks = obj.data.uv_layers["Sash"]
    for loop in obj.data.loops:
        marks.data[loop.index].uv = (1.0, 0.0) if loop.vertex_index in sash else (0.0, 1.0)
    obj.data.uv_layers.active = obj.data.uv_layers[painted]
    obj.data.uv_layers[painted].active_render = True


def paint(obj, contact):
    """Vertex colour: occlusion and brush patches."""
    for name in [old.name for old in obj.data.color_attributes]:  # by name: removing one moves the others in memory
        obj.data.color_attributes.remove(obj.data.color_attributes[name])
    layer = obj.data.color_attributes.new("Color", "FLOAT_COLOR", "CORNER")
    obj.data.color_attributes.active_color = layer
    obj.data.color_attributes.default_color_name = layer.name  # the one the exporter writes
    select_only(obj)
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    for loop in obj.data.loops:
        shade = 1.0
        if obj.name not in UNPAINTED:
            low, high = OCCLUSION_RANGE
            covered = min(1.0, max(0.0, (1.0 - layer.data[loop.index].color[0] - low) / (high - low)))
            shade -= OCCLUSION * covered * covered * (3.0 - 2.0 * covered)
            shade *= 1.0 + BRUSH * noise.noise(obj.data.vertices[loop.vertex_index].co * 9.0)
            shade *= 1.0 - contact.get(loop.vertex_index, 0.0)
        layer.data[loop.index].color = (shade, shade, shade, 1.0)


def cut_hands(obj, armature) -> int:
    """Deletes the faces lying wholly past the wrists (the hand bones' heads, arms out in the rest T-pose).
    Returns how many were cut."""
    wrist = min(abs((armature.matrix_world @ armature.data.bones[name].head_local).x) for name in ("hand_l", "hand_r"))
    reach = wrist + WRIST_OVERLAP
    mesh = bmesh.new()
    mesh.from_mesh(obj.data)
    hands = [f for f in mesh.faces if all(abs((obj.matrix_world @ v.co).x) > reach for v in f.verts)]
    bmesh.ops.delete(mesh, geom=hands, context="FACES")
    bmesh.ops.delete(mesh, geom=[v for v in mesh.verts if not v.link_faces], context="VERTS")
    mesh.to_mesh(obj.data)
    mesh.free()
    return len(hands)


def triangle_count(meshes):
    return sum(len(p.vertices) - 2 for o in meshes for p in o.data.polygons)


options = read_options()
clear_scene()
imported = import_objects(options.source)
meshes = [o for o in imported if o.type == "MESH"]
if options.bare_hands:
    skeleton = next(o for o in imported if o.type == "ARMATURE")
    for mesh in meshes:
        print(f"PLANAR cut {cut_hands(mesh, skeleton)} hand faces of {mesh.name}")
before = triangle_count(meshes)
for mesh in meshes:
    if options.crease is not None:
        firm_real_edges(mesh, options.crease)
    if options.triangles:
        recut(mesh, options.triangles)
        firm_real_edges(mesh, options.crease if options.crease is not None else 34.0)
    if options.tuck:
        tuck_sleeves(mesh, options.tuck)
    if options.inflate:
        push_out(mesh, options.inflate)
bpy.context.scene.render.engine = "CYCLES"
bpy.context.scene.cycles.samples = 96
bpy.context.scene.world.light_settings.distance = OCCLUSION_REACH
neighbours = [o for path in options.beside for o in import_objects(path)]
cloth_beside = [o for o in neighbours if o.type == "MESH"]
for mesh in meshes:
    if options.sash:
        mark_sash(mesh, sash_vertices(mesh, *options.sash))
    paint(mesh, contact_shade(mesh, cloth_beside) if mesh.name.startswith(SKIN_MESHES) else {})
for neighbour in neighbours:
    bpy.data.objects.remove(neighbour)
bpy.ops.export_scene.gltf(filepath=options.target, export_format="GLB", export_rest_position_armature=False, export_animations=False, export_vertex_color="ACTIVE", export_all_vertex_colors=False)
print(f"PLANAR {before} -> {triangle_count(meshes)} triangles")
