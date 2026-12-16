class_name LiveHeroModel
extends Node3D

## The Sprite Forge character as a real 3D model in the game: same recipe, same timings as the sprites,
## but it turns freely, its cape is simulated live and its sword trail is built every frame.

const BLEND_SECONDS := 0.12
const TURN_SHARPNESS := 18.0
const CAPE_SUBSTEPS := 1
const CAPE_ITERATIONS := 5
const CAPE_DRAG := 0.55 # how much the hero's own motion blows the cape back
const TRAIL_SAMPLES := 7
const TRAIL_SUBDIVISIONS := 5 # curve points between two frames, so fast swings stay round
const TRAIL_SPEED_RANGE := Vector2(5.0, 13.0) # blade tip m/s where the trail appears / is full

var rig: CharacterRig
var cape: CapeSimulation
var sword: Sword
var state: HeroActionState
var recipe: Dictionary
var target_yaw: float = 0.0
var segment_index: int = -1
var blade_history: Array = [] # [segment, tip speed], oldest first
var worn_meshes: Dictionary = {} # armor piece -> its meshes on the skeleton (pieces-built hero only)
var piece_tints: Dictionary = {} # armor piece -> Color multiplied over its texture (white = untouched)
var current: String:
	get: return state.current

func setup(recipe_name: String, manifest_folder: String) -> void:
	setup_with_recipe(JSON.parse_string(FileAccess.get_file_as_string("res://assets/forge3d/recipes/%s.json" % recipe_name)), manifest_folder)

## Same as setup, for a recipe built in code (e.g. the Style Lab restyling the hero).
func setup_with_recipe(hero_recipe: Dictionary, manifest_folder: String) -> void:
	rig = CharacterRig.new()
	add_child(rig)
	rig.build(hero_recipe)
	_finish_setup(hero_recipe, manifest_folder)

## The hero assembled from exported files: the animated base body plus the armor pieces worn, each its own .glb
## (see HeroWardrobe). Same moves, cape and sword as the other 3D hero, with the files' own materials.
func setup_from_pieces(recipe_name: String, manifest_folder: String, worn: Array, tints := {}) -> void:
	var hero_recipe: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://assets/forge3d/recipes/%s.json" % recipe_name))
	rig = CharacterRig.new()
	add_child(rig)
	rig.build_from_files(HeroWardrobe.base_file(), hero_recipe)
	for piece: String in tints:
		piece_tints[piece] = Color.html(str(tints[piece]))
	for piece: String in worn:
		wear(piece, true)
	_finish_setup(hero_recipe, manifest_folder)

func is_wearing(piece: String) -> bool:
	return worn_meshes.has(piece)

## Puts an armor piece on (binding its file to the skeleton) or takes it off.
func wear(piece: String, on: bool) -> void:
	if on == is_wearing(piece):
		return
	if on:
		var meshes := rig.attach_piece(HeroWardrobe.piece_file(piece))
		for mesh in meshes:
			mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		worn_meshes[piece] = meshes
		_apply_tint(piece)
	else:
		for mesh: MeshInstance3D in worn_meshes[piece]:
			mesh.queue_free()
		worn_meshes.erase(piece)
	_update_hidden_meshes()

## Colors a piece (the Model Studio's outfit tints); white puts back the file's own colors.
func tint(piece: String, color: Color) -> void:
	if color.is_equal_approx(Color.WHITE):
		piece_tints.erase(piece)
	else:
		piece_tints[piece] = color
	_apply_tint(piece)

func tint_of(piece: String) -> Color:
	return piece_tints.get(piece, Color.WHITE)

func _apply_tint(piece: String) -> void:
	if not worn_meshes.has(piece):
		return
	var color := tint_of(piece)
	for mesh: MeshInstance3D in worn_meshes[piece]:
		for surface in mesh.mesh.get_surface_count():
			if color.is_equal_approx(Color.WHITE):
				mesh.set_surface_override_material(surface, null)
				continue
			var material := mesh.mesh.surface_get_material(surface)
			if material is BaseMaterial3D:
				var tinted: BaseMaterial3D = material.duplicate()
				tinted.albedo_color = material.albedo_color * color
				mesh.set_surface_override_material(surface, tinted)

## A piece can cover part of the body (the hood hides the hair under it).
func _update_hidden_meshes() -> void:
	var hidden := {}
	for piece: String in worn_meshes:
		for mesh_name: String in HeroWardrobe.hidden_by(piece):
			hidden[mesh_name] = true
	for mesh: Node in rig.skeleton.get_children():
		if mesh is MeshInstance3D and not mesh.has_meta("piece_file"):
			mesh.visible = not hidden.has(str(mesh.name))

func _finish_setup(hero_recipe: Dictionary, manifest_folder: String) -> void:
	recipe = hero_recipe
	state = HeroActionState.new(HeroActionState.load_manifest(manifest_folder)["animations"])
	scale = Vector3.ONE * ForgedAnimator.PIXEL_SCALE
	rig.player.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	for action: String in recipe["animations"]:
		var config: Dictionary = recipe["animations"][action]
		if bool(config.get("loop", false)):
			rig.player.get_animation(config["segments"][0][0]).loop_mode = Animation.LOOP_LINEAR
	cape = CapeSimulation.new()
	rig.add_child(cape)
	cape.setup(rig, recipe["cape"])
	cape.iterations = CAPE_ITERATIONS
	sword = Sword.new()
	rig.add_child(sword)
	sword.setup(rig, recipe["sword"])
	rig.add_child(sword.trail)
	for node in find_children("*", "GeometryInstance3D", true, false):
		node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	sword.trail.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_begin_action()

func face(direction: Vector3) -> void:
	target_yaw = atan2(direction.x, direction.z)

func is_attacking() -> bool:
	return state.is_attacking()

func attack() -> Dictionary:
	var timing := state.attack()
	rotation.y = target_yaw # strikes snap to the aim
	_begin_action()
	return timing

func advance(delta: float, moving: bool, velocity := Vector3.ZERO) -> void:
	if state.advance(delta, moving):
		_begin_action()
	_follow_segments()
	if not is_attacking():
		rotation.y = lerp_angle(rotation.y, target_yaw, 1.0 - exp(-TURN_SHARPNESS * delta))
	rig.player.advance(delta)
	rig.apply_bone_scales()
	sword.follow_hand()
	var wind := (global_transform.basis.inverse() * -velocity) * CAPE_DRAG
	for step in CAPE_SUBSTEPS:
		cape.step(delta / CAPE_SUBSTEPS, wind)
	cape.build_mesh(cape.positions)
	_update_trail(delta)

func _begin_action() -> void:
	segment_index = -1
	_follow_segments()

## Each action is made of clip segments played at their own speeds (see ClipTimeline).
func _follow_segments() -> void:
	var config: Dictionary = recipe["animations"][state.current]
	var segments: Array = config["segments"]
	var frame_count := 0
	for segment: Array in segments:
		frame_count += int(segment[3])
	var frame_seconds := float(config["seconds"]) / frame_count
	var elapsed_frames := state.elapsed / frame_seconds
	var index := 0
	if not bool(config.get("loop", false)):
		var passed := 0.0
		while index < segments.size() - 1 and elapsed_frames >= passed + float(segments[index][3]):
			passed += float(segments[index][3])
			index += 1
	if index == segment_index:
		return
	var segment: Array = segments[index]
	rig.player.speed_scale = (float(segment[2]) - float(segment[1])) / (float(segment[3]) * frame_seconds)
	if segment_index == -1 or rig.player.current_animation != segment[0]:
		rig.player.play(segment[0], BLEND_SECONDS if segment_index == -1 else 0.05)
		rig.player.seek(float(segment[1]), false)
	segment_index = index

func _update_trail(delta: float) -> void:
	var blade := sword.blade_segment()
	var speed := 0.0
	if not blade_history.is_empty():
		speed = blade[1].distance_to(blade_history[-1][0][1]) / maxf(delta, 0.0001) / ForgedAnimator.PIXEL_SCALE
	var striking := is_attacking() and state.elapsed <= float(state.animations[state.current]["strikeEndSeconds"])
	blade_history.append([blade, smoothstep(TRAIL_SPEED_RANGE.x, TRAIL_SPEED_RANGE.y, speed) if striking else 0.0])
	if blade_history.size() > TRAIL_SAMPLES:
		blade_history.pop_front()
	var segments := []
	var strength := PackedFloat32Array()
	var last := blade_history.size() - 1
	for i in last:
		var before: Array = blade_history[maxi(i - 1, 0)][0]
		var from: Array = blade_history[i][0]
		var to: Array = blade_history[i + 1][0]
		var after: Array = blade_history[mini(i + 2, last)][0]
		for step in TRAIL_SUBDIVISIONS:
			var t := float(step) / TRAIL_SUBDIVISIONS
			segments.append([from[0].cubic_interpolate(to[0], before[0], after[0], t),
				from[1].cubic_interpolate(to[1], before[1], after[1], t)])
			strength.append(lerpf(blade_history[i][1], blade_history[i + 1][1], t))
	if last >= 0:
		segments.append(blade_history[last][0])
		strength.append(blade_history[last][1])
	sword.build_trail(segments, strength)
