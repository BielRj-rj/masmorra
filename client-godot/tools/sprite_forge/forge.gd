extends Node

## Masmorra Sprite Forge: poses a 3D character and photographs it in 8 directions into game-ready sheets.
## Run: godot --path client-godot res://tools/sprite_forge/forge.tscn -- --recipe=valdoria_warrior [--only=run,idle] [--out=<dir>]

const DIRECTIONS := 8 # row 0 faces the camera; rows turn 45 degrees towards the screen's right
const SUBSTEPS := 10 # simulation steps between two sprite frames
const WARMUP_CYCLES := 4 # loops run before capturing, so the cape motion also loops
const TRAIL_FRAMES := 2.2
const CLOTH_TIME_SCALE := 1.7 # attacks play faster than life; cloth keeps a readable weight
const TRAIL_SPEED_RANGE := Vector2(5.0, 13.0) # blade tip m/s where the trail appears / is full

var recipe: Dictionary
var supersampling: int = 2
var preview_row: int = -1 # >= 0: render only this direction, cropped, as a web preview
var rig: CharacterRig
var cape: CapeSimulation
var sword: Sword
var stage: SubViewport
var resolved: SubViewport
var resolve_rect: ColorRect
var camera: Camera3D

func _ready() -> void:
	var options := _read_options()
	var recipe_path := str(options["recipe"])
	if not recipe_path.ends_with(".json"):
		recipe_path = "res://assets/forge3d/recipes/%s.json" % recipe_path
	recipe = JSON.parse_string(FileAccess.get_file_as_string(recipe_path))
	supersampling = int(recipe.get("supersampling", supersampling))
	preview_row = int(options.get("preview-row", preview_row))
	_build_stage()
	var output: String = options.get("out", ProjectSettings.globalize_path("res://tools/sprite_forge/output/" + recipe_path.get_file().get_basename()))
	DirAccess.make_dir_recursive_absolute(output)
	var manifest := {"directions": DIRECTIONS, "pixelsPerMeter": recipe["pixels_per_meter"], "pixelated": bool(recipe.get("hard_alpha", false)), "animations": {}}
	if preview_row >= 0:
		manifest["previewRow"] = preview_row
	var only: PackedStringArray = str(options.get("only", "")).split(",", false)
	for action: String in recipe["animations"]:
		if only.is_empty() or only.has(action):
			manifest["animations"][action] = await _capture_action(action, output)
	var file := FileAccess.open(output.path_join("manifest.json"), FileAccess.WRITE)
	file.store_string(JSON.stringify(manifest, "\t"))
	file.close()
	print("FORGE: done in ", Time.get_ticks_msec() / 1000.0, "s -> ", output)
	get_tree().quit()

func _read_options() -> Dictionary:
	var options := {"recipe": "valdoria_warrior"}
	for argument in OS.get_cmdline_user_args():
		var pair := argument.trim_prefix("--").split("=", true, 1)
		if pair.size() == 2:
			options[pair[0]] = pair[1]
	return options

func _build_stage() -> void:
	stage = SubViewport.new()
	stage.own_world_3d = true
	stage.transparent_bg = true
	stage.use_hdr_2d = true
	stage.msaa_3d = Viewport.MSAA_4X
	stage.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	stage.positional_shadow_atlas_size = 0
	add_child(stage)

	camera = Camera3D.new()
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.far = 20.0
	stage.add_child(camera)

	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48, -38, 0)
	sun.light_color = Color(1.0, 0.96, 0.88)
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 12.0
	sun.shadow_bias = 0.04
	stage.add_child(sun)

	rig = CharacterRig.new()
	stage.add_child(rig)
	rig.build(recipe)
	cape = CapeSimulation.new()
	rig.add_child(cape)
	cape.setup(rig, recipe["cape"])
	sword = Sword.new()
	rig.add_child(sword)
	sword.setup(rig, recipe["sword"])
	rig.add_child(sword.trail)

	resolved = SubViewport.new()
	resolved.transparent_bg = true
	resolved.disable_3d = true
	resolved.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(resolved)
	resolve_rect = ColorRect.new()
	var material := ShaderMaterial.new()
	material.shader = preload("res://shaders/forge/resolve.gdshader")
	material.set_shader_parameter("source", stage.get_texture())
	material.set_shader_parameter("factor", supersampling)
	material.set_shader_parameter("hard_alpha", bool(recipe.get("hard_alpha", false)))
	material.set_shader_parameter("color_levels", int(recipe.get("color_levels", 0)))
	resolve_rect.material = material
	resolved.add_child(resolve_rect)

func _frame_camera(cell: int, span: float, center_height: float) -> void:
	stage.size = Vector2i.ONE * cell * supersampling
	resolved.size = Vector2i.ONE * cell
	resolve_rect.size = Vector2.ONE * cell
	camera.size = span
	camera.rotation_degrees.x = -float(recipe["camera_pitch"])
	camera.position = Vector3(0, center_height, 0) + camera.basis.z * 8.0

func _capture_action(action: String, output: String) -> Dictionary:
	var config: Dictionary = recipe["animations"][action]
	var timeline := ClipTimeline.new(config)
	for segment: Array in timeline.segments:
		if not rig.has_clip(segment[0]):
			push_error("Unknown clip '%s' (Godot drops the _Loop suffix on import)" % segment[0])
			get_tree().quit(1)
	var density := float(recipe["pixels_per_meter"])
	var span := float(config["span"])
	var cell := int(round(span * density))
	var center_height := float(config.get("center_height", 0.95))
	_frame_camera(cell, span, center_height)
	var motion := _simulate(timeline, config)
	var rows: Array = range(DIRECTIONS) if preview_row < 0 else [preview_row]
	var sheet := Image.create_empty(cell * timeline.frame_count, cell * rows.size(), false, Image.FORMAT_RGBA8)
	var clipped := 0
	for frame in timeline.frame_count:
		_pose(timeline, frame)
		sword.follow_hand()
		cape.build_mesh(motion["capes"][frame])
		_build_trail(motion, frame)
		for row in rows.size():
			rig.rotation.y = int(rows[row]) * TAU / DIRECTIONS
			await RenderingServer.frame_post_draw
			await RenderingServer.frame_post_draw
			var image := resolved.get_texture().get_image()
			image.convert(Image.FORMAT_RGBA8)
			clipped += int(_touches_border(image))
			sheet.blit_rect(image, Rect2i(0, 0, cell, cell), Vector2i(frame, row) * cell)
	print("FORGE: %s %d frames x %d rows, cell %dpx, %d clipped" % [action, timeline.frame_count, rows.size(), cell, clipped])
	var entry := {
		"sheet": action + ".png", "frames": timeline.frame_count, "cell": cell, "loop": timeline.loops,
		"seconds": config["seconds"], "clippedFrames": clipped,
		"feetBelowCenter": snappedf(center_height * cos(deg_to_rad(float(recipe["camera_pitch"]))) * density, 0.1),
	}
	if config.has("impact"):
		var frame_seconds := float(config["seconds"]) / timeline.frame_count
		entry["impactSeconds"] = snappedf(float(config["impact"]) * frame_seconds, 0.001)
		entry["strikeEndSeconds"] = snappedf(float(config["trail"][1]) * frame_seconds, 0.001)
	if preview_row >= 0:
		return _save_preview(sheet, action, cell, entry, output)
	sheet.save_png(output.path_join(action + ".png"))
	return entry

## Crops one direction to the area any frame uses and saves it as a WebP strip, with the feet position.
func _save_preview(strip: Image, action: String, cell: int, entry: Dictionary, output: String) -> Dictionary:
	var frames := int(entry["frames"])
	var bounds := Rect2i()
	for frame in frames:
		var used := strip.get_region(Rect2i(frame * cell, 0, cell, cell)).get_used_rect()
		if used.has_area():
			bounds = used if not bounds.has_area() else bounds.merge(used)
	bounds = bounds.grow(2).intersection(Rect2i(0, 0, cell, cell))
	var cropped := Image.create_empty(bounds.size.x * frames, bounds.size.y, false, Image.FORMAT_RGBA8)
	for frame in frames:
		cropped.blit_rect(strip, Rect2i(Vector2i(frame * cell, 0) + bounds.position, bounds.size), Vector2i(frame * bounds.size.x, 0))
	var pixelated := bool(recipe.get("hard_alpha", false))
	entry["sheet"] = action + ".webp"
	cropped.save_webp(output.path_join(entry["sheet"]), not pixelated, 0.88)
	entry["frameWidth"] = bounds.size.x
	entry["frameHeight"] = bounds.size.y
	entry["originX"] = cell / 2.0 - bounds.position.x
	entry["originY"] = cell / 2.0 + float(entry["feetBelowCenter"]) - bounds.position.y
	return entry

func _pose(timeline: ClipTimeline, frame: float) -> void:
	var moment := timeline.sample(frame)
	rig.pose(moment["clip"], moment["time"])

## Runs the action once (after warm-up) recording the cape at each frame and the blade at each substep.
func _simulate(timeline: ClipTimeline, config: Dictionary) -> Dictionary:
	var frame_seconds := float(config["seconds"]) / timeline.frame_count
	var delta := frame_seconds / SUBSTEPS
	var wind_values: Array = config.get("wind", [0, 0, 0])
	var wind := Vector3(wind_values[0], wind_values[1], wind_values[2])
	var warmup := WARMUP_CYCLES * timeline.frame_count if timeline.loops else 24
	var capes := []
	var blades := []
	for step in range(-warmup * SUBSTEPS, timeline.frame_count * SUBSTEPS):
		var frame := float(step) / SUBSTEPS
		_pose(timeline, frame)
		cape.step(delta * CLOTH_TIME_SCALE, wind * (1.0 + 0.18 * sin(frame * TAU * 2.0 / timeline.frame_count)))
		if step >= 0:
			blades.append(sword.blade_segment())
			if step % SUBSTEPS == 0:
				capes.append(cape.positions.duplicate())
	return {"capes": capes, "blades": blades, "delta": delta, "trail": config.get("trail", [])}

func _build_trail(motion: Dictionary, frame: int) -> void:
	var segments := []
	var strength := PackedFloat32Array()
	var window: Array = motion["trail"] # [first frame, last frame] of the actual strike
	if window.size() == 2:
		var newest := frame * SUBSTEPS
		for i in range(maxi(1, newest - int(TRAIL_FRAMES * SUBSTEPS)), newest + 1):
			var speed: float = motion["blades"][i][1].distance_to(motion["blades"][i - 1][1]) / float(motion["delta"])
			segments.append(motion["blades"][i])
			var in_strike := i >= int(window[0]) * SUBSTEPS and i <= int(window[1]) * SUBSTEPS
			strength.append(smoothstep(TRAIL_SPEED_RANGE.x, TRAIL_SPEED_RANGE.y, speed) if in_strike else 0.0)
	sword.build_trail(segments, strength)

func _touches_border(image: Image) -> bool:
	var last := image.get_width() - 1
	for i in range(0, last, 2):
		for point: Vector2i in [Vector2i(i, 0), Vector2i(i, last), Vector2i(0, i), Vector2i(last, i)]:
			if image.get_pixelv(point).a > 0.1:
				return true
	return false
