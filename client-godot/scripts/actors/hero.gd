extends CharacterBody3D

## Herói 2.5D: movimento livre 360° (WASD / Setas / Botão Direito), dash (Espaço),
## troca de classe (1-5) e ataque direcional (Botão Esquerdo, quando combat_enabled = true).

signal class_changed(class_id: String, label: String)
signal hit_landed(strength: float)

const ProjectileScript := preload("res://scripts/actors/projectile.gd")
const LightingPresets := preload("res://scripts/world/lighting_presets.gd")
const AuraHex := preload("res://scripts/data/aura_hexagon.gd")
const ModularAvatarScript := preload("res://scripts/actors/modular_avatar.gd")

const CLASSES := {
	"guerreiro": {"label": "Guerreiro", "walk": "res://assets/sprites/guerreiro_walk.png", "atk": "res://assets/sprites/guerreiro_atk.png", "melee": true, "dmg": 34, "cd": 0.34, "color": Color(1.0, 0.82, 0.35), "speed": 6.6},
	"mago": {"label": "Mago", "walk": "res://assets/sprites/mago_walk.png", "atk": "res://assets/sprites/mago_atk.png", "melee": false, "fx": "res://assets/sprites/fx_fire.png", "dmg": 30, "cd": 0.32, "color": Color(1.0, 0.45, 0.18), "speed": 6.2},
	"arqueiro": {"label": "Arqueiro", "walk": "res://assets/sprites/arqueiro_walk.png", "atk": "res://assets/sprites/arqueiro_atk.png", "melee": false, "fx": "res://assets/sprites/fx_arrow.png", "dmg": 26, "cd": 0.24, "color": Color(0.55, 0.95, 0.5), "speed": 7.0},
	"assassino": {"label": "Assassino", "walk": "res://assets/sprites/assassino_walk.png", "atk": "res://assets/sprites/assassino_atk.png", "melee": true, "dmg": 28, "cd": 0.22, "color": Color(0.75, 0.45, 1.0), "speed": 7.6},
	"curandeiro": {"label": "Curandeiro", "walk": "res://assets/sprites/curandeiro_walk.png", "atk": "res://assets/sprites/curandeiro_atk.png", "melee": false, "fx": "res://assets/sprites/fx_ballp.png", "dmg": 24, "cd": 0.30, "color": Color(0.5, 0.85, 1.0), "speed": 6.4},
}

@export var combat_enabled: bool = false
@export var arena_half_x: float = 34.0
@export var arena_half_z: float = 28.0

const ART_STYLES := {
	"hades_modular": {"pixel": false},
	"lpc": {"pixel": true},
	"style1_hd2d": {"path": "res://assets/styles/style1_hd2d.png", "pixel": true, "px_size": 0.0112},
	"style2_drakantos": {"path": "res://assets/styles/style2_drakantos.png", "pixel": true, "px_size": 0.0118},
	"style3_chibi": {"path": "res://assets/styles/style3_chibi.png", "pixel": false, "px_size": 0.0112},
	"style4_fantasy": {"path": "res://assets/styles/style4_fantasy.png", "pixel": false, "px_size": 0.0124},
}

var current_class: String = "guerreiro"
var current_art_style: String = "hades_modular"
var style_tex: Texture2D = null
var avatar_vp: SubViewport
var modular_avatar: Node2D
var hex_seal_mesh: MeshInstance3D
var move_speed: float = 6.6
var facing_row: int = 2 # 0=up, 1=left, 2=down, 3=right
var is_moving: bool = false
var anim_t: float = 0.0
var atk_anim_t: float = 0.0
var atk_cd: float = 0.0
var dash_timer: float = 0.0
var dash_cd: float = 0.0
var dash_dir: Vector3 = Vector3.ZERO
var ghost_cd: float = 0.0

var click_target: Vector3 = Vector3.ZERO
var has_click_target: bool = false

var sprite: Sprite3D
var walk_tex: Texture2D
var atk_tex: Texture2D
var click_ring: MeshInstance3D
var name_label: Label3D
var camera_ref: Camera3D

func _ready() -> void:
	add_to_group("hero")
	collision_layer = 1
	collision_mask = 1

	var col := CollisionShape3D.new()
	var shape := CylinderShape3D.new()
	shape.radius = 0.48
	shape.height = 1.6
	col.shape = shape
	col.position.y = 0.8
	add_child(col)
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
	add_child(sprite)

	# SubViewport 2D modular (Paper-Doll estilo Hades -> 1 único Sprite3D!)
	avatar_vp = SubViewport.new()
	avatar_vp.disable_3d = true
	avatar_vp.transparent_bg = true
	avatar_vp.size = Vector2i(320, 320)
	avatar_vp.render_target_clear_mode = SubViewport.CLEAR_MODE_ALWAYS
	avatar_vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(avatar_vp)
	modular_avatar = Node2D.new()
	modular_avatar.set_script(ModularAvatarScript)
	modular_avatar.position = Vector2(160, 298)
	avatar_vp.add_child(modular_avatar)

	# Selo Hexagonal da Aura girando suavemente sob os pés
	hex_seal_mesh = MeshInstance3D.new()
	var seal_plane := PlaneMesh.new()
	seal_plane.size = Vector2(2.45, 2.45)
	hex_seal_mesh.mesh = seal_plane
	var seal_mat := StandardMaterial3D.new()
	seal_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	seal_mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	seal_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	seal_mat.albedo_texture = load("res://assets/hades/vfx/hex_seal.png")
	hex_seal_mesh.material_override = seal_mat
	hex_seal_mesh.position.y = 0.035
	hex_seal_mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(hex_seal_mesh)

	name_label = Label3D.new()
	name_label.text = GameState.hero_name
	name_label.font_size = 34
	name_label.outline_size = 8
	name_label.modulate = Color(0.65, 1.0, 0.78)
	name_label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	name_label.position.y = 2.65
	add_child(name_label)

	click_ring = MeshInstance3D.new()
	var torus := TorusMesh.new()
	torus.inner_radius = 0.32
	torus.outer_radius = 0.44
	click_ring.mesh = torus
	var rmat := StandardMaterial3D.new()
	rmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	rmat.albedo_color = Color(0.45, 0.95, 0.72, 0.85)
	rmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	click_ring.material_override = rmat
	click_ring.visible = false
	get_parent().call_deferred("add_child", click_ring)

	set_hero_class(GameState.hero_class)
	set_art_style(GameState.art_style)

func _is_typing() -> bool:
	var focus := get_viewport().gui_get_focus_owner()
	return focus is LineEdit or focus is TextEdit

func set_art_style(style_id: String) -> void:
	if not ART_STYLES.has(style_id):
		style_id = "hades_modular"
	current_art_style = style_id
	GameState.art_style = style_id
	GameState.save_settings()
	sprite.position.y = 0.0
	sprite.rotation_degrees.z = 0.0
	sprite.scale = Vector3.ONE
	sprite.flip_h = false
	hex_seal_mesh.visible = (style_id == "hades_modular")
	if style_id == "hades_modular":
		style_tex = null
		modular_avatar.call("apply_config", GameState.avatar_config)
		var aura := AuraHex.get_aura(int(GameState.avatar_config.get("aura_index", 0)))
		var acol: Color = aura["color"]
		var smat := hex_seal_mesh.material_override as StandardMaterial3D
		smat.albedo_color = Color(acol.r, acol.g, acol.b, 0.72)
		move_speed = 6.8 * float(aura["speed_mult"])
		sprite.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR
		sprite.alpha_cut = SpriteBase3D.ALPHA_CUT_OPAQUE_PREPASS
		sprite.pixel_size = 0.0112
		sprite.offset.y = 148.0
		name_label.position.y = 3.25
		sprite.texture = avatar_vp.get_texture()
		sprite.hframes = 1
		sprite.vframes = 1
		sprite.frame = 0
	elif style_id == "lpc":
		style_tex = null
		sprite.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
		sprite.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
		sprite.pixel_size = 0.039
		sprite.offset.y = 29.0
		name_label.position.y = 2.65
		sprite.texture = walk_tex
		sprite.hframes = 9
		sprite.vframes = 4
		sprite.frame = facing_row * 9
	else:
		var cfg: Dictionary = ART_STYLES[style_id]
		style_tex = load(str(cfg["path"]))
		sprite.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST if bool(cfg["pixel"]) else BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
		sprite.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
		sprite.pixel_size = float(cfg["px_size"])
		sprite.offset.y = 122.0
		name_label.position.y = 3.15
		sprite.texture = style_tex
		sprite.hframes = 4
		sprite.vframes = 1
		sprite.frame = 0

func set_hero_class(class_id: String) -> void:
	if not CLASSES.has(class_id):
		class_id = "guerreiro"
	current_class = class_id
	GameState.hero_class = class_id
	GameState.save_settings()
	var cfg: Dictionary = CLASSES[class_id]
	move_speed = cfg["speed"]
	walk_tex = load(cfg["walk"])
	atk_tex = load(cfg["atk"])
	if current_art_style == "lpc":
		sprite.texture = walk_tex
		sprite.hframes = 9
		sprite.vframes = 4
		sprite.frame = facing_row * 9
	class_changed.emit(class_id, cfg["label"])

func _unhandled_input(event: InputEvent) -> void:
	if _is_typing():
		return
	if event is InputEventKey and event.pressed and not event.echo:
		match event.keycode:
			KEY_1: set_hero_class("guerreiro")
			KEY_2: set_hero_class("mago")
			KEY_3: set_hero_class("arqueiro")
			KEY_4: set_hero_class("assassino")
			KEY_5: set_hero_class("curandeiro")
			KEY_SPACE: _try_dash()

	if event is InputEventMouseButton and event.pressed:
		if get_viewport().gui_get_hovered_control() != null:
			return
		if event.button_index == MOUSE_BUTTON_RIGHT:
			var hit := _raycast_ground(event.position)
			if hit != Vector3.INF:
				click_target = hit
				has_click_target = true
				click_ring.global_position = Vector3(hit.x, 0.06, hit.z)
				click_ring.visible = true
		elif event.button_index == MOUSE_BUTTON_LEFT and combat_enabled:
			_try_attack(event.position)

func _physics_process(delta: float) -> void:
	atk_cd = maxf(0.0, atk_cd - delta)
	dash_cd = maxf(0.0, dash_cd - delta)

	var typing := _is_typing()
	if combat_enabled and not typing and Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT) and atk_cd <= 0.0:
		if get_viewport().gui_get_hovered_control() == null:
			_try_attack(get_viewport().get_mouse_position())

	var input_vec := Vector3.ZERO
	if not typing:
		if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP): input_vec.z -= 1.0
		if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN): input_vec.z += 1.0
		if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT): input_vec.x -= 1.0
		if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT): input_vec.x += 1.0

	if input_vec.length_squared() > 0.01:
		input_vec = input_vec.normalized()
		has_click_target = false
		click_ring.visible = false
	elif has_click_target:
		var diff := click_target - global_position
		diff.y = 0.0
		if diff.length() < 0.35:
			has_click_target = false
			click_ring.visible = false
		else:
			input_vec = diff.normalized()

	if dash_timer > 0.0:
		dash_timer -= delta
		velocity = dash_dir * (move_speed * 2.9)
		ghost_cd -= delta
		if ghost_cd <= 0.0:
			ghost_cd = 0.04
			_spawn_dash_ghost()
	else:
		velocity = input_vec * move_speed

	velocity.y = 0.0
	move_and_slide()
	global_position.y = 0.0
	global_position.x = clampf(global_position.x, -arena_half_x, arena_half_x)
	global_position.z = clampf(global_position.z, -arena_half_z, arena_half_z)

	is_moving = input_vec.length() > 0.05 or dash_timer > 0.0

	if hex_seal_mesh and hex_seal_mesh.visible:
		hex_seal_mesh.rotation.y += delta * 0.65

	if current_art_style == "hades_modular":
		if input_vec.length() > 0.05 and atk_anim_t <= 0.0:
			_update_facing(input_vec)
		if atk_anim_t > 0.0:
			atk_anim_t = maxf(0.0, atk_anim_t - delta)
			modular_avatar.call("set_pose", 3, facing_row == 1, false, true)
		else:
			var p := 2 if facing_row == 0 else (0 if facing_row == 2 else 1)
			modular_avatar.call("set_pose", p, facing_row == 1, is_moving, false)
		return

	if current_art_style != "lpc":
		if input_vec.length() > 0.05 and atk_anim_t <= 0.0:
			_update_facing(input_vec)
		if atk_anim_t > 0.0:
			atk_anim_t = maxf(0.0, atk_anim_t - delta)
			sprite.frame = 3
			sprite.flip_h = (facing_row == 1)
			sprite.position.y = 0.05
			sprite.rotation_degrees.z = 0.0
			sprite.scale = Vector3(1.08, 1.08, 1.0)
		else:
			sprite.scale = Vector3.ONE
			if facing_row == 0:
				sprite.frame = 2
				sprite.flip_h = false
			elif facing_row == 2:
				sprite.frame = 0
				sprite.flip_h = false
			else:
				sprite.frame = 1
				sprite.flip_h = (facing_row == 1)
			if is_moving:
				anim_t += delta * 12.0
				sprite.position.y = absf(sin(anim_t)) * 0.14
				sprite.rotation_degrees.z = sin(anim_t) * 4.5
			else:
				sprite.position.y = lerpf(sprite.position.y, 0.0, minf(1.0, delta * 12.0))
				sprite.rotation_degrees.z = lerpf(sprite.rotation_degrees.z, 0.0, minf(1.0, delta * 12.0))
		return

	if atk_anim_t > 0.0:
		atk_anim_t = maxf(0.0, atk_anim_t - delta)
		if sprite.texture != atk_tex:
			sprite.texture = atk_tex
			sprite.hframes = 6
		var progress := 1.0 - (atk_anim_t / 0.24)
		var f := clampi(int(progress * 6.0), 0, 5)
		sprite.frame = facing_row * 6 + f
	else:
		if sprite.texture != walk_tex:
			sprite.texture = walk_tex
			sprite.hframes = 9
		if input_vec.length() > 0.05:
			_update_facing(input_vec)
			anim_t += delta * 11.5
			sprite.frame = facing_row * 9 + (1 + (int(anim_t) % 8))
		else:
			sprite.frame = facing_row * 9

func _update_facing(dir: Vector3) -> void:
	if absf(dir.x) > absf(dir.z):
		facing_row = 3 if dir.x > 0.0 else 1
	else:
		facing_row = 2 if dir.z > 0.0 else 0

func _try_dash() -> void:
	if dash_cd > 0.0 or dash_timer > 0.0:
		return
	var dir := velocity
	dir.y = 0.0
	if dir.length() < 0.1:
		match facing_row:
			0: dir = Vector3(0, 0, -1)
			1: dir = Vector3(-1, 0, 0)
			2: dir = Vector3(0, 0, 1)
			3: dir = Vector3(1, 0, 0)
	dash_dir = dir.normalized()
	dash_timer = 0.16
	dash_cd = 0.65

func _try_attack(screen_pos: Vector2) -> void:
	if atk_cd > 0.0:
		return
	var target := _raycast_ground(screen_pos)
	var dir := Vector3(0, 0, 1)
	if target != Vector3.INF:
		dir = target - global_position
		dir.y = 0.0
		if dir.length() > 0.05:
			dir = dir.normalized()
	_update_facing(dir)

	if current_art_style == "hades_modular":
		var wpn := AuraHex.find_by_id(AuraHex.WEAPONS, str(GameState.avatar_config.get("weapon", "wpn_sword")))
		var aura := AuraHex.get_aura(int(GameState.avatar_config.get("aura_index", 0)))
		var cfg := {
			"melee": bool(wpn["melee"]),
			"dmg": int(round(float(wpn["dmg"]) * float(aura["dmg_mult"]))),
			"cd": float(wpn["cd"]) * float(aura["cd_mult"]),
			"color": aura["color"],
			"fx": "res://assets/hades/vfx/impact_star.png",
			"slash_fx": "res://assets/hades/vfx/slash_arc.png",
			"crit_chance": 0.18 + float(aura["crit_bonus"]),
		}
		atk_cd = cfg["cd"]
		atk_anim_t = 0.24
		if cfg["melee"]:
			_perform_melee(dir, cfg)
		else:
			_spawn_projectile(dir, cfg)
		return

	var cfg: Dictionary = CLASSES[current_class]
	atk_cd = cfg["cd"]
	atk_anim_t = 0.24

	if cfg["melee"]:
		_perform_melee(dir, cfg)
	else:
		_spawn_projectile(dir, cfg)

func _perform_melee(dir: Vector3, cfg: Dictionary) -> void:
	var slash := Sprite3D.new()
	var slash_path := str(cfg.get("slash_fx", "res://assets/sprites/fx_circslash.png"))
	slash.texture = load(slash_path)
	slash.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS if slash_path.contains("hades") else BaseMaterial3D.TEXTURE_FILTER_NEAREST
	slash.pixel_size = 0.015 if slash_path.contains("hades") else 0.06
	slash.modulate = cfg["color"]
	slash.axis = Vector3.AXIS_Y
	get_parent().add_child(slash)
	slash.global_position = global_position + dir * 1.45 + Vector3(0, 0.85, 0)
	slash.rotation.y = atan2(-dir.x, -dir.z)

	var tw := slash.create_tween()
	tw.set_parallel(true)
	tw.tween_property(slash, "scale", Vector3(1.5, 1.5, 1.5), 0.16)
	tw.tween_property(slash, "modulate:a", 0.0, 0.16)
	tw.chain().tween_callback(slash.queue_free)

	var crit_chance := float(cfg.get("crit_chance", 0.22))
	var landed := false
	for node in get_tree().get_nodes_in_group("enemies"):
		if not is_instance_valid(node) or not node.alive:
			continue
		var enemy_node := node as Node3D
		var diff: Vector3 = enemy_node.global_position - global_position
		diff.y = 0.0
		var dist := diff.length()
		if dist <= 3.3 and (dist < 0.6 or diff.normalized().dot(dir) > 0.15):
			var crit := randf() < crit_chance
			var dmg := int(cfg["dmg"] * (1.7 if crit else randf_range(0.9, 1.15)))
			node.take_damage(dmg, diff.normalized() * 8.5, crit)
			landed = true
	if landed:
		hit_landed.emit(0.28)

func _spawn_projectile(dir: Vector3, cfg: Dictionary) -> void:
	var proj := Node3D.new()
	proj.set_script(ProjectileScript)
	proj.set("dir", dir)
	proj.set("base_dmg", int(cfg["dmg"]))
	proj.set("color", cfg["color"])
	proj.set("fx_path", str(cfg["fx"]))
	proj.connect("hit_enemy", func(s: float): hit_landed.emit(s))
	get_parent().add_child(proj)
	proj.global_position = global_position + dir * 0.9 + Vector3(0, 0.95, 0)

func _spawn_dash_ghost() -> void:
	var g := Sprite3D.new()
	g.texture = sprite.texture
	g.hframes = sprite.hframes
	g.vframes = sprite.vframes
	g.frame = sprite.frame
	g.pixel_size = sprite.pixel_size
	g.offset = sprite.offset
	g.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	g.rotation_degrees.x = -20.0
	g.modulate = Color(0.55, 0.85, 1.0, 0.55)
	get_parent().add_child(g)
	g.global_position = global_position
	var tw := g.create_tween()
	tw.tween_property(g, "modulate:a", 0.0, 0.22)
	tw.tween_callback(g.queue_free)

func _raycast_ground(screen_pos: Vector2) -> Vector3:
	if not camera_ref:
		return Vector3.INF
	var origin := camera_ref.project_ray_origin(screen_pos)
	var normal := camera_ref.project_ray_normal(screen_pos)
	var plane := Plane(Vector3.UP, 0.0)
	var hit: Variant = plane.intersects_ray(origin, normal)
	return hit if hit is Vector3 else Vector3.INF
