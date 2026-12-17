"""Binds a generated body to a template rig (the Quaternius UAL body) instead of auto-rigging it.

Used by process_model.py (--rig-template) and standalone:
blender -b --python template_bind.py -- <generated.glb> <template.glb> <out.glb> [--yaw 90] [--height 1.82]
                                        [--arm-drop 45] [--palm-roll -90]

When a body is generated from turnaround renders of the template itself (the Quaternius-proportion base workflow),
it already stands in a known pose with the template's proportions. Heat auto-rigging then only loses quality: it
guesses the wrist from mannequin ratios, and on a hand with other ratios the fingers stretched when the mesh was
baked into the T-pose. Here the template is posed as in the renders, the template's hand-made weights (fingers included) are projected onto the generated surface, and inverse
skinning bakes the mesh into the template's rest. The result keeps the template skeleton bone for bone, so its
clips and modular outfits fit with no retargeting.
"""

import math
import random
import sys

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree

MAX_INFLUENCES = 4
TEMPLATE_BODY_PREFIX = "superhero"  # lowercased (SuperHero_Male, Superhero_Female): the skinned body mesh of the Quaternius Universal Base Characters
FINGERS = ("thumb", "index", "middle", "ring", "pinky")
FINGER_SCALE_RANGE = (0.8, 1.4)  # beyond this the measurement is wrong, not the hand
# Weight projection: a generated vertex takes the weights of the template surface it faces along its normal (the
# generated body is bulkier, so the nearest template point under an armpit is often the arm, not the torso).
PROJECTION_REACH = 0.08
FACING_DOT = 0.4
WEIGHT_SMOOTH_FACTOR = 0.5
WEIGHT_SMOOTH_REPEAT = 3
SEAM_WELD_DISTANCE = 1e-4
# Arm joints: the generated arm can bend a little further down than the template's (Tripo's elbow sat ~2 cm lower).
# Both arms are measured the same way, by the narrowest cross-section near each joint, and the template joints move
# by the difference; a bend 2 cm above the real elbow leaves the skin below it poking out as a knob.
ARM_SAMPLES = 300000
ARM_PROFILE_RADIUS = 0.085
ELBOW_WINDOW = (-0.06, 0.06)  # metres around the template joint where the narrowest section is searched
WRIST_WINDOW = (-0.05, 0.05)
MAX_JOINT_SHIFT = 0.05


def import_glb(path: str) -> list:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    return [obj for obj in bpy.data.objects if obj not in before]


def _select_only(objects: list, active=None) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = active or objects[0]


def load_template(path: str) -> tuple:
    """The template armature and its skinned body; its eyes, brows and bone shapes are dropped."""
    imported = import_glb(path)
    armature = next(obj for obj in imported if obj.type == "ARMATURE")
    body = next(obj for obj in imported if obj.type == "MESH" and obj.name.lower().startswith(TEMPLATE_BODY_PREFIX))
    for obj in imported:
        if obj.type == "MESH" and obj is not body:
            bpy.data.objects.remove(obj, do_unlink=True)
    armature.animation_data_clear()
    for action in list(bpy.data.actions):
        bpy.data.actions.remove(action)
    for pose_bone in armature.pose.bones:
        pose_bone.matrix_basis = Matrix.Identity(4)
    return armature, body


def scale_template_to_height(armature, template_body, height: float) -> float:
    """Scales the whole template (skeleton and skin) to the requested body height, so the generated body scaled to
    that height still lands on its bones. The scale stays on the root object, as the auto-rig does."""
    low, high = _bounds(_evaluated_points(template_body))
    factor = height / max(high.z - low.z, 1e-6)
    root = armature
    while root.parent:
        root = root.parent
    root.matrix_world = Matrix.Scale(factor, 4) @ root.matrix_world
    bpy.context.view_layer.update()
    return factor


def pose_like_reference(armature, arm_drop_deg: float, palm_roll_deg: float) -> None:
    """The exact pose of the turnaround renders: upper arms dropped around the body's forward axis, forearms rolled
    so the palms face forward."""
    for side, sign in (("l", 1.0), ("r", -1.0)):
        upper = armature.pose.bones[f"upperarm_{side}"]
        local_axis = (armature.matrix_world @ upper.bone.matrix_local).to_3x3().inverted() @ Vector((0.0, 1.0, 0.0))
        upper.rotation_mode = "AXIS_ANGLE"
        upper.rotation_axis_angle = (sign * math.radians(arm_drop_deg), *local_axis.normalized())
        forearm = armature.pose.bones[f"lowerarm_{side}"]
        forearm.rotation_mode = "AXIS_ANGLE"
        forearm.rotation_axis_angle = (sign * math.radians(palm_roll_deg), 0.0, 1.0, 0.0)
    bpy.context.view_layer.update()


def _evaluated_points(obj) -> list:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = obj.evaluated_get(depsgraph)
    mesh = evaluated.to_mesh()
    points = [obj.matrix_world @ vertex.co for vertex in mesh.vertices]
    evaluated.to_mesh_clear()
    return points


def _bounds(points: list) -> tuple:
    low = Vector((min(p.x for p in points), min(p.y for p in points), min(p.z for p in points)))
    high = Vector((max(p.x for p in points), max(p.y for p in points), max(p.z for p in points)))
    return low, high


def place_on_template(meshes: list, template_body, yaw_deg: float, height: float) -> None:
    """Turns the generated mesh to face -Y (same --yaw convention as process_model.normalize), scales it to the
    height and stands it where the posed template stands."""
    for mesh in meshes:
        mesh.matrix_world = Matrix.Rotation(math.radians(-yaw_deg), 4, "Z") @ mesh.matrix_world
    bpy.context.view_layer.update()
    low, high = _bounds([p for mesh in meshes for p in _evaluated_points(mesh)])
    target_low, target_high = _bounds(_evaluated_points(template_body))
    scale = height / max(high.z - low.z, 1e-6)
    center, target_center = (low + high) / 2, (target_low + target_high) / 2
    fit = Matrix.Translation(Vector((target_center.x, target_center.y, target_low.z))) @ Matrix.Scale(scale, 4) \
        @ Matrix.Translation(Vector((-center.x, -center.y, -low.z)))
    for mesh in meshes:
        mesh.matrix_world = fit @ mesh.matrix_world
    _select_only(meshes)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


class TemplateSurface:
    """The posed template skin as a ray-castable surface that carries per-vertex bone weights."""

    def __init__(self, template_body):
        depsgraph = bpy.context.evaluated_depsgraph_get()
        evaluated = template_body.evaluated_get(depsgraph)
        mesh = evaluated.to_mesh()
        mesh.calc_loop_triangles()
        self.points = [template_body.matrix_world @ vertex.co for vertex in mesh.vertices]
        self.triangles = [tuple(triangle.vertices) for triangle in mesh.loop_triangles]
        evaluated.to_mesh_clear()
        self.tree = BVHTree.FromPolygons(self.points, self.triangles)
        names = {group.index: group.name for group in template_body.vertex_groups}
        self.weights = [{names[e.group]: e.weight for e in vertex.groups if e.weight > 0.0}
                        for vertex in template_body.data.vertices]
        self.group_names = sorted(names.values())

    def _hit(self, point: Vector, normal: Vector):
        best = None
        for direction in (-normal, normal):
            location, face_normal, index, distance = self.tree.ray_cast(point, direction, PROJECTION_REACH)
            if location is not None and face_normal.dot(normal) > FACING_DOT and (best is None or distance < best[2]):
                best = (location, index, distance)
        if best is None:
            location, _, index, _ = self.tree.find_nearest(point)
            best = (location, index, 0.0)
        return best[0], best[1]

    def weights_at(self, point: Vector, normal: Vector) -> dict:
        location, index = self._hit(point, normal)
        corners = self.triangles[index]
        a, b, c = (self.points[i] for i in corners)
        bary = _barycentric(location, a, b, c)
        blended = {}
        for corner, share in zip(corners, bary):
            for name, weight in self.weights[corner].items():
                blended[name] = blended.get(name, 0.0) + weight * share
        return blended


def _barycentric(p: Vector, a: Vector, b: Vector, c: Vector) -> tuple:
    v0, v1, v2 = b - a, c - a, p - a
    d00, d01, d11, d20, d21 = v0.dot(v0), v0.dot(v1), v1.dot(v1), v2.dot(v0), v2.dot(v1)
    denominator = d00 * d11 - d01 * d01
    if abs(denominator) < 1e-12:
        return (1.0, 0.0, 0.0)
    v = max((d11 * d20 - d01 * d21) / denominator, 0.0)
    w = max((d00 * d21 - d01 * d20) / denominator, 0.0)
    u = max(1.0 - v - w, 0.0)
    total = u + v + w
    return (u / total, v / total, w / total)


def project_weights(meshes: list, template_body) -> None:
    """Template weights onto the generated surface (meshes have applied transforms, so local = world)."""
    surface = TemplateSurface(template_body)
    for mesh in meshes:
        mesh.vertex_groups.clear()
        groups = {name: mesh.vertex_groups.new(name=name) for name in surface.group_names}
        for vertex in mesh.data.vertices:
            weights = surface.weights_at(vertex.co, vertex.normal)
            strongest = sorted(weights.items(), key=lambda item: -item[1])[:MAX_INFLUENCES]
            total = sum(weight for _, weight in strongest)
            for name, weight in strongest:
                if total > 0.0 and weight > 0.0:
                    groups[name].add([vertex.index], weight / total, "REPLACE")
        smooth_weights(mesh)


def smooth_weights(mesh) -> None:
    """Blurs isolated picks of the wrong limb (an armpit vertex that took torso weights tears the skin when the arm
    rises into the T-pose), then keeps the influence budget."""
    _select_only([mesh])
    bpy.ops.object.mode_set(mode="WEIGHT_PAINT")
    bpy.ops.object.vertex_group_smooth(group_select_mode="ALL", factor=WEIGHT_SMOOTH_FACTOR, repeat=WEIGHT_SMOOTH_REPEAT)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=MAX_INFLUENCES)
    bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)
    bpy.ops.object.vertex_group_clean(group_select_mode="ALL", limit=0.001)
    unify_seam_weights(mesh)


def unify_seam_weights(mesh) -> None:
    """Generated meshes split vertices along UV seams; smoothing walks edges, so the two copies of a seam vertex
    drift apart and the skin cracks open when posed. Copies at the same spot get their average."""
    spots = {}
    for vertex in mesh.data.vertices:
        key = tuple(round(axis / SEAM_WELD_DISTANCE) for axis in vertex.co)
        spots.setdefault(key, []).append(vertex)
    names = {group.index: group.name for group in mesh.vertex_groups}
    for copies in spots.values():
        if len(copies) < 2:
            continue
        average = {}
        for vertex in copies:
            for element in vertex.groups:
                average[element.group] = average.get(element.group, 0.0) + element.weight / len(copies)
        for vertex in copies:
            for element in list(vertex.groups):
                mesh.vertex_groups[names[element.group]].remove([vertex.index])
            for group_index, weight in average.items():
                mesh.vertex_groups[names[group_index]].add([vertex.index], weight, "REPLACE")


def _mesh_weight_rows(mesh) -> list:
    names = {group.index: group.name for group in mesh.vertex_groups}
    return [{names[e.group]: e.weight for e in vertex.groups} for vertex in mesh.data.vertices]


def _finger_bones(side: str, finger: str) -> tuple:
    return tuple(f"{finger}_{index:02d}_{side}" for index in (1, 2, 3))


def _finger_reach(points: list, weight_rows: list, armature, side: str, finger: str) -> float:
    """How far the finger's own vertices reach past its knuckle, along the posed finger chain."""
    first, _, last = _finger_bones(side, finger)
    knuckle = armature.matrix_world @ armature.pose.bones[first].head
    axis = ((armature.matrix_world @ armature.pose.bones[last].tail) - knuckle).normalized()
    bones = _finger_bones(side, finger)
    reach = 0.0
    for point, row in zip(points, weight_rows):
        if sum(row.get(bone, 0.0) for bone in bones) >= 0.5:
            reach = max(reach, (point - knuckle).dot(axis))
    return reach


def measure_finger_scales(meshes: list, template_body, armature) -> dict:
    """Generated fingers need not match the template's length; with template finger bones the knuckles would bend
    mid-phalanx and a clenched clip crumples them, so each finger chain is scaled to the generated finger."""
    generated_points = [vertex.co.copy() for mesh in meshes for vertex in mesh.data.vertices]
    generated_rows = [row for mesh in meshes for row in _mesh_weight_rows(mesh)]
    template_points = _evaluated_points(template_body)
    template_rows = TemplateSurface(template_body).weights
    scales = {}
    for side in ("l", "r"):
        for finger in FINGERS:
            template_reach = _finger_reach(template_points, template_rows, armature, side, finger)
            generated_reach = _finger_reach(generated_points, generated_rows, armature, side, finger)
            if template_reach > 0.0 and generated_reach > 0.0:
                ratio = generated_reach / template_reach
                scales[(side, finger)] = min(max(ratio, FINGER_SCALE_RANGE[0]), FINGER_SCALE_RANGE[1])
    return scales


def set_finger_stretch(armature, scales: dict, enabled: bool) -> None:
    """Pose-scales each finger chain along its length, so the template skin (and its weights) spans the generated
    finger while weights are projected; disabled again before baking."""
    for (side, finger), scale in scales.items():
        armature.pose.bones[_finger_bones(side, finger)[0]].scale = (1.0, scale if enabled else 1.0, 1.0)
    bpy.context.view_layer.update()


def scale_rest_fingers(armature, scales: dict) -> None:
    """Moves the rest finger joints onto the generated knuckles: each chain grows from its first knuckle."""
    _select_only([armature])
    bpy.ops.object.mode_set(mode="EDIT")
    for (side, finger), scale in scales.items():
        names = _finger_bones(side, finger)
        knuckle = armature.data.edit_bones[names[0]].head.copy()
        for name in names:
            bone = armature.data.edit_bones[name]
            roll = bone.roll
            bone.head, bone.tail = knuckle + (bone.head - knuckle) * scale, knuckle + (bone.tail - knuckle) * scale
            bone.roll = roll
    bpy.ops.object.mode_set(mode="OBJECT")


def _surface_samples(objects: list, count: int) -> list:
    """World points spread over the evaluated surfaces by area (vertex density on generated meshes is uneven)."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    triangles, areas = [], []
    for obj in objects:
        evaluated = obj.evaluated_get(depsgraph)
        mesh = evaluated.to_mesh()
        mesh.calc_loop_triangles()
        points = [obj.matrix_world @ vertex.co for vertex in mesh.vertices]
        for triangle in mesh.loop_triangles:
            a, b, c = (points[i] for i in triangle.vertices)
            triangles.append((a, b, c))
            areas.append((b - a).cross(c - a).length)
        evaluated.to_mesh_clear()
    rng = random.Random(7)
    samples = []
    for a, b, c in rng.choices(triangles, weights=areas, k=count):
        u, v = rng.random(), rng.random()
        if u + v > 1.0:
            u, v = 1.0 - u, 1.0 - v
        samples.append(a + (b - a) * u + (c - a) * v)
    return samples


def _narrowest_along(points: list, start: Vector, axis: Vector, centre: float, window: tuple) -> float | None:
    """Distance along `axis` of the thinnest limb cross-section within `window` of `centre` (1 cm slabs, smoothed)."""
    slabs = {}
    for point in points:
        along = (point - start).dot(axis)
        if centre + window[0] - 0.02 <= along <= centre + window[1] + 0.02:
            radius = (point - start - axis * along).length
            if radius < ARM_PROFILE_RADIUS:
                slabs.setdefault(int(math.floor(along * 100)), []).append(radius)
    mean = {key: sum(values) / len(values) for key, values in slabs.items() if len(values) >= 20}
    smoothed = {key: (mean[key - 1] + mean[key] + mean[key + 1]) / 3 for key in mean if key - 1 in mean and key + 1 in mean}
    candidates = {key: value for key, value in smoothed.items() if centre + window[0] <= key / 100 <= centre + window[1]}
    if not candidates:
        return None
    return (min(candidates, key=candidates.get) + 0.5) / 100


def measure_arm_shifts(meshes: list, template_body, armature) -> dict:
    """How far the generated elbow and wrist sit from the template's, along each posed arm: side -> (elbow, wrist)."""
    template_points = _surface_samples([template_body], ARM_SAMPLES)
    generated_points = _surface_samples(meshes, ARM_SAMPLES)
    world = armature.matrix_world
    shifts = {}
    for side in ("l", "r"):
        shoulder = world @ armature.pose.bones[f"upperarm_{side}"].head
        elbow = world @ armature.pose.bones[f"lowerarm_{side}"].head
        wrist = world @ armature.pose.bones[f"hand_{side}"].head
        axis = (wrist - shoulder).normalized()
        found = []
        for joint, window in ((elbow, ELBOW_WINDOW), (wrist, WRIST_WINDOW)):
            centre = (joint - shoulder).dot(axis)
            template_min = _narrowest_along(template_points, shoulder, axis, centre, window)
            generated_min = _narrowest_along(generated_points, shoulder, axis, centre, window)
            shift = 0.0 if template_min is None or generated_min is None else generated_min - template_min
            found.append(max(-MAX_JOINT_SHIFT, min(MAX_JOINT_SHIFT, shift)))
        shifts[side] = tuple(found)
    return shifts


def set_arm_stretch(armature, shifts: dict, enabled: bool) -> None:
    """Pose-stretches the template upper arm and forearm so its skin (and weights) bends where the generated arm
    bends. Children keep their own scale, so only these two segments change length."""
    world_scale = armature.matrix_world.to_scale().x
    for side, (elbow_shift, wrist_shift) in shifts.items():
        upper, lower, hand = (armature.pose.bones[f"{name}_{side}"] for name in ("upperarm", "lowerarm", "hand"))
        upper_length = upper.bone.length * world_scale
        lower_length = lower.bone.length * world_scale
        for bone in (lower.bone, hand.bone):
            bone.inherit_scale = "NONE" if enabled else "FULL"
        upper.scale = (1.0, (upper_length + elbow_shift) / upper_length if enabled else 1.0, 1.0)
        lower.scale = (1.0, (lower_length + wrist_shift - elbow_shift) / lower_length if enabled else 1.0, 1.0)
    bpy.context.view_layer.update()


def move_rest_arm_joints(armature, shifts: dict) -> None:
    """Moves the rest elbow and wrist (and everything below them) along the arm by the measured shifts."""
    world_scale = armature.matrix_world.to_scale().x
    _select_only([armature])
    bpy.ops.object.mode_set(mode="EDIT")
    bones = armature.data.edit_bones
    for side, (elbow_shift, wrist_shift) in shifts.items():
        upper, lower, hand = (bones[f"{name}_{side}"] for name in ("upperarm", "lowerarm", "hand"))
        for parent, child, shift in ((upper, lower, elbow_shift), (lower, hand, wrist_shift - elbow_shift)):
            joined = (parent.tail - child.head).length < 1e-4
            delta = (parent.tail - parent.head).normalized() * (shift / world_scale)
            for bone in [child] + list(child.children_recursive):
                roll = bone.roll
                bone.head, bone.tail = bone.head + delta, bone.tail + delta
                bone.roll = roll
            if joined:
                parent.tail = child.head.copy()
    bpy.ops.object.mode_set(mode="OBJECT")


def _arm_chain_weight(row: dict, side: str) -> float:
    return sum(weight for name, weight in row.items()
               if name.endswith(f"_{side}") and name.split("_")[0] in ("upperarm", "lowerarm", "hand") + FINGERS)


def untwist_forearms(meshes: list, armature) -> None:
    """Takes the palm-forward roll out of the generated forearms the way a real forearm turns: nothing at the elbow,
    all of it at the wrist. The reference renders rolled the template's whole forearm, but the generated arm keeps a
    natural elbow, so undoing the roll as a rigid forearm turn spun the elbow 90 degrees and the clips then bent it
    sideways (a knob at the back of the arm). Leaves the forearms unrolled in the template pose."""
    world = armature.matrix_world
    for side in ("l", "r"):
        forearm = armature.pose.bones[f"lowerarm_{side}"]
        rolled = (world @ forearm.matrix).to_quaternion()
        forearm.rotation_mode = "QUATERNION"
        forearm.rotation_quaternion = Quaternion()
        bpy.context.view_layer.update()
        unroll = (world @ forearm.matrix).to_quaternion() @ rolled.inverted()
        elbow = world @ forearm.head
        wrist = world @ armature.pose.bones[f"hand_{side}"].head
        axis = wrist - elbow
        length = axis.length
        axis /= length
        for mesh in meshes:
            for vertex, row in zip(mesh.data.vertices, _mesh_weight_rows(mesh)):
                share = min(_arm_chain_weight(row, side), 1.0)
                if share <= 0.0:
                    continue
                along = max(0.0, min(1.0, (vertex.co - elbow).dot(axis) / length))
                turn = Quaternion().slerp(unroll, share * along * along * (3.0 - 2.0 * along))
                vertex.co = elbow + turn @ (vertex.co - elbow)
            mesh.data.update()


def bake_into_rest(meshes: list, armature) -> int:
    """Inverse linear-blend skinning: each vertex goes where the posed armature would have to start from to land
    on it, which is the mesh in the template's rest pose. Returns vertices without any weight."""
    world = armature.matrix_world
    deform = {pose_bone.name: np.array(world @ pose_bone.matrix @ pose_bone.bone.matrix_local.inverted() @ world.inverted())
              for pose_bone in armature.pose.bones}
    unweighted = 0
    for mesh in meshes:
        names = {group.index: group.name for group in mesh.vertex_groups}
        for vertex in mesh.data.vertices:
            blend = np.zeros((4, 4))
            total = 0.0
            for element in vertex.groups:
                matrix = deform.get(names.get(element.group))
                if matrix is not None and element.weight > 0.0:
                    blend += matrix * element.weight
                    total += element.weight
            if total <= 0.0:
                unweighted += 1
                continue
            rest = np.linalg.solve(blend / total, np.array([*vertex.co, 1.0]))
            vertex.co = Vector(rest[:3] / rest[3])
        mesh.data.update()
    return unweighted


def bind_to_template(meshes: list, template_path: str, yaw_deg: float, height: float,
                     arm_drop_deg: float = 45.0, palm_roll_deg: float = -90.0):
    """Binds `meshes` (no rig, any transform) to the template skeleton in its rest pose. Returns (armature, report)."""
    armature, template_body = load_template(template_path)
    template_scale = scale_template_to_height(armature, template_body, height)
    pose_like_reference(armature, arm_drop_deg, palm_roll_deg)
    place_on_template(meshes, template_body, yaw_deg, height)
    arm_shifts = measure_arm_shifts(meshes, template_body, armature)
    set_arm_stretch(armature, arm_shifts, True)
    project_weights(meshes, template_body)
    finger_scales = measure_finger_scales(meshes, template_body, armature)
    set_finger_stretch(armature, finger_scales, True)
    project_weights(meshes, template_body)
    set_finger_stretch(armature, finger_scales, False)
    set_arm_stretch(armature, arm_shifts, False)
    untwist_forearms(meshes, armature)
    unweighted = bake_into_rest(meshes, armature)

    for pose_bone in armature.pose.bones:
        pose_bone.matrix_basis = Matrix.Identity(4)
    move_rest_arm_joints(armature, arm_shifts)
    scale_rest_fingers(armature, finger_scales)
    bpy.data.objects.remove(template_body, do_unlink=True)
    for mesh in meshes:
        mesh.parent = armature
        mesh.matrix_parent_inverse = armature.matrix_world.inverted()
        modifier = mesh.modifiers.new("Armature", "ARMATURE")
        modifier.object = armature
    report = {
        "bones": len(armature.data.bones),
        "unweighted_vertices": unweighted,
        "bind_pose": "apose",
        "arm_drop_deg": arm_drop_deg,
        "rig_source": "template",
        "template_scale": round(template_scale, 3),
        "arm_joint_shifts_cm": {side: [round(value * 100, 1) for value in pair] for side, pair in arm_shifts.items()},
        "finger_scales": {f"{finger}_{side}": round(value, 2) for (side, finger), value in finger_scales.items()},
    }
    return armature, report


def _parse_cli() -> dict:
    args = sys.argv[sys.argv.index("--") + 1:]
    options = {"generated": args[0], "template": args[1], "output": args[2],
               "yaw": 90.0, "height": 1.82, "arm-drop": 45.0, "palm-roll": -90.0}
    for index in range(3, len(args) - 1, 2):
        options[args[index].lstrip("-")] = float(args[index + 1])
    return options


def _main() -> None:
    options = _parse_cli()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    generated = import_glb(options["generated"])
    for obj in generated:
        if obj.type == "ARMATURE":
            for child in obj.children:
                child.parent = None
            bpy.data.objects.remove(obj, do_unlink=True)
    meshes = [obj for obj in bpy.data.objects if obj.type == "MESH" and not obj.name.startswith("Ico")]
    for mesh in meshes:
        for modifier in list(mesh.modifiers):
            mesh.modifiers.remove(modifier)
        mesh.vertex_groups.clear()
    _, report = bind_to_template(meshes, options["template"], options["yaw"], options["height"],
                                 options["arm-drop"], options["palm-roll"])
    bpy.ops.export_scene.gltf(filepath=options["output"], export_format="GLB", export_yup=True,
                              export_animations=False, export_skins=True)
    print("TEMPLATE BIND:", report)


if __name__ == "__main__":
    _main()
