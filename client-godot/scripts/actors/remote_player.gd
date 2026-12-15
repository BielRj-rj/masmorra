extends Node3D

## Jogador remoto online (vindo do WebSocket /ws — funciona inclusive cross-play Web <-> Godot).

const LightingPresets := preload("res://scripts/world/lighting_presets.gd")

const WALK_SHEETS := {
	"guerreiro": "res://assets/sprites/guerreiro_walk.png",
	"mago": "res://assets/sprites/mago_walk.png",
	"arqueiro": "res://assets/sprites/arqueiro_walk.png",
	"assassino": "res://assets/sprites/assassino_walk.png",
	"curandeiro": "res://assets/sprites/curandeiro_walk.png",
}

var target_pos: Vector3 = Vector3.ZERO
var current_cls: String = ""
var dir_row: int = 2
var moving: bool = false
var anim_t: float = 0.0

var sprite: Sprite3D
var label: Label3D

func _ready() -> void:
	add_child(LightingPresets.create_contact_shadow(0.56))
	sprite = Sprite3D.new()
	sprite.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	sprite.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	sprite.shaded = true
	sprite.double_sided = true
	sprite.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	sprite.pixel_size = 0.039
	sprite.offset.y = 29.0
	sprite.rotation_degrees.x = -20.0
	sprite.hframes = 9
	sprite.vframes = 4
	add_child(sprite)

	label = Label3D.new()
	label.font_size = 34
	label.outline_size = 8
	label.modulate = Color(0.60, 0.84, 1.0)
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.position.y = 2.65
	add_child(label)

func apply_snapshot(snap: Dictionary, immediate: bool = false) -> void:
	var x2d := float(snap.get("x", 480.0))
	var y2d := float(snap.get("y", 660.0))
	target_pos = GameState.town2d_to_godot(x2d, y2d)
	if immediate:
		global_position = target_pos

	var cls := str(snap.get("cls", "guerreiro"))
	if not WALK_SHEETS.has(cls):
		cls = "guerreiro"
	if cls != current_cls:
		current_cls = cls
		sprite.texture = load(WALK_SHEETS[cls])

	dir_row = clampi(int(snap.get("dir", 2)), 0, 3)
	moving = bool(snap.get("mv", false))

	var tag := str(snap.get("tag", ""))
	var display_name := str(snap.get("name", snap.get("user", "Jogador")))
	var lv := maxi(1, int(snap.get("lv", 1)))
	label.text = ("%s%s · Nv %d" % [("[%s] " % tag) if tag != "" else "", display_name, lv])

func _process(delta: float) -> void:
	global_position = global_position.lerp(target_pos, minf(1.0, delta * 10.0))
	if moving or global_position.distance_to(target_pos) > 0.15:
		anim_t += delta * 10.0
		sprite.frame = dir_row * 9 + (1 + (int(anim_t) % 8))
	else:
		sprite.frame = dir_row * 9
