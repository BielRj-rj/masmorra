extends Node3D

## Projétil 2.5D com iluminação própria (Mago, Arqueiro, Curandeiro) — sem lambdas recursivas.

signal hit_enemy(strength: float)

var dir: Vector3 = Vector3.FORWARD
var speed: float = 18.0
var life: float = 0.85
var base_dmg: int = 26
var color: Color = Color.WHITE
var fx_path: String = "res://assets/sprites/fx_fire.png"
var age: float = 0.0

func _ready() -> void:
	var spr := Sprite3D.new()
	spr.texture = load(fx_path)
	var is_hades := fx_path.contains("hades")
	spr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS if is_hades else BaseMaterial3D.TEXTURE_FILTER_NEAREST
	spr.pixel_size = 0.0085 if is_hades else 0.048
	spr.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	spr.modulate = color * 1.6
	add_child(spr)

	var light := OmniLight3D.new()
	light.light_color = color
	light.light_energy = 2.0
	light.omni_range = 4.6
	add_child(light)

func _process(delta: float) -> void:
	age += delta
	global_position += dir * speed * delta
	if age >= life:
		queue_free()
		return
	for node in get_tree().get_nodes_in_group("enemies"):
		if not is_instance_valid(node) or not node.alive:
			continue
		var enemy_node := node as Node3D
		var d: Vector3 = global_position - enemy_node.global_position
		d.y = 0.0
		if d.length() < 0.95:
			var crit := randf() < 0.22
			var dmg := int(base_dmg * (1.7 if crit else randf_range(0.9, 1.15)))
			node.take_damage(dmg, dir * 6.5, crit)
			hit_enemy.emit(0.18)
			queue_free()
			return
