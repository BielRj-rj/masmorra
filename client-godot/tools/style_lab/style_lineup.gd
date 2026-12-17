extends Node

## The planar hero in each of its outfits (PlayerBody.PLANAR_OUTFITS), side by side under Mundo 0's temple light. The
## Modular Warrior (a model for enemies and guards, on its own skeleton) joins the row with BODIES=...,modular_warrior;
## build it first with ferramentas-arte/style-lineup/build.sh.
##
## Keys: 1 idle, 2 run, 3 arms raised; V next camera. BODIES=peasant,ranger,... limits the row, ARMED=1 shows the sword on the back.
## ferramentas-arte/outfit-check runs it with one of these, after which it quits:
## LIST=1 prints the outfits; SHOTS=<folder> pictures of each body alone (<id>_<view>.png) and of the row; SKIN=<folder> more
## moments of it from eight sides in flat colours (SkinMap), to find skin poking through the clothes; FPS=1 the frame rate per body.

const CHARACTERS := "../ferramentas-arte/assets-teste/built"
const NATIVE := {"modular_warrior": "warrior"}
const SKIN_SIDES := 8
const SKIN_POSES := {"idle": [0.5], "run": [0.1, 0.3, 0.5, 0.7], "arms": [0.2, 0.35, 0.6]}
const CENTRE := Vector3(-63.0, 0.0, -58.3) # clear of the loose stones
const SPACING := 1.6
const YAW := -0.18
const POSES := {"idle": ["Idle", 0.5], "run": ["Jog_Fwd", 0.3], "arms": ["Sword_Attack", 0.35]}
const POSE_KEYS := {KEY_1: "idle", KEY_2: "run", KEY_3: "arms"}
const GAME_OFFSET := Vector3(0.0, 13.0, 13.0)
## View of one body -> [camera, target], from its feet. "iso" looks down as the game does, from closer.
const BODY_VIEWS := {
	"front": [Vector3(0.0, 1.5, 5.4), Vector3(0.0, 1.2, 0.0)],
	"side": [Vector3(5.4, 1.5, 0.0), Vector3(0.0, 1.2, 0.0)],
	"back": [Vector3(0.0, 1.5, -5.4), Vector3(0.0, 1.2, 0.0)],
	"face": [Vector3(-0.45, 2.2, 1.75), Vector3(0.0, 1.98, 0.0)],
	"torso": [Vector3(-0.55, 1.75, 2.9), Vector3(0.0, 1.5, 0.0)],
	"nape": [Vector3(0.5, 2.3, -1.7), Vector3(0.0, 1.9, 0.0)],
	"hand": [Vector3(-1.1, 1.3, 1.5), Vector3(-0.35, 1.02, 0.1)],
	"legs": [Vector3(-0.6, 1.0, 2.7), Vector3(0.0, 0.52, 0.0)],
	"boots": [Vector3(-0.8, 0.8, 1.5), Vector3(0.0, 0.25, 0.0)],
	"iso": [Vector3(0.0, 5.6, 4.6), Vector3(0.0, 1.0, 0.0)],
	"game": [GAME_OFFSET, Vector3(0.0, 0.9, 0.0)],
}
const PICTURED_VIEWS := {
	"idle": ["front", "back", "face", "torso", "nape", "hand", "legs", "boots", "iso"],
	"run": ["front", "side", "back"],
	"arms": ["front", "side", "back", "nape"],
}
const MEASURED_VIEWS: Array[String] = ["game", "torso"]
const MEASURED_FRAMES := 900

var world: Node
var camera := Camera3D.new()
var bodies: Array[Node3D] = []
var view_index := 0

func _ready() -> void:
	if OS.get_environment("LIST") != "":
		print("LINEUP OUTFITS " + JSON.stringify(_outfit_list(), "", false))
		get_tree().quit()
		return
	GameState.offline_mode = true
	GameState.art_style = "base_3d"
	world = load("res://scenes/mundo0.tscn").instantiate()
	add_child(world)
	await get_tree().create_timer(2.5).timeout
	world._visit_biome("temple")
	world.style_biomes.lighting.style = "planar" # not _light_with: that one saves the choice
	world.hero.visible = false
	for rival: PlayerBody in world.style_biomes.temple.rivals:
		rival.visible = false
	for layer: CanvasLayer in world.find_children("*", "CanvasLayer", true, false):
		layer.visible = layer.layer == 0 # the colour grade stays, the HUD goes
	_place_row()
	camera.fov = 30
	world.add_child(camera)
	_look(_views().keys()[0])
	_pose("idle")
	await get_tree().create_timer(2.5).timeout
	if OS.get_environment("SHOTS") != "":
		await _save_all(OS.get_environment("SHOTS"))
		get_tree().quit()
	elif OS.get_environment("SKIN") != "":
		await _save_skin(OS.get_environment("SKIN"))
		get_tree().quit()
	elif OS.get_environment("FPS") != "":
		await _measure()
		get_tree().quit()

func _process(_delta: float) -> void:
	if world != null and world.get("hero") != null:
		world.hero.global_position = CENTRE + Vector3(0.0, 0.0, 1.5) # the lights and their shadows follow the hero

func _unhandled_key_input(event: InputEvent) -> void:
	if not event.is_pressed() or event.is_echo():
		return
	if POSE_KEYS.has(event.keycode):
		_pose(POSE_KEYS[event.keycode])
	elif event.keycode == KEY_V:
		view_index = (view_index + 1) % _views().size()
		_look(_views().keys()[view_index])

static func _outfit_list() -> Dictionary:
	var list := {}
	for id: String in PlayerBody.PLANAR_OUTFITS:
		var look: Dictionary = PlayerBody.PLANAR_OUTFITS[id]
		list[id] = {"name": look["name"], "clothes": look["clothes"], "hair": look.get("hair", PlayerBody.PLANAR_HAIR), "rigid": look.get("rigid", []).map(func(plate: Dictionary) -> String: return plate["model"])}
	return list

func _place_row() -> void:
	var chosen := OS.get_environment("BODIES")
	var ids: Array = PlayerBody.PLANAR_OUTFITS.keys() if chosen == "" else Array(chosen.split(","))
	for id: String in ids:
		var body := _hero(id) if PlayerBody.PLANAR_OUTFITS.has(id) else _native(id)
		if body == null:
			push_warning("%s is missing: run ferramentas-arte/style-lineup/build.sh" % id)
			continue
		body.scale = Vector3.ONE * ForgedAnimator.PIXEL_SCALE
		body.rotation.y = YAW
		body.name = id
		bodies.append(body)
	for index in bodies.size():
		bodies[index].position = CENTRE + Vector3((index - (bodies.size() - 1) * 0.5) * SPACING, 0.0, 0.0)

func _hero(outfit: String) -> Node3D:
	var body := PlayerBody.new()
	world.add_child(body)
	body.setup(PlayerBody.model_slug("m", PlayerBody.PLANAR_VARIANT))
	body.planar_outfit = outfit
	var started := Time.get_ticks_msec()
	body.dress({"Hair": PlayerBody.PLANAR_HAIR})
	var dressed_in := Time.get_ticks_msec() - started
	body.set_weapon_visible(OS.get_environment("ARMED") != "")
	print("LINEUP %s: %d triangles drawn, dressed in %d ms" % [outfit, _visible_triangles(body), dressed_in])
	return body

func _native(id: String) -> Node3D:
	var file := ProjectSettings.globalize_path("res://").path_join(CHARACTERS).path_join(id + ".glb").simplify_path()
	if not FileAccess.file_exists(file):
		return null
	var body := NativeBody.new()
	world.add_child(body)
	body.setup(file, NATIVE[id])
	print("LINEUP %s: %d triangles, humanoid bones missing: %s" % [id, body.triangles(), NativeBody.missing_bones(body.skeleton, NATIVE[id])])
	return body

static func _visible_triangles(body: Node3D) -> int:
	var triangles := 0
	for mesh: MeshInstance3D in body.creature.rig.skeleton.find_children("*", "MeshInstance3D", true, false):
		if mesh.is_visible_in_tree() and not mesh.get_parent() is WeaponModel:
			triangles += mesh.mesh.get_faces().size() / 3
	return triangles

static func _player_of(body: Node3D) -> AnimationPlayer:
	return (body as NativeBody).source.player if body is NativeBody else (body as PlayerBody).creature.player

func _pose(id: String) -> void:
	for body in bodies:
		var player := _player_of(body)
		player.speed_scale = 1.0
		if body is PlayerBody: # its own ranges would cut the clip
			(body as PlayerBody).creature.set_process(false)
		player.play(POSES[id][0])

func _freeze(id: String, moment: float = -1.0) -> void:
	_pose(id)
	for body in bodies:
		var player := _player_of(body)
		player.speed_scale = 0.0
		player.seek(POSES[id][1] if moment < 0.0 else moment, true)

## Camera name -> [position, target].
func _views() -> Dictionary:
	var views := _row_views()
	for body in bodies:
		for id: String in BODY_VIEWS:
			views["%s_%s" % [body.name, id]] = _body_view(body, id)
	return views

func _row_views() -> Dictionary:
	var far := maxf(7.6, 1.85 * bodies.size())
	return {
		"row_front": [CENTRE + Vector3(0.0, 1.9, far), CENTRE + Vector3(0.0, 1.15, 0.0)],
		"row_back": [CENTRE + Vector3(0.0, 1.9, -far), CENTRE + Vector3(0.0, 1.15, 0.0)],
		"row_iso": [CENTRE + GAME_OFFSET, CENTRE + Vector3(0.0, 0.9, 0.0)],
	}

func _body_view(body: Node3D, id: String) -> Array:
	return [body.position + BODY_VIEWS[id][0], body.position + BODY_VIEWS[id][1]]

func _look(id: String) -> void:
	_aim(_views()[id])

func _aim(view: Array) -> void:
	camera.global_position = view[0]
	camera.look_at(view[1])
	camera.make_current()

func _save_all(folder: String) -> void:
	for pose: String in POSES:
		_freeze(pose)
		for view: String in _row_views():
			_look(view)
			await _save(folder.path_join("%s_%s.png" % [view, pose]))
	for body in bodies:
		_show_only(body)
		for pose: String in POSES:
			_freeze(pose)
			for view: String in PICTURED_VIEWS[pose]:
				_aim(_body_view(body, view))
				await _save(folder.path_join("%s_%s_%s.png" % [body.name, pose, view]))

## The others stop animating too, so a measured frame only pays for this body (none: the scene alone).
func _show_only(body: Node3D) -> void:
	for other in bodies:
		other.visible = other == body
		other.process_mode = Node.PROCESS_MODE_INHERIT if other == body else Node.PROCESS_MODE_DISABLED

## One flat-coloured picture per body, pose and side (SkinMap).
func _save_skin(folder: String) -> void:
	var skin_map := SkinMap.new(self)
	for body in bodies:
		if not body is PlayerBody:
			continue
		_show_only(body)
		skin_map.paint(body)
		for pose: String in SKIN_POSES:
			for moment: float in SKIN_POSES[pose]:
				_freeze(pose, moment)
				for side in SKIN_SIDES:
					var picture := await skin_map.photograph(body, Vector3.BACK.rotated(Vector3.UP, TAU * side / SKIN_SIDES))
					picture.save_png(folder.path_join("%s_%s%02d_%d.png" % [body.name, pose, roundi(moment * 100), side]))

func _save(file: String) -> void:
	await get_tree().create_timer(0.4).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(file)

func _measure() -> void:
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	Engine.max_fps = 0
	for body: Node3D in [null] + bodies:
		_show_only(body)
		for view: String in MEASURED_VIEWS:
			_aim(_body_view(body if body != null else bodies[0], view))
			await get_tree().create_timer(1.5).timeout
			var start := Time.get_ticks_usec()
			for frame in MEASURED_FRAMES:
				await get_tree().process_frame
			print("LINEUP FPS %s %s %.1f" % [body.name if body != null else &"empty", view, MEASURED_FRAMES * 1.0e6 / (Time.get_ticks_usec() - start)])
