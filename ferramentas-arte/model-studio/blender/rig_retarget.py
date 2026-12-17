"""Moves a piece rigged on another UAL body onto the Masmorra base's joints (fit_wearable.py --fit-mode rig).

Armor packs on the UAL skeleton (Quaternius outfits, the Valdoria ranger) come skinned to their own body: the same
65 bone names, but other proportions (its thighs 7 cm longer, the shoulders 5 cm higher than our Tripo base).
Scaling the piece to a slot's bounding box stretched it in one block, so knee pads missed the knees and sleeves
ended above the wrists. Instead, every bone of the piece's own armature is posed onto the matching base bone,
parents first:
- its head goes to the base bone's head;
- it turns by the smallest rotation that points it along the base bone (both rests are the same T-pose, so this is
  a small turn and the bone roll never matters);
- it stretches along its length to the base bone's length (limits in LENGTH_SCALE_RANGE), so a sleeve still reaches
  the wrist on a longer forearm.
Applying the armature modifier bakes the piece into the base's rest; it keeps its own authored weights, which name
the same bones as the base skeleton.
"""

import bpy
from mathutils import Matrix, Vector

LENGTH_SCALE_RANGE = (0.7, 1.4)
MIN_BONE_LENGTH = 1e-4
MIN_SHARED_BONES = 20  # fewer shared names means another skeleton: the piece is not a UAL rig


def find_piece_armature(objects: list):
    return next((obj for obj in objects if obj.type == "ARMATURE"), None)


def shared_bones(piece_armature, base_armature) -> list:
    return [bone.name for bone in piece_armature.data.bones if bone.name in base_armature.data.bones]


def _target_matrices(piece_armature, base_armature, names: list) -> dict:
    """Base rest of each shared bone in the piece armature's space, as head + rotation + length scale."""
    to_piece = piece_armature.matrix_world.inverted() @ base_armature.matrix_world
    targets = {}
    for name in names:
        piece_bone = piece_armature.data.bones[name]
        base_bone = base_armature.data.bones[name]
        head = to_piece @ base_bone.head_local
        base_axis = to_piece @ base_bone.tail_local - head
        piece_axis = piece_bone.tail_local - piece_bone.head_local
        rotation = piece_bone.matrix_local.to_3x3()
        stretch = 1.0
        if base_axis.length > MIN_BONE_LENGTH and piece_axis.length > MIN_BONE_LENGTH:
            rotation = piece_axis.rotation_difference(base_axis).to_matrix() @ rotation
            low, high = LENGTH_SCALE_RANGE
            stretch = min(max(base_axis.length / piece_axis.length, low), high)
        matrix = Matrix.Translation(head) @ (rotation @ Matrix.Diagonal((1.0, stretch, 1.0))).to_4x4()
        targets[name] = matrix
    return targets


def retarget_to_base(piece_armature, piece_meshes: list, base_armature) -> dict:
    """Bakes the piece meshes into the base skeleton's rest; returns {shared_bones, stretched_bones}."""
    names = shared_bones(piece_armature, base_armature)
    if len(names) < MIN_SHARED_BONES:
        raise RuntimeError(
            f"A peça tem só {len(names)} ossos com nome do esqueleto UAL; use fitMode=slot para peças sem rig UAL."
        )
    targets = _target_matrices(piece_armature, base_armature, names)

    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = piece_armature
    piece_armature.select_set(True)
    bpy.ops.object.mode_set(mode="POSE")
    for pose_bone in piece_armature.pose.bones:
        pose_bone.bone.inherit_scale = "NONE"  # a parent's stretch would shear its children
    ordered = sorted((piece_armature.pose.bones[name] for name in names), key=lambda bone: len(bone.parent_recursive))
    for pose_bone in ordered:
        pose_bone.matrix = targets[pose_bone.name]
        bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode="OBJECT")

    for mesh in piece_meshes:
        modifier = next((m for m in mesh.modifiers if m.type == "ARMATURE" and m.object == piece_armature), None)
        if modifier is None:
            continue
        world = mesh.matrix_world.copy()
        bpy.ops.object.select_all(action="DESELECT")
        bpy.context.view_layer.objects.active = mesh
        mesh.select_set(True)
        bpy.ops.object.modifier_apply(modifier=modifier.name)
        mesh.parent = None
        mesh.matrix_world = world
    stretched = sum(abs(targets[name].to_3x3().col[1].length - 1.0) > 0.02 for name in names)
    return {"shared_bones": len(names), "stretched_bones": stretched}
