extends Node3D

## Mundo 0 — Limbo dos Portais (Arena Sandbox 2.5D em Godot 4.8).
## Piso "Vazio Arcano" com grade de medição, 2 Bonecos de Treino com DPS (5s),
## invocador rápido de Slimes/Esqueletos/Morcegos e portal de volta ao Lobby.

const HeroScript := preload("res://scripts/actors/hero.gd")
const EnemyScript := preload("res://scripts/actors/enemy.gd")
const HudScript := preload("res://scripts/ui/game_hud.gd")
const LightingPresets := preload("res://scripts/world/lighting_presets.gd")

const RETURN_PORTAL_POS := Vector3(0.0, 0.0, 12.0)

var camera: Camera3D
var hero: CharacterBody3D
var hud: CanvasLayer
var return_ring: MeshInstance3D

var cam_zoom: float = 1.0
var shake_trauma: float = 0.0
var near_portal: bool = false
var dummies: Array[Node3D] = []

func _ready() -> void:
	GameState.current_location = "limbo"
	_setup_environment()
	_build_arcane_floor()
	_build_pillars()
	_build_return_portal(RETURN_PORTAL_POS)
	_spawn_dummies()
	_spawn_enemy("slime", Vector3(6.5, 0.0, -2.5))
	_spawn_enemy("skeleton", Vector3(9.0, 0.0, 2.0))
	_spawn_enemy("bat", Vector3(7.5, 0.0, -6.0))
	_setup_hero_and_camera()
	_setup_hud()
	_apply_camera_mode(GameState.camera_mode)

	NetClient.kicked.connect(_logout)

func _setup_environment() -> void:
	var we := WorldEnvironment.new()
	we.environment = LightingPresets.create_limbo_environment()
	add_child(we)

	var sun := DirectionalLight3D.new()
	sun.light_color = Color(0.84, 0.88, 1.0)
	sun.light_energy = 1.05
	LightingPresets.configure_sun(sun)
	sun.rotation_degrees = Vector3(-52.0, -28.0, 0.0)
	add_child(sun)

	var fill := LightingPresets.create_fill_light()
	fill.light_color = Color(0.55, 0.42, 0.95)
	fill.light_energy = 0.25
	add_child(fill)

func _build_arcane_floor() -> void:
	# Grade métrica "Vazio Arcano": quadrados de 1m com linhas de 5m em roxo luminoso
	var size_px := 512
	var img := Image.create(size_px, size_px, false, Image.FORMAT_RGBA8)
	for y in range(size_px):
		for x in range(size_px):
			var base := Color(0.09, 0.10, 0.17)
			if ((x / 16) + (y / 16)) % 2 == 0:
				base = Color(0.11, 0.12, 0.20)
			if x % 16 == 0 or y % 16 == 0:
				base = Color(0.18, 0.20, 0.34)
			if x % 80 == 0 or y % 80 == 0:
				base = Color(0.42, 0.32, 0.72)
			if x < 6 or y < 6 or x > size_px - 7 or y > size_px - 7:
				base = Color(0.65, 0.45, 1.0)
			img.set_pixel(x, y, base)

	var tex := ImageTexture.create_from_image(img)
	var mat := StandardMaterial3D.new()
	mat.albedo_texture = tex
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	mat.roughness = 0.85

	var floor_body := StaticBody3D.new()
	var mi := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(36.0, 32.0)
	mi.mesh = plane
	mi.material_override = mat
	floor_body.add_child(mi)

	var col := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(36.0, 1.0, 32.0)
	col.shape = box
	col.position.y = -0.5
	floor_body.add_child(col)
	add_child(floor_body)

func _build_pillars() -> void:
	var stone := StandardMaterial3D.new()
	stone.albedo_color = Color(0.24, 0.22, 0.34)
	stone.roughness = 0.85

	var crystal := StandardMaterial3D.new()
	crystal.albedo_color = Color(0.62, 0.44, 1.0)
	crystal.emission_enabled = true
	crystal.emission = Color(0.62, 0.44, 1.0)
	crystal.emission_energy_multiplier = 2.5

	for p in [
		Vector3(-15.5, 0, -13.5), Vector3(15.5, 0, -13.5),
		Vector3(-15.5, 0, 13.5), Vector3(15.5, 0, 13.5),
		Vector3(0.0, 0, -14.0),
	]:
		var b := StaticBody3D.new()
		b.position = p
		add_child(b)
		var mi := MeshInstance3D.new()
		var cm := CylinderMesh.new()
		cm.top_radius = 0.6
		cm.bottom_radius = 0.78
		cm.height = 4.2
		mi.mesh = cm
		mi.material_override = stone
		mi.position.y = 2.1
		b.add_child(mi)

		var orb := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.38
		sm.height = 0.76
		orb.mesh = sm
		orb.material_override = crystal
		orb.position.y = 4.65
		b.add_child(orb)

		var light := OmniLight3D.new()
		light.position.y = 4.8
		light.light_color = Color(0.62, 0.46, 1.0)
		light.light_energy = 2.8
		light.omni_range = 14.0
		b.add_child(light)

func _build_return_portal(pos: Vector3) -> void:
	var root := Node3D.new()
	root.position = pos
	add_child(root)

	return_ring = MeshInstance3D.new()
	var torus := TorusMesh.new()
	torus.inner_radius = 1.25
	torus.outer_radius = 1.55
	return_ring.mesh = torus
	var rmat := StandardMaterial3D.new()
	rmat.albedo_color = Color(0.35, 0.90, 0.72)
	rmat.emission_enabled = true
	rmat.emission = Color(0.35, 0.95, 0.75)
	rmat.emission_energy_multiplier = 2.6
	return_ring.material_override = rmat
	return_ring.position.y = 2.0
	return_ring.rotation_degrees.x = 90.0
	root.add_child(return_ring)

	var light := OmniLight3D.new()
	light.position.y = 2.1
	light.light_color = Color(0.35, 0.95, 0.75)
	light.light_energy = 3.2
	light.omni_range = 9.0
	root.add_child(light)

	var lbl := Label3D.new()
	lbl.text = "← Voltar ao Lobby\n[E]"
	lbl.font_size = 38
	lbl.outline_size = 10
	lbl.modulate = Color(0.55, 1.0, 0.82)
	lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	lbl.position.y = 4.0
	root.add_child(lbl)

func _spawn_dummies() -> void:
	for pos in [Vector3(-6.0, 0.0, -4.5), Vector3(-2.5, 0.0, -7.5)]:
		var d := CharacterBody3D.new()
		d.set_script(EnemyScript)
		d.set("kind", "dummy")
		d.position = pos
		d.add_to_group("enemies")
		add_child(d)
		dummies.append(d)

func _spawn_enemy(kind: String, pos: Vector3 = Vector3.INF) -> void:
	var e := CharacterBody3D.new()
	e.set_script(EnemyScript)
	e.set("kind", kind)
	e.set("auto_respawn", false)
	if pos == Vector3.INF:
		var angle := randf() * TAU
		var r := randf_range(4.5, 8.5)
		pos = Vector3(
			clampf(hero.global_position.x + cos(angle) * r, -15.0, 15.0),
			0.0,
			clampf(hero.global_position.z + sin(angle) * r, -13.0, 10.0)
		)
	e.position = pos
	e.add_to_group("enemies")
	e.add_to_group("spawned_mobs")
	add_child(e)

func _clear_spawned_mobs() -> void:
	for node in get_tree().get_nodes_in_group("spawned_mobs"):
		if is_instance_valid(node):
			node.queue_free()

func _reset_all_dps() -> void:
	for d in dummies:
		if is_instance_valid(d):
			d.call("reset_dps")

func _setup_hero_and_camera() -> void:
	hero = CharacterBody3D.new()
	hero.set_script(HeroScript)
	hero.set("combat_enabled", true)
	hero.set("arena_half_x", 16.5)
	hero.set("arena_half_z", 14.5)
	hero.position = Vector3(0.0, 0.0, 4.5)
	add_child(hero)

	camera = Camera3D.new()
	camera.near = 0.5
	camera.far = 200.0
	add_child(camera)
	hero.set("camera_ref", camera)
	hero.connect("hit_landed", func(s: float): shake_trauma = minf(1.0, shake_trauma + s))

func _setup_hud() -> void:
	hud = CanvasLayer.new()
	hud.set_script(HudScript)
	hud.set("is_mundo0", true)
	add_child(hud)
	hud.connect("camera_selected", _apply_camera_mode)
	hud.connect("style_selected", _apply_art_style)
	hud.connect("class_selected", func(c: String): hero.call("set_hero_class", c))
	hud.connect("switch_world_requested", _return_to_lobby)
	hud.connect("customize_requested", func(): get_tree().change_scene_to_file("res://scenes/character_creator.tscn"))
	hud.connect("logout_requested", _logout)
	hud.connect("spawn_enemy_requested", func(k: String): _spawn_enemy(k))
	hud.connect("clear_enemies_requested", _clear_spawned_mobs)
	hud.connect("reset_dps_requested", _reset_all_dps)
	hero.connect("class_changed", func(c: String, _lbl: String): hud.call("set_active_class", c))
	hud.call("set_active_class", GameState.hero_class)
	hud.call("set_active_style", GameState.art_style)

func _unhandled_input(event: InputEvent) -> void:
	var focus := get_viewport().gui_get_focus_owner()
	if focus is LineEdit or focus is TextEdit:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_C:
			var next := "persp34" if GameState.camera_mode == "persp26" else ("ortho" if GameState.camera_mode == "persp34" else "persp26")
			_apply_camera_mode(next)
		elif event.keycode == KEY_V:
			var order := ["hades_modular", "lpc", "style1_hd2d", "style2_drakantos", "style3_chibi", "style4_fantasy"]
			var idx := order.find(GameState.art_style)
			_apply_art_style(order[(idx + 1) % order.size()])
		elif event.keycode == KEY_E and near_portal:
			_return_to_lobby()
	elif event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			cam_zoom = clampf(cam_zoom - 0.1, 0.65, 1.55)
			_apply_camera_mode(GameState.camera_mode)
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			cam_zoom = clampf(cam_zoom + 0.1, 0.65, 1.55)
			_apply_camera_mode(GameState.camera_mode)

func _return_to_lobby() -> void:
	get_tree().change_scene_to_file("res://scenes/reino.tscn")

func _logout(_reason: String = "") -> void:
	NetClient.disconnect_realtime()
	GameState.clear_session()
	get_tree().change_scene_to_file("res://scenes/login.tscn")

func _apply_camera_mode(mode: String) -> void:
	GameState.camera_mode = mode
	GameState.save_settings()
	if mode == "ortho":
		camera.projection = Camera3D.PROJECTION_ORTHOGONAL
		camera.size = 17.5 * cam_zoom
	else:
		camera.projection = Camera3D.PROJECTION_PERSPECTIVE
		camera.fov = 26.0 if mode == "persp26" else 34.0
	if hud:
		hud.call("set_active_camera", mode)

func _apply_art_style(style_id: String) -> void:
	hero.call("set_art_style", style_id)
	if hud:
		hud.call("set_active_style", style_id)

func _process(delta: float) -> void:
	if return_ring:
		return_ring.rotation.z -= delta * 0.9

	near_portal = hero.global_position.distance_to(RETURN_PORTAL_POS) < 3.2
	hud.call("set_prompt", "← Pressione [E] para voltar ao Lobby (Reino)" if near_portal else "")

	NetClient.send_position(hero.global_position, int(hero.get("facing_row")), bool(hero.get("is_moving")), "limbo", delta)

	var dist := (32.0 if GameState.camera_mode == "persp26" else 24.5) * cam_zoom
	if GameState.camera_mode == "ortho":
		dist = 32.0
	var dir_offset := Vector3(0.0, 21.0, 23.0).normalized() * dist
	var target_pos := hero.global_position + dir_offset
	if shake_trauma > 0.0:
		shake_trauma = maxf(0.0, shake_trauma - delta * 2.6)
		var amt := shake_trauma * shake_trauma * 0.45
		target_pos += Vector3(randf_range(-amt, amt), randf_range(-amt, amt), 0.0)
	camera.global_position = camera.global_position.lerp(target_pos, minf(1.0, delta * 9.0))
	camera.look_at(hero.global_position + Vector3(0.0, 0.8, 0.0), Vector3.UP)
