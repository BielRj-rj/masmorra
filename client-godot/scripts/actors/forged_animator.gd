class_name ForgedAnimator
extends RefCounted

## Plays the sheets made by the Sprite Forge (tools/sprite_forge) on a Sprite3D, in 8 directions.

const COMBO := HeroActionState.COMBO
const PIXEL_SCALE := 1.28 # world units per modelled meter, matching the other hero styles
const GROUND_CLEARANCE := 1.9 # how far attacks move towards the camera to stay above the floor

var sprite: Sprite3D
var state: HeroActionState
var pixels_per_meter: float
var sheets: Dictionary = {}
var direction_row: int = 0 # 0 = towards the camera, then 45 degree steps to the screen's right
var current: String:
	get: return state.current

func _init(target: Sprite3D, folder: String) -> void:
	sprite = target
	var manifest := HeroActionState.load_manifest(folder)
	pixels_per_meter = manifest["pixelsPerMeter"]
	state = HeroActionState.new(manifest["animations"])
	for action: String in state.animations:
		sheets[action] = load(folder.path_join(state.animations[action]["sheet"]))

func face(direction: Vector3) -> void:
	direction_row = posmod(roundi(atan2(direction.x, direction.z) / (TAU / 8.0)), 8)

func is_attacking() -> bool:
	return state.is_attacking()

func attack() -> Dictionary:
	var timing := state.attack()
	_show()
	return timing

func advance(delta: float, moving: bool, _velocity := Vector3.ZERO) -> void:
	state.advance(delta, moving)
	_show()

## Low swings reach below the feet and would sink into the ground. Sliding the sprite along the camera ray
## (and shrinking it to match) lifts it off the floor without changing where it appears on screen.
func clear_ground(camera: Camera3D, feet: Vector3) -> void:
	sprite.position = Vector3.ZERO
	sprite.scale = Vector3.ONE
	if camera and is_attacking():
		var to_camera := camera.global_position - feet
		sprite.position = to_camera.normalized() * GROUND_CLEARANCE
		if camera.projection == Camera3D.PROJECTION_PERSPECTIVE:
			sprite.scale = Vector3.ONE * (1.0 - GROUND_CLEARANCE / to_camera.length())

func _show() -> void:
	var config: Dictionary = state.animations[state.current]
	var frames := int(config["frames"])
	var frame := int(state.elapsed / float(config["seconds"]) * frames)
	frame = frame % frames if bool(config["loop"]) else mini(frame, frames - 1)
	if sprite.texture != sheets[state.current]:
		sprite.frame = 0
		sprite.texture = sheets[state.current]
		sprite.hframes = frames
		sprite.vframes = 8
	sprite.pixel_size = PIXEL_SCALE / pixels_per_meter
	sprite.offset.y = float(config["feetBelowCenter"])
	sprite.frame = direction_row * frames + frame
