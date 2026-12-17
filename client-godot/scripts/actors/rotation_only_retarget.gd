class_name RotationOnlyRetarget
extends SkeletonModifier3D

## Plays the shared library clips on a body with other proportions, after the animation. The clips store every bone's
## absolute position, rotation and scale for the library's mannequin:
## - positions and scales would stretch a refitted skeleton (big head, short legs) back to human proportions, so each
##   bone keeps its own rest length and only the hips travel, scaled to this body's hip height;
## - rotations would force the mannequin's rest angles on the body: the Quaternius bodies stand with a chest bone 11
##   degrees off the mannequin's, so copied angles hunched their back and craned the neck forward. Each bone instead
##   turns away from its own rest as much as the mannequin's bone turns away from its rest.

const HIP_BONE := "pelvis"

var hip_bone: int = -1
var hip_ratio: float = 1.0
var _before: Array[Quaternion] = [] # per bone: local pose = before * clip rotation * after
var _after: Array[Quaternion] = []

## Local rests of the library's skeleton by bone name; call it before the body's own rests are copied over them.
static func read_rests(library: Skeleton3D) -> Dictionary:
	var rests := {}
	for bone in library.get_bone_count():
		rests[library.get_bone_name(bone)] = {"local": library.get_bone_rest(bone), "global": library.get_bone_global_rest(bone)}
	return rests

## `library_rests`: from read_rests().
func setup(library_rests: Dictionary) -> void:
	var target := get_skeleton()
	hip_bone = target.find_bone(HIP_BONE)
	if hip_bone >= 0 and library_rests.has(HIP_BONE):
		hip_ratio = target.get_bone_rest(hip_bone).origin.length() / (library_rests[HIP_BONE]["local"] as Transform3D).origin.length()
	_before.clear()
	_after.clear()
	for bone in target.get_bone_count():
		var parent := target.get_bone_parent(bone)
		var own_offset := _rest_offset(target, bone, library_rests)
		_before.append(_rest_offset(target, parent, library_rests).inverse() if parent >= 0 else Quaternion.IDENTITY)
		_after.append(own_offset)

## Rotation from the library's rest of a bone to the body's, in the bone's own space.
static func _rest_offset(target: Skeleton3D, bone: int, library_rests: Dictionary) -> Quaternion:
	var bone_name := target.get_bone_name(bone)
	if not library_rests.has(bone_name):
		return Quaternion.IDENTITY
	var library_rest := (library_rests[bone_name]["global"] as Transform3D).basis.get_rotation_quaternion()
	return library_rest.inverse() * target.get_bone_global_rest(bone).basis.get_rotation_quaternion()

func _process_modification_with_delta(_delta: float) -> void:
	var target := get_skeleton()
	if target == null:
		return
	for bone in target.get_bone_count():
		if bone == hip_bone:
			target.set_bone_pose_position(bone, target.get_bone_pose_position(bone) * hip_ratio)
		elif target.get_bone_parent(bone) >= 0:
			target.set_bone_pose_position(bone, target.get_bone_rest(bone).origin)
		target.set_bone_pose_rotation(bone, _before[bone] * target.get_bone_pose_rotation(bone) * _after[bone])
		target.set_bone_pose_scale(bone, Vector3.ONE)
