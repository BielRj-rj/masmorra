extends Node3D

## Lobby: Praça do Reino de Valdoria 2.5D Híbrido (Godot 4.8 Forward+).
## Sincroniza posição e jogadores remotos via WebSocket (cross-play Web <-> Godot),
## câmera padrão 26° HD-2D e Portal 0 para entrar no Mundo 0 (Limbo dos Portais).

const HeroScript := preload("res://scripts/actors/hero.gd")
const RemotePlayerScript := preload("res://scripts/actors/remote_player.gd")
const HudScript := preload("res://scripts/ui/game_hud.gd")
const LightingPresets := preload("res://scripts/world/lighting_presets.gd")

const WALL_H := 3.12
const PORTAL_MUNDO0_POS := Vector3(0.0, 0.0, -13.0)
const HERO_SPAWN := Vector3(0.0, 0.0, 5.2)
const TALK_DISTANCE := 2.6
## A balloon closes by itself when the hero walks this far from the NPC.
const TALK_LEAVE_DISTANCE := 4.5
const POSITION_SAVE_INTERVAL := 1.0

var camera: Camera3D
var sun: DirectionalLight3D
var fill_light: DirectionalLight3D
var env: Environment
var hero: CharacterBody3D
var hud: CanvasLayer
var lamp_lights: Array[OmniLight3D] = []
var portal_ring: MeshInstance3D

var cam_zoom: float = 1.0
var near_portal: bool = false
var kit_scenes: Dictionary = {}
var remote_players: Dictionary = {} # username -> Node3D
var npcs: Array[TownNpc] = []
var nearest_npc: TownNpc = null
var dialogue: DialoguePanel
var inventory: InventoryPanel
var _talking_to: TownNpc = null
var _position_save_timer: float = 0.0

func _ready() -> void:
	GameState.current_location = "town"
	_setup_environment()
	_build_ground()
	_load_kit()
	_build_village()
	_build_fountain(Vector3.ZERO)
	_build_portal(PORTAL_MUNDO0_POS)
	_build_lamps()
	_build_trees()
	_setup_hero_and_camera()
	_spawn_npcs()
	_setup_hud()
	_apply_camera_mode(GameState.camera_mode)
	_apply_time_mode(GameState.time_mode)

	NetClient.players_updated.connect(_sync_remote_players)
	NetClient.admin_limbo_requested.connect(_enter_mundo0)
	NetClient.kicked.connect(_on_kicked)
	if not GameState.offline_mode and not NetClient.ws_connected:
		NetClient.connect_realtime()
	_sync_remote_players(NetClient.online_players)

func _exit_tree() -> void:
	if hero:
		GameState.set_town_position(position + hero.position) # global_position is gone once the tree is leaving
	GameState.flush_pending_account_save()

func _spawn_npcs() -> void:
	for info: Dictionary in TownNpcCatalog.NPCS:
		var npc := TownNpc.create(info, hero)
		add_child(npc)
		npcs.append(npc)

func _setup_environment() -> void:
	var we := WorldEnvironment.new()
	env = LightingPresets.create_world_environment()
	we.environment = env
	add_child(we)

	sun = DirectionalLight3D.new()
	LightingPresets.configure_sun(sun)
	add_child(sun)

	fill_light = LightingPresets.create_fill_light()
	add_child(fill_light)

func _build_ground() -> void:
	var img := Image.create(512, 512, false, Image.FORMAT_RGBA8)
	var rng := RandomNumberGenerator.new()
	rng.seed = 4242

	for y in range(512):
		for x in range(512):
			var wx := (float(x) / 512.0 - 0.5) * 76.0
			var wz := (float(y) / 512.0 - 0.5) * 76.0
			var d_center := Vector2(wx, wz).length()
			var n := rng.randf()
			var col: Color

			if d_center < 6.8:
				var tile := ((x / 6) + (y / 6)) % 2
				col = Color(0.56, 0.53, 0.48) if tile == 0 else Color(0.50, 0.47, 0.42)
				if d_center > 6.3:
					col = Color(0.39, 0.37, 0.34)
			elif absf(wx) < 2.2 or absf(wz) < 2.2:
				col = Color(0.60, 0.48, 0.34).lerp(Color(0.52, 0.41, 0.28), n * 0.6)
				if n > 0.96:
					col = Color(0.45, 0.42, 0.38)
			else:
				col = Color(0.24, 0.46, 0.20).lerp(Color(0.19, 0.38, 0.16), n * 0.7)
				if n > 0.985:
					col = Color(0.92, 0.80, 0.22)
				elif n > 0.975:
					col = Color(0.88, 0.40, 0.50)
			img.set_pixel(x, y, col)

	var tex := ImageTexture.create_from_image(img)
	var mat := StandardMaterial3D.new()
	mat.albedo_texture = tex
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	mat.roughness = 1.0
	mat.metallic = 0.0
	mat.specular_mode = BaseMaterial3D.SPECULAR_DISABLED

	var ground := StaticBody3D.new()
	var mi := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(76.0, 76.0)
	mi.mesh = plane
	mi.material_override = mat
	ground.add_child(mi)

	var col_shape := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(76.0, 1.0, 76.0)
	col_shape.shape = box
	col_shape.position.y = -0.5
	ground.add_child(col_shape)
	add_child(ground)

func _load_kit() -> void:
	var names := [
		"Wall_Plaster_Straight", "Wall_Plaster_Door_Round", "Wall_Plaster_Window_Wide_Round",
		"Wall_UnevenBrick_Straight", "Wall_UnevenBrick_Door_Round", "Wall_UnevenBrick_Window_Wide_Round",
		"Door_1_Round", "Corner_Exterior_Wood",
		"Roof_RoundTiles_4x4", "Roof_RoundTiles_4x6", "Roof_RoundTiles_6x6", "Roof_Tower_RoundTiles",
		"Roof_Front_Brick4", "Roof_Front_Brick6",
		"Prop_Chimney", "Prop_Vine2", "Balcony_Simple_Straight"
	]
	for n in names:
		var path := "res://assets/kit/%s.glb" % n
		if ResourceLoader.exists(path):
			kit_scenes[n] = load(path)

func _add_piece(parent: Node3D, piece_name: String, pos: Vector3, rot_y: float = 0.0, scl: Vector3 = Vector3.ONE) -> void:
	if not kit_scenes.has(piece_name):
		return
	var packed: PackedScene = kit_scenes[piece_name]
	var inst := packed.instantiate() as Node3D
	inst.position = pos
	inst.rotation.y = rot_y
	inst.scale = scl
	parent.add_child(inst)

func _build_house(pos: Vector3, nx: int, nz: int, floors: int, plaster: bool, tower: bool, label_text: String, chimney: bool = true, balcony: bool = false) -> void:
	var root := StaticBody3D.new()
	root.position = pos
	add_child(root)

	var w := float(nx) * 2.0
	var d := float(nz) * 2.0
	var h := float(floors) * WALL_H

	var col := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(w + 0.3, h, d + 0.3)
	col.shape = box
	col.position.y = h * 0.5
	root.add_child(col)

	var inner := MeshInstance3D.new()
	var ibox := BoxMesh.new()
	ibox.size = Vector3(w - 0.35, h - 0.1, d - 0.35)
	inner.mesh = ibox
	var imat := StandardMaterial3D.new()
	imat.albedo_color = Color(0.14, 0.10, 0.08)
	imat.roughness = 1.0
	inner.material_override = imat
	inner.position.y = h * 0.5
	root.add_child(inner)

	var p := "Wall_Plaster_" if plaster else "Wall_UnevenBrick_"
	var door_i := nx / 2

	for f in range(floors):
		var fy := float(f) * WALL_H
		for i in range(nx):
			var wx := -w * 0.5 + 1.0 + float(i) * 2.0
			var front := (p + "Door_Round") if (f == 0 and i == door_i) else ((p + "Window_Wide_Round") if ((i + f) % 2 == 0) else (p + "Straight"))
			_add_piece(root, front, Vector3(wx, fy, d * 0.5), 0.0)
			if f == 0 and i == door_i:
				_add_piece(root, "Door_1_Round", Vector3(wx - 0.53, fy, d * 0.5 - 0.05), 0.0)
			_add_piece(root, (p + "Window_Wide_Round") if ((i + f) % 2 == 1) else (p + "Straight"), Vector3(wx, fy, -d * 0.5), PI)
			if balcony and f == 1:
				_add_piece(root, "Balcony_Simple_Straight", Vector3(wx, fy, d * 0.5 - 0.9), 0.0)
		for k in range(nz):
			var wz := -d * 0.5 + 1.0 + float(k) * 2.0
			_add_piece(root, p + "Window_Wide_Round" if ((k + f) % 2 == 0) else p + "Straight", Vector3(-w * 0.5, fy, wz), -PI * 0.5)
			_add_piece(root, p + "Window_Wide_Round" if ((k + f) % 2 == 1) else p + "Straight", Vector3(w * 0.5, fy, wz), PI * 0.5)
		for cx in [-w * 0.5, w * 0.5]:
			for cz in [-d * 0.5, d * 0.5]:
				_add_piece(root, "Corner_Exterior_Wood", Vector3(cx, fy, cz))

	var top := h - 0.12
	if tower:
		_add_piece(root, "Roof_Tower_RoundTiles", Vector3(0, top, 0), 0.0, Vector3(w / 4.0, 1.0, d / 4.0))
	else:
		var roof_name := "Roof_RoundTiles_6x6" if nx >= 3 and nz >= 3 else ("Roof_RoundTiles_4x6" if (nx >= 3 or nz >= 3) else "Roof_RoundTiles_4x4")
		var rw := 6.0 if roof_name == "Roof_RoundTiles_6x6" else 4.0
		var rd := 6.0 if roof_name != "Roof_RoundTiles_4x4" else 4.0
		var front_name := "Roof_Front_Brick6" if rw >= 6.0 else "Roof_Front_Brick4"
		var roof_holder := Node3D.new()
		roof_holder.position.y = top
		roof_holder.scale = Vector3(w / rw, 1.0, d / rd)
		root.add_child(roof_holder)
		_add_piece(roof_holder, roof_name, Vector3.ZERO)
		_add_piece(roof_holder, front_name, Vector3(0, 0, rd * 0.5))
		_add_piece(roof_holder, front_name, Vector3(0, 0, -rd * 0.5), PI)

	if chimney:
		_add_piece(root, "Prop_Chimney", Vector3(w * 0.5 - 1.0, top + 0.4, -d * 0.25))
	_add_piece(root, "Prop_Vine2", Vector3(-w * 0.5 + 0.6, WALL_H - 0.3, d * 0.5 + 0.12))

	if label_text != "":
		var lbl := Label3D.new()
		lbl.text = label_text
		lbl.font_size = 44
		lbl.outline_size = 10
		lbl.modulate = Color(1.0, 0.92, 0.66)
		lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		lbl.position = Vector3(0.0, WALL_H + 0.55, d * 0.5 + 0.6)
		root.add_child(lbl)

func _build_village() -> void:
	_build_house(Vector3(-11.5, 0.0, -9.5), 3, 3, 2, true, false, "Taverna do Javali", true, true)
	_build_house(Vector3(-12.5, 0.0, 6.5), 3, 2, 1, false, false, "Ferraria do Borin", true, false)
	_build_house(Vector3(10.5, 0.0, -10.5), 2, 2, 3, true, true, "Torre Arcana", false, false)
	_build_house(Vector3(11.5, 0.0, 7.5), 2, 2, 1, true, false, "Guilda", true, false)
	_build_house(Vector3(-11.5, 0.0, 16.5), 2, 2, 1, true, false, "Sua Casa", true, false)

	var forge_light := OmniLight3D.new()
	forge_light.position = Vector3(-12.5, 1.6, 9.2)
	forge_light.light_color = Color(1.0, 0.48, 0.16)
	forge_light.light_energy = 2.6
	forge_light.omni_range = 8.0
	add_child(forge_light)

	var tower_light := OmniLight3D.new()
	tower_light.position = Vector3(10.5, 10.5, -8.5)
	tower_light.light_color = Color(0.65, 0.42, 1.0)
	tower_light.light_energy = 3.2
	tower_light.omni_range = 12.0
	add_child(tower_light)

func _build_fountain(pos: Vector3) -> void:
	var body := StaticBody3D.new()
	body.position = pos
	add_child(body)

	var col := CollisionShape3D.new()
	var cyl := CylinderShape3D.new()
	cyl.radius = 2.4
	cyl.height = 1.2
	col.shape = cyl
	col.position.y = 0.6
	body.add_child(col)

	var stone := StandardMaterial3D.new()
	stone.albedo_color = Color(0.62, 0.60, 0.57)
	stone.roughness = 0.9

	var water := StandardMaterial3D.new()
	water.albedo_color = Color(0.22, 0.58, 0.88, 0.88)
	water.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	water.roughness = 0.12
	water.metallic = 0.15

	for part in [
		[2.3, 2.4, 0.7, 0.35, stone],
		[2.05, 2.05, 0.1, 0.66, water],
		[0.32, 0.42, 1.6, 1.25, stone],
		[0.95, 0.35, 0.32, 1.95, stone],
		[0.82, 0.82, 0.08, 2.1, water],
	]:
		var mi := MeshInstance3D.new()
		var cm := CylinderMesh.new()
		cm.top_radius = part[0]
		cm.bottom_radius = part[1]
		cm.height = part[2]
		mi.mesh = cm
		mi.material_override = part[4]
		mi.position.y = part[3]
		body.add_child(mi)

	var pts := GPUParticles3D.new()
	pts.position.y = 2.25
	pts.amount = 36
	pts.lifetime = 0.95
	var pmat := ParticleProcessMaterial.new()
	pmat.direction = Vector3(0, 1, 0)
	pmat.spread = 28.0
	pmat.initial_velocity_min = 2.2
	pmat.initial_velocity_max = 3.2
	pmat.gravity = Vector3(0, -8.5, 0)
	pts.process_material = pmat
	var drop := SphereMesh.new()
	drop.radius = 0.06
	drop.height = 0.12
	var dmat := StandardMaterial3D.new()
	dmat.albedo_color = Color(0.75, 0.93, 1.0)
	dmat.emission_enabled = true
	dmat.emission = Color(0.45, 0.82, 1.0)
	dmat.emission_energy_multiplier = 0.6
	drop.material = dmat
	pts.draw_pass_1 = drop
	body.add_child(pts)

func _build_portal(pos: Vector3) -> void:
	var root := Node3D.new()
	root.position = pos
	add_child(root)

	portal_ring = MeshInstance3D.new()
	var torus := TorusMesh.new()
	torus.inner_radius = 1.45
	torus.outer_radius = 1.78
	portal_ring.mesh = torus
	var rmat := StandardMaterial3D.new()
	rmat.albedo_color = Color(0.60, 0.38, 1.0)
	rmat.emission_enabled = true
	rmat.emission = Color(0.68, 0.42, 1.0)
	rmat.emission_energy_multiplier = 3.0
	portal_ring.material_override = rmat
	portal_ring.position.y = 2.2
	portal_ring.rotation_degrees.x = 90.0
	root.add_child(portal_ring)

	var vortex := MeshInstance3D.new()
	var disc := CylinderMesh.new()
	disc.top_radius = 1.4
	disc.bottom_radius = 1.4
	disc.height = 0.06
	vortex.mesh = disc
	var vmat := StandardMaterial3D.new()
	vmat.albedo_color = Color(0.32, 0.15, 0.75, 0.72)
	vmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	vmat.emission_enabled = true
	vmat.emission = Color(0.48, 0.25, 0.98)
	vmat.emission_energy_multiplier = 2.0
	vortex.material_override = vmat
	vortex.position.y = 2.2
	vortex.rotation_degrees.x = 90.0
	root.add_child(vortex)

	var light := OmniLight3D.new()
	light.position.y = 2.3
	light.light_color = Color(0.65, 0.42, 1.0)
	light.light_energy = 4.6
	light.omni_range = 12.0
	root.add_child(light)

	var lbl := Label3D.new()
	lbl.text = "M0 · Mundo 0 (Limbo dos Portais)\n[E] Entrar"
	lbl.font_size = 42
	lbl.outline_size = 10
	lbl.modulate = Color(0.86, 0.76, 1.0)
	lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	lbl.position.y = 4.45
	root.add_child(lbl)

func _build_lamps() -> void:
	var iron := StandardMaterial3D.new()
	iron.albedo_color = Color(0.18, 0.18, 0.22)
	var glow := StandardMaterial3D.new()
	glow.albedo_color = Color(1.0, 0.88, 0.48)
	glow.emission_enabled = true
	glow.emission = Color(1.0, 0.78, 0.32)
	glow.emission_energy_multiplier = 2.6

	var spots := [
		Vector3(-4.5, 0, -4.5), Vector3(4.5, 0, -4.5),
		Vector3(-4.5, 0, 4.5), Vector3(4.5, 0, 4.5),
		Vector3(-5.5, 0, -11.5), Vector3(5.5, 0, -11.5),
	]
	for p in spots:
		var lamp := Node3D.new()
		lamp.position = p
		add_child(lamp)

		var pole := MeshInstance3D.new()
		var pm := CylinderMesh.new()
		pm.top_radius = 0.08
		pm.bottom_radius = 0.11
		pm.height = 3.0
		pole.mesh = pm
		pole.material_override = iron
		pole.position.y = 1.5
		lamp.add_child(pole)

		var head := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(0.38, 0.45, 0.38)
		head.mesh = bm
		head.material_override = glow
		head.position.y = 3.1
		lamp.add_child(head)

		var light := OmniLight3D.new()
		light.position.y = 3.1
		light.light_color = Color(1.0, 0.78, 0.42)
		light.light_energy = 0.8
		light.omni_range = 9.5
		lamp.add_child(light)
		lamp_lights.append(light)

func _build_trees() -> void:
	var paths := [
		"res://assets/trees/o_tree_oak.png",
		"res://assets/trees/o_tree_oak_2.png",
		"res://assets/trees/o_tree_pine.png",
		"res://assets/trees/o_tree_cherry.png",
		"res://assets/trees/o_tree_birch.png",
		"res://assets/trees/o_tree_apple.png",
	]
	var textures: Array[Texture2D] = []
	for p in paths:
		if ResourceLoader.exists(p):
			textures.append(load(p))
	if textures.is_empty():
		return

	var rng := RandomNumberGenerator.new()
	rng.seed = 9001
	for i in range(65):
		var x := rng.randf_range(-30.0, 30.0)
		var z := rng.randf_range(-24.0, 24.0)
		if Vector2(x, z).length() < 9.0: continue
		if absf(x) < 3.6 or absf(z) < 3.6: continue
		if x > -17.0 and x < -5.5 and z > -15.5 and z < 12.5: continue
		if x > 5.0 and x < 17.0 and z > -15.5 and z < 13.5: continue
		if x > -7.0 and x < 3.0 and z > 8.0 and z < 17.0: continue

		var spr := Sprite3D.new()
		var tex: Texture2D = textures[i % textures.size()]
		spr.texture = tex
		spr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
		spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
		spr.shaded = true
		spr.double_sided = true
		spr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		spr.pixel_size = 0.046
		spr.offset.y = tex.get_height() * 0.5
		spr.rotation_degrees.x = -20.0
		spr.position = Vector3(x, 0.0, z)
		add_child(spr)

func _setup_hero_and_camera() -> void:
	hero = CharacterBody3D.new()
	hero.set_script(HeroScript)
	hero.set("combat_enabled", false)
	var saved_pos := GameState.saved_town_position()
	hero.position = saved_pos if saved_pos != Vector3.INF else HERO_SPAWN
	add_child(hero)
	add_child(PlanarMatte.over(self))

	camera = Camera3D.new()
	camera.near = 0.5
	camera.far = 200.0
	add_child(camera)
	hero.set("camera_ref", camera)

func _setup_hud() -> void:
	hud = CanvasLayer.new()
	hud.set_script(HudScript)
	hud.set("is_mundo0", false)
	add_child(hud)
	hud.connect("camera_selected", _apply_camera_mode)
	hud.connect("time_selected", _apply_time_mode)
	hud.connect("style_selected", _apply_art_style)
	hud.connect("class_selected", func(c: String): hero.call("set_hero_class", c))
	hud.connect("switch_world_requested", _enter_mundo0)
	hud.connect("customize_requested", func(): get_tree().change_scene_to_file("res://scenes/character_creator.tscn"))
	hud.connect("logout_requested", _logout)
	hero.connect("class_changed", func(c: String, _lbl: String): hud.call("set_active_class", c))
	hud.call("set_active_class", GameState.hero_class)
	hud.call("set_active_style", GameState.art_style)
	hero.connect("stance_changed", func(on: bool): hud.call("set_combat_stance", on, GameState.art_style == "base_3d"))
	hero.connect("attack_needs_combat_stance", func(): hud.call("flash_stance_hint"))
	hud.call("set_combat_stance", hero.call("is_in_combat_stance"), GameState.art_style == "base_3d")
	hud.connect("talk_requested", talk_to_nearest_npc)
	hud.connect("bag_requested", toggle_inventory)

	dialogue = DialoguePanel.new()
	hud.add_child(dialogue)
	dialogue.closed.connect(func(): _talking_to = null)
	inventory = InventoryPanel.new()
	hud.add_child(inventory)

## Opens the balloon of the NPC in reach (E key or the talk button).
func talk_to_nearest_npc() -> void:
	if nearest_npc == null or dialogue.visible:
		return
	inventory.close()
	_talking_to = nearest_npc
	dialogue.open(nearest_npc)

func toggle_inventory() -> void:
	dialogue.close()
	inventory.toggle()

func _sync_remote_players(list: Array) -> void:
	var seen: Dictionary = {}
	for raw in list:
		if not (raw is Dictionary):
			continue
		var u := str(raw.get("user", ""))
		var where := str(raw.get("where", "town"))
		if u == "" or u == GameState.username or where != "town":
			continue
		seen[u] = true
		if not remote_players.has(u):
			var rp := Node3D.new()
			rp.set_script(RemotePlayerScript)
			add_child(rp)
			remote_players[u] = rp
			rp.call("apply_snapshot", raw, true)
		else:
			(remote_players[u] as Node3D).call("apply_snapshot", raw, false)

	for u in remote_players.keys():
		if not seen.has(u):
			var node: Node3D = remote_players[u]
			node.queue_free()
			remote_players.erase(u)

func _unhandled_input(event: InputEvent) -> void:
	var focus := get_viewport().gui_get_focus_owner()
	if focus is LineEdit or focus is TextEdit:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_C:
			var next := "persp34" if GameState.camera_mode == "persp26" else ("ortho" if GameState.camera_mode == "persp34" else "persp26")
			_apply_camera_mode(next)
		elif event.keycode == KEY_N:
			var next := "sunset" if GameState.time_mode == "day" else ("night" if GameState.time_mode == "sunset" else "day")
			_apply_time_mode(next)
		elif event.keycode == KEY_V:
			var order := ["base_3d", "valdoria_forged", "valdoria_3d", "valdoria_pieces", "hero_valdoria", "hades_modular", "lpc", "style1_hd2d", "style2_drakantos", "style3_chibi", "style4_fantasy"]
			var idx := order.find(GameState.art_style)
			_apply_art_style(order[(idx + 1) % order.size()])
		elif event.keycode == KEY_E and nearest_npc != null:
			talk_to_nearest_npc()
		elif event.keycode == KEY_E and near_portal:
			_enter_mundo0()
		elif event.keycode == KEY_I:
			toggle_inventory()
	elif event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			cam_zoom = clampf(cam_zoom - 0.1, 0.65, 1.55)
			_apply_camera_mode(GameState.camera_mode)
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			cam_zoom = clampf(cam_zoom + 0.1, 0.65, 1.55)
			_apply_camera_mode(GameState.camera_mode)

func _enter_mundo0() -> void:
	get_tree().change_scene_to_file("res://scenes/mundo0.tscn")

func _logout() -> void:
	GameState.set_town_position(hero.global_position)
	GameState.flush_pending_account_save() # before the token is dropped
	NetClient.disconnect_realtime()
	GameState.clear_session()
	get_tree().change_scene_to_file("res://scenes/login.tscn")

func _on_kicked(_reason: String) -> void:
	_logout()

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

func _apply_time_mode(mode: String) -> void:
	GameState.time_mode = mode
	GameState.save_settings()
	LightingPresets.apply_reino_time(env, sun, fill_light, lamp_lights, mode)
	if hud:
		hud.call("set_active_time", mode)

func _apply_art_style(style_id: String) -> void:
	hero.call("set_art_style", style_id)
	if hud:
		hud.call("set_active_style", style_id)
		hud.call("set_combat_stance", hero.call("is_in_combat_stance"), style_id == "base_3d")

func _process(delta: float) -> void:
	if portal_ring:
		portal_ring.rotation.z += delta * 0.9

	var dist_portal := hero.global_position.distance_to(PORTAL_MUNDO0_POS)
	near_portal = dist_portal < 3.4
	_update_nearest_npc()
	if nearest_npc != null:
		hud.call("set_prompt", "💬 %s · %s" % [nearest_npc.display_name, nearest_npc.role_label])
	else:
		hud.call("set_prompt", "⚡ Pressione [E] para entrar no Mundo 0 (Limbo dos Portais)" if near_portal else "")
	hud.call("set_talk_target", nearest_npc.display_name if nearest_npc != null and not dialogue.visible else "")
	if _talking_to != null and hero.global_position.distance_to(_talking_to.global_position) > TALK_LEAVE_DISTANCE:
		dialogue.close()

	_position_save_timer -= delta
	if _position_save_timer <= 0.0:
		_position_save_timer = POSITION_SAVE_INTERVAL
		GameState.set_town_position(hero.global_position)

	NetClient.send_position(hero.global_position, int(hero.get("facing_row")), bool(hero.get("is_moving")), "town", delta)

	var dist := (32.0 if GameState.camera_mode == "persp26" else 24.5) * cam_zoom
	if GameState.camera_mode == "ortho":
		dist = 32.0
	var dir_offset := Vector3(0.0, 21.0, 23.0).normalized() * dist
	var hero_drawn_at: Vector3 = hero.call("visual_position") # smooth between physics ticks, like the hero's body
	var target_pos := hero_drawn_at + dir_offset
	camera.global_position = camera.global_position.lerp(target_pos, minf(1.0, delta * 9.0))
	camera.look_at(hero_drawn_at + Vector3(0.0, 0.8, 0.0), Vector3.UP)

func _update_nearest_npc() -> void:
	nearest_npc = null
	var best := TALK_DISTANCE
	for npc in npcs:
		var d := hero.global_position.distance_to(npc.global_position)
		if d < best:
			best = d
			nearest_npc = npc
