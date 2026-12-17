extends Node3D

## Mundo 0 — Limbo dos Portais (Arena Sandbox 2.5D em Godot 4.8).
## Piso "Vazio Arcano" com grade de medição, 2 Bonecos de Treino com DPS (5s),
## invocador rápido de Slimes/Esqueletos/Morcegos e portal de volta ao Lobby.

const HeroScript := preload("res://scripts/actors/hero.gd")
const EnemyScript := preload("res://scripts/actors/enemy.gd")
const HudScript := preload("res://scripts/ui/game_hud.gd")
const LightingPresets := preload("res://scripts/world/lighting_presets.gd")
const WardrobePanelScript := preload("res://scripts/ui/wardrobe_panel.gd")

const RETURN_PORTAL_POS := Vector3(0.0, 0.0, 12.0)
const WARDROBE_POSITION := Vector3(-11.0, 0.0, 7.0)
const WARDROBE_REACH := 3.0
const WARDROBE_ZOOM := 0.32
const WARDROBE_FACING := Vector3(0.35, 0.0, 1.0) # chest to the camera (+Z), a little turned to show the side
const CLOSE_UP_TURN_SPEED := 1.8 # rad/s while Z or X is held, zoomed in on the hero
const PLAYABLE_STYLE := "base_3d" # the wardrobe dresses the modular base body
const ARMORY_POSITION := Vector3(-10.5, 0.0, -7.0) # rack facing the camera (+Z), stands along X
const BESTIARY_POSITION := Vector3(4.6, 0.0, 6.0) # first pedestal; rows grow toward +x and the camera (+z)
const BODY_GALLERY_POSITION := Vector3(-15.0, 0.0, -13.5) # every body candidate in one row along the back wall
const WARDROBE_SPIN_SPEED := 1.1 # rad/s while "Girar o herói" is on
const WORLD_HALF_EXTENT := 95.0 # hero bounds: the lab plus the style biomes around it

var camera: Camera3D
var hero: CharacterBody3D
var hud: CanvasLayer
var inventory: InventoryPanel
var return_ring: MeshInstance3D

var view := CloseUpView.new()
var shake_trauma: float = 0.0
var near_portal: bool = false
var dummies: Array[Node3D] = []
var near_wardrobe: bool = false
var wardrobe_panel: CanvasLayer
var zoom_before_wardrobe: float = 1.0
var style_before_wardrobe: String = ""
var spinning_hero: bool = false
var bestiary: StudioBestiary
var body_gallery: BodyGallery
var armory: WeaponRack
var weapon_in_reach: String = "" # the armory weapon the hero stands in front of
var style_biomes: StyleBiomes
var world_environment: Environment
var sun_light: DirectionalLight3D
var fill_light: DirectionalLight3D
var biome_banner_timer := 0.0
var lighting_banner_timer := 0.0

func _ready() -> void:
	GameState.current_location = "limbo"
	_setup_environment()
	_build_arcane_floor()
	_build_pillars()
	style_biomes = StyleBiomes.new()
	add_child(style_biomes)
	style_biomes.build(world_environment, sun_light, fill_light)
	style_biomes.lighting.style = GameState.lighting_style
	_build_return_portal(RETURN_PORTAL_POS)
	_build_wardrobe(WARDROBE_POSITION)
	armory = WeaponRack.new()
	armory.position = ARMORY_POSITION
	add_child(armory)
	armory.set_equipped(str(GameState.avatar_config.get("weapon", WeaponKits.DEFAULT_WEAPON)))
	bestiary = StudioBestiary.new()
	bestiary.position = BESTIARY_POSITION
	add_child(bestiary)
	body_gallery = BodyGallery.new()
	body_gallery.position = BODY_GALLERY_POSITION
	add_child(body_gallery)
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
	world_environment = we.environment
	add_child(we)

	var sun := DirectionalLight3D.new()
	sun.light_color = Color(0.84, 0.88, 1.0)
	sun.light_energy = 1.05
	LightingPresets.configure_sun(sun)
	sun.rotation_degrees = Vector3(-52.0, -28.0, 0.0)
	add_child(sun)
	sun_light = sun

	var fill := LightingPresets.create_fill_light()
	fill.light_color = Color(0.66, 0.62, 0.86)
	fill.light_energy = 0.3
	add_child(fill)
	fill_light = fill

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

## A tall wooden wardrobe; standing next to it and pressing E opens the armor panel.
func _build_wardrobe(pos: Vector3) -> void:
	var wood := StandardMaterial3D.new()
	wood.albedo_color = Color(0.42, 0.26, 0.15)
	wood.roughness = 0.75
	var dark_wood := StandardMaterial3D.new()
	dark_wood.albedo_color = Color(0.3, 0.18, 0.1)
	dark_wood.roughness = 0.8
	var brass := StandardMaterial3D.new()
	brass.albedo_color = Color(0.95, 0.72, 0.35)
	brass.metallic = 0.9
	brass.roughness = 0.3

	var body := StaticBody3D.new()
	body.position = pos
	add_child(body)
	var shape := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(2.0, 2.8, 0.9)
	shape.shape = box
	shape.position.y = 1.4
	body.add_child(shape)
	_add_box(body, Vector3(2.0, 2.6, 0.9), Vector3(0, 1.4, 0), wood) # cabinet
	_add_box(body, Vector3(2.2, 0.16, 1.0), Vector3(0, 2.78, 0), dark_wood) # crown
	_add_box(body, Vector3(2.1, 0.12, 0.95), Vector3(0, 0.06, 0), dark_wood) # plinth
	for side in [-1.0, 1.0]:
		_add_box(body, Vector3(0.9, 2.2, 0.06), Vector3(side * 0.48, 1.4, 0.46), dark_wood) # doors
		_add_box(body, Vector3(0.06, 0.22, 0.06), Vector3(side * 0.1, 1.45, 0.5), brass) # handles

	var light := OmniLight3D.new()
	light.position = Vector3(0, 3.2, 1.6)
	light.light_color = Color(1.0, 0.78, 0.5)
	light.light_energy = 2.2
	light.omni_range = 7.0
	body.add_child(light)
	var label := Label3D.new()
	label.text = "Guarda-roupa\n[E]"
	label.font_size = 38
	label.outline_size = 10
	label.modulate = Color(1.0, 0.82, 0.55)
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.position.y = 3.7
	body.add_child(label)

func _add_box(parent: Node3D, size: Vector3, offset: Vector3, material: Material) -> void:
	var mesh := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = size
	mesh.mesh = box
	mesh.material_override = material
	mesh.position = offset
	parent.add_child(mesh)

func is_wardrobe_open() -> bool:
	return wardrobe_panel != null

## Opens the wardrobe: the hero is shown as the modular base body, turned to the camera, which closes in.
func open_wardrobe() -> void:
	if is_wardrobe_open():
		return
	style_before_wardrobe = GameState.art_style
	if GameState.art_style != PLAYABLE_STYLE:
		_apply_art_style(PLAYABLE_STYLE)
	hero.set("base_hero_yaw", atan2(WARDROBE_FACING.x, WARDROBE_FACING.z))
	zoom_before_wardrobe = view.zoom
	view.set_zoom(WARDROBE_ZOOM)
	_apply_camera_mode(GameState.camera_mode)
	wardrobe_panel = WardrobePanelScript.new()
	wardrobe_panel.set("gender", BodyWardrobe.gender_of(str(GameState.avatar_config.get("body", "male"))))
	add_child(wardrobe_panel)
	wardrobe_panel.call("show_worn", _base_body().outfit())
	wardrobe_panel.call("show_weapon_skins", GameState.weapon_skins)
	wardrobe_panel.connect("weapon_skin_chosen", _choose_weapon_skin)
	wardrobe_panel.connect("wearable_chosen", _wear_wearable)
	wardrobe_panel.connect("outfit_chosen", _wear_outfit)
	wardrobe_panel.connect("spin_toggled", func(on: bool) -> void: spinning_hero = on)
	hero.call("play_gesture", "interact")
	wardrobe_panel.connect("closed", close_wardrobe)

func close_wardrobe() -> void:
	if not is_wardrobe_open():
		return
	wardrobe_panel.queue_free()
	wardrobe_panel = null
	spinning_hero = false
	view.set_zoom(zoom_before_wardrobe)
	_apply_camera_mode(GameState.camera_mode)
	if style_before_wardrobe != "" and style_before_wardrobe != GameState.art_style:
		_apply_art_style(style_before_wardrobe) # back to the hero style being played

func _base_body() -> PlayerBody:
	return hero.get("player_body")

## Armory: the hero takes the weapon (saved, carried at once; drawn if the weapon was out).
func take_weapon(weapon_id: String) -> void:
	hero.call("equip_weapon", weapon_id)
	hero.call("play_gesture", "pick_up")
	armory.set_equipped(weapon_id)
	hud.call("set_combat_stance", hero.call("is_in_combat_stance"), GameState.art_style == "base_3d")

## A weapon model picked in the wardrobe: saved, and the hero takes that weapon so the choice shows right away.
func _choose_weapon_skin(kind: String, slug: String) -> void:
	GameState.weapon_skins[kind] = slug
	var weapon_id: String = WeaponSkins.WEAPON_OF_KIND[kind]
	hero.call("equip_weapon", weapon_id)
	armory.set_equipped(weapon_id)

func _wear_wearable(slot: String, slug: String) -> void:
	var body := _base_body()
	body.wear(slot, slug)
	GameState.worn_wearables = body.outfit()
	GameState.save_settings()

## A whole outfit (slot -> slug): exactly its pieces, the other slots bare.
func _wear_outfit(outfit: Dictionary) -> void:
	var body := _base_body()
	body.dress(outfit)
	GameState.worn_wearables = body.outfit()
	GameState.save_settings()
	wardrobe_panel.call("show_worn", GameState.worn_wearables)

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
	hero.set("arena_half_x", WORLD_HALF_EXTENT)
	hero.set("arena_half_z", WORLD_HALF_EXTENT)
	hero.position = Vector3(0.0, 0.0, 4.5)
	add_child(hero)

	camera = Camera3D.new()
	camera.near = 0.1 # the close-up stands a metre from the face
	camera.far = 260.0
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
	inventory = InventoryPanel.new()
	hud.add_child(inventory)
	hud.connect("bag_requested", inventory.toggle)
	hud.connect("spawn_enemy_requested", func(k: String): _spawn_enemy(k))
	hud.connect("clear_enemies_requested", _clear_spawned_mobs)
	hud.connect("reset_dps_requested", _reset_all_dps)
	hero.connect("class_changed", func(c: String, _lbl: String): hud.call("set_active_class", c))
	hud.call("set_active_class", GameState.hero_class)
	hud.call("set_active_style", GameState.art_style)
	hud.connect("lighting_selected", _light_with)
	hud.call("set_active_lighting", GameState.lighting_style)
	hud.connect("biome_selected", _visit_biome)
	hud.call("set_active_biome", style_biomes.current_biome)
	hud.connect("body_variant_selected", _show_body_variant)
	hud.call("set_active_body_variant", GameState.body_variant)
	hero.connect("stance_changed", func(on: bool): hud.call("set_combat_stance", on, GameState.art_style == "base_3d"))
	hero.connect("attack_needs_combat_stance", func(): hud.call("flash_stance_hint"))
	hud.call("set_combat_stance", hero.call("is_in_combat_stance"), GameState.art_style == "base_3d")

func _unhandled_input(event: InputEvent) -> void:
	var focus := get_viewport().gui_get_focus_owner()
	if focus is LineEdit or focus is TextEdit:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_C:
			var next := "persp34" if GameState.camera_mode == "persp26" else ("ortho" if GameState.camera_mode == "persp34" else "persp26")
			_apply_camera_mode(next)
		elif event.keycode == KEY_B:
			var variants := BodyWardrobe.BODY_VARIANTS.keys()
			_show_body_variant(variants[(variants.find(GameState.body_variant) + 1) % variants.size()])
		elif event.keycode == KEY_T:
			var ids := StyleBiomes.BIOMES.keys()
			_visit_biome(ids[(ids.find(style_biomes.current_biome) + 1) % ids.size()])
		elif event.keycode == KEY_L:
			var styles := LightingStyles.STYLES.keys()
			_light_with(styles[(styles.find(GameState.lighting_style) + 1) % styles.size()])
		elif event.keycode == KEY_I:
			inventory.toggle()
		elif event.keycode == KEY_E and is_wardrobe_open():
			close_wardrobe()
		elif event.keycode == KEY_E and weapon_in_reach != "":
			take_weapon(weapon_in_reach)
		elif event.keycode == KEY_E and near_wardrobe:
			open_wardrobe()
		elif event.keycode == KEY_E and near_portal:
			_return_to_lobby()
	elif event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_MIDDLE:
		view.drag(event.relative)
	elif event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			view.zoom_by(-1)
			_apply_camera_mode(GameState.camera_mode)
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			view.zoom_by(1)
			_apply_camera_mode(GameState.camera_mode)

func _return_to_lobby() -> void:
	get_tree().change_scene_to_file("res://scenes/reino.tscn")

func _logout(_reason: String = "") -> void:
	GameState.flush_pending_account_save() # before the token is dropped
	NetClient.disconnect_realtime()
	GameState.clear_session()
	get_tree().change_scene_to_file("res://scenes/login.tscn")

func _apply_camera_mode(mode: String) -> void:
	GameState.camera_mode = mode
	GameState.save_settings()
	if mode == "ortho":
		camera.projection = Camera3D.PROJECTION_ORTHOGONAL
		camera.size = 17.5 * view.zoom
	else:
		camera.projection = Camera3D.PROJECTION_PERSPECTIVE
		camera.fov = 26.0 if mode == "persp26" else 34.0
	if hud:
		hud.call("set_active_camera", mode)

## Switches the hero between the playable bodies, to compare them side by side in the same outfit.
func _show_body_variant(variant: String) -> void:
	hero.call("set_body_variant", variant)
	hud.call("set_active_body_variant", variant)
	hud.call("set_combat_stance", hero.call("is_in_combat_stance"), GameState.art_style == "base_3d")

## Takes the hero straight to a biome, to compare art directions without the walk.
func _visit_biome(id: String) -> void:
	hero.global_position = StyleBiomes.arrival_point(id)
	camera.global_position = hero.global_position + view.offset(24.5 * view.zoom)

## Lights the world the way another kind of game would; the choice is saved.
func _light_with(style_id: String) -> void:
	GameState.lighting_style = style_id
	GameState.save_settings()
	style_biomes.lighting.style = style_id
	hud.call("set_active_lighting", style_id)
	lighting_banner_timer = 3.0

func _apply_art_style(style_id: String) -> void:
	hero.call("set_art_style", style_id)
	if hud:
		hud.call("set_active_style", style_id)
		hud.call("set_combat_stance", hero.call("is_in_combat_stance"), style_id == "base_3d")

func _process(delta: float) -> void:
	if return_ring:
		return_ring.rotation.z -= delta * 0.9

	near_portal = hero.global_position.distance_to(RETURN_PORTAL_POS) < 3.2
	near_wardrobe = hero.global_position.distance_to(WARDROBE_POSITION) < WARDROBE_REACH
	if is_wardrobe_open() and not near_wardrobe:
		close_wardrobe()
	if spinning_hero:
		hero.set("base_hero_yaw", float(hero.get("base_hero_yaw")) + WARDROBE_SPIN_SPEED * delta)
	bestiary.react_to(hero.global_position, delta)
	body_gallery.react_to(hero.global_position, delta)
	if style_biomes.update(hero.global_position, delta):
		biome_banner_timer = 3.0
		hud.call("set_active_biome", style_biomes.current_biome)
	biome_banner_timer = maxf(0.0, biome_banner_timer - delta)
	lighting_banner_timer = maxf(0.0, lighting_banner_timer - delta)
	weapon_in_reach = armory.weapon_in_reach(hero.global_position)
	armory.set_highlighted(weapon_in_reach)
	var prompt := ""
	if weapon_in_reach != "":
		var taken := weapon_in_reach == armory.equipped
		prompt = ("%s (em uso)" if taken else "Pressione [E] para pegar: %s") % armory.label_of(weapon_in_reach)
	elif near_wardrobe and not is_wardrobe_open():
		prompt = "Pressione [E] para abrir o guarda-roupa"
	elif near_portal:
		prompt = "← Pressione [E] para voltar ao Lobby (Reino)"
	elif lighting_banner_timer > 0.0:
		var lit: Dictionary = LightingStyles.STYLES[GameState.lighting_style]
		prompt = "Luz %s — %s" % [lit["name"], lit["about"]]
	elif biome_banner_timer > 0.0:
		var biome: Dictionary = StyleBiomes.BIOMES[style_biomes.current_biome]
		prompt = "%s — %s" % [biome["name"], biome["style"]]
	hud.call("set_prompt", prompt)

	NetClient.send_position(hero.global_position, int(hero.get("facing_row")), bool(hero.get("is_moving")), "limbo", delta)

	var dist := (32.0 if GameState.camera_mode == "persp26" else 24.5) * view.zoom
	if GameState.camera_mode == "ortho":
		dist = lerpf(32.0, 4.0, view.closeness()) # nothing between the camera and the hero up close
	if get_viewport().gui_get_focus_owner() == null:
		view.turn_by((float(Input.is_key_pressed(KEY_X)) - float(Input.is_key_pressed(KEY_Z))) * CLOSE_UP_TURN_SPEED * delta)
	var aim := Vector3(0.0, view.aim_height(), 0.0)
	var hero_drawn_at: Vector3 = hero.call("visual_position") # smooth between physics ticks, like the hero's body
	var target_pos := hero_drawn_at + (aim + view.offset(dist) if view.is_close() else view.offset(dist))
	if shake_trauma > 0.0:
		shake_trauma = maxf(0.0, shake_trauma - delta * 2.6)
		var amt := shake_trauma * shake_trauma * 0.45
		target_pos += Vector3(randf_range(-amt, amt), randf_range(-amt, amt), 0.0)
	camera.global_position = camera.global_position.lerp(target_pos, minf(1.0, delta * 9.0))
	camera.look_at(hero_drawn_at + aim, Vector3.UP)
	style_biomes.lighting.focus(camera, hero_drawn_at + aim)
