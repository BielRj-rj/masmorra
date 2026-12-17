"""Fits the standard skeleton's limbs to a generated body before it is weighted (used by process_model.autorig).

A generated humanoid never stands like the UAL mannequin: relaxed arms hang a little forward with bent elbows, the
legs stand apart, and its limbs are longer or shorter than the mannequin's. Scaling the mannequin and only lowering
the arms left the elbow, wrist, fingers, knee and ankle bones off the real joints (the hand 10 cm behind the mesh
hand), so heat weighting bent fingers and forearms in the wrong places and armor made for a real body never lined up.

The fit, per limb chain (upper arm -> forearm -> hand, thigh -> calf -> foot):
1. Measure the real joints on the mesh: the fingertip (or the ankle), then the centre of the limb's cross-section at
   the elbow and wrist (or the knee), the joints spread as in the mannequin.
2. Pose the chain onto those joints and move the joints there (bone directions follow the limb), so heat weights
   bend the mesh where the body really bends.
3. After weighting, the caller poses every bone back to the mannequin's rest directions, with each limb segment
   keeping the mesh's own length. That bakes the mesh into the standard T-pose, straight limbs on straight bones;
   only bone lengths differ from the library rig, and the clips store rotations, so every animation still plays.
A chain whose landmarks are not found with confidence (monsters, chibi bodies, missing limbs) is left as it was.
"""

import math

from mathutils import Matrix, Vector

ARM_CHAINS = {"l": ("upperarm_l", "lowerarm_l", "hand_l"), "r": ("upperarm_r", "lowerarm_r", "hand_r")}
LEG_CHAINS = {"l": ("thigh_l", "calf_l", "foot_l"), "r": ("thigh_r", "calf_r", "foot_r")}
FINGER_CHAIN = ("middle_01", "middle_02", "middle_03")
ARMPIT_CUT = 0.07  # metres along the arm from the shoulder: the arm surface is cut from the torso there
ARM_SIDE_RATIO = 0.6  # an arm vertex is this much closer to the arm's line than to the body's vertical axis
SLAB_HALF_WIDTH = 0.02  # metres along the limb that one cross-section spans
LIMB_RADIUS = {"arm": 0.075, "leg": 0.11}  # metres from the limb axis that still belong to the limb (1.78 m body)
MIN_SLAB_POINTS = 8
LENGTH_RATIO_RANGE = (0.6, 1.6)  # a measured segment outside this ratio of the mannequin's means a failed fit
ANKLE_ABOVE_FOOT = 0.03  # metres above the foot bone's head where the ankle cross-section is taken
# The 2D references show the palms forward, the UAL clips expect the T-pose palms down: the hand is measured (its flat
# axis) and the forearm and hand bones roll onto it, half each, so the finger bones sit in the fingers while weighting
# and the bake back to the mannequin's rest turns the palm down (forearm twist spread like a real pronation).
HAND_REACH = 0.2  # metres from the wrist along the hand that hold the palm and fingers
HAND_RADIUS = 0.09  # metres from the hand's axis
MIN_HAND_POINTS = 60
MAX_PALM_ROLL = 100.0  # degrees; a larger measured roll means the hand was not found cleanly


def fit_limbs(armature, meshes: list, height: float, tpose_matrices: dict | None = None) -> dict:
    """Poses and moves the limb joints onto the mesh's real joints (pose mode -> rest). Returns per chain the
    measured segment lengths in armature space, for rest_lengths_for_tpose(), and a report."""
    points, neighbors = _surface(meshes)
    scale = height / 1.78
    to_local = armature.matrix_world.inverted()
    fitted = {}
    for side, chain in ARM_CHAINS.items():
        joints = _arm_joints(armature, chain, side, points, neighbors, scale)
        if joints:
            fitted[chain] = [to_local @ joint for joint in joints]
    for side, chain in LEG_CHAINS.items():
        joints = _leg_joints(armature, chain, side, points, scale)
        if joints:
            fitted[chain] = [to_local @ joint for joint in joints]
    mannequin_legs = {
        chain: sum(_bone_length_local(armature, name) for name in chain[:2])
        for chain in LEG_CHAINS.values() if all(name in armature.data.bones for name in chain)
    }
    _pose_chains(armature, fitted)
    _apply_pose_as_rest(armature)
    _move_joints(armature, fitted)
    palm_rolls = _roll_hands_onto_mesh(armature, points, scale, tpose_matrices) if tpose_matrices else {}
    lengths = {}
    for chain, joints in fitted.items():
        upper, lower = (joints[1] - joints[0]).length, (joints[2] - joints[1]).length
        if chain in LEG_CHAINS.values():
            # The clips move the pelvis at the mannequin's height: the leg keeps its total length (feet stay on the
            # ground), only the knee moves to where the mesh bends
            mannequin = mannequin_legs[chain]
            upper, lower = upper * mannequin / (upper + lower), lower * mannequin / (upper + lower)
        lengths[chain] = [upper, lower]
    return {"lengths": lengths, "fitted_chains": sorted(chain[0] for chain in fitted), "palm_rolls": palm_rolls}


def rest_lengths_for_tpose(saved_rest: dict, lengths: dict, armature) -> dict:
    """Bone name -> (head, tail, roll) of the mannequin T-pose with each fitted segment at the measured length:
    the joints slide along the mannequin's bone directions, children follow their joint."""
    heads = {name: head.copy() for name, (head, _, _) in saved_rest.items()}
    tails = {name: tail.copy() for name, (_, tail, _) in saved_rest.items()}
    for chain, (upper, lower) in lengths.items():
        for index, length in ((1, upper), (2, lower)):
            parent, child = chain[index - 1], chain[index]
            direction = (saved_rest[parent][1] - saved_rest[parent][0]).normalized()
            delta = heads[parent] + direction * length - heads[child]
            tails[parent] = heads[parent] + direction * length
            for name in [child] + [bone.name for bone in armature.data.bones[child].children_recursive]:
                heads[name] += delta
                tails[name] += delta
    return {name: (heads[name], tails[name], saved_rest[name][2]) for name in saved_rest}


def pose_to_rest(armature, rest: dict, saved_matrices: dict) -> None:
    """Poses every bone onto the given rest (mannequin directions, fitted joints), parents first, so the weighted
    mesh follows into that T-pose when its armature modifier is applied."""
    import bpy

    bpy.ops.object.mode_set(mode="POSE")
    bones = sorted(armature.pose.bones, key=lambda bone: len(bone.parent_recursive))
    for pose_bone in bones:
        matrix = saved_matrices[pose_bone.name].copy()
        matrix.translation = rest[pose_bone.name][0]
        pose_bone.matrix = matrix
        bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode="OBJECT")


def _bone_world(armature, name: str):
    pose_bone = armature.pose.bones[name]
    matrix = armature.matrix_world @ pose_bone.matrix
    return matrix.translation.copy(), (matrix.to_3x3() @ Vector((0.0, 1.0, 0.0))).normalized()


def _bone_length_local(armature, name: str) -> float:
    return armature.data.bones[name].length


def _bone_length_world(armature, name: str) -> float:
    bone = armature.data.bones[name]
    return ((armature.matrix_world @ bone.tail_local) - (armature.matrix_world @ bone.head_local)).length


def _arm_joints(armature, chain: tuple, side: str, points: list, neighbors: list, scale: float):
    if not all(name in armature.pose.bones for name in chain):
        return None
    shoulder, direction = _bone_world(armature, chain[0])
    upper, lower, hand = (_bone_length_world(armature, name) for name in chain)
    fingers = sum(_bone_length_world(armature, f"{name}_{side}") for name in FINGER_CHAIN if f"{name}_{side}" in armature.data.bones)
    body_axis = (armature.matrix_world @ armature.pose.bones["pelvis"].matrix).translation if "pelvis" in armature.pose.bones else Vector()
    arm = _arm_surface(points, neighbors, shoulder, direction, upper * 0.5, ARMPIT_CUT * scale, body_axis)
    if len(arm) < MIN_SLAB_POINTS * 4:
        return None
    tip = max(arm, key=lambda p: (p - shoulder).dot(direction))
    radius = LIMB_RADIUS["arm"] * scale
    total = upper + lower + hand + fingers
    elbow = _section_centre(arm, shoulder, tip, upper / total, radius)
    if elbow is None:
        return None
    wrist = _section_centre(arm, elbow, tip, lower / (lower + hand + fingers), radius)
    if wrist is None or not _plausible((elbow - shoulder).length, upper) or not _plausible((wrist - elbow).length, lower):
        return None
    return [shoulder, elbow, wrist]


def _arm_surface(points: list, neighbors: list, shoulder: Vector, direction: Vector, seed_at: float, cut: float, body_axis: Vector) -> list:
    """The arm's own surface: grown over mesh edges from the vertex nearest the middle of the upper arm, never
    closer to the shoulder than `cut` along the arm and only over vertices much nearer the arm's line than the body's
    vertical axis, so it cannot spread into the torso or the thigh the A-pose hand hangs beside."""

    def on_arm(point: Vector) -> bool:
        along = (point - shoulder).dot(direction)
        off_arm = (point - shoulder - direction * along).length
        off_body = Vector((point.x - body_axis.x, point.y - body_axis.y)).length
        return along > cut and off_arm < ARM_SIDE_RATIO * off_body

    seed_point = shoulder + direction * seed_at
    seed = min(range(len(points)), key=lambda i: (points[i] - seed_point).length_squared)
    reached = {seed}
    frontier = [seed]
    while frontier:
        for other in neighbors[frontier.pop()]:
            if other not in reached and on_arm(points[other]):
                reached.add(other)
                frontier.append(other)
    return [points[i] for i in reached]


def _surface(meshes: list) -> tuple:
    """World positions of every vertex and, per vertex, the indices it shares an edge with."""
    points, neighbors = [], []
    for mesh in meshes:
        offset = len(points)
        points.extend(mesh.matrix_world @ vertex.co for vertex in mesh.data.vertices)
        neighbors.extend([] for _ in mesh.data.vertices)
        for edge in mesh.data.edges:
            a, b = edge.vertices
            neighbors[offset + a].append(offset + b)
            neighbors[offset + b].append(offset + a)
    return points, neighbors


def _leg_joints(armature, chain: tuple, side: str, points: list, scale: float):
    if not all(name in armature.pose.bones for name in chain):
        return None
    hip, _ = _bone_world(armature, chain[0])
    foot_head, _ = _bone_world(armature, chain[2])
    thigh, calf = _bone_length_world(armature, chain[0]), _bone_length_world(armature, chain[1])
    sign = 1.0 if hip.x >= 0.0 else -1.0
    ankle_z = foot_head.z + ANKLE_ABOVE_FOOT * scale
    ring = [p for p in points if abs(p.z - ankle_z) < SLAB_HALF_WIDTH * scale and p.x * sign > 0.0 and abs(p.x - hip.x) < 0.25 * scale]
    if len(ring) < MIN_SLAB_POINTS:
        return None
    ankle = sum(ring, Vector()) / len(ring)
    knee = _section_centre(points, hip, ankle, thigh / (thigh + calf), LIMB_RADIUS["leg"] * scale)
    if knee is None or not _plausible((knee - hip).length, thigh) or not _plausible((ankle - knee).length, calf):
        return None
    return [hip, knee, ankle]


def _section_centre(points: list, start: Vector, end: Vector, fraction: float, radius: float):
    """Centre of the limb's cross-section at `fraction` of the way from start to end (points within `radius` of the
    axis), or None when too few points are there."""
    axis = end - start
    length = axis.length
    if length < 1e-6:
        return None
    axis /= length
    at = fraction * length
    section = []
    for point in points:
        along = (point - start).dot(axis)
        if abs(along - at) <= SLAB_HALF_WIDTH and (point - start - axis * along).length <= radius:
            section.append(point)
    if len(section) < MIN_SLAB_POINTS:
        return None
    return sum(section, Vector()) / len(section)


def _plausible(measured: float, mannequin: float) -> bool:
    return LENGTH_RATIO_RANGE[0] <= measured / max(mannequin, 1e-6) <= LENGTH_RATIO_RANGE[1]


def _pose_chains(armature, fitted: dict) -> None:
    """Turns each fitted chain's bones toward the next measured joint (pose mode, around each bone's own head)."""
    import bpy

    bpy.ops.object.mode_set(mode="POSE")
    for chain, joints in fitted.items():
        for index in range(2):
            pose_bone = armature.pose.bones[chain[index]]
            head = pose_bone.matrix.translation.copy()
            current = (pose_bone.matrix.to_3x3() @ Vector((0.0, 1.0, 0.0))).normalized()
            target = joints[index + 1] - head
            if target.length < 1e-6:
                continue
            turn = current.rotation_difference(target.normalized()).to_matrix().to_4x4()
            pose_bone.matrix = Matrix.Translation(head) @ turn @ Matrix.Translation(-head) @ pose_bone.matrix
            bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode="OBJECT")


def _apply_pose_as_rest(armature) -> None:
    import bpy

    bpy.ops.object.mode_set(mode="POSE")
    bpy.ops.pose.armature_apply(selected=False)
    bpy.ops.object.mode_set(mode="OBJECT")


def _move_joints(armature, fitted: dict) -> None:
    """Puts each fitted chain's elbow/wrist (knee/ankle) exactly on the measured joint; children follow."""
    import bpy

    bpy.ops.object.mode_set(mode="EDIT")
    bones = armature.data.edit_bones
    for bone in bones:
        bone.use_connect = False
    for chain, joints in fitted.items():
        for index in (1, 2):
            child = bones[chain[index]]
            delta = joints[index] - child.head
            for bone in [child] + list(child.children_recursive):
                bone.head += delta
                bone.tail += delta
            bones[chain[index - 1]].tail = joints[index].copy()
    bpy.ops.object.mode_set(mode="OBJECT")


def _palm_normal(points: list, head: Vector, axis: Vector, scale: float):
    """The hand's flat axis (smallest spread of the palm and fingers), or None when the hand is not found."""
    import numpy as np

    hand = []
    for point in points:
        along = (point - head).dot(axis)
        if 0.0 < along < HAND_REACH * scale and ((point - head) - axis * along).length < HAND_RADIUS * scale:
            hand.append(point)
    if len(hand) < MIN_HAND_POINTS:
        return None
    cloud = np.array([tuple(p) for p in hand])
    _, spread, axes = np.linalg.svd(cloud - cloud.mean(0), full_matrices=False)
    if spread[2] > spread[1] * 0.7:
        return None  # a fist or a blob, no flat palm to read
    return Vector(axes[2])


def _roll_about_y(direction: Vector) -> float:
    return math.atan2(direction.x, direction.z)


def _roll_hands_onto_mesh(armature, points: list, scale: float, tpose_matrices: dict) -> dict:
    """Rolls each forearm and hand (rest) around their length so the palm-down frame of the T-pose lies on the
    measured palm. Returns side -> degrees rolled."""
    import bpy

    rolls = {}
    to_armature = armature.matrix_world.inverted().to_3x3()
    for side, chain in ARM_CHAINS.items():
        hand_name = chain[2]
        if not all(name in armature.data.bones for name in chain) or hand_name not in tpose_matrices:
            continue
        bone = armature.data.bones[hand_name]
        head = armature.matrix_world @ bone.head_local
        axis = (armature.matrix_world.to_3x3() @ (bone.tail_local - bone.head_local)).normalized()
        normal = _palm_normal(points, head, axis, scale)
        if normal is None:
            continue
        # Palm normal and the T-pose's up, both in the hand bone's own frame (rest X/Z plane = around its length)
        measured = bone.matrix_local.to_3x3().inverted() @ (to_armature @ normal)
        wanted = tpose_matrices[hand_name].to_3x3().inverted() @ Vector((0.0, 0.0, 1.0))
        roll = _roll_about_y(measured) - _roll_about_y(wanted)
        roll = (roll + math.pi / 2) % math.pi - math.pi / 2  # a normal has no sign: the smaller turn
        if abs(math.degrees(roll)) > MAX_PALM_ROLL or abs(math.degrees(roll)) < 3.0:
            continue
        bpy.ops.object.mode_set(mode="POSE")
        for name in chain[1:]:
            pose_bone = armature.pose.bones[name]
            pose_bone.rotation_mode = "QUATERNION"
            pose_bone.rotation_quaternion = Matrix.Rotation(roll / 2, 4, "Y").to_quaternion()
        bpy.context.view_layer.update()
        bpy.ops.object.mode_set(mode="OBJECT")
        _apply_pose_as_rest(armature)
        rolls[side] = round(math.degrees(roll), 1)
    return rolls
