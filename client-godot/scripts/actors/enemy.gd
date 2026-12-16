class_name Enemy
extends CharacterBody3D

## Inimigo 2.5D ou Boneco de Treino (Mundo 0 / Limbo):
## - kind == "dummy": HP infinito, imóvel, mede DPS numa janela móvel de 5s + último golpe.
## - kind == "slime" | "skeleton" | "bat": perseguição leve, knockback, flash, dano flutuante e respawn.

@export var kind: String = "slime"
## Monster kinds drawn by a Model Studio model (assets/model_studio/models/<slug>/) when it exists, instead of the sprite.
const STUDIO_MODELS := {"skeleton": "esqueleto"}
const ATTACK_SHOW_RANGE := 1.7
const ATTACK_SHOW_SECONDS := 1.6
const BLOW_LANDS_FRACTION := 0.4 # without a measured "impactAt", the shown blow lands this far into the attack clip
const HEAVY_HITTER_HEIGHT := 2.0 # meters; creatures this tall knock the hero back instead of making it flinch
const CORPSE_LINGER_SECONDS := 0.8 # the fallen body stays this long after the death action ends
const RESPAWN_SECONDS := 3.5
@export var max_hp: int = 120
@export var move_speed: float = 2.6
@export var auto_respawn: bool = false

const LightingPresets := preload("res://scripts/world/lighting_presets.gd")

var hp: int = 120
var home_pos: Vector3 = Vector3.ZERO
var knockback: Vector3 = Vector3.ZERO
var flash_timer: float = 0.0
var anim_t: float = 0.0
var alive: bool = true
var respawn_timer: float = 0.0
var wander_dir: Vector3 = Vector3.ZERO
var wander_timer: float = 1.0
var is_flying: bool = false

# Telemetria de DPS para boneco de treino (janela 5s)
var hit_log: Array[Dictionary] = []
var last_hit_dmg: int = 0
var total_dmg: int = 0

var sprite: Sprite3D
var dummy_mesh: Node3D
var hp_bar: MeshInstance3D
var hp_fill: MeshInstance3D
var dps_label: Label3D
var creature: StudioCreature # 3D body from the Model Studio, when this kind has one
var attack_cooldown: float = 0.0
var death_timer: float = 0.0 # counts the death action down before the body is removed

func _ready() -> void:
	home_pos = global_position
	collision_layer = 2
	collision_mask = 1

	var col := CollisionShape3D.new()
	var shape := CylinderShape3D.new()
	shape.radius = 0.58
	shape.height = 1.6
	col.shape = shape
	col.position.y = 0.8
	add_child(col)
	add_child(LightingPresets.create_contact_shadow(0.52))

	if kind == "dummy":
		_build_dummy_visual()
		return

	sprite = Sprite3D.new()
	sprite.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	sprite.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	sprite.shaded = true
	sprite.double_sided = true
	sprite.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	sprite.rotation_degrees.x = -20.0

	match kind:
		"skeleton":
			sprite.texture = load("res://assets/sprites/esq_walk.png")
			sprite.hframes = 9
			sprite.vframes = 4
			sprite.pixel_size = 0.036
			sprite.offset.y = 29.0
			move_speed = 3.2
			max_hp = 160
		"bat":
			sprite.texture = load("res://assets/sprites/bat.png")
			sprite.hframes = 3
			sprite.vframes = 4
			sprite.pixel_size = 0.045
			sprite.offset.y = 26.0
			move_speed = 4.0
			max_hp = 85
			is_flying = true
		_:
			sprite.texture = load("res://assets/sprites/c_slime.png")
			sprite.hframes = 3
			sprite.vframes = 4
			sprite.pixel_size = 0.048
			sprite.offset.y = 14.0
			move_speed = 2.2
			max_hp = 110

	hp = max_hp
	add_child(sprite)
	_use_studio_model()

	var bg_mat := StandardMaterial3D.new()
	bg_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bg_mat.albedo_color = Color(0.08, 0.08, 0.12, 0.85)
	bg_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	hp_bar = MeshInstance3D.new()
	var bg_mesh := QuadMesh.new()
	bg_mesh.size = Vector2(1.1, 0.13)
	hp_bar.mesh = bg_mesh
	hp_bar.material_override = bg_mat
	hp_bar.position.y = 2.15 if kind == "skeleton" else 1.55
	if creature:
		hp_bar.position.y = creature.world_height(ForgedAnimator.PIXEL_SCALE) + 0.35
	hp_bar.rotation_degrees.x = -38.0
	add_child(hp_bar)

	var fill_mat := StandardMaterial3D.new()
	fill_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	fill_mat.albedo_color = Color(0.92, 0.25, 0.25)
	hp_fill = MeshInstance3D.new()
	var fill_mesh := QuadMesh.new()
	fill_mesh.size = Vector2(1.04, 0.08)
	hp_fill.mesh = fill_mesh
	hp_fill.material_override = fill_mat
	hp_fill.position = Vector3(0.0, 0.0, 0.01)
	hp_bar.add_child(hp_fill)

func _use_studio_model() -> void:
	var slug: String = STUDIO_MODELS.get(kind, "")
	if slug == "" or not StudioCreature.model_exists(slug):
		return
	var body := StudioCreature.new()
	body.scale = Vector3.ONE * ForgedAnimator.PIXEL_SCALE # same world scale as the 3D hero
	add_child(body)
	if not body.setup(slug):
		body.queue_free()
		return
	creature = body
	sprite.visible = false

func _build_dummy_visual() -> void:
	dummy_mesh = Node3D.new()
	add_child(dummy_mesh)

	var wood := StandardMaterial3D.new()
	wood.albedo_color = Color(0.48, 0.32, 0.18)
	var sack := StandardMaterial3D.new()
	sack.albedo_color = Color(0.86, 0.78, 0.62)

	var pole := MeshInstance3D.new()
	var pm := CylinderMesh.new()
	pm.top_radius = 0.09
	pm.bottom_radius = 0.11
	pm.height = 1.8
	pole.mesh = pm
	pole.material_override = wood
	pole.position.y = 0.9
	dummy_mesh.add_child(pole)

	var torso := MeshInstance3D.new()
	var tm := CylinderMesh.new()
	tm.top_radius = 0.36
	tm.bottom_radius = 0.32
	tm.height = 0.9
	torso.mesh = tm
	torso.material_override = sack
	torso.position.y = 1.3
	dummy_mesh.add_child(torso)

	var arms := MeshInstance3D.new()
	var am := BoxMesh.new()
	am.size = Vector3(1.3, 0.14, 0.14)
	arms.mesh = am
	arms.material_override = wood
	arms.position.y = 1.45
	dummy_mesh.add_child(arms)

	var head := MeshInstance3D.new()
	var hm := SphereMesh.new()
	hm.radius = 0.24
	hm.height = 0.48
	head.mesh = hm
	head.material_override = sack
	head.position.y = 2.0
	dummy_mesh.add_child(head)

	dps_label = Label3D.new()
	dps_label.text = "Boneco de Treino\nDPS: 0 · Último: —"
	dps_label.font_size = 44
	dps_label.pixel_size = 0.0052
	dps_label.outline_size = 10
	dps_label.modulate = Color(1.0, 0.90, 0.55)
	dps_label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	dps_label.position.y = 2.85
	add_child(dps_label)

func reset_dps() -> void:
	hit_log.clear()
	last_hit_dmg = 0
	total_dmg = 0
	if dps_label:
		dps_label.text = "Boneco de Treino\nDPS: 0 · Último: —"

func _physics_process(delta: float) -> void:
	if kind == "dummy":
		if dummy_mesh:
			dummy_mesh.rotation.z = lerpf(dummy_mesh.rotation.z, 0.0, minf(1.0, delta * 12.0))
			dummy_mesh.rotation.x = lerpf(dummy_mesh.rotation.x, 0.0, minf(1.0, delta * 12.0))
		_update_dummy_dps()
		return

	if not alive:
		if death_timer > 0.0:
			death_timer -= delta
			if death_timer <= 0.0:
				_remove_body()
			return
		if auto_respawn:
			respawn_timer -= delta
			if respawn_timer <= 0.0:
				_respawn()
		return

	if flash_timer > 0.0:
		flash_timer -= delta
		sprite.modulate = Color(2.5, 2.5, 2.5) if flash_timer > 0.0 else Color.WHITE

	var desired := Vector3.ZERO
	var hero := get_tree().get_first_node_in_group("hero") as Node3D
	if hero:
		var to_hero := hero.global_position - global_position
		to_hero.y = 0.0
		var dist := to_hero.length()
		var dist_home := (global_position - home_pos).length()
		if dist < 11.0 and dist > 1.35 and dist_home < 16.0:
			desired = to_hero.normalized() * move_speed
		elif dist_home > 5.0:
			desired = (home_pos - global_position)
			desired.y = 0.0
			desired = desired.normalized() * (move_speed * 0.75)
		else:
			wander_timer -= delta
			if wander_timer <= 0.0:
				wander_timer = randf_range(1.2, 2.8)
				if randf() < 0.45:
					wander_dir = Vector3.ZERO
				else:
					var a := randf() * TAU
					wander_dir = Vector3(cos(a), 0.0, sin(a))
			desired = wander_dir * (move_speed * 0.45)

	knockback = knockback.lerp(Vector3.ZERO, minf(1.0, delta * 10.0))
	velocity = desired + knockback
	velocity.y = 0.0
	move_and_slide()
	global_position.y = 0.0

	var moving := desired.length() > 0.2
	if creature:
		_animate_creature(desired, moving, delta)
		return
	if moving:
		anim_t += delta * (9.0 if kind == "skeleton" else 7.0)
		var row := 2
		if absf(desired.x) > absf(desired.z):
			row = 3 if desired.x > 0.0 else 1
		else:
			row = 2 if desired.z > 0.0 else 0
		var col_idx := int(anim_t) % sprite.hframes
		if kind == "skeleton" and col_idx == 0:
			col_idx = 1
		sprite.frame = row * sprite.hframes + col_idx
	else:
		anim_t += delta * 2.5
		if is_flying:
			sprite.frame = 2 * sprite.hframes + (int(anim_t * 3.0) % sprite.hframes)
		else:
			sprite.frame = 2 * sprite.hframes

	if is_flying:
		sprite.position.y = 0.45 + sin(anim_t * 3.2) * 0.16

## Monsters don't hurt the hero yet, so the attack is only shown: next to the hero the creature turns to it and
## swings every ATTACK_SHOW_SECONDS, and the hero flinches when the blow lands (no damage).
func _animate_creature(desired: Vector3, moving: bool, delta: float) -> void:
	attack_cooldown = maxf(0.0, attack_cooldown - delta)
	var hero := get_tree().get_first_node_in_group("hero") as Node3D
	var facing := desired
	if hero and global_position.distance_to(hero.global_position) < ATTACK_SHOW_RANGE:
		facing = hero.global_position - global_position
		if attack_cooldown == 0.0 and creature.has_action("attack"):
			creature.play("attack")
			attack_cooldown = ATTACK_SHOW_SECONDS
			get_tree().create_timer(_shown_blow_delay()).timeout.connect(_land_shown_blow)
	if facing.length() > 0.05:
		creature.rotation.y = lerp_angle(creature.rotation.y, atan2(facing.x, facing.z), minf(1.0, delta * 10.0))
	creature.keep_playing("walk" if moving else "idle")

## Seconds from the start of the attack clip to the moment its blow lands.
func _shown_blow_delay() -> float:
	var config := creature.action_config("attack")
	var start := float(config.get("from", 0.0))
	var speed := maxf(0.01, float(config.get("speed", 1.0)))
	if config.has("impactAt"):
		return maxf(0.0, (float(config["impactAt"]) - start) / speed)
	return creature.action_seconds("attack") * BLOW_LANDS_FRACTION

func _land_shown_blow() -> void:
	var hero := get_tree().get_first_node_in_group("hero") as Node3D if is_inside_tree() else null
	if hero == null or creature == null or global_position.distance_to(hero.global_position) >= ATTACK_SHOW_RANGE:
		return
	if hero.has_method("react_to_hit"):
		hero.call("react_to_hit", float(creature.meta.get("height", 1.0)) >= HEAVY_HITTER_HEIGHT)

func _update_dummy_dps() -> void:
	if not dps_label or hit_log.is_empty():
		return
	var now := Time.get_ticks_msec() / 1000.0
	while not hit_log.is_empty() and now - float(hit_log[0]["t"]) > 5.0:
		hit_log.pop_front()
	var window_sum := 0
	for h in hit_log:
		window_sum += int(h["dmg"])
	var dps := int(round(float(window_sum) / 5.0))
	dps_label.text = "Boneco de Treino\nDPS(5s): %d · Último: %d · Total: %d" % [dps, last_hit_dmg, total_dmg]

func take_damage(amount: int, impulse: Vector3, is_crit: bool = false) -> void:
	if not alive:
		return

	if kind == "dummy":
		var now := Time.get_ticks_msec() / 1000.0
		hit_log.append({"t": now, "dmg": amount})
		last_hit_dmg = amount
		total_dmg += amount
		if dummy_mesh:
			dummy_mesh.rotation.z = clampf(-impulse.x * 0.04, -0.35, 0.35)
			dummy_mesh.rotation.x = clampf(impulse.z * 0.04, -0.35, 0.35)
		_spawn_damage_number(amount, is_crit)
		_update_dummy_dps()
		return

	hp = max(0, hp - amount)
	knockback = impulse
	flash_timer = 0.11
	sprite.modulate = Color(2.8, 2.4, 2.0)
	if creature and creature.has_action("hit"):
		creature.play("hit")

	var ratio := clampf(float(hp) / float(max_hp), 0.0, 1.0)
	hp_fill.scale.x = maxf(0.001, ratio)
	hp_fill.position.x = -0.52 * (1.0 - ratio)

	_spawn_damage_number(amount, is_crit)

	if hp <= 0:
		_die()

## A Studio body plays its death action and lies there for a moment; sprites vanish at once.
func _die() -> void:
	alive = false
	collision_layer = 0
	if creature and creature.has_action("death"):
		creature.play("death")
		hp_bar.visible = false
		death_timer = creature.action_seconds("death") + CORPSE_LINGER_SECONDS
		return
	_remove_body()

func _remove_body() -> void:
	if auto_respawn:
		respawn_timer = RESPAWN_SECONDS
		visible = false
	else:
		queue_free()

func _respawn() -> void:
	global_position = home_pos + Vector3(randf_range(-1.5, 1.5), 0.0, randf_range(-1.5, 1.5))
	hp = max_hp
	knockback = Vector3.ZERO
	hp_fill.scale.x = 1.0
	hp_fill.position.x = 0.0
	sprite.modulate = Color.WHITE
	alive = true
	visible = true
	hp_bar.visible = true
	collision_layer = 2
	if creature:
		creature.play("idle")

func _spawn_damage_number(amount: int, is_crit: bool) -> void:
	var lbl := Label3D.new()
	lbl.text = ("%d!" % amount) if is_crit else str(amount)
	lbl.font_size = 56 if is_crit else 42
	lbl.outline_size = 10
	lbl.modulate = Color(1.0, 0.85, 0.2) if is_crit else Color(1.0, 0.96, 0.92)
	lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	lbl.no_depth_test = true
	get_parent().add_child(lbl)
	lbl.global_position = global_position + Vector3(randf_range(-0.35, 0.35), 2.1, 0.0)

	var tw := lbl.create_tween()
	tw.set_parallel(true)
	tw.tween_property(lbl, "global_position:y", lbl.global_position.y + 1.35, 0.65).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	tw.tween_property(lbl, "modulate:a", 0.0, 0.65).set_delay(0.2)
	tw.chain().tween_callback(lbl.queue_free)
