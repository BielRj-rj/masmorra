"""Turns a rigged FBX that ships without textures into the .glb the Model Studio imports: one material in the given
colour, with the sculpted creases darkened in vertex colours so the relief reads.

blender -b --python fbx_to_glb.py -- in.fbx out.glb RRGGBB metallic roughness
"""

import sys

import bpy

CREASE_SHADE = 0.12  # vertex colour at the deepest crease (1 = the material's own colour)


def srgb_to_linear(channel: float) -> float:
    return channel / 12.92 if channel <= 0.04045 else ((channel + 0.055) / 1.055) ** 2.4


def build_material(color: str, metallic: float, roughness: float):
    material = bpy.data.materials.new("Body")
    material.use_nodes = True
    surface = material.node_tree.nodes["Principled BSDF"]
    surface.inputs["Base Color"].default_value = [*(srgb_to_linear(int(color[i:i + 2], 16) / 255) for i in (0, 2, 4)), 1.0]
    surface.inputs["Metallic"].default_value = metallic
    surface.inputs["Roughness"].default_value = roughness
    return material


def shade_creases(mesh) -> None:
    for layer in list(mesh.data.color_attributes):
        mesh.data.color_attributes.remove(layer)
    mesh.data.color_attributes.new("Creases", "BYTE_COLOR", "CORNER")
    bpy.context.view_layer.objects.active = mesh
    bpy.ops.object.mode_set(mode="VERTEX_PAINT")
    for item in mesh.data.color_attributes["Creases"].data:
        item.color = (1.0, 1.0, 1.0, 1.0)
    bpy.ops.paint.vertex_color_dirt(blur_strength=0.6, blur_iterations=2, clean_angle=2.0, dirt_angle=0.6, dirt_only=False)
    for item in mesh.data.color_attributes["Creases"].data:
        shade = CREASE_SHADE + (1.0 - CREASE_SHADE) * min(1.0, item.color[0] * 1.6)
        item.color = (shade, shade, shade, 1.0)
    bpy.ops.object.mode_set(mode="OBJECT")


def main() -> None:
    source, target, color, metallic, roughness = sys.argv[sys.argv.index("--") + 1:]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=source, use_anim=False)
    material = build_material(color, float(metallic), float(roughness))
    for mesh in [obj for obj in bpy.data.objects if obj.type == "MESH"]:
        if mesh.data.shape_keys:
            mesh.shape_key_clear()
        mesh.data.materials.clear()
        mesh.data.materials.append(material)
        shade_creases(mesh)
    bpy.ops.export_scene.gltf(
        filepath=target, export_format="GLB", export_animations=False, export_vertex_color="ACTIVE", export_all_influences=True
    )


main()
