"""Model Studio pipeline step, run headless by the Studio server:

    blender -b --python process_model.py -- --input in.glb --output out.glb --report out.json
        [--height 1.8] [--yaw 0] [--max-triangles 20000] [--autorig 1 --skeleton UAL1_Standard.glb]
        [--animation-packs a.glb,b.glb] [--rig-template body.glb --template-arm-drop 45 --template-palm-roll -90]

1. Imports any .glb (AI generated, a CC0 kit, a Mixamo export...).
2. Turns it to face forward (--yaw degrees), scales it to --height meters, centers it and puts its feet on the ground.
3. Reduces it to at most --max-triangles.
4. With --autorig, drops whatever rig it had and binds it to the standard skeleton (the UAL skeleton every Masmorra
   character uses) with automatic weights, so the whole UAL animation library plays on it. Works best on a humanoid
   in T or A pose facing forward.
   With --rig-template, a body generated from turnaround renders of that template (same pose and proportions) is
   bound to the template's own skeleton and hand-made weights instead (template_bind.py): no joint guessing, fingers
   bend at the real knuckles.
   Without it, a model that brings its own rig keeps it; --animation-packs adds the clips of animation-only .glb files
   made for that rig (e.g. KayKit's Rig_Medium packs), so the model carries every clip it can play.
5. Writes the result as .glb (Y up) and a JSON report the Studio shows.
"""

import heapq
import json
import math
import random
import sys

import os

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from limb_fit import fit_limbs, pose_to_rest, rest_lengths_for_tpose  # noqa: E402
from original_rig import bind_with_original_weights, read_original_rig  # noqa: E402
from template_bind import bind_to_template  # noqa: E402


def parse_args() -> dict:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    options = {
        "height": "1.8",
        "yaw": "0",
        "max-triangles": "20000",
        "autorig": "0",
        "bind-pose": "auto",
        "protect-details": "1",
        "bake-normals": "1",
        "max-texture": "2048",
    }
    for i in range(0, len(argv) - 1, 2):
        options[argv[i].lstrip("-")] = argv[i + 1]
    return options


PACK_BONE_MATCH = 0.9  # share of a pack clip's animated bones the model's rig must have


def import_glb(path: str) -> list:
    """Imports a .glb, minus the display shapes the importer makes for bones (a 2 m sphere that is not the model)."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    imported = [obj for obj in bpy.data.objects if obj not in before]
    bone_shapes = {bone.custom_shape.name for obj in imported if obj.type == "ARMATURE" for bone in obj.pose.bones if bone.custom_shape}
    kept = [obj for obj in imported if obj.name not in bone_shapes]
    for name in bone_shapes:
        bpy.data.objects.remove(bpy.data.objects[name], do_unlink=True)
    return kept


def merge_animation_packs(paths: list, armature) -> list:
    """Brings the clips of animation-only .glb files into the file; returns the names of the clips kept.

    A clip is kept when most of the bones it animates exist in the model's armature (the pack was made for that
    rig); the pack's own armature and meshes are removed."""
    bone_names = {bone.name for bone in armature.data.bones}
    kept = []
    for path in paths:
        before_objects = set(bpy.data.objects)
        before_actions = set(bpy.data.actions)
        bpy.ops.import_scene.gltf(filepath=path)
        for action in [action for action in bpy.data.actions if action not in before_actions]:
            animated = {curve.data_path.split('"')[1] for curve in action.fcurves if curve.data_path.startswith("pose.bones[")}
            if animated and len(animated & bone_names) >= PACK_BONE_MATCH * len(animated):
                action.use_fake_user = True
                kept.append(action.name)
            else:
                bpy.data.actions.remove(action)
        for obj in [obj for obj in bpy.data.objects if obj not in before_objects]:
            bpy.data.objects.remove(obj, do_unlink=True)
    # Each clip goes on its own muted NLA track of the model's armature: the exporter writes every track as one glTF
    # animation, while loose actions still bound to the removed pack armature would be left out.
    if armature.animation_data is None:
        armature.animation_data_create()
    for action in bpy.data.actions:
        track = armature.animation_data.nla_tracks.new()
        track.name = action.name
        strip = track.strips.new(action.name, int(action.frame_range[0]), action)
        if getattr(action, "slots", None):
            strip.action_slot = action.slots[0]
        track.mute = True
    armature.animation_data.action = None
    return kept


def triangle_count(meshes: list) -> int:
    return sum(sum(len(polygon.vertices) - 2 for polygon in mesh.data.polygons) for mesh in meshes)


def world_bounds(meshes: list) -> tuple:
    """Bounds of the meshes as posed (evaluated), in world space."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    low = Vector((float("inf"),) * 3)
    high = Vector((float("-inf"),) * 3)
    for mesh in meshes:
        evaluated = mesh.evaluated_get(depsgraph)
        for vertex in evaluated.to_mesh().vertices:
            point = evaluated.matrix_world @ vertex.co
            low = Vector(map(min, low, point))
            high = Vector(map(max, high, point))
        evaluated.to_mesh_clear()
    return low, high


def select_only(objects: list, active=None) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = active or (objects[0] if objects else None)


def apply_shape_mix(mesh) -> None:
    """Bakes the current shape-key mix into the mesh and drops the keys. Without the operator: its poll fails on some
    imports (VRM faces with dozens of expression keys)."""
    mix = mesh.shape_key_add(name="mix", from_mix=True)
    coordinates = [0.0] * (len(mesh.data.vertices) * 3)
    mix.data.foreach_get("co", coordinates)
    mesh.shape_key_clear()
    mesh.data.vertices.foreach_set("co", coordinates)
    mesh.data.update()


def strip_rig(objects: list, keep_weights: bool = False) -> list:
    """Keeps only the meshes, in their bind pose, with no armature, animation or (unless asked to keep them) weights."""
    meshes = [obj for obj in objects if obj.type == "MESH"]
    # Raw skinned vertices are not always the shape you see (e.g. rigs exported at x100): bake the old rig's rest pose in.
    for armature in (obj for obj in objects if obj.type == "ARMATURE"):
        armature.animation_data_clear()
        for bone in armature.pose.bones:
            bone.matrix_basis = Matrix.Identity(4)
    bpy.context.view_layer.update()
    for mesh in meshes:
        if mesh.data.shape_keys:
            apply_shape_mix(mesh)
        for modifier in list(mesh.modifiers):
            if modifier.type == "ARMATURE":
                select_only([mesh])
                bpy.ops.object.modifier_apply(modifier=modifier.name)
        world = mesh.matrix_world.copy()
        mesh.parent = None
        mesh.matrix_world = world
        if not keep_weights:
            mesh.vertex_groups.clear()
        mesh.animation_data_clear()
    for obj in objects:
        if obj.type != "MESH":
            bpy.data.objects.remove(obj, do_unlink=True)
    for action in list(bpy.data.actions):
        bpy.data.actions.remove(action)
    select_only(meshes)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return meshes


def build_detail_mask_group(mesh, height: float) -> str:
    """Marks vertices OUTSIDE the face/head and hands so DECIMATE collapses flat body areas first,
    preserving crisp eyes, nose, lips, fingers, and upper-torso muscle contours."""
    group = mesh.vertex_groups.get("_DecimateAllow") or mesh.vertex_groups.new(name="_DecimateAllow")
    mw = mesh.matrix_world
    low_z = 0.0
    for vertex in mesh.data.vertices:
        pt = mw @ vertex.co
        z_rel = (pt.z - low_z) / max(height, 1e-4)
        x_rel = abs(pt.x) / max(height, 1e-4)
        # Protect head/face (top 16% of body) and hands/fingers (outer arm tips)
        is_head = z_rel >= 0.84 and x_rel <= 0.16
        is_hand = 0.36 <= z_rel <= 0.84 and x_rel >= 0.30
        # Slight protection on upper torso / chest muscle zone (0.58-0.84)
        is_chest = 0.58 <= z_rel < 0.84 and x_rel <= 0.18
        if is_head or is_hand:
            weight = 0.08  # heavily protected: keeps fine face & finger geometry
        elif is_chest:
            weight = 0.55  # moderate protection: preserves pectoral/ab/shoulder contours
        else:
            weight = 1.0   # freely decimated
        group.add([vertex.index], weight, "REPLACE")
    return group.name


def bake_high_to_low_normal(high_obj, low_obj, size: int = 1024) -> bool:
    """Bakes a tangent-space normal map from the high-poly mesh onto the decimated low-poly mesh (1 sample CPU Cycles),
    preserving fine face, finger, and muscle detail inside Godot at low triangle counts."""
    if not low_obj.data.uv_layers:
        return False
    material = next((m for m in low_obj.data.materials if m and m.use_nodes), None)
    if material is None:
        return False
    tree = material.node_tree
    bsdf = next((n for n in tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is None:
        return False

    img = bpy.data.images.new(name=f"{low_obj.name}_NormalMap", width=size, height=size, alpha=False)
    img.colorspace_settings.name = "Non-Color"

    tex_node = tree.nodes.new("ShaderNodeTexImage")
    tex_node.image = img
    tex_node.select = True
    tree.nodes.active = tex_node

    scene = bpy.context.scene
    prev_engine = scene.render.engine
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 1
    scene.cycles.use_denoising = False

    select_only([high_obj, low_obj], active=low_obj)
    try:
        bpy.ops.object.bake(
            type="NORMAL",
            use_selected_to_active=True,
            cage_extrusion=0.025,
            max_ray_distance=0.06,
            margin=8,
            normal_space="TANGENT",
        )
        img.pack()
        normal_node = tree.nodes.new("ShaderNodeNormalMap")
        normal_node.inputs["Strength"].default_value = 0.85
        tree.links.new(tex_node.outputs["Color"], normal_node.inputs["Color"])
        tree.links.new(normal_node.outputs["Normal"], bsdf.inputs["Normal"])
        return True
    except Exception as exc:
        print(f"MODEL STUDIO WARN: normal bake skipped ({exc})")
        tree.nodes.remove(tex_node)
        bpy.data.images.remove(img)
        return False
    finally:
        scene.render.engine = prev_engine


def decimate(meshes: list, max_triangles: int, height: float = 1.8, protect_details: bool = True, bake_normals: bool = False) -> bool:
    total = triangle_count(meshes)
    if total <= max_triangles:
        return False
    ratio = max_triangles / total
    baked_any = False
    for mesh in meshes:
        high_copy = None
        should_bake = bake_normals and total >= max_triangles * 1.4 and bool(mesh.data.uv_layers)
        if should_bake:
            high_copy = mesh.copy()
            high_copy.data = mesh.data.copy()
            high_copy.name = f"_HighRef_{mesh.name}"
            bpy.context.collection.objects.link(high_copy)

        group_name = build_detail_mask_group(mesh, height) if protect_details else None
        modifier = mesh.modifiers.new("Decimate", "DECIMATE")
        modifier.ratio = ratio
        modifier.use_collapse_triangulate = True
        if group_name:
            modifier.vertex_group = group_name
            modifier.vertex_group_factor = 1.0
        select_only([mesh])
        bpy.ops.object.modifier_apply(modifier=modifier.name)
        if group_name and group_name in mesh.vertex_groups:
            mesh.vertex_groups.remove(mesh.vertex_groups[group_name])
        bpy.ops.object.shade_smooth()

        if high_copy is not None:
            norm_size = 2048 if max_triangles >= 15000 else 1024
            if bake_high_to_low_normal(high_copy, mesh, size=norm_size):
                baked_any = True
            bpy.data.objects.remove(high_copy, do_unlink=True)
    return baked_any


def normalize(roots: list, meshes: list, height: float, yaw_degrees: float) -> float:
    """Turns, scales and moves the top-level objects so the model faces forward, is `height` tall and stands at the origin."""
    turn = Matrix.Rotation(-yaw_degrees * 3.14159265 / 180.0, 4, "Z")
    for root in roots:
        root.matrix_world = turn @ root.matrix_world
    bpy.context.view_layer.update()
    low, high = world_bounds(meshes)
    scale = height / max(high.z - low.z, 1e-6)
    center = (low + high) / 2.0
    fit = Matrix.Scale(scale, 4) @ Matrix.Translation(Vector((-center.x, -center.y, -low.z)))
    for root in roots:
        root.matrix_world = fit @ root.matrix_world
    bpy.context.view_layer.update()
    return scale


# Monsters on the same skeleton may leave fingers out (the Quaternius Imp has 55 of the 65 bones)
UAL_SIGNATURE_BONES = {"pelvis", "spine_03", "clavicle_l", "lowerarm_r", "index_01_l", "calf_r", "ball_l", "Head"}


def has_ual_rig(objects: list) -> bool:
    armature = next((obj for obj in objects if obj.type == "ARMATURE"), None)
    return armature is not None and UAL_SIGNATURE_BONES <= {bone.name for bone in armature.data.bones}


SURFACE_SAMPLES = 60000


def surface_samples(meshes: list, count: int = SURFACE_SAMPLES) -> list:
    """World-space points spread over the surface by area. Generator meshes (Tripo P2 with a face limit) put few
    vertices on flat areas and many on details, so measuring by vertices made a chest slice look thinner than the
    neck (the rig then took the chest for the neck and shrank the whole skeleton)."""
    triangles = []
    for mesh in meshes:
        world = mesh.matrix_world
        mesh.data.calc_loop_triangles()
        for triangle in mesh.data.loop_triangles:
            a, b, c = (world @ mesh.data.vertices[index].co for index in triangle.vertices)
            area = (b - a).cross(c - a).length * 0.5
            if area > 0.0:
                triangles.append((area, a, b, c))
    total = sum(area for area, *_ in triangles)
    if total <= 0.0:
        return [mesh.matrix_world @ vertex.co for mesh in meshes for vertex in mesh.data.vertices]
    generator = random.Random(7)  # fixed seed: the same model always gets the same rig
    points = []
    for area, a, b, c in triangles:
        expected = area / total * count
        samples = int(expected) + (1 if generator.random() < expected - int(expected) else 0)
        for _ in range(samples):
            u, v = generator.random(), generator.random()
            if u + v > 1.0:
                u, v = 1.0 - u, 1.0 - v
            points.append(a + (b - a) * u + (c - a) * v)
    return points


NECK_BONE = "neck_01"
NECK_SEARCH = (0.50, 0.95)  # never dip down into the waist; the neck sits just below the widest head slice
NECK_SLICES = 44
BIG_HEAD_MARGIN = 0.04  # neck this much lower than the mannequin's (as a fraction of height) means a big head


def find_neck_height(meshes: list, height: float) -> float:
    """Height of the narrowest slice directly under the widest part of the head: where a stylized (chibi) neck really is."""
    points = surface_samples(meshes)
    low_z, high_z = NECK_SEARCH[0] * height, NECK_SEARCH[1] * height
    step = (high_z - low_z) / NECK_SLICES
    slices = [[] for _ in range(NECK_SLICES)]
    for point in points:
        index = int((point.z - low_z) / step)
        if 0 <= index < NECK_SLICES:
            slices[index].append(point)

    def radius(slice_points: list) -> float:
        # Exclude outstretched T-pose arms (|x| > 22% of height) so slender torsos aren't polluted by arm vertices
        core = [p for p in slice_points if abs(p.x) <= height * 0.22]
        pts = core if len(core) >= 6 else slice_points
        if len(pts) < 6:
            return float("inf")
        xs = sorted(point.x for point in pts)
        ys = sorted(point.y for point in pts)
        cx, cy = xs[len(xs) // 2], ys[len(ys) // 2]
        distances = sorted(((point.x - cx) ** 2 + (point.y - cy) ** 2) ** 0.5 for point in pts)
        return distances[int(len(distances) * 0.45)]

    radii = [radius(slice_points) for slice_points in slices]
    # Search for the widest head slice in the top 15% of the model (z >= 0.85h) so broad shoulders/chest never fool it.
    head_start = max(NECK_SLICES // 2, int((0.85 * height - low_z) / step))
    upper = range(min(head_start, NECK_SLICES - 1), NECK_SLICES)
    widest_head = max(upper, key=lambda index: radii[index] if radii[index] != float("inf") else -1)
    # Walk downward from widest_head and stop at the first neck trough before the shoulders/chest widen again.
    neck = widest_head
    min_r = radii[widest_head]
    for index in range(widest_head - 1, -1, -1):
        r = radii[index]
        if r == float("inf"):
            continue
        if r < min_r:
            min_r = r
            neck = index
        elif min_r < radii[widest_head] * 0.90 and r > min_r * 1.45:
            break
    return low_z + (neck + 0.5) * step


def fit_to_proportions(armature, neck_height: float, height: float) -> bool:
    """Moves the skeleton's neck to the model's neck: the body below shrinks evenly, the head bones spread
    over the rest. Only for big heads; a regular body keeps the even fit. Returns whether it refitted."""
    world = armature.matrix_world
    neck_mannequin = (world @ armature.data.bones[NECK_BONE].head_local).z
    if neck_height > neck_mannequin - BIG_HEAD_MARGIN * height:
        return False
    body_scale = neck_height / neck_mannequin
    head_scale = (height - neck_height) / max(height - neck_mannequin, 1e-6)

    def refit(point_local):
        point = world @ point_local
        if point.z <= neck_mannequin:
            point = Vector((point.x * body_scale, point.y * body_scale, point.z * body_scale))
        else:
            point = Vector((point.x * body_scale, point.y * body_scale, neck_height + (point.z - neck_mannequin) * head_scale))
        return world.inverted() @ point

    select_only([armature], active=armature)
    bpy.ops.object.mode_set(mode="EDIT")
    # Joints move, but every bone keeps the library's direction and roll: the clips store absolute local
    # rotations, so a bone that changed direction would bend wrong. Only bone lengths change.
    bones = armature.data.edit_bones
    for bone in bones:
        bone.use_connect = False
    targets = {}
    for bone in bones:
        head = refit(bone.head.copy())
        stretch = body_scale if (world @ bone.head).z <= neck_mannequin else max(body_scale, head_scale)
        targets[bone.name] = (head, head + (bone.tail - bone.head) * stretch, bone.roll)
    for bone in bones:
        bone.head, bone.tail, bone.roll = targets[bone.name]
    bpy.ops.object.mode_set(mode="OBJECT")
    return True


ARM_BONES = ("upperarm_l", "upperarm_r")
APOSE_DEFAULT_DEG = 40.0
APOSE_AUTO_RANGE = (18.0, 78.0)  # arms-down references (e.g. relaxed A-pose at ~65°) still count as A-pose
APOSE_MAX_DEG = 72.0


def detect_arm_drop_degrees(meshes: list, armature, height: float) -> float:
    """Estimates downward arm angle (degrees below horizontal) for vertices outside the shoulders."""
    if not all(name in armature.data.bones for name in ARM_BONES):
        return 0.0
    world = armature.matrix_world
    sh_l = world @ armature.data.bones["upperarm_l"].head_local
    sh_r = world @ armature.data.bones["upperarm_r"].head_local
    sh_x = max(abs(sh_l.x), abs(sh_r.x), height * 0.09)
    sh_z = (sh_l.z + sh_r.z) * 0.5
    z_min, z_max = sh_z - height * 0.42, sh_z + height * 0.16
    angles = []
    for pt in surface_samples(meshes):  # by area, so a dense hand can't outvote a sparse arm
        dx = abs(pt.x) - sh_x
        if dx > height * 0.05 and z_min <= pt.z <= z_max:
            angles.append(math.degrees(math.atan2(sh_z - pt.z, dx)))
    if len(angles) < 12:
        return 0.0
    angles.sort()
    return angles[len(angles) // 2]


def _rotate_upperarms_pose(armature, drop_deg: float) -> None:
    """Rotates upperarm_l/upperarm_r in Pose Mode around World Y (positive = downward into A-pose)."""
    select_only([armature], active=armature)
    bpy.ops.object.mode_set(mode="POSE")
    arm_mat = armature.matrix_world
    arm_inv = arm_mat.inverted()
    rad = math.radians(drop_deg)
    for name, sign in (("upperarm_l", 1.0), ("upperarm_r", -1.0)):
        pb = armature.pose.bones.get(name)
        if not pb:
            continue
        head_world = arm_mat @ pb.head
        world_rot = Matrix.Rotation(sign * rad, 4, "Y")
        pivot = Matrix.Translation(head_world) @ world_rot @ Matrix.Translation(-head_world)
        pb.matrix = arm_inv @ pivot @ arm_mat @ pb.matrix
        bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode="OBJECT")


def _point_to_segment_dist_sq(pt: Vector, a: Vector, b: Vector) -> float:
    ab = b - a
    denom = ab.length_squared
    if denom < 1e-10:
        return (pt - a).length_squared
    t = max(0.0, min(1.0, (pt - a).dot(ab) / denom))
    return (pt - (a + ab * t)).length_squared


def assign_nearest_bone_weights(meshes: list, armature) -> int:
    """Binds any vertices that Bone Heat left unweighted (e.g. detached fingers/accessories) to their closest deform bone."""
    arm_mat = armature.matrix_world
    segments = [
        (bone.name, arm_mat @ bone.head_local, arm_mat @ bone.tail_local)
        for bone in armature.data.bones
        if bone.use_deform and not bone.name.lower().startswith(("root", "ik_"))
    ]
    if not segments:
        return 0
    fixed = 0
    for mesh in meshes:
        mw = mesh.matrix_world
        for vertex in mesh.data.vertices:
            if any(group.weight > 0.0 for group in vertex.groups):
                continue
            pt = mw @ vertex.co
            best_name = min(segments, key=lambda item: _point_to_segment_dist_sq(pt, item[1], item[2]))[0]
            group = mesh.vertex_groups.get(best_name) or mesh.vertex_groups.new(name=best_name)
            group.add([vertex.index], 1.0, "REPLACE")
            fixed += 1
    return fixed


ARM_CHAIN_PREFIXES = ("upperarm", "lowerarm", "hand", "thumb", "index", "middle", "ring", "pinky")


def _arm_side(group_name: str) -> str:
    """Returns 'l' or 'r' for arm-chain bones (upperarm_l, thumb_01_r…), '' for every other bone."""
    if group_name.startswith(ARM_CHAIN_PREFIXES) and group_name[-2:] in ("_l", "_r"):
        return group_name[-1]
    return ""


ARM_LEAK_RADIUS = 0.12  # metres of surface around the real arm where partial arm weights (armpit, shoulder) are fine


def remove_arm_weight_leaks(meshes: list, height: float) -> int:
    """Strips arm-chain weights that Bone Heat leaked onto the hips and thighs next to A-pose hands.

    The real arm is the set of arm-dominated vertices that reach the upper arm through each other. Arm
    weights are kept on that set and on the surface a few centimetres around it (armpit, shoulder); anywhere
    else (e.g. the shorts beside the thumb) they are leaks that would tear into flaps when the arms rise to
    T-pose. Detached pieces made only of arm vertices (a loose finger) keep their weights.
    """
    radius = ARM_LEAK_RADIUS * height / 1.8
    fixed = 0
    for mesh in meshes:
        names = {group.index: group.name for group in mesh.vertex_groups}
        vertices = mesh.data.vertices
        positions = [mesh.matrix_world @ vertex.co for vertex in vertices]
        neighbors = [[] for _ in vertices]
        for edge in mesh.data.edges:
            a, b = edge.vertices
            length = (positions[a] - positions[b]).length
            neighbors[a].append((b, length))
            neighbors[b].append((a, length))
        piece_of = [-1] * len(vertices)
        pieces = []
        for start in range(len(vertices)):
            if piece_of[start] >= 0:
                continue
            piece_of[start] = len(pieces)
            members, frontier = [start], [start]
            while frontier:
                for other, _ in neighbors[frontier.pop()]:
                    if piece_of[other] < 0:
                        piece_of[other] = len(pieces)
                        members.append(other)
                        frontier.append(other)
            pieces.append(members)
        for side in ("l", "r"):
            arm_weight = [0.0] * len(vertices)
            upperarm_led = set()
            for vertex in vertices:
                weights = [g for g in vertex.groups if g.weight > 0.0]
                arm_weight[vertex.index] = sum(g.weight for g in weights if _arm_side(names[g.group]) == side)
                if weights and names[max(weights, key=lambda g: g.weight).group] == f"upperarm_{side}":
                    upperarm_led.add(vertex.index)
            arm = {i for i, total in enumerate(arm_weight) if total >= 0.5}
            reached, frontier = set(upperarm_led), list(upperarm_led)
            while frontier:
                for other, _ in neighbors[frontier.pop()]:
                    if other in arm and other not in reached:
                        reached.add(other)
                        frontier.append(other)
            # Surface distance from the real arm, capped at the radius.
            distance = {i: 0.0 for i in reached}
            queue = [(0.0, i) for i in reached]
            heapq.heapify(queue)
            while queue:
                dist, index = heapq.heappop(queue)
                if dist > distance.get(index, math.inf):
                    continue
                for other, length in neighbors[index]:
                    candidate = dist + length
                    if candidate <= radius and candidate < distance.get(other, math.inf):
                        distance[other] = candidate
                        heapq.heappush(queue, (candidate, other))
            arm_only_pieces = {p for p, members in enumerate(pieces) if all(arm_weight[m] >= 0.5 for m in members)}
            leaked = [
                i for i, total in enumerate(arm_weight)
                if total > 0.0 and i not in distance and piece_of[i] not in arm_only_pieces
            ]
            leaked_set = set(leaked)
            for index in leaked:
                for group in list(vertices[index].groups):
                    if _arm_side(names[group.group]) == side:
                        mesh.vertex_groups[group.group].remove([index])
            fixed += len(leaked)
            # Vertices left without weights borrow the average of their body neighbors, spreading inwards.
            orphans = {i for i in leaked if not any(g.weight > 0.0 for g in vertices[i].groups)}
            while orphans:
                settled = {}
                for index in orphans:
                    totals = {}
                    for other, _ in neighbors[index]:
                        if other in orphans or (other not in leaked_set and arm_weight[other] >= 0.5):
                            continue
                        for group in vertices[other].groups:
                            if group.weight > 0.0:
                                totals[group.group] = totals.get(group.group, 0.0) + group.weight
                    if totals:
                        settled[index] = totals
                if not settled:
                    break  # isolated leftovers fall back to assign_nearest_bone_weights
                for index, totals in settled.items():
                    total = sum(totals.values())
                    for group_index, weight in totals.items():
                        mesh.vertex_groups[group_index].add([index], weight / total, "REPLACE")
                orphans -= set(settled)
    return fixed


def import_standard_skeleton(skeleton_path: str) -> tuple:
    """The UAL armature in its rest pose, without its mannequin and clips, and the mannequin's height."""
    imported = import_glb(skeleton_path)
    armature = next(obj for obj in imported if obj.type == "ARMATURE")
    # only the skinned mannequin measures the skeleton
    low, high = world_bounds([obj for obj in imported if obj.type == "MESH" and obj.parent == armature])
    for obj in imported:
        if obj.type != "ARMATURE":
            bpy.data.objects.remove(obj, do_unlink=True)
    armature.animation_data_clear()
    for action in list(bpy.data.actions):
        bpy.data.actions.remove(action)
    for bone in armature.pose.bones:
        bone.matrix_basis = Matrix.Identity(4)
    return armature, max(high.z - low.z, 1e-6)


def autorig(meshes: list, skeleton_path: str, height: float, bind_pose: str = "auto") -> dict:
    """Binds the meshes to the standard skeleton, fitted to the model's height, with automatic (heat) weights.
    Supports both T-pose and A-pose meshes while keeping the exported skeleton in exact UAL T-pose rest pose."""
    armature, mannequin_height = import_standard_skeleton(skeleton_path)
    root = armature
    while root.parent:
        root = root.parent
    root.matrix_world = Matrix.Scale(height / mannequin_height, 4) @ root.matrix_world
    bpy.context.view_layer.update()
    neck_height = find_neck_height(meshes, height)
    refitted = fit_to_proportions(armature, neck_height, height)
    bpy.context.view_layer.update()

    for mesh in meshes:  # heat weighting needs a closed, clean surface
        select_only([mesh])
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.remove_doubles(threshold=0.0005)
        bpy.ops.object.mode_set(mode="OBJECT")

    detected_deg = detect_arm_drop_degrees(meshes, armature, height)
    use_apose = (
        bind_pose == "apose"
        or (bind_pose == "auto" and APOSE_AUTO_RANGE[0] <= detected_deg <= APOSE_AUTO_RANGE[1])
    )
    applied_drop_deg = 0.0
    arm_leaks_fixed = 0
    has_arms = all(name in armature.data.bones for name in ARM_BONES)
    if use_apose and has_arms:
        applied_drop_deg = max(24.0, min(APOSE_MAX_DEG, detected_deg)) if APOSE_AUTO_RANGE[0] <= detected_deg <= APOSE_AUTO_RANGE[1] else APOSE_DEFAULT_DEG
    # 1. Keep the exact UAL T-pose rest: the skeleton is exported in it (only fitted limb lengths change)
    select_only([armature], active=armature)
    bpy.ops.object.mode_set(mode="EDIT")
    saved_tpose = {b.name: (b.head.copy(), b.tail.copy(), b.roll) for b in armature.data.edit_bones}
    bpy.ops.object.mode_set(mode="OBJECT")
    saved_matrices = {bone.name: bone.matrix_local.copy() for bone in armature.data.bones}

    # 2. Lower the arms into the mesh's A-pose, fit every limb onto the mesh's real joints and make that the rest
    #    pose, so heat weights bend the mesh where the body really bends
    if applied_drop_deg > 0.0:
        _rotate_upperarms_pose(armature, applied_drop_deg)
    select_only([armature], active=armature)
    limbs = fit_limbs(armature, meshes, height, saved_matrices)

    select_only(meshes + [armature], active=armature)
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    if applied_drop_deg > 0.0:
        arm_leaks_fixed = remove_arm_weight_leaks(meshes, height)
    assign_nearest_bone_weights(meshes, armature)

    # 3. Pose the bones back to the T-pose directions (fitted lengths), bake the mesh there and make it the rest
    rest = rest_lengths_for_tpose(saved_tpose, limbs["lengths"], armature)
    select_only([armature], active=armature)
    pose_to_rest(armature, rest, saved_matrices)
    for mesh in meshes:
        select_only([mesh], active=mesh)
        for mod in list(mesh.modifiers):
            if mod.type == "ARMATURE":
                bpy.ops.object.modifier_apply(modifier=mod.name)
    select_only([armature], active=armature)
    bpy.ops.object.mode_set(mode="POSE")
    for pb in armature.pose.bones:
        pb.matrix_basis = Matrix.Identity(4)
    bpy.ops.object.mode_set(mode="EDIT")
    for b in armature.data.edit_bones:
        b.use_connect = False
    for b in armature.data.edit_bones:
        b.head, b.tail, b.roll = rest[b.name]
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.context.view_layer.update()
    for mesh in meshes:
        mod = mesh.modifiers.new("Armature", "ARMATURE")
        mod.object = armature

    unweighted = 0
    for mesh in meshes:
        for vertex in mesh.data.vertices:
            if not any(group.weight > 0.0 for group in vertex.groups):
                unweighted += 1
    return {
        "bones": len(armature.data.bones),
        "unweighted_vertices": unweighted,
        "neck_height": round(neck_height / height, 3),
        "big_head_fit": refitted,
        "bind_pose": "apose" if applied_drop_deg > 0 else "tpose",
        "arm_drop_deg": round(applied_drop_deg, 1),
        "detected_arm_drop_deg": round(detected_deg, 1),
        "arm_weight_leaks_fixed": arm_leaks_fixed,
        "fitted_limbs": limbs["fitted_chains"],
        "palm_rolls": limbs.get("palm_rolls", {}),
    }


def limit_texture_size(max_size: int) -> int:
    """Shrinks textures above the category budget (e.g. Tripo's 8K maps) so later Blender steps and the game stay light."""
    resized = 0
    for image in bpy.data.images:
        width, height = image.size
        if max_size <= 0 or max(width, height) <= max_size:
            continue
        ratio = max_size / max(width, height)
        image.scale(max(1, round(width * ratio)), max(1, round(height * ratio)))
        image.pack()  # re-pack the scaled pixels, otherwise the exporter writes the original 8K bytes
        resized += 1
    return resized


def main() -> None:
    options = parse_args()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    imported = import_glb(options["input"])
    meshes = [obj for obj in imported if obj.type == "MESH"]
    if not meshes:
        raise SystemExit("no mesh in " + options["input"])
    report = {"triangles_before": triangle_count(meshes)}
    report["max_texture_size"] = int(options.get("max-texture", "2048"))
    report["textures_resized"] = limit_texture_size(report["max_texture_size"])
    rig_template = options.get("rig-template", "")
    rig_wanted = options["autorig"] == "1" or bool(rig_template)
    had_rig = any(obj.type == "ARMATURE" for obj in imported)
    packs = [path for path in options.get("animation-packs", "").split(",") if path]
    if packs and had_rig and not rig_wanted:
        armature = next(obj for obj in imported if obj.type == "ARMATURE")
        report["pack_animations"] = len(merge_animation_packs(packs, armature))
    protect_details = options.get("protect-details", "1") == "1"
    bake_normals = options.get("bake-normals", "1") == "1"
    target_height = float(options["height"])
    max_tris = int(options["max-triangles"])

    original_rig = read_original_rig(imported) if rig_wanted and not rig_template else None
    joints = original_rig["joints"] if original_rig else {}
    if rig_wanted:
        meshes = strip_rig(imported, keep_weights=original_rig is not None)
    roots = [obj for obj in bpy.data.objects if obj.parent is None]
    report["scale"] = normalize(roots, meshes, target_height, float(options["yaw"]))
    report["height"] = round(target_height, 3)
    if joints:  # the old armature is gone: the joints follow the meshes' own move
        joints = {name: meshes[0].matrix_world @ joint for name, joint in joints.items()}
        original_rig["joints"] = joints

    if rig_wanted:
        select_only(meshes)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        report["normal_map_baked"] = decimate(meshes, max_tris, height=target_height, protect_details=protect_details, bake_normals=bake_normals)
        report["detail_protected"] = protect_details
        if rig_template:
            _, bind_report = bind_to_template(meshes, rig_template, 0.0, target_height,
                                              float(options.get("template-arm-drop", "45")),
                                              float(options.get("template-palm-roll", "-90")))
            report.update(bind_report)
        elif joints:
            armature, mannequin_height = import_standard_skeleton(options["skeleton"])
            report.update(bind_with_original_weights(meshes, original_rig, armature, target_height, mannequin_height))
        else:
            report.update(autorig(meshes, options["skeleton"], target_height, options.get("bind-pose", "auto")))
        report["skeleton"] = "standard"
    else:
        if not had_rig:
            select_only(meshes)
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            report["normal_map_baked"] = decimate(meshes, max_tris, height=target_height, protect_details=protect_details, bake_normals=bake_normals)
            report["detail_protected"] = protect_details
        # A body that already comes on the UAL skeleton (Quaternius characters) takes every library clip as it is
        report["skeleton"] = "standard" if has_ual_rig(imported) and not packs else "own" if had_rig else "none"
    report["triangles_after"] = triangle_count(meshes)
    report["animations"] = sorted(action.name for action in bpy.data.actions)

    bpy.ops.export_scene.gltf(
        filepath=options["output"],
        export_format="GLB",
        export_yup=True,
        export_animations=bool(report["animations"]),
        export_animation_mode="NLA_TRACKS" if report.get("pack_animations") else "ACTIONS",
        # bound in its sculpted pose, stored standing in the T-pose the clips expect (see original_rig)
        export_rest_position_armature=report.get("bind_pose") != "sculpted",
    )
    with open(options["report"], "w", encoding="utf-8") as report_file:
        json.dump(report, report_file, indent=2)
    print("MODEL STUDIO:", json.dumps(report))


main()
