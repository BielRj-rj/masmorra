"""Replaces a pack's shared colour palette by plain materials named after their surface (Planar_<surface>_<part>, read
by PlanarMatte in the game): palette swatches bleed into their neighbours in the game's mipmaps."""
import bpy
from mathutils import Vector

MATERIAL_PREFIX = "Planar_"
ANY = "*"


def palette_of(obj):
    images = [n.image for n in obj.data.materials[0].node_tree.nodes if n.type == "TEX_IMAGE" and n.image]
    return next((i for i in images if "BaseColor" in i.name), images[0])


def swatch_colours(obj, pixels, size):
    """The palette colour each face points at, 0-255."""
    uv = obj.data.uv_layers.active.data
    colours = []
    for polygon in obj.data.polygons:
        centre = sum((uv[loop].uv for loop in polygon.loop_indices), Vector((0.0, 0.0))) / polygon.loop_total
        at = (int(centre.y % 1 * size[1]) * size[0] + int(centre.x % 1 * size[0])) * 4
        colours.append(tuple(round(value * 255) for value in pixels[at:at + 3]))
    return colours


def linear(value):
    return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4


def rgb(hex_colour):
    return tuple(int(hex_colour[i:i + 2], 16) for i in (1, 3, 5))


def part_material(part, colours):
    name = MATERIAL_PREFIX + part
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    surface = material.node_tree.nodes["Principled BSDF"]
    surface.inputs["Base Color"].default_value = (*[linear(c / 255) for c in rgb(colours[part])], 1.0)
    surface.inputs["Roughness"].default_value = 0.85
    return material


def paint(obj, rules, colours, pixels_of):
    """Gives each face the material of the swatch nearest to its colour among the piece's rules."""
    image = palette_of(obj)
    if image.name not in pixels_of:
        pixels_of[image.name] = image.pixels[:]
    swatches = {key: part for key, part in rules.items() if key != ANY}
    chosen = []
    for colour in swatch_colours(obj, pixels_of[image.name], image.size):
        if swatches:
            nearest = min(swatches, key=lambda key: sum((a - b) ** 2 for a, b in zip(rgb(key), colour)))
            chosen.append(swatches[nearest])
        else:
            chosen.append(rules[ANY])
    obj.data.materials.clear()
    order = sorted(set(chosen))
    for part in order:
        obj.data.materials.append(part_material(part, colours))
    for polygon, part in zip(obj.data.polygons, chosen):
        polygon.material_index = order.index(part)
