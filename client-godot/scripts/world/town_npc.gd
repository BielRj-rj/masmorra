class_name TownNpc
extends StaticBody3D

## A Lobby NPC: LPC sprite standing in the square (solid, the hero walks around it), name tag, and the lines the
## dialogue balloon shows. It turns to face the hero who comes close, like in the Web Reino.

const LightingPresets := preload("res://scripts/world/lighting_presets.gd")
const FACE_DISTANCE := 5.0
## LPC sheet rows: up, left, down, right.
const ROW_UP := 0
const ROW_LEFT := 1
const ROW_DOWN := 2
const ROW_RIGHT := 3

var npc_id: String = ""
var display_name: String = ""
var role_label: String = ""
var lines: PackedStringArray = []

var _sprite: Sprite3D
var _hero: Node3D

static func create(info: Dictionary, hero: Node3D) -> TownNpc:
	var npc := TownNpc.new()
	npc.npc_id = str(info["id"])
	npc.display_name = str(info["name"])
	npc.role_label = str(info["role"])
	npc.lines = PackedStringArray(info["lines"])
	npc.position = info["pos"]
	npc._hero = hero
	npc._build(load(str(info["sheet"])))
	return npc

func _build(sheet: Texture2D) -> void:
	var shape := CollisionShape3D.new()
	var capsule := CapsuleShape3D.new()
	capsule.radius = 0.45
	capsule.height = 1.8
	shape.shape = capsule
	shape.position.y = 0.9
	add_child(shape)
	add_child(LightingPresets.create_contact_shadow(0.56))

	_sprite = Sprite3D.new()
	_sprite.texture = sheet
	_sprite.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	_sprite.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	_sprite.shaded = true
	_sprite.double_sided = true
	_sprite.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	_sprite.pixel_size = 0.039
	_sprite.offset.y = 29.0
	_sprite.rotation_degrees.x = -20.0
	_sprite.hframes = 9
	_sprite.vframes = 4
	_sprite.frame = ROW_DOWN * 9
	add_child(_sprite)

	var tag := Label3D.new()
	tag.text = display_name
	tag.font_size = 34
	tag.outline_size = 8
	tag.modulate = Color(1.0, 0.9, 0.55)
	tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	tag.no_depth_test = true
	tag.position.y = 2.75
	add_child(tag)

func _process(_delta: float) -> void:
	if _hero == null or not is_instance_valid(_hero):
		return
	var to_hero := _hero.global_position - global_position
	if to_hero.length() > FACE_DISTANCE:
		_sprite.frame = ROW_DOWN * 9
		return
	if absf(to_hero.x) > absf(to_hero.z):
		_sprite.frame = (ROW_RIGHT if to_hero.x > 0.0 else ROW_LEFT) * 9
	else:
		_sprite.frame = (ROW_DOWN if to_hero.z > 0.0 else ROW_UP) * 9
