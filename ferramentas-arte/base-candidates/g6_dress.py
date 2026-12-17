"""Dresses one System G6 "Modular RPG Characters" body (CC0, OpenGameArt) and exports it as .glb for the Model Studio.

    blender -b human_male.blend -P g6_dress.py -- --output g6.glb --pieces head_default,hair_2,medium_armor,medium_boots,medium_gloves

The .blend (Blender 2.79) keeps every piece in one file, most of them unbound and without their texture: the chosen
pieces are bound to the armature with an Armature modifier (they already carry its vertex groups) and get the
matching textures/tex_<character>_<piece>.png ("_default" pieces use "_1"). Every other piece is deleted.
"""

import os
import sys

import bpy


def options() -> dict:
    args = sys.argv[sys.argv.index("--") + 1:]
    return {args[i].lstrip("-"): args[i + 1] for i in range(0, len(args) - 1, 2)}


def texture_for(character: str, piece: str, folder: str) -> str | None:
    for name in (piece, piece.replace("_default", "_1"), piece.rsplit("_", 1)[0] + "_1"):
        path = os.path.join(folder, f"tex_{character}_{name}.png")
        if os.path.exists(path):
            return path
    return None


def textured_material(name: str, image_path: str):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.85
    image = nodes.new("ShaderNodeTexImage")
    image.image = bpy.data.images.load(image_path)
    image.interpolation = "Closest"  # PS1-era textures: keep the texels sharp
    material.node_tree.links.new(image.outputs["Color"], shader.inputs["Base Color"])
    return material


def main() -> None:
    opts = options()
    armature = next(obj for obj in bpy.data.objects if obj.type == "ARMATURE")
    character = armature.name
    folder = os.path.join(os.path.dirname(bpy.data.filepath), "textures")
    wanted = [f"{character}_{piece}" for piece in opts["pieces"].split(",")]
    for obj in list(bpy.data.objects):
        if obj.type == "MESH" and obj.name not in wanted or obj.type in {"LIGHT", "CAMERA"}:
            bpy.data.objects.remove(obj, do_unlink=True)
    armature.animation_data_clear()
    for bone in armature.pose.bones:
        bone.matrix_basis.identity()
    for obj in (bpy.data.objects[name] for name in wanted):
        if not any(modifier.type == "ARMATURE" for modifier in obj.modifiers):
            world = obj.matrix_world.copy()
            obj.parent = armature
            obj.matrix_world = world
            obj.modifiers.new("Armature", "ARMATURE").object = armature
        texture = texture_for(character, obj.name.removeprefix(character + "_"), folder)
        if texture:
            obj.data.materials.clear()
            obj.data.materials.append(textured_material(obj.name, texture))
        print("G6 PIECE:", obj.name, os.path.basename(texture) if texture else "no texture")
    bpy.ops.export_scene.gltf(filepath=opts["output"], export_format="GLB", export_yup=True, export_animations=False)


main()
