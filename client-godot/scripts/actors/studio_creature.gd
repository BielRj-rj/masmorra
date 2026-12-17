class_name StudioCreature
extends Node3D

## A monster or NPC made in the Model Studio (assets/model_studio/models/<slug>/), loaded at runtime so a model
## saved there shows up the next time the scene opens, with no editor import step.
## - skeleton "standard" (auto-rigged on the UAL skeleton): its meshes are bound to a UAL rig that takes the model's
##   own bone rests, so every library clip plays on it (see RotationOnlyRetarget), and the actions
##   picked in the Studio (meta.json) drive it.
## - skeleton "own": the model keeps its own skeleton and clips.
## - skeleton "none": a static model.

const MODELS_FOLDER := "res://assets/model_studio/models"
const IDLE_ACTION := "idle"
const ONE_SHOT_ACTIONS := ["attack", "hit", "special", "death"]
const FINAL_ACTIONS := ["death"] # held on their last frame instead of returning to idle

var slug: String
var meta: Dictionary = {}
var report: Dictionary = {}
var rig: CharacterRig # standard skeleton only
var player: AnimationPlayer
var action_playing: String = ""
## Where one-shot actions return when they end: "idle", or a stance's own idle (e.g. the hero's "combat_idle").
var rest_action: String = IDLE_ACTION
var _range_end: float = 0.0
var _range_start: float = 0.0
var _range_loops: bool = false
var _last_position: float = 0.0
var _holding_last_frame: bool = false

## Every model saved by the Studio that has a processed model.glb, in name order.
static func available_slugs() -> Array[String]:
	var slugs: Array[String] = []
	for folder in DirAccess.get_directories_at(MODELS_FOLDER):
		if model_exists(folder):
			slugs.append(folder)
	slugs.sort()
	return slugs

static func _read_json(file: String) -> Dictionary:
	if not FileAccess.file_exists(file):
		return {}
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(file))
	return parsed if parsed is Dictionary else {}

func setup(model_slug: String) -> bool:
	return _build_from(model_slug, _load_glb(_model_file(model_slug)))

## Same as setup, with the slow part (reading the file and its textures) on a worker thread.
func setup_in_background(model_slug: String) -> bool:
	var loaded: Array[Node] = [null]
	var task := WorkerThreadPool.add_task(func() -> void: loaded[0] = _load_glb(_model_file(model_slug)))
	while not WorkerThreadPool.is_task_completed(task):
		await Engine.get_main_loop().process_frame
	WorkerThreadPool.wait_for_task_completion(task)
	if not is_inside_tree(): # the scene closed meanwhile
		if loaded[0] != null:
			loaded[0].free()
		return false
	return _build_from(model_slug, loaded[0])

static func _model_file(model_slug: String) -> String:
	return MODELS_FOLDER.path_join(model_slug).path_join("model.glb")

func _build_from(model_slug: String, scene: Node) -> bool:
	slug = model_slug
	var folder := MODELS_FOLDER.path_join(slug)
	meta = _read_json(folder.path_join("meta.json"))
	report = _read_json(folder.path_join("report.json"))
	if scene == null:
		return false
	if report.get("skeleton", "none") == "standard":
		_bind_to_standard_rig(scene)
	else:
		add_child(scene)
		var players := scene.find_children("*", "AnimationPlayer", true, false)
		player = players[0] if not players.is_empty() else null
	play(IDLE_ACTION)
	return true

func display_name() -> String:
	return str(meta.get("name", slug))

## For looping states driven every frame (idle / walk): starts the action only when it changes and never cuts a
## one-shot (attack, hit) that is still playing. Falls back to idle when the model has no such action.
func keep_playing(action: String) -> void:
	if not has_action(action):
		action = IDLE_ACTION
	if action == action_playing or is_one_shot(action_playing):
		return
	play(action)

## An action that plays once and then returns to rest_action: the known one-shots, plus any action the Studio saved
## with loop off (draw, sheathe, combo strikes).
func is_one_shot(action: String) -> bool:
	if ONE_SHOT_ACTIONS.has(action):
		return true
	var config := action_config(action)
	return not config.is_empty() and not bool(config.get("loop", true))

func action_config(action: String) -> Dictionary:
	return meta.get("actions", {}).get(action, {})

## Multiplies the playback speed of the action now playing (e.g. a walk sped up to match how fast the body moves).
## play() resets it to the action's own speed.
func set_rate_scale(multiplier: float) -> void:
	if player != null and action_playing != "":
		player.speed_scale = float(action_config(action_playing).get("speed", 1.0)) * multiplier

## Seconds into the clip of the action now playing (the clip's own time, as meta.json "from"/"to" count it).
func clip_position() -> float:
	return player.current_animation_position if player != null and player.is_playing() else _last_position

static func model_exists(model_slug: String) -> bool:
	var file := _model_file(model_slug)
	return FileAccess.file_exists(file) or ResourceLoader.exists(file)

## Height of the model in the world, at the given node scale (meta.json "height" is in meters).
func world_height(node_scale: float) -> float:
	return float(meta.get("height", 1.0)) * node_scale

func has_action(action: String) -> bool:
	return meta.get("actions", {}).has(action)

## Seconds one pass of an action lasts on screen (its range divided by its speed); 0 when the model lacks it.
func action_seconds(action: String) -> float:
	var config: Dictionary = meta.get("actions", {}).get(action, {})
	if config.is_empty():
		return 0.0
	var speed := maxf(0.01, float(config.get("speed", 1.0)))
	return (float(config.get("to", 0.0)) - float(config.get("from", 0.0))) / speed

## True once a final action (death) reached its last frame and is being held there.
func is_holding_last_frame() -> bool:
	return _holding_last_frame

## Plays an action picked in the Studio ({clip, from, to, speed, loop}); without one, idle falls back to the
## first looping clip so the model never stands frozen in its bind pose.
func play(action: String) -> void:
	if player == null:
		return
	var config: Dictionary = meta.get("actions", {}).get(action, {})
	if config.is_empty():
		if action != IDLE_ACTION:
			return
		config = _fallback_idle()
		if config.is_empty():
			return
	var clip := _resolve_clip(str(config["clip"]))
	if clip == "":
		push_warning("%s: clip %s not found" % [slug, config["clip"]])
		action_playing = ""
		return
	action_playing = action
	_holding_last_frame = false
	_range_start = float(config.get("from", 0.0))
	_range_end = float(config.get("to", player.get_animation(clip).length))
	_range_loops = bool(config.get("loop", true))
	player.speed_scale = float(config.get("speed", 1.0))
	player.play(clip, 0.1)
	player.seek(_range_start, true)
	_last_position = _range_start

func _process(_delta: float) -> void:
	if player == null or action_playing == "" or _holding_last_frame:
		return
	# The library clips are shared resources (the hero uses them too), so their loop mode is left alone: the end
	# of the range is reached when the position passes it, wraps around (looping clip) or the clip stops.
	var position := player.current_animation_position if player.is_playing() else _range_end
	var wrapped := position < _last_position
	_last_position = position
	if position < _range_end and not wrapped:
		return
	if _range_loops:
		if not player.is_playing(): # the clip itself ended just before the range did
			player.play(player.assigned_animation)
		player.seek(_range_start, true)
	elif FINAL_ACTIONS.has(action_playing):
		player.seek(_range_end, true)
		player.pause()
		_holding_last_frame = true
	elif action_playing != rest_action:
		play(rest_action if has_action(rest_action) else IDLE_ACTION) # one-shot actions (attack, hit) return to rest
	else:
		player.pause()
		action_playing = ""

## Godot's glTF importer drops a "_Loop" suffix from clip names (and loops them), while the Studio shows the
## names as written in the file.
func _resolve_clip(clip: String) -> String:
	for candidate in [clip, clip.trim_suffix("_Loop"), clip.trim_suffix("_loop"), clip.trim_suffix("-loop")]:
		if player.has_animation(candidate):
			return candidate
	return ""

func _fallback_idle() -> Dictionary:
	for clip in ["Idle_Loop", "Idle"]:
		if player.has_animation(clip):
			return {"clip": clip, "loop": true}
	var clips := player.get_animation_list()
	return {"clip": clips[0], "loop": true} if not clips.is_empty() else {}

## The auto-rig scales the UAL skeleton to the model's height; the exported file keeps the bones at UAL size
## under a scaled armature node. The rig takes that same scale, so the skin lands at the model's real height.
func _bind_to_standard_rig(scene: Node) -> void:
	var model_skeleton: Skeleton3D = scene.find_children("*", "Skeleton3D", true, false)[0]
	var skeleton_scale := 1.0
	var node: Node = model_skeleton
	while node != null:
		if node is Node3D:
			skeleton_scale *= (node as Node3D).scale.y
		node = node.get_parent()
	rig = CharacterRig.new()
	add_child(rig)
	rig.build({"parts": []}, true)
	var library_rests := RotationOnlyRetarget.read_rests(rig.skeleton)
	_copy_rest_pose(model_skeleton, rig.skeleton) # the auto-rig may refit bones to the body (big heads)
	rig.attach_meshes_from(scene, "model_studio:" + slug)
	scene.free()
	rig.scale = Vector3.ONE * skeleton_scale
	var retarget := RotationOnlyRetarget.new()
	rig.skeleton.add_child(retarget)
	retarget.setup(library_rests)
	player = rig.player

static func _copy_rest_pose(source: Skeleton3D, target: Skeleton3D) -> void:
	for bone in source.get_bone_count():
		var index := target.find_bone(source.get_bone_name(bone))
		if index >= 0:
			target.set_bone_rest(index, source.get_bone_rest(bone))
	target.reset_bone_poses()

## Reads the file the Studio just saved, even before Godot imports it. An exported game has only the imported version.
static func _load_glb(file: String) -> Node:
	if not FileAccess.file_exists(file):
		var imported := ResourceLoader.load(file) as PackedScene
		return imported.instantiate() if imported != null else null
	var document := GLTFDocument.new()
	var gltf_state := GLTFState.new()
	var error := document.append_from_file(ProjectSettings.globalize_path(file), gltf_state)
	if error != OK:
		push_warning("could not read %s (%s)" % [file, error_string(error)])
		return null
	return document.generate_scene(gltf_state)
