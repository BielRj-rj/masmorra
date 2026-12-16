class_name RotationOnlyRetarget
extends SkeletonModifier3D

## Rotation-only retargeting after the animation: the shared library clips key every bone's position and scale for
## a regular human, which would stretch a refitted skeleton (big head, short legs) back to human proportions. This
## puts each bone back at its own rest length and keeps only the clip's rotations, plus the hips' travel scaled to
## this body's hip height.

const HIP_BONE := "pelvis"

var hip_bone: int = -1
var hip_ratio: float = 1.0

## `library_hip_rest`: the hips' rest position in the animation library's skeleton.
func setup(library_hip_rest: Vector3) -> void:
	var target := get_skeleton()
	hip_bone = target.find_bone(HIP_BONE)
	if hip_bone >= 0 and library_hip_rest.length() > 0.0:
		hip_ratio = target.get_bone_rest(hip_bone).origin.length() / library_hip_rest.length()

func _process_modification_with_delta(_delta: float) -> void:
	var target := get_skeleton()
	if target == null:
		return
	for bone in target.get_bone_count():
		if bone == hip_bone:
			target.set_bone_pose_position(bone, target.get_bone_pose_position(bone) * hip_ratio)
		elif target.get_bone_parent(bone) >= 0:
			target.set_bone_pose_position(bone, target.get_bone_rest(bone).origin)
		target.set_bone_pose_scale(bone, Vector3.ONE)
