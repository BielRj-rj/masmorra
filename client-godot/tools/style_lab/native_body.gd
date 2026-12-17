class_name NativeBody
extends Node3D

## A third-party character that keeps its own skeleton (ferramentas-arte/style-lineup), moved by the game's library
## clips. It answers one question for the art pipeline: can another pack's body reuse the hero's animations? Each
## bone is matched to a name of SkeletonProfileHumanoid, as a BoneMap does in the import dock, and turns away from its
## own rest as much as the library's bone turns away from its rest.

const FINGERS := {"Thumb": "thumb", "Index": "index", "Middle": "middle", "Ring": "ring", "Little": "pinky"}
const SIDES := {"Left": "l", "Right": "r"}
## Profile bone -> bone, "%s" standing for the side. Fingers are added by _finger_names().
const LIBRARY_BONES := {
	"Hips": "pelvis", "Spine": "spine_01", "Chest": "spine_02", "UpperChest": "spine_03", "Neck": "neck_01", "Head": "Head",
	"Shoulder": "clavicle_%s", "UpperArm": "upperarm_%s", "LowerArm": "lowerarm_%s", "Hand": "hand_%s",
	"UpperLeg": "thigh_%s", "LowerLeg": "calf_%s", "Foot": "foot_%s", "Toes": "ball_%s",
}
const WARRIOR_BONES := {
	"Hips": "DEF-spine", "Spine": "DEF-spine.001", "Chest": "DEF-spine.002", "UpperChest": "DEF-spine.003", "Neck": "DEF-spine.004", "Head": "DEF-spine.006",
	"Shoulder": "DEF-shoulder.%s", "UpperArm": "DEF-upper_arm.%s", "LowerArm": "DEF-forearm.%s", "Hand": "DEF-hand.%s",
	"UpperLeg": "DEF-thigh.%s", "LowerLeg": "DEF-shin.%s", "Foot": "DEF-foot.%s", "Toes": "DEF-toe.%s",
}
const SKELETONS := {
	"library": {"bones": LIBRARY_BONES, "finger": "%s_0%d_%s", "upper_case_side": false},
	"warrior": {"bones": WARRIOR_BONES, "finger": "DEF-f_%s.0%d.%s", "thumb": "DEF-%s.0%d.%s", "upper_case_side": true},
}
## Limbs (and fingers) have their rest direction matched to the library's T-pose before anything moves: these packs
## rest with the arms hanging (A-pose). The other bones stand alike, and the soles must stay flat.
const NEXT_IN_LIMB := {"UpperArm": "LowerArm", "LowerArm": "Hand", "Hand": "MiddleProximal", "UpperLeg": "LowerLeg", "LowerLeg": "Foot"}

var source: CharacterRig # hidden: plays the library clips
var skeleton: Skeleton3D
var _bone_count := 0
var _source_bones: Array[int] = [] # per bone of the body: the library bone it follows, -1 when it has none
var _references: Array[Quaternion] = [] # per bone: its rotation when the library stands in its T-pose
var _source_rests: Array[Quaternion] = []
var _hips := -1
var _hips_ratio := 1.0

## Profile bone -> bone name of that kind of skeleton.
static func bone_names(kind: String) -> Dictionary:
	var config: Dictionary = SKELETONS[kind]
	var names := {}
	for bone: String in config["bones"]:
		var pattern: String = config["bones"][bone]
		if not pattern.contains("%s"):
			names[bone] = pattern
			continue
		for side: String in SIDES:
			names[side + bone] = pattern % _side_letter(config, side)
	for side: String in SIDES:
		for finger: String in FINGERS:
			var joints := ["Metacarpal", "Proximal", "Distal"] if finger == "Thumb" else ["Proximal", "Intermediate", "Distal"]
			var pattern: String = config.get("thumb", config["finger"]) if finger == "Thumb" else config["finger"]
			for joint in joints.size():
				names[side + finger + joints[joint]] = pattern % [FINGERS[finger], joint + 1, _side_letter(config, side)]
	return names

static func _side_letter(config: Dictionary, side: String) -> String:
	return SIDES[side].to_upper() if config["upper_case_side"] else SIDES[side]

## Loads the .glb the line-up's build.sh wrote. `kind`: a key of SKELETONS.
func setup(file: String, kind: String) -> bool:
	var scene := StudioCreature._load_glb(file)
	if scene == null:
		return false
	add_child(scene)
	skeleton = scene.find_children("*", "Skeleton3D", true, false)[0]
	for mesh: MeshInstance3D in scene.find_children("*", "MeshInstance3D", true, false):
		mesh.set_layer_mask_value(LightingStyles.CHARACTER_LAYER, true)
	source = CharacterRig.new()
	add_child(source)
	source.build({"parts": []}, true)
	source.visible = false
	_match_bones(bone_names(kind), bone_names("library"))
	source.player.mixer_applied.connect(_follow)
	return true

func play(clip: String) -> void:
	source.player.play(clip)

func triangles() -> int:
	var total := 0
	for mesh: MeshInstance3D in find_children("*", "MeshInstance3D", true, false):
		total += mesh.mesh.get_faces().size() / 3
	return total

## Profile bones the body has none for.
static func missing_bones(target: Skeleton3D, kind: String) -> Array[String]:
	var profile := SkeletonProfileHumanoid.new()
	var names := bone_names(kind)
	var missing: Array[String] = []
	for index in profile.bone_size:
		var bone := profile.get_bone_name(index)
		if not names.has(bone) or target.find_bone(names[bone]) < 0:
			missing.append(str(bone))
	return missing

func _match_bones(own_names: Dictionary, library_names: Dictionary) -> void:
	var library := source.skeleton
	_bone_count = skeleton.get_bone_count()
	_source_bones.resize(_bone_count)
	_source_bones.fill(-1)
	_references.resize(_bone_count)
	_source_rests.resize(_bone_count)
	for profile_bone: String in own_names:
		var own := skeleton.find_bone(own_names[profile_bone])
		var followed := library.find_bone(library_names.get(profile_bone, ""))
		if own < 0 or followed < 0:
			continue
		_source_bones[own] = followed
		_source_rests[own] = _rotation(library.get_bone_global_rest(followed))
		_references[own] = _alignment(profile_bone, own_names, library_names) * _rotation(skeleton.get_bone_global_rest(own))
		if profile_bone == "Hips":
			_hips = own
			_hips_ratio = skeleton.get_bone_global_rest(own).origin.y / library.get_bone_global_rest(followed).origin.y

static func _rotation(transform: Transform3D) -> Quaternion:
	return transform.basis.get_rotation_quaternion()

## The turn that brings a limb from the body's rest to the library's.
func _alignment(profile_bone: String, own_names: Dictionary, library_names: Dictionary) -> Quaternion:
	for side: String in SIDES:
		var bone := profile_bone.trim_prefix(side)
		if bone == profile_bone:
			continue
		var ends := [side + bone, side + str(NEXT_IN_LIMB.get(bone, ""))]
		for finger: String in FINGERS: # some hands rest half closed: without this they would close twice
			if bone.begins_with(finger):
				ends = _finger_segment(side + finger, bone.trim_prefix(finger))
		if not own_names.has(ends[1]):
			return Quaternion.IDENTITY
		return Quaternion(_direction(skeleton, own_names, ends), _direction(source.skeleton, library_names, ends))
	return Quaternion.IDENTITY

## The joint and the next one; a fingertip, which has no next, turns with the segment before it.
static func _finger_segment(finger: String, joint: String) -> Array:
	var joints := ["Metacarpal", "Proximal", "Distal"] if finger.ends_with("Thumb") else ["Proximal", "Intermediate", "Distal"]
	var from := mini(joints.find(joint), 1)
	return [finger + joints[from], finger + joints[from + 1]]

static func _direction(of: Skeleton3D, names: Dictionary, ends: Array) -> Vector3:
	var from := of.get_bone_global_rest(of.find_bone(names[ends[0]])).origin
	return from.direction_to(of.get_bone_global_rest(of.find_bone(names[ends[1]])).origin)

## Runs after each animation step. Parents come before children, so each bone's global rotation is known in time.
func _follow() -> void:
	var library := source.skeleton
	var rotations: Array[Quaternion] = []
	rotations.resize(_bone_count)
	for bone in _bone_count:
		var parent := skeleton.get_bone_parent(bone)
		var above := rotations[parent] if parent >= 0 else Quaternion.IDENTITY
		var followed := _source_bones[bone]
		if followed < 0:
			rotations[bone] = above * _rotation(skeleton.get_bone_rest(bone))
			continue
		var turn := _rotation(library.get_bone_global_pose(followed)) * _source_rests[bone].inverse()
		rotations[bone] = turn * _references[bone]
		skeleton.set_bone_pose_rotation(bone, above.inverse() * rotations[bone])
	if _hips >= 0:
		var followed := _source_bones[_hips]
		var travel := library.get_bone_global_pose(followed).origin - library.get_bone_global_rest(followed).origin
		var parent := skeleton.get_bone_parent(_hips)
		var above := skeleton.get_bone_global_rest(parent) if parent >= 0 else Transform3D.IDENTITY
		skeleton.set_bone_pose_position(_hips, above.affine_inverse() * (skeleton.get_bone_global_rest(_hips).origin + travel * _hips_ratio))
