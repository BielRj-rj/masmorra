"""Builds the martial temple courtyard (clean planar shapes, colour painted on the vertices, no textures).

Run: blender -b --factory-startup -P build_temple.py -- <output_folder>
Writes temple.glb (scenery, solid pieces end in "-col") and sash.glb (the hero's waist sash, pelvis at the origin).
Coordinates below are Godot's: x right, y up, z toward the camera, in world units (a hero is about 2.3 tall).
"""
import math
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector, noise

OUTPUT = sys.argv[sys.argv.index("--") + 1]
STONE = (0.46, 0.46, 0.44)
ROCK = (0.47, 0.45, 0.43)
DARK_STONE = (0.30, 0.31, 0.31)
WOOD = (0.26, 0.17, 0.12)
ROOF = (0.22, 0.25, 0.27)
PINE = (0.13, 0.19, 0.16)
BARK = (0.16, 0.13, 0.11)
ORANGE = (0.78, 0.36, 0.12)
RED = (0.55, 0.035, 0.03)
rng = random.Random(1712)


def to_blender(point):
    x, y, z = point
    return Vector((x, -z, y))


def to_linear(color):
    return [c ** 2.2 for c in color]


def tone(color, variation):
    """The same hue, a little lighter or darker."""
    value = 1.0 + rng.uniform(-variation, variation)
    return [c * value for c in color]


def finish(name, mesh_data, color, bevel=0.0, smooth=False, facet_variation=0.10, ground_shade=0.35, material=None):
    """Turns a bmesh into an object whose vertex colours carry the paint: lighter upward planes, darker feet."""
    if bevel > 0.0:
        bmesh.ops.bevel(mesh_data, geom=[e for e in mesh_data.edges if e.is_manifold and e.calc_face_angle(0) > 0.35],
                        offset=bevel, segments=1, affect="EDGES", clamp_overlap=True)
    bmesh.ops.recalc_face_normals(mesh_data, faces=mesh_data.faces)
    layer = mesh_data.loops.layers.float_color.new("Color")
    heights = [v.co.z for v in mesh_data.verts]
    low, high = min(heights), max(heights)
    base = to_linear(color)
    for face in mesh_data.faces:
        face.smooth = smooth
        facet = 1.0 + rng.uniform(-facet_variation, facet_variation) + 0.12 * max(0.0, face.normal.z)
        for loop in face.loops:
            rise = (loop.vert.co.z - low) / max(high - low, 0.001)
            stroke = 1.0 + 0.10 * noise.noise(loop.vert.co * 1.7)
            shade = (1.0 - ground_shade * (1.0 - min(1.0, rise * 1.6))) * facet * stroke
            loop[layer] = [min(1.0, c * shade) for c in base] + [1.0]
    data = bpy.data.meshes.new(name)
    mesh_data.to_mesh(data)
    mesh_data.free()
    data.materials.append(material or PAINT)
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    return obj


def box_bmesh(center, size, yaw=0.0, tilt=(0.0, 0.0), taper=1.0):
    mesh_data = bmesh.new()
    bmesh.ops.create_cube(mesh_data, size=1.0)
    for vert in mesh_data.verts:
        narrowing = taper if vert.co.z > 0 else 1.0
        vert.co = Vector((vert.co.x * size[0] * narrowing, vert.co.y * size[2] * narrowing, vert.co.z * size[1]))
    turn = Matrix.Translation(to_blender(center)) @ Matrix.Rotation(yaw, 4, "Z") @ Matrix.Rotation(tilt[0], 4, "X") @ Matrix.Rotation(tilt[1], 4, "Y")
    bmesh.ops.transform(mesh_data, matrix=turn, verts=mesh_data.verts)
    return mesh_data


def box(name, center, size, color, bevel=0.05, **shape):
    paint = {key: shape.pop(key) for key in ("facet_variation", "ground_shade") if key in shape}
    return finish(name, box_bmesh(center, size, **shape), color, bevel, **paint)


def boulder(name, center, size, color=ROCK, points=26, bevel=0.06, squash=0.35):
    """A chiselled rock: the convex hull of random points on an ellipsoid, with worn edges."""
    mesh_data = bmesh.new()
    for _ in range(points):
        direction = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()
        reach = rng.uniform(0.82, 1.0)
        spot = Vector((direction.x * size[0], direction.y * size[2], max(direction.z, -squash) * size[1])) * reach
        mesh_data.verts.new(spot + to_blender(center))
    hull = bmesh.ops.convex_hull(mesh_data, input=mesh_data.verts)
    bmesh.ops.delete(mesh_data, geom=[v for v in hull["geom_interior"] if isinstance(v, bmesh.types.BMVert)], context="VERTS")
    bmesh.ops.dissolve_limit(mesh_data, angle_limit=0.28, verts=mesh_data.verts, edges=mesh_data.edges)
    return finish(name, mesh_data, color, bevel, facet_variation=0.09, ground_shade=0.3)


def lathe(name, center, profile, sides, color, yaw=0.0, upturn=0.0, smooth=False, bevel=0.0):
    """Rings of `profile` (radius, height) around an axis; `upturn` lifts the corners of the outer rings (eaves)."""
    mesh_data = bmesh.new()
    per_side = 6 if upturn else 1
    outer = max(radius for radius, _ in profile)
    rings = []
    for radius, height in profile:
        ring = []
        for step in range(sides * per_side):
            position = step / per_side
            corner, along = int(position), position - int(position)
            a, b = (yaw + (corner + k) * math.tau / sides for k in (0, 1))
            flat = Vector((math.cos(a), math.sin(a))).lerp(Vector((math.cos(b), math.sin(b))), along) * radius
            lift = upturn * (abs(along - 0.5) * 2.0) ** 3 * (radius / outer) ** 2
            ring.append(mesh_data.verts.new(to_blender(center) + Vector((flat.x, flat.y, height + lift))))
        rings.append(ring)
    for below, above in zip(rings, rings[1:]):
        for i in range(len(below)):
            mesh_data.faces.new((below[i], below[(i + 1) % len(below)], above[(i + 1) % len(above)], above[i]))
    mesh_data.faces.new(reversed(rings[0]))
    mesh_data.faces.new(rings[-1])
    return finish(name, mesh_data, color, bevel, smooth=smooth, facet_variation=0.04, ground_shade=0.25)


def tube(name, path, radii, color, sides=7):
    mesh_data = bmesh.new()
    rings = []
    for index, point in enumerate(path):
        ahead = Vector(path[min(index + 1, len(path) - 1)]) - Vector(path[max(index - 1, 0)])
        frame = to_blender(ahead).normalized().to_track_quat("Z", "Y")
        rings.append([mesh_data.verts.new(to_blender(point) + frame @ Vector((math.cos(k * math.tau / sides), math.sin(k * math.tau / sides), 0)) * radii[index]) for k in range(sides)])
    for below, above in zip(rings, rings[1:]):
        for k in range(sides):
            mesh_data.faces.new((below[k], below[(k + 1) % sides], above[(k + 1) % sides], above[k]))
    mesh_data.faces.new(reversed(rings[0]))
    mesh_data.faces.new(rings[-1])
    return finish(name, mesh_data, color, facet_variation=0.08)


# --- Pieces -------------------------------------------------------------------------------------------------------

def paving(half_width, near, far):
    """Big worn slabs in uneven rows; a few sank or lost a corner."""
    z = near
    row = 0
    while z > far:
        depth = rng.uniform(2.0, 3.0)
        x = -half_width + rng.uniform(-1.2, 0.0)
        while x < half_width:
            width = rng.uniform(2.2, 4.2)
            if abs(x + width / 2) < half_width + 0.6 or rng.random() < 0.4:
                box(f"slab_{row}_{x:.1f}", (x + width / 2, -0.17 + rng.uniform(-0.025, 0.02), z - depth / 2), (width - 0.05, 0.4, depth - 0.05),
                    tone(STONE, 0.07), 0.035, yaw=rng.uniform(-0.012, 0.012),
                    tilt=(rng.uniform(-0.008, 0.008), rng.uniform(-0.008, 0.008)), ground_shade=0.0)
            x += width
        z -= depth
        row += 1


def stairs(z, width, steps):
    for step in range(steps):
        left = -width / 2
        while left < width / 2 - 0.1:
            length = min(rng.uniform(1.8, 3.4), width / 2 - left)
            box(f"step_{step}_{left:.1f}", (left + length / 2, step * 0.26 + 0.05, z - step * 0.62), (length - 0.03, 0.44, 0.95),
                tone(STONE, 0.05), 0.035, ground_shade=0.1)
            left += length


def post(x, z, y=0.0, wrapped=False):
    box(f"post_{x}_{z}-col", (x, y + 0.75, z), (0.5, 1.5, 0.5), DARK_STONE, 0.05, taper=0.94)
    box(f"cap_{x}_{z}", (x, y + 1.62, z), (0.62, 0.26, 0.62), STONE, 0.07, taper=0.8)
    if wrapped:
        for band in range(3):
            box(f"wrap_{x}_{z}_{band}", (x, y + 0.75 + band * 0.2, z), (0.57, 0.17, 0.57), ORANGE, 0.02, yaw=rng.uniform(-0.05, 0.05), tilt=(rng.uniform(-0.09, 0.09), 0))


def railing(x, z_from, z_to):
    posts = 4
    for index in range(posts):
        post(x, z_from + (z_to - z_from) * index / (posts - 1), wrapped=index in (0, 2))
    length = abs(z_to - z_from)
    middle = (z_from + z_to) / 2
    box(f"rail_{x}-col", (x, 1.08, middle), (0.26, 0.24, length), STONE, 0.05)
    box(f"rail_low_{x}", (x, 0.45, middle), (0.2, 0.5, length), STONE, 0.04)


def pavilion(center):
    x, y, z = center
    lathe("terrace-col", (x, y - 1.0, z), [(6.3, 0.0), (6.3, 0.8), (6.0, 1.0)], 6, STONE, yaw=math.pi / 6)
    for index in range(6):
        angle = index * math.tau / 6 + math.pi / 6
        px, pz = x + math.cos(angle) * 4.5, z + math.sin(angle) * 4.5
        lathe(f"column_{index}-col", (px, y, pz), [(0.36, 0.0), (0.3, 0.25), (0.24, 0.4), (0.22, 4.6)], 8, (0.36, 0.13, 0.08), smooth=False)
        next_angle = angle + math.tau / 6
        nx, nz = x + math.cos(next_angle) * 4.5, z + math.sin(next_angle) * 4.5
        yaw = -math.atan2(nz - pz, nx - px)
        for height, thick in ((4.4, 0.34), (3.75, 0.14)):
            box(f"beam_{index}_{height}", ((px + nx) / 2, y + height, (pz + nz) / 2), (4.5, thick, 0.2), WOOD, 0.03, yaw=yaw)
        for slot in range(1, 8):
            share = slot / 8
            box(f"lattice_{index}_{slot}", (px + (nx - px) * share, y + 4.05, pz + (nz - pz) * share), (0.09, 0.6, 0.09), WOOD, 0.0, yaw=yaw)
        lx, lz = x + math.cos(angle) * 5.9, z + math.sin(angle) * 5.9
        lathe(f"lantern_{index}", (lx, y + 3.5, lz), [(0.12, 0.0), (0.34, 0.14), (0.42, 0.4), (0.34, 0.66), (0.12, 0.8)], 10, ORANGE, smooth=True)
        tube(f"lantern_cord_{index}", [(lx, y + 4.3, lz), (lx, y + 5.1, lz)], [0.02, 0.02], WOOD, 4)
    eaves = [(6.6, 0.0), (6.7, 0.14), (5.3, 0.55), (4.2, 1.1), (3.4, 1.75), (3.0, 2.3)]
    crown = [(4.4, 0.0), (4.5, 0.12), (3.2, 0.6), (2.0, 1.4), (1.1, 2.5), (0.45, 3.7), (0.25, 4.1)]
    for name, height, profile, lift in (("roof_low", 4.75, eaves, 0.95), ("roof_high", 7.7, crown, 0.8)):
        lathe(name, (x, y + height, z), profile, 6, ROOF, yaw=math.pi / 6, upturn=lift)
        for corner in range(6):
            angle = corner * math.tau / 6 + math.pi / 6
            path = [(x + math.cos(angle) * radius, y + height + rise + lift * (radius / profile[1][0]) ** 2 + 0.06, z + math.sin(angle) * radius) for radius, rise in profile[1:]]
            tube(f"{name}_ridge_{corner}", path, [0.13] * len(path), DARK_STONE, 6)
        for tile in range(54):
            angle = tile * math.tau / 54
            into = ((angle - math.pi / 6) % (math.tau / 6)) / (math.tau / 6)
            flatten = math.cos(math.pi / 6) / math.cos((into - 0.5) * math.tau / 6)
            path = [(x + math.cos(angle) * radius * flatten, y + height + rise + lift * (abs(into - 0.5) * 2) ** 3 * (radius / profile[1][0]) ** 2 + 0.02, z + math.sin(angle) * radius * flatten) for radius, rise in profile[1:-1]]
            tube(f"{name}_tiles_{tile}", path, [0.07] * len(path), ROOF, 5)
    lathe("drum", (x, y + 6.6, z), [(3.1, 0.0), (3.1, 1.3)], 6, WOOD, yaw=math.pi / 6)
    lathe("finial", (x, y + 11.7, z), [(0.34, 0.0), (0.2, 0.3), (0.3, 0.6), (0.12, 0.9), (0.14, 1.6)], 8, ROOF)


def pine(base, height, lean):
    """A windswept pine: bent trunk and flat faceted clouds of needles."""
    x, y, z = base
    path, radii = [], []
    for step in range(7):
        t = step / 6
        path.append((x + lean * t * t + math.sin(t * 5) * 0.25, y + height * t, z + math.cos(t * 4) * 0.2))
        radii.append(0.34 * (1 - t * 0.7))
    tube(f"trunk_{x}_{z}-col", path, radii, BARK)
    for cloud in range(6):
        t = 0.5 + cloud * 0.1
        joint = Vector(path[min(6, int(t * 6))])
        reach = rng.uniform(0.5, 2.2) * (1 if cloud % 2 else -1)
        at = (joint.x + reach, y + height * t + rng.uniform(0.0, 0.4), joint.z + rng.uniform(-1.0, 1.0))
        tube(f"branch_{x}_{z}_{cloud}", [tuple(joint), at], [0.1, 0.04], BARK, 5)
        boulder(f"needles_{x}_{z}_{cloud}", at, (rng.uniform(1.3, 2.1), 0.75, rng.uniform(1.1, 1.7)), tone(PINE, 0.15), 46, 0.0, 0.3)


def cliffs():
    for index in range(34):
        angle = math.pi * (0.93 + 1.14 * index / 33)
        reach = rng.uniform(21, 30)
        x, z = math.cos(angle) * reach, math.sin(angle) * reach
        if abs(x) < 7 and z < -20:
            z -= 8
        height = rng.uniform(4, 11) * (0.55 + 0.45 * max(0.0, -z / 28))
        boulder(f"cliff_{index}-col", (x, height * 0.2, z), (rng.uniform(3.5, 6.0), height, rng.uniform(3.0, 5.0)), points=30, bevel=0.16)


def courtyard_rocks():
    spots = [(-12.5, -3, 2.6), (-11, -7.5, 3.2), (-14, 3, 2.2), (12.5, -2, 2.8), (11.2, -7, 3.3), (14.5, 4, 2.4), (-9, -12, 2.6), (9.2, -12, 2.5), (-13.5, 9, 1.7), (14, 10, 1.8)]
    for index, (x, z, size) in enumerate(spots):
        boulder(f"rock_{index}-col", (x, size * 0.15, z), (size, size * rng.uniform(0.75, 1.15), size * 0.85), bevel=0.08)
        for extra in range(2):
            small = size * rng.uniform(0.3, 0.5)
            boulder(f"rock_{index}_{extra}", (x + rng.uniform(-1, 1) * size, 0.05, z + rng.uniform(0.5, 1.0) * size), (small, small * 0.8, small), bevel=0.04)
    for index in range(46):
        size = rng.uniform(0.05, 0.17)
        side = rng.choice((-1, 1))
        boulder(f"rubble_{index}", (side * rng.uniform(3.5, 9.5), 0.04, rng.uniform(-9, 10)), (size * 1.4, size, size), STONE, 12, 0.0)


def sash():
    """Cloth wound around the waist with two tails hanging at the left hip (metres of the model, pelvis at the origin)."""
    mesh_data = bmesh.new()
    sides, levels = 28, [(-0.055, 1.0), (-0.02, 1.07), (0.02, 1.04), (0.06, 1.0)]
    rings = []
    for height, swell in levels:
        ring = []
        for k in range(sides):
            angle = k * math.tau / sides
            fold = 1.0 + 0.02 * math.sin(angle * 3 + height * 60)
            ring.append(mesh_data.verts.new((math.cos(angle) * 0.185 * swell * fold, math.sin(angle) * 0.142 * swell * fold, height + 0.012 * math.sin(angle * 2))))
        rings.append(ring)
    for below, above in zip(rings, rings[1:]):
        for k in range(sides):
            mesh_data.faces.new((below[k], below[(k + 1) % sides], above[(k + 1) % sides], above[k]))
    for tail, (x, length, width) in enumerate(((0.135, 0.5, 0.085), (0.175, 0.38, 0.07))):
        previous = None
        for step in range(7):
            t = step / 6
            y = -0.105 - 0.035 * t - 0.018 * math.sin(t * 5 + tail)
            pair = [mesh_data.verts.new((x + side * width * 0.5 * (0.75 + 0.35 * t) + 0.02 * t, y + 0.012 * side, -0.02 - length * t)) for side in (-1, 1)]
            if previous:
                mesh_data.faces.new((previous[0], previous[1], pair[1], pair[0]))
            previous = pair
    return finish("sash", mesh_data, RED, smooth=True, facet_variation=0.03, ground_shade=0.2)


def export(name):
    bpy.ops.export_scene.gltf(filepath=f"{OUTPUT}/{name}.glb", export_format="GLB", export_yup=True, export_vertex_color="ACTIVE", export_all_vertex_colors=False)


def clear():
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj)


def join_static():
    """One mesh for everything that needs no collision, one per solid piece."""
    loose = [o for o in bpy.data.objects if not o.name.endswith("-col")]
    bpy.ops.object.select_all(action="DESELECT")
    for obj in loose:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = loose[0]
    bpy.ops.object.join()
    loose[0].name = "scenery"


clear()
PAINT = bpy.data.materials.new("painted_planes")
PAINT.use_nodes = True
colors = PAINT.node_tree.nodes.new("ShaderNodeVertexColor")
colors.layer_name = "Color"
surface = PAINT.node_tree.nodes["Principled BSDF"]
PAINT.node_tree.links.new(colors.outputs["Color"], surface.inputs["Base Color"])
surface.inputs["Roughness"].default_value = 0.9

paving(9.5, 13.0, -10.0)
stairs(-10.2, 7.0, 8)
railing(-8.6, 8.0, -8.0)
railing(8.6, 8.0, -8.0)
post(-4.3, -10.2, wrapped=True)
post(4.3, -10.2, wrapped=True)
pavilion((0.0, 2.0, -20.5))
box("landing-col", (0, 0.9, -15.6), (8.5, 2.1, 2.6), STONE, 0.05)
courtyard_rocks()
cliffs()
pine((-10.5, 0.3, -10.0), 7.5, 2.6)
pine((11.5, 0.3, -11.0), 8.5, -3.0)
pine((-16.5, 0.5, -1.0), 6.5, 2.0)
pine((17.0, 0.5, 1.0), 7.0, -2.0)
join_static()
export("temple")
clear()
sash()
export("sash")
