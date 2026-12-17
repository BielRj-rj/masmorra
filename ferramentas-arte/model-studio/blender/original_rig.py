"""Moves a model that comes rigged on another skeleton onto the UAL skeleton, keeping the weights its author painted
(used by process_model instead of autorig). Known skeletons (RIG_PROFILES):
- "character_creator": Reallusion Character Creator ("CC_Base_*"), e.g. the CGTrader monsters;
- "mpfb": MakeHuman / MPFB 2 "game_engine" rig (Unreal mannequin names, 53 bones);
- "kaykit": KayKit Rig_Medium (23 bones, chibi adventurers);
- "g6": System G6 "Modular RPG Characters" (43 bones, PS1-era low poly);
- "vrm": VRoid / VRM humanoid ("J_Bip_*"; hair, skirt and face bones follow the body bone they hang from).

Heat weights tear these models: hands hang against thighs, capes and tails touch the arms, and the automatic weighting
glues them together. The author's weights already separate them, so they are only renamed (bones the UAL skeleton
lacks are summed into the bone they follow). UAL joints the source rig lacks are placed between two it has
("between"), or else at the mannequin's offset from their parent.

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
FINGERS = ("thumb", "index", "middle", "ring", "pinky")


def _cc_weight_target(cc_bone: str) -> str:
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


def _cc_joints() -> dict:
    joints = {ual: CC_PREFIX + cc for ual, cc in CENTRE_JOINTS.items()}
    for side in ("l", "r"):
        joints.update({f"{ual}_{side}": f"{CC_PREFIX}{side.upper()}_{cc}" for ual, cc in SIDE_JOINTS.items()})
    return joints


def _mpfb_joints() -> dict:
    joints = {"pelvis": "pelvis", "spine_01": "spine_01", "spine_02": "spine_02", "spine_03": "spine_03",
              "neck_01": "neck_01", "Head": "head"}
    for side in ("l", "r"):
        for bone in ("clavicle", "upperarm", "lowerarm", "hand", "thigh", "calf", "foot", "ball"):
            joints[f"{bone}_{side}"] = f"{bone}_{side}"
        for finger in FINGERS:
            for segment in (1, 2, 3):
                joints[f"{finger}_0{segment}_{side}"] = f"{finger}_0{segment}_{side}"
    return joints


def _kaykit_joints() -> dict:
    joints = {"pelvis": "hips", "spine_01": "spine", "spine_03": "chest", "Head": "head"}
    for side in ("l", "r"):
        joints.update({f"upperarm_{side}": f"upperarm.{side}", f"lowerarm_{side}": f"lowerarm.{side}",
                       f"hand_{side}": f"wrist.{side}", f"thigh_{side}": f"upperleg.{side}",
                       f"calf_{side}": f"lowerleg.{side}", f"foot_{side}": f"foot.{side}", f"ball_{side}": f"toes.{side}"})
    return joints


def _kaykit_weight_target(bone: str) -> str:
    renamed = {"root": "pelvis", "hips": "pelvis", "spine": "spine_01", "chest": "spine_03", "head": "Head"}
    if bone in renamed:
        return renamed[bone]
    part, _, side = bone.partition(".")
    sided = {"upperarm": "upperarm", "lowerarm": "lowerarm", "wrist": "hand", "hand": "hand", "handslot": "hand",
             "upperleg": "thigh", "lowerleg": "calf", "foot": "foot", "toes": "ball"}
    return f"{sided.get(part, 'hand')}_{side}" if side else "spine_03"


VRM_CENTRE = {"pelvis": "Hips", "spine_01": "Spine", "spine_02": "Chest", "spine_03": "UpperChest", "neck_01": "Neck",
              "Head": "Head"}
VRM_SIDE = {"clavicle": "Shoulder", "upperarm": "UpperArm", "lowerarm": "LowerArm", "hand": "Hand", "thigh": "UpperLeg",
            "calf": "LowerLeg", "foot": "Foot", "ball": "ToeBase"}
VRM_FINGERS = {"thumb": "Thumb", "index": "Index", "middle": "Middle", "ring": "Ring", "pinky": "Little"}


def _vrm_joints() -> dict:
    joints = {ual: f"J_Bip_C_{vrm}" for ual, vrm in VRM_CENTRE.items()}
    for side in ("l", "r"):
        joints.update({f"{ual}_{side}": f"J_Bip_{side.upper()}_{vrm}" for ual, vrm in VRM_SIDE.items()})
        for ual, vrm in VRM_FINGERS.items():
            joints.update({f"{ual}_0{segment}_{side}": f"J_Bip_{side.upper()}_{vrm}{segment}" for segment in (1, 2, 3)})
    return joints


_VRM_TARGETS = {vrm: ual for ual, vrm in _vrm_joints().items()}

G6_SIDE = {"clavicle": "shoulder", "upperarm": "arm_upper", "lowerarm": "arm_lower", "hand": "palm", "thigh": "leg_upper",
           "calf": "leg_lower", "foot": "foot", "ball": "toes"}
G6_FINGERS = {"thumb": "thumb", "index": "index", "middle": "middle", "ring": "ring", "pinky": "pinky"}


def _g6_joints() -> dict:
    joints = {"pelvis": "pelvis", "spine_01": "torso", "Head": "head"}
    for side in ("l", "r"):
        joints.update({f"{ual}_{side}": f"{g6}_{side.upper()}" for ual, g6 in G6_SIDE.items()})
        for ual, g6 in G6_FINGERS.items():
            joints[f"{ual}_01_{side}"] = f"{g6}_upper_{side.upper()}"
            joints[f"{ual}_02_{side}"] = f"{g6}_lower_{side.upper()}"
    return joints


def _g6_weight_target(bone: str) -> str:
    targets = {g6: ual for ual, g6 in _g6_joints().items()}
    targets["torso"] = "spine_02"  # one bone for the whole trunk: the UAL clips bend it around the middle
    if bone in targets:
        return targets[bone]
    part, _, side = bone.rpartition("_")
    return {"heel": "foot", "wep_pos": "hand"}.get(part, "Head") + (f"_{side.lower()}" if part in ("heel", "wep_pos") else "")


RIG_PROFILES = {
    "character_creator": {
        "signature": {CC_PREFIX + "Hip", CC_PREFIX + "L_Forearm"},
        "joints": _cc_joints(),
        "weight_target": _cc_weight_target,
        "between": {},
    },
    "mpfb": {
        "signature": {"pelvis", "spine_03", "clavicle_l", "lowerarm_r", "index_01_l", "head"},
        "joints": _mpfb_joints(),
        "weight_target": lambda bone: {"head": "Head", "Root": "pelvis"}.get(bone, bone),
        "between": {},
    },
    "kaykit": {
        "signature": {"hips", "chest", "upperarm.l", "wrist.l", "upperleg.r", "toes.r"},
        "joints": _kaykit_joints(),
        "weight_target": _kaykit_weight_target,
        # chibi torso: the missing joints go between the ones it has, not at the mannequin's (human) offsets
        "between": {"spine_02": ("spine_01", "spine_03", 0.5), "neck_01": ("spine_03", "Head", 0.75),
                    "clavicle_l": ("neck_01", "upperarm_l", 0.3), "clavicle_r": ("neck_01", "upperarm_r", 0.3)},
    },
    "g6": {
        "signature": {"pelvis", "torso", "arm_upper_L", "leg_lower_R", "palm_L", "wep_pos_R"},
        "joints": _g6_joints(),
        "weight_target": _g6_weight_target,
        "between": {"spine_02": ("spine_01", "Head", 0.35), "spine_03": ("spine_01", "Head", 0.6),
                    "neck_01": ("spine_01", "Head", 0.85)},
    },
    "vrm": {
        "signature": {"J_Bip_C_Hips", "J_Bip_L_UpperArm", "J_Bip_R_LowerLeg", "J_Bip_C_Head"},
        "joints": _vrm_joints(),
        "weight_target": _VRM_TARGETS.get,  # None: follows its parent (hair, skirt, face and *_end bones)
        "between": {},
    },
}


def read_original_rig(objects: list) -> dict | None:
    """For a model on a known skeleton: {"profile", "joints": UAL bone -> world position of its joint on the model,
    "weights": source bone -> UAL bone}. None when no armature matches a profile."""
    for source in (obj for obj in objects if obj.type == "ARMATURE"):
        bones = source.data.bones
        for name, profile in RIG_PROFILES.items():
            if not profile["signature"] <= set(bones.keys()):
                continue
            joints = {ual: source.matrix_world @ bones[bone].head_local
                      for ual, bone in profile["joints"].items() if bone in bones}
            for ual, (start, end, along) in profile["between"].items():
                if ual not in joints and start in joints and end in joints:
                    joints[ual] = joints[start].lerp(joints[end], along)
            weights = {}
            for bone in bones:
                carrier = bone
                while carrier is not None and profile["weight_target"](carrier.name) is None:
                    carrier = carrier.parent
                weights[bone.name] = profile["weight_target"](carrier.name) if carrier is not None else "pelvis"
            return {"profile": name, "joints": joints, "weights": weights}
    return None


def rename_weights(mesh, targets_by_name: dict) -> None:
    """Sums every vertex group of a source bone into its UAL bone's group; groups that are not bones are dropped."""
    targets = {group.index: targets_by_name[group.name] for group in mesh.vertex_groups if group.name in targets_by_name}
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


def bind_with_original_weights(meshes: list, original: dict, armature, height: float, mannequin_height: float) -> dict:
    """Builds the UAL armature on the model's joints (read_original_rig) and binds the meshes with their own weights."""
    joints = original["joints"]
    for mesh in meshes:
        rename_weights(mesh, original["weights"])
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
    return {"bones": len(names), "bind_pose": "sculpted", "weights": "original", "rig_profile": original["profile"]}
