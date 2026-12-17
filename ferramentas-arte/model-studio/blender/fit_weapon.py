"""Puts a downloaded bow into the pose every weapon model of the game has (see client-godot WeaponModel): the point
held in the hand at the origin, +Y (Godot) from the lower to the upper limb, +Z from the string to the grip, and the
given length in metres. Packs deliver bows lying at any angle, so the axes are measured on the mesh.

blender -b --python fit_weapon.py -- --input bow.glb --output out.glb --report out.json --length 1.3 --max-texture 512
"""

import json
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix

SAMPLES = 20000
GRIP_BAND = 0.06  # share of the length, each way from the middle, that counts as the grip
SEED = 7


def parse_options() -> dict:
    argv = sys.argv[sys.argv.index("--") + 1:]
    options = {"length": "1.3", "max-texture": "512"}
    options.update({argv[i].removeprefix("--"): argv[i + 1] for i in range(0, len(argv) - 1, 2)})
    return options


def surface_samples(meshes: list) -> np.ndarray:
    """Points spread evenly over the surface: vertices alone crowd around the carved details."""
    corners = []
    for mesh in meshes:
        mesh.data.calc_loop_triangles()
        points = np.array([tuple(mesh.matrix_world @ vertex.co) for vertex in mesh.data.vertices])
        corners.append(points[np.array([tuple(triangle.vertices) for triangle in mesh.data.loop_triangles])])
    triangles = np.concatenate(corners)
    edge_a, edge_b = triangles[:, 1] - triangles[:, 0], triangles[:, 2] - triangles[:, 0]
    areas = np.linalg.norm(np.cross(edge_a, edge_b), axis=1)
    random = np.random.default_rng(SEED)
    chosen = random.choice(len(triangles), SAMPLES, p=areas / areas.sum())
    u, v = random.random((2, SAMPLES))
    flip = u + v > 1
    u[flip], v[flip] = 1 - u[flip], 1 - v[flip]
    return triangles[chosen, 0] + edge_a[chosen] * u[:, None] + edge_b[chosen] * v[:, None]


def split_grip_and_string(depths: np.ndarray) -> tuple:
    """The depths across the middle of the bow fall in two clusters with a gap between them: the thick one is the
    grip, the thin one the string. Returns (grip depths, string depths)."""
    ordered = np.sort(depths)
    gap = int(np.argmax(np.diff(ordered)))
    low, high = ordered[:gap + 1], ordered[gap + 1:]
    return (low, high) if np.ptp(low) > np.ptp(high) else (high, low)


def measure_frame(points: np.ndarray) -> tuple:
    """(origin at the grip, axis along the limbs, axis string -> grip, length) in Blender world space."""
    centre = points.mean(0)
    _, _, axes = np.linalg.svd(points - centre, full_matrices=False)
    along, depth = axes[0], axes[1]
    if along[2] < 0:
        along = -along  # keep the limb the author drew on top on top
    heights = (points - centre) @ along
    middle, length = (heights.max() + heights.min()) / 2, np.ptp(heights)
    band = points[np.abs(heights - middle) < GRIP_BAND * length]
    grip, string = split_grip_and_string((band - centre) @ depth)
    if grip.mean() < string.mean():
        depth, grip = -depth, -grip
    side = np.cross(along, depth)
    side_offset = np.median((band - centre) @ side)
    origin = centre + along * middle + depth * (grip.min() + grip.max()) / 2 + side * side_offset
    return origin, along, depth, length


def shrink_textures(max_size: int) -> None:
    for image in bpy.data.images:
        if max(image.size) > max_size:
            factor = max_size / max(image.size)
            image.scale(max(1, int(image.size[0] * factor)), max(1, int(image.size[1] * factor)))


def main() -> None:
    options = parse_options()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=options["input"])
    meshes = [obj for obj in bpy.data.objects if obj.type == "MESH"]
    origin, along, depth, length = measure_frame(surface_samples(meshes))
    side = np.cross(along, depth)
    # Godot X, Y, Z = Blender X, Z, -Y
    to_frame = Matrix([[*side, 0], [*(-depth), 0], [*along, 0], [0, 0, 0, 1]])
    scale = float(options["length"]) / length
    fit = Matrix.Scale(scale, 4) @ to_frame @ Matrix.Translation(-origin)
    worlds = {mesh: mesh.matrix_world.copy() for mesh in meshes}
    for mesh in meshes:
        mesh.parent = None
        mesh.matrix_world = Matrix.Identity(4)
        mesh.data.transform(fit @ worlds[mesh])
    for obj in [obj for obj in bpy.data.objects if obj.type != "MESH"]:
        bpy.data.objects.remove(obj)
    meshes[0].name = os.path.splitext(os.path.basename(options["output"]))[0]
    shrink_textures(int(options["max-texture"]))
    bpy.ops.export_scene.gltf(filepath=options["output"], export_format="GLB", export_animations=False, export_image_format="JPEG", export_jpeg_quality=88)
    triangles = sum(len(mesh.data.loop_triangles) for mesh in meshes)
    with open(options["report"], "w", encoding="utf-8") as report:
        json.dump({"length": float(options["length"]), "triangles": triangles, "scale": round(scale, 4)}, report)


main()
