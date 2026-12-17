class_name CloseUpView
extends RefCounted

## The hero's follow camera in Mundo 0, from the game's high view down to the face. Zooming in past CLOSE_FROM lowers
## the camera and raises its aim to the head, so the body is seen from the front instead of from above; up close it
## can also turn around the hero and slide up and down it. Zooming out brings the game view back.

const NEAREST := 0.055 # zoom at which the face fills the screen
const FARTHEST := 1.55
const CLOSE_FROM := 0.35
const STEP := 1.14 # zoom factor of one wheel notch
const GAME_PITCH := deg_to_rad(42.4)
const CLOSE_PITCH := deg_to_rad(5.0)
const GAME_AIM_HEIGHT := 0.8 # world units above the ground
const FACE_HEIGHT := 2.05
const FEET_HEIGHT := 0.1
const TURN_PER_PIXEL := 0.008
const SLIDE_PER_PIXEL := 0.005

var zoom: float = 1.0
var turn: float = 0.0 # radians around the hero
var slide: float = 0.0 # world units from the aim height

func zoom_by(notches: int) -> void:
	zoom = clampf(zoom * pow(STEP, notches), NEAREST, FARTHEST)
	_release_when_far()

func set_zoom(value: float) -> void:
	zoom = clampf(value, NEAREST, FARTHEST)
	_release_when_far()

func is_close() -> bool:
	return zoom < CLOSE_FROM

## 0 in the game view, 1 at the face.
func closeness() -> float:
	return clampf(inverse_lerp(CLOSE_FROM, NEAREST, zoom), 0.0, 1.0)

func drag(pixels: Vector2) -> void:
	if is_close():
		turn_by(-pixels.x * TURN_PER_PIXEL)
		var aim := _base_aim_height()
		slide = clampf(slide + pixels.y * SLIDE_PER_PIXEL, FEET_HEIGHT - aim, FACE_HEIGHT - aim)

func turn_by(radians: float) -> void:
	if is_close():
		turn = wrapf(turn + radians, -PI, PI)

func aim_height() -> float:
	return clampf(_base_aim_height() + slide, FEET_HEIGHT, FACE_HEIGHT)

## From the aim point to the camera.
func offset(distance: float) -> Vector3:
	var pitch := lerpf(GAME_PITCH, CLOSE_PITCH, closeness())
	return Vector3(0.0, sin(pitch), cos(pitch)).rotated(Vector3.UP, turn) * distance

func _base_aim_height() -> float:
	return lerpf(GAME_AIM_HEIGHT, FACE_HEIGHT, closeness())

func _release_when_far() -> void:
	if not is_close():
		turn = 0.0
		slide = 0.0
