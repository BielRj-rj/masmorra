"""Moves a model that comes rigged on a Character Creator skeleton ("CC_Base_*") onto the UAL skeleton, keeping the
weights its author painted (used by process_model instead of autorig).

Heat weights tear these models: hands hang against thighs, capes and tails touch the arms, and the automatic weighting
glues them together. The author's weights already separate them, so they are only renamed (twist and share bones are
summed into the bone they follow).

The model is not baked into the T-pose, which would crush the armpits of a body sculpted with its arms down:
- the armature's REST holds each joint where the model has it, in the pose it was sculpted in (the skin's bind);
- the armature's POSE holds the UAL T-pose, and is what the .glb stores as the bones' own transforms.
Clips store absolute bone rotations, so they play on it like on any UAL body. Arms turn from the sculpted pose to the
T-pose; torso, legs and head keep the model's own stance as a constant offset (a bulky monster keeps its legs apart).
"""

import bpy
from mathutils import Matrix, Quaternion, Vector

CC_PREFIX = "CC_Base_"
# UAL bone -> the CC bone whose joint it sits on. Sided bones are listed once, with {s} as the side.
CENTRE_JOINTS = {
    "pelvis": "Hip", "spine_01": "Waist", "spine_02": "Spine01", "spine_03": "Spine02",
    "neck_01": "NeckTwist01", "Head": "Head",
}
SIDE_JOINTS = {
    "clavicle": "Clavicle", "upperarm": "Upperarm", "lowerarm": "Forearm", "hand": "Hand",
    "thigh": "Thigh", "calf": "Calf", "foot": "Foot", "ball": "ToeBase",
}
# What a CC bone's name (without prefix and side) starts with -> the UAL bone that takes its weights. First match wins.
SIDE_WEIGHTS = (
    ("Clavicle", "clavicle"), ("Upperarm", "upperarm"), ("Forearm", "lowerarm"), ("Elbow", "lowerarm"), ("Hand", "hand"),
    ("ThighTwist", "thigh"), ("Thigh", "thigh"), ("Calf", "calf"), ("Knee", "calf"), ("Foot", "foot"),
    ("ToeBase", "ball"), ("Ribs", None), ("Breast", None), ("Eye", "Head"),
)
CENTRE_WEIGHTS = (
    ("Hip", "pelvis"), ("Pelvis", "pelvis"), ("Waist", "spine_01"), ("Spine01", "spine_02"), ("Spine02", "spine_03"),
    ("NeckTwist", "neck_01"),
)
CHEST_BONE = "spine_03"
ARM_CHAIN = ("upperarm", "lowerarm", "hand")
MIN_WEIGHT = 1e-4


def find_character_creator_rig(objects: list):
    """The CC armature among the imported objects, or None."""
    for obj in objects:
        if obj.type == "ARMATURE" and CC_PREFIX + "Hip" in obj.data.bones and CC_PREFIX + "L_Forearm" in obj.data.bones:
            return obj
    return None


def ual_bone_for(cc_bone: str) -> str:
    """The UAL bone that takes the weights of a CC bone; anything on the face or unknown follows the head."""
    name = cc_bone.removeprefix(CC_PREFIX)
    if name[:2] in ("L_", "R_"):
        side, part = name[0].lower(), name[2:]
        for start, target in SIDE_WEIGHTS:
            if part.startswith(start):
                return CHEST_BONE if target is None else target if target == "Head" else f"{target}_{side}"
        return f"ball_{side}" if "Toe" in part else f"hand_{side}"
    for start, target in CENTRE_WEIGHTS:
        if name.startswith(start):
            return target
    return "Head"


def read_joints(source) -> dict:
    """UAL bone -> world position of its joint on the model."""
    joints = {ual: source.matrix_world @ source.data.bones[CC_PREFIX + cc].head_local for ual, cc in CENTRE_JOINTS.items()}
    for side in ("l", "r"):
        for ual, cc in SIDE_JOINTS.items():
            joints[f"{ual}_{side}"] = source.matrix_world @ source.data.bones[f"{CC_PREFIX}{side.upper()}_{cc}"].head_local
    return joints


def rename_weights(mesh) -> None:
    """Sums every CC vertex group into its UAL bone's group."""
    targets = {group.index: ual_bone_for(group.name) for group in mesh.vertex_groups if group.name.startswith(CC_PREFIX)}
    weights = []
    for vertex in mesh.data.vertices:
        summed = {}
        for element in vertex.groups:
            target = targets.get(element.group)
            if target and element.weight > MIN_WEIGHT:
                summed[target] = summed.get(target, 0.0) + element.weight
        weights.append(summed)
    mesh.vertex_groups.clear()
    groups = {name: mesh.vertex_groups.new(name=name) for name in sorted({name for summed in weights for name in summed})}
    for index, summed in enumerate(weights):
        total = sum(summed.values()) or 1.0
        for name, weight in summed.items():
            groups[name].add([index], weight / total, "REPLACE")


def _t_pose_turns(joints: dict, rest: dict) -> dict:
    """Arm bone -> world rotation that takes it from the sculpted pose to the UAL T-pose direction."""
    turns = {}
    for side in ("l", "r"):
        turn = Quaternion()
        for bone, child in zip(ARM_CHAIN, ARM_CHAIN[1:]):
            direction = turn @ (joints[f"{child}_{side}"] - joints[f"{bone}_{side}"]).normalized()
            wanted = (rest[f"{child}_{side}"].translation - rest[f"{bone}_{side}"].translation).normalized()
            turn = direction.rotation_difference(wanted) @ turn
            turns[f"{bone}_{side}"] = turn.copy()
        turns[f"hand_{side}"] = turn.copy()
    return turns


def bind_with_original_weights(meshes: list, joints: dict, armature, height: float, mannequin_height: float) -> dict:
    """Builds the UAL armature on the model's joints and binds the meshes with their own weights."""
    for mesh in meshes:
        rename_weights(mesh)
    bones = sorted(armature.data.bones, key=lambda bone: len(bone.parent_recursive))
    parents = {bone.name: bone.parent.name if bone.parent else None for bone in bones}
    world = armature.matrix_world.copy()
    rest = {bone.name: Matrix.Translation(world @ bone.head_local) @ (world.to_3x3().normalized() @ bone.matrix_local.to_3x3()).to_4x4() for bone in bones}
    lengths = {bone.name: bone.length for bone in bones}
    scale = height / mannequin_height
    turns = _t_pose_turns(joints, rest)

    names = [bone.name for bone in bones]  # edit mode frees the bones themselves: only names survive it
    sculpted, posed = {}, {}
    for name in names:
        parent = parents[name]
        turn = turns.get(name) or (turns.get(parent) if parent else None) or Quaternion()
        turns[name] = turn  # fingers and other leaves follow their parent
        rotation = rest[name].to_3x3()
        library_offset = (rest[name].translation - rest[parent].translation) * scale if parent else Vector()
        parent_turn = turns[parent] if parent else Quaternion()
        at = joints.get(name)
        if at is None:
            at = sculpted[parent].translation + parent_turn.inverted() @ library_offset if parent else Vector()
        sculpted[name] = Matrix.Translation(at) @ (turn.inverted().to_matrix() @ rotation).to_4x4()
        placed = posed[parent].translation + parent_turn @ (at - sculpted[parent].translation) if parent else at
        posed[name] = Matrix.Translation(placed) @ rotation.to_4x4()

    armature.parent = None
    armature.matrix_world = Matrix.Identity(4)
    bpy.ops.object.select_all(action="DESELECT")
    armature.select_set(True)
    bpy.context.view_layer.objects.active = armature
    bpy.ops.object.mode_set(mode="EDIT")
    for edit_bone in armature.data.edit_bones:
        edit_bone.use_connect = False
    for edit_bone in armature.data.edit_bones:
        matrix = sculpted[edit_bone.name]
        edit_bone.head = matrix.translation
        edit_bone.tail = matrix.translation + matrix.to_3x3() @ Vector((0.0, lengths[edit_bone.name] * scale, 0.0))
        edit_bone.align_roll(matrix.to_3x3() @ Vector((0.0, 0.0, 1.0)))
    bpy.ops.object.mode_set(mode="POSE")
    for name in names:
        armature.pose.bones[name].matrix = posed[name]
        bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode="OBJECT")
    for mesh in meshes:
        mesh.parent = armature
        mesh.modifiers.new("Armature", "ARMATURE").object = armature
    return {"bones": len(names), "bind_pose": "sculpted", "weights": "original"}
