"""Renders a crisp 512x512 transparent 3/4 portrait card (card.png) for any Model Studio .glb asset.

Usage:
    blender -b --factory-startup --python-exit-code 1 --python render_card.py -- \
        --input model.glb --output card.png [--size 512]
"""
import math
import sys

import bpy
from mathutils import Vector


def parse_options() -> dict:
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    options = {"size": "512"}
    for key, value in zip(args[::2], args[1::2]):
        options[key.lstrip("-")] = value
    return options


def scene_mesh_bounds() -> tuple[Vector, Vector]:
    min_v = Vector((1e9, 1e9, 1e9))
    max_v = Vector((-1e9, -1e9, -1e9))
    found = False
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH" or not obj.data.polygons:
            continue
        found = True
        for corner in obj.bound_box:
            world_pt = obj.matrix_world @ Vector(corner)
            min_v.x = min(min_v.x, world_pt.x)
            min_v.y = min(min_v.y, world_pt.y)
            min_v.z = min(min_v.z, world_pt.z)
            max_v.x = max(max_v.x, world_pt.x)
            max_v.y = max(max_v.y, world_pt.y)
            max_v.z = max(max_v.z, world_pt.z)
    if not found:
        return Vector((-0.5, -0.5, 0.0)), Vector((0.5, 0.5, 1.8))
    return min_v, max_v


def add_light(name: str, kind: str, location: tuple, energy: float, color: tuple, size: float = 2.0):
    data = bpy.data.lights.new(name=name, type=kind)
    data.energy = energy
    data.color = color
    if kind == "AREA":
        data.size = size
    obj = bpy.data.objects.new(name, data)
    obj.location = location
    bpy.context.collection.objects.link(obj)
    return obj


def aim_at(obj, target: Vector):
    direction = target - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def render_card(options: dict):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=options["input"])

    # Remove bone shape helper meshes if any
    for obj in list(bpy.context.scene.objects):
        if obj.type == "MESH" and not obj.vertex_groups and any(o.type == "ARMATURE" for o in bpy.context.scene.objects):
            if obj.name.lower().startswith(("icosphere", "cs_", "wgt_", "bone")):
                bpy.data.objects.remove(obj, do_unlink=True)

    bpy.context.view_layer.update()
    min_v, max_v = scene_mesh_bounds()
    center = (min_v + max_v) * 0.5
    size_vec = max_v - min_v
    extent = max(size_vec.x, size_vec.y, size_vec.z, 0.3)

    scene = bpy.context.scene
    # Use Workbench/EEVEE cleanly depending on headless GPU support; CYCLES CPU works everywhere headless!
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    res = max(128, min(1024, int(options.get("size", "512"))))
    scene.render.resolution_x = res
    scene.render.resolution_y = res
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "Standard"

    # Bright neutral studio world (Style Bible bright modern-fantasy readability)
    world = bpy.data.worlds.new("StudioWorld")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.72, 0.77, 0.86, 1.0)
        bg.inputs["Strength"].default_value = 0.75
    scene.world = world

    # Camera framed in classic 3/4 hero view (glTF +Z forward maps to Blender -Y)
    cam_data = bpy.data.cameras.new("CardCam")
    cam_data.lens = 55.0
    cam_obj = bpy.data.objects.new("CardCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    dist = extent * 2.15
    azim = math.radians(24)
    elev = math.radians(14)
    cam_obj.location = Vector((
        center.x + math.sin(azim) * math.cos(elev) * dist,
        center.y - math.cos(azim) * math.cos(elev) * dist,
        center.z + math.sin(elev) * dist,
    ))
    aim_at(cam_obj, center)

    # 3-point bright studio rig
    key = add_light("Key", "AREA", (center.x + extent * 1.6, center.y - extent * 2.0, center.z + extent * 1.8), 110 * extent * extent, (1.0, 0.97, 0.92), extent * 1.2)
    aim_at(key, center)
    fill = add_light("Fill", "AREA", (center.x - extent * 1.9, center.y - extent * 1.3, center.z + extent * 0.9), 48 * extent * extent, (0.85, 0.92, 1.0), extent * 1.4)
    aim_at(fill, center)
    rim = add_light("Rim", "AREA", (center.x - extent * 0.8, center.y + extent * 2.1, center.z + extent * 1.5), 70 * extent * extent, (0.95, 0.98, 1.0), extent * 1.1)
    aim_at(rim, center)

    scene.render.filepath = options["output"]
    bpy.ops.render.render(write_still=True)
    print("MODEL STUDIO CARD:", options["output"])


if __name__ == "__main__":
    render_card(parse_options())
