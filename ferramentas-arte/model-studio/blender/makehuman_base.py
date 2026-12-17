"""Builds a bald MakeHuman base body with MPFB 2 (CC0 assets) on its "game_engine" rig and exports it as .glb.

    blender -b -P makehuman_base.py -- --gender m --output body.glb [--skin young_caucasian_male] [--eyebrows eyebrow002]

The rig already uses the Unreal mannequin bone names (pelvis, spine_01, upperarm_l, ...), so the Model Studio import
(autorig=1) moves it onto the UAL skeleton keeping MPFB's own weights (original_rig.py, "mpfb" profile).
Needs the MPFB extension (bl_ext.user_default.mpfb) and its system assets pack installed in Blender.
"""

import os
import sys

import addon_utils
import bmesh
import bpy

MPFB_MODULE = "bl_ext.user_default.mpfb"
addon_utils.enable(MPFB_MODULE, default_set=True)  # a background Blender does not register user extensions by itself
from bl_ext.user_default.mpfb.services.humanservice import HumanService  # noqa: E402
from bl_ext.user_default.mpfb.services.locationservice import LocationService  # noqa: E402

GENDER_MACROS = {
    "m": {"gender": 1.0, "age": 0.5, "muscle": 0.62, "weight": 0.5, "proportions": 0.7, "height": 0.6, "cupsize": 0.5, "firmness": 0.5},
    "f": {"gender": 0.0, "age": 0.5, "muscle": 0.5, "weight": 0.45, "proportions": 0.7, "height": 0.45, "cupsize": 0.5, "firmness": 0.6},
}
DEFAULT_SKINS = {"m": "young_caucasian_male", "f": "young_caucasian_female"}
DEFAULT_EYEBROWS = {"m": "eyebrow002", "f": "eyebrow001"}
RIG = "game_engine"


def options() -> dict:
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    return {args[i].lstrip("-"): args[i + 1] for i in range(0, len(args) - 1, 2)}


def asset(*parts: str) -> str:
    """A file of the installed MPFB assets (user data first, then the system data)."""
    for root in (LocationService.get_user_data(), LocationService.get_mpfb_data()):
        path = os.path.join(root, *parts)
        if os.path.exists(path):
            return path
    raise FileNotFoundError(os.path.join(*parts))


def bake_and_remove_helpers(basemesh) -> None:
    """Bakes the body shape (MPFB keeps it as shape keys) and deletes the helper geometry MPFB only masks: the joint
    cubes, tights and skirt helpers would otherwise ship with the body."""
    bpy.context.view_layer.objects.active = basemesh
    basemesh.select_set(True)
    if basemesh.data.shape_keys:
        bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
    body_group = basemesh.vertex_groups["body"].index
    mesh = bmesh.new()
    mesh.from_mesh(basemesh.data)
    deform = mesh.verts.layers.deform.active
    helpers = [vert for vert in mesh.verts if body_group not in vert[deform]]
    bmesh.ops.delete(mesh, geom=helpers, context="VERTS")
    mesh.to_mesh(basemesh.data)
    mesh.free()
    for modifier in list(basemesh.modifiers):
        if modifier.type == "MASK":
            basemesh.modifiers.remove(modifier)


def main() -> None:
    opts = options()
    gender = "f" if opts.get("gender") == "f" else "m"
    for obj in list(bpy.data.objects):  # the startup scene (cube, camera, light)
        bpy.data.objects.remove(obj)
    macros = dict(GENDER_MACROS[gender], race={"asian": 0.15, "caucasian": 0.7, "african": 0.15})
    basemesh = HumanService.create_human(feet_on_ground=True, scale=0.1, macro_detail_dict=macros)
    skin = opts.get("skin", DEFAULT_SKINS[gender])
    HumanService.set_character_skin(asset("skins", skin, f"{skin}.mhmat"), basemesh, skin_type="GAMEENGINE", material_instances=False)
    HumanService.add_builtin_rig(basemesh, RIG)  # before the eyes and brows, so they are bound to it too
    eyebrows = opts.get("eyebrows", DEFAULT_EYEBROWS[gender])
    HumanService.add_mhclo_asset(asset("eyes", "low-poly", "low-poly.mhclo"), basemesh, asset_type="Eyes", subdiv_levels=0, material_type="GAMEENGINE")
    HumanService.add_mhclo_asset(asset("eyebrows", eyebrows, f"{eyebrows}.mhclo"), basemesh, asset_type="Eyebrows", subdiv_levels=0, material_type="GAMEENGINE")
    HumanService.add_mhclo_asset(asset("eyelashes", "eyelashes01", "eyelashes01.mhclo"), basemesh, asset_type="Eyelashes", subdiv_levels=0, material_type="GAMEENGINE")
    bake_and_remove_helpers(basemesh)
    for obj in bpy.data.objects:  # MPFB adds subdivision for the viewport; the game uses the plain mesh
        for modifier in list(obj.modifiers):
            if modifier.type == "SUBSURF":
                obj.modifiers.remove(modifier)
    bpy.ops.export_scene.gltf(filepath=opts["output"], export_format="GLB", export_yup=True, export_animations=False)
    print("MAKEHUMAN BASE:", gender, skin, eyebrows, len([o for o in bpy.data.objects if o.type == "MESH"]), "meshes")


main()
