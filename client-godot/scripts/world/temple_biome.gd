class_name TempleBiome
extends Node3D

## Mundo 0's temple courtyard, one test scenery for the "Estilizado Planar (PBR leve)" art direction, made from scratch instead of
## converted from packs. Scenery from ferramentas-arte/martial-temple/build_temple.py; three rivals wait in guard.

const SCENERY := "res://assets/biomes/martial/temple.glb"
const OUTFIT := {"Torso": "campones_torso", "Legs": "campones_legs", "Feet": "campones_feet"}
const RIVALS := [
	{"at": Vector3(3.6, 0.0, 3.2), "hair": "cabelo_repartido", "hair_color": Color(0.05, 0.05, 0.06), "torso": Color(0.6, 0.56, 0.48)},
	{"at": Vector3(-2.7, 0.0, 2.0), "hair": "", "hair_color": Color.BLACK, "torso": Color(0.5, 0.2, 0.07)},
	{"at": Vector3(0.8, 0.0, -1.2), "hair": "cabelo_repartido", "hair_color": Color(0.34, 0.33, 0.32), "torso": Color(0.09, 0.2, 0.19)},
]

var rivals: Array[PlayerBody] = []

func _ready() -> void:
	add_child(load(SCENERY).instantiate())
	for rival: Dictionary in RIVALS:
		_place_rival(rival)

func _place_rival(look: Dictionary) -> void:
	var body := PlayerBody.new()
	body.outfit_colors = {"Torso": look["torso"], "Hair": look["hair_color"]}
	add_child(body)
	if not body.setup(PlayerBody.model_slug("m", PlayerBody.PLANAR_VARIANT)):
		body.queue_free()
		return
	body.position = look["at"]
	body.scale = Vector3.ONE * ForgedAnimator.PIXEL_SCALE
	body.set_hair_color(look["hair_color"])
	body.dress(OUTFIT.merged({"Hair": look["hair"]}) if look["hair"] != "" else OUTFIT)
	body.set_combat_stance(true)
	body.set_weapon_visible(false)
	rivals.append(body)

## The rivals keep facing whoever walks into the courtyard.
func face(point: Vector3) -> void:
	for body in rivals:
		var offset := point - body.global_position
		body.rotation.y = atan2(offset.x, offset.z)
