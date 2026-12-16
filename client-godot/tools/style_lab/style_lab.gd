extends Node

## Style Lab: the same short game moment (the hero runs in, strikes a three-hit combo and settles) rendered in one
## art style and one world, so 3D styles can be compared side by side. Record it with Godot's movie writer:
##   godot --path client-godot --write-movie <dir>/frame.png --fixed-fps 30 --resolution 1280x720 \
##     res://tools/style_lab/style_lab.tscn -- --style=cel --theme=city_day [--shot=lineup]
## The scene quits by itself when the clip is over. ferramentas-arte/style-lab/build_guide.py renders every pair.

const ToonShader := preload("res://shaders/forge/toon.gdshader")
const PostShader := preload("res://tools/style_lab/style_post.gdshader")
const HERO_RECIPE := "res://assets/forge3d/recipes/valdoria_warrior.json"
const HERO_MANIFEST := "res://assets/forge/valdoria_warrior"
const PEOPLE := "res://assets/style_lab/people/%s.glb"
const CITY := "res://assets/style_lab/city/%s.gltf"
const VILLAGE := "res://assets/style_lab/village/%s.gltf"
const FRAME_SIZE := Vector2i(1280, 720)
const ACTION_SECONDS := 4.0
const LINEUP_SECONDS := 1.0
const PREROLL_SECONDS := 0.6
const RUN_SPEED := 3.6
const BAKED_TEXTURE_SIZE := 512

## How each style draws: "pbr" keeps physically based materials; otherwise every surface becomes the Forge toon
## material with these settings. "post" picks the screen pass in style_post.gdshader.
const STYLES := {
	"realistic": {"pbr": true},
	"cel": {"toon": {}, "outline": 0.012, "scenery_outline": 0.02},
	"anime": {"toon": {"brightness": 1.25, "saturation": 1.25, "texture_blur": 2.5, "shade_color": "#c8a0cc", "rim_color": "#ffffff",
			"rim_strength": 1.0, "outline_color": "#4a2838"}, "outline": 0.008, "scenery_outline": 0.012, "bone_scales": {"Head": 1.12}},
	"cartoon": {"toon": {"saturation": 1.4, "brightness": 1.08, "shade_color": "#5e4c96", "rim_strength": 0.0, "outline_color": "#000000"},
			"outline": 0.024, "scenery_outline": 0.04, "bone_scales": {"Head": 1.4, "hand_l": 1.35, "hand_r": 1.35}},
	"flat": {"toon": {"flat_shading": 1.0, "texture_blur": 5.0, "saturation": 1.3, "shade_color": "#8a7ab0", "rim_strength": 0.0}, "outline": 0.0},
	"pixel": {"toon": {"saturation": 1.15, "texture_blur": 2.5}, "outline": 0.04, "scenery_outline": 0.05, "pixel_divisor": 4, "post": 3, "color_levels": 10.0},
	"painted": {"toon": {"shade_softness": 0.2, "rim_strength": 0.6, "shade_color": "#8f7f9c"}, "outline": 0.0, "post": 1, "paint_radius": 6.0},
	"noir": {"toon": {"texture_blur": 3.0, "shade_color": "#2c2c34", "rim_color": "#ffffff", "rim_strength": 0.5, "outline_color": "#000000"},
			"outline": 0.016, "scenery_outline": 0.03, "post": 2},
	# Mid-2000s 3D MMO look: chibi bodies, hand-painted color under soft light, no outlines, round blob
	# shadows instead of real ones and a higher, near-isometric camera.
	"classic_mmo": {"toon": {"shade_softness": 0.32, "saturation": 1.4, "brightness": 1.15, "shade_color": "#a596c4", "rim_strength": 0.0},
			"outline": 0.0, "bone_scales": {"Head": 1.85, "hand_l": 1.3, "hand_r": 1.3}, "blob_shadows": true, "camera_pitch": 50.0},
}
## The modern rigs name the hands differently from the Forge skeleton.
const MODERN_BONES := {"Head": "Head", "hand_l": "Wrist.L", "hand_r": "Wrist.R"}

var style_name := "cel"
var theme_name := "village"
var shot := "action"
var style: Dictionary
var stage: SubViewport
var world: Node3D
var camera: Camera3D
var material_factory: CharacterRig
var baked_textures := {}
var actors: Array = [] # every animated character, ticked each frame
var protagonist # HeroActor or PersonActor
var target # PersonActor, or the training dummy Node3D
var path_from: Vector3
var path_to: Vector3
var camera_center: Vector3
var camera_offset: Vector3
var walkers: Array = [] # [PersonActor, from, to, speed]
var elapsed := 0.0
var strikes_left := 3
var last_strike_at := -10.0
var hits := PackedFloat32Array()

func _ready() -> void:
	for argument in OS.get_cmdline_user_args():
		var pair := argument.trim_prefix("--").split("=", true, 1)
		if pair.size() == 2:
			set(pair[0] + ("_name" if pair[0] in ["style", "theme"] else ""), pair[1])
	style = STYLES[style_name]
	_build_stage()
	material_factory = CharacterRig.new()
	material_factory.style = _toon_look()
	if shot == "lineup":
		_build_lineup()
	else:
		match theme_name:
			"village": _build_village()
			"city_day": _build_city(false)
			"city_night": _build_city(true)
	if style.get("blob_shadows", false):
		_add_blob_shadows()
	_apply_style(world)
	for i in int(PREROLL_SECONDS * 30.0):
		_simulate(1.0 / 30.0, true)
	_place_camera(1.0)

func _process(delta: float) -> void:
	elapsed += delta
	_simulate(delta, false)
	_place_camera(1.0 - exp(-4.0 * delta))
	if elapsed >= (LINEUP_SECONDS if shot == "lineup" else ACTION_SECONDS):
		get_tree().quit()

# --- Stage -----------------------------------------------------------------------------------------------------

func _build_stage() -> void:
	stage = SubViewport.new()
	stage.own_world_3d = true
	stage.size = FRAME_SIZE / int(style.get("pixel_divisor", 1))
	stage.msaa_3d = Viewport.MSAA_DISABLED if style.has("pixel_divisor") else Viewport.MSAA_4X
	stage.screen_space_aa = Viewport.SCREEN_SPACE_AA_DISABLED if style.has("pixel_divisor") else Viewport.SCREEN_SPACE_AA_FXAA
	stage.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(stage)
	world = Node3D.new()
	stage.add_child(world)
	camera = Camera3D.new()
	camera.fov = 32.0
	stage.add_child(camera)
	var screen := TextureRect.new()
	screen.set_anchors_preset(Control.PRESET_FULL_RECT)
	screen.texture = stage.get_texture()
	screen.stretch_mode = TextureRect.STRETCH_SCALE
	screen.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST if style.has("pixel_divisor") else CanvasItem.TEXTURE_FILTER_LINEAR
	var post := ShaderMaterial.new()
	post.shader = PostShader
	post.set_shader_parameter("mode", int(style.get("post", 0)))
	post.set_shader_parameter("color_levels", float(style.get("color_levels", 10.0)))
	post.set_shader_parameter("paint_radius", float(style.get("paint_radius", 4.0)))
	screen.material = post
	add_child(screen)

func _environment(sky_top: Color, horizon: Color, ambient: float, fog: Color, fog_density: float) -> Environment:
	var environment := Environment.new()
	var sky := Sky.new()
	var sky_material := ProceduralSkyMaterial.new()
	sky_material.sky_top_color = sky_top
	sky_material.sky_horizon_color = horizon
	sky_material.ground_horizon_color = horizon
	sky_material.ground_bottom_color = horizon.darkened(0.5)
	sky.sky_material = sky_material
	environment.background_mode = Environment.BG_SKY
	environment.sky = sky
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	environment.ambient_light_energy = ambient
	environment.tonemap_mode = Environment.TONE_MAPPER_AGX
	environment.ssao_enabled = true
	environment.glow_enabled = not style.has("pixel_divisor") # bloom gradients would band into rings in a short palette
	environment.glow_hdr_threshold = 1.0
	environment.glow_intensity = 0.6
	environment.fog_enabled = fog_density > 0.0
	environment.fog_light_color = fog
	environment.fog_density = fog_density
	environment.fog_sky_affect = 0.3
	var holder := WorldEnvironment.new()
	holder.environment = environment
	world.add_child(holder)
	return environment

func _sun(rotation_degrees: Vector3, color: Color, energy: float) -> DirectionalLight3D:
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = rotation_degrees
	sun.light_color = color
	sun.light_energy = energy
	sun.shadow_enabled = not style.get("blob_shadows", false)
	sun.directional_shadow_max_distance = 60.0
	world.add_child(sun)
	return sun

func _lamp(position: Vector3, color: Color, energy: float, reach: float) -> void:
	var lamp := OmniLight3D.new()
	lamp.position = position
	lamp.light_color = color
	lamp.light_energy = energy
	lamp.omni_range = reach
	lamp.shadow_enabled = not style.get("blob_shadows", false)
	world.add_child(lamp)

func _piece(path: String, position: Vector3, yaw := 0.0, size := Vector3.ONE, parent: Node3D = null) -> Node3D:
	var piece: Node3D = load(path).instantiate()
	piece.position = position
	piece.rotation.y = yaw
	piece.scale = size
	(parent if parent else world).add_child(piece)
	return piece

func _box(size: Vector3, position: Vector3, color: Color, emission := 0.0) -> MeshInstance3D:
	var box := MeshInstance3D.new()
	box.mesh = BoxMesh.new()
	(box.mesh as BoxMesh).size = size
	box.position = position
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.roughness = 0.8
	if emission > 0.0:
		material.emission_enabled = true
		material.emission = color
		material.emission_energy_multiplier = emission
	box.material_override = material
	world.add_child(box)
	return box

# --- Worlds ----------------------------------------------------------------------------------------------------

func _build_village() -> void:
	_environment(Color(0.36, 0.55, 0.86), Color(0.95, 0.82, 0.66), 0.55, Color(0.95, 0.8, 0.62), 0.006)
	_sun(Vector3(-36, -48, 0), Color(1.0, 0.86, 0.68), 1.5)
	var grass := _box(Vector3(90, 0.2, 90), Vector3(0, -0.11, 0), Color(0.3, 0.46, 0.2))
	(grass.material_override as StandardMaterial3D).roughness = 1.0
	for x in range(-9, 11, 2):
		for z in range(-7, 9, 2):
			_piece(VILLAGE % "Floor_UnevenBrick", Vector3(x, 0, z))
	_house(Vector3(-7.5, 0, -8.5), 3, 3, 2, true)
	_house(Vector3(1.5, 0, -7.5), 3, 2, 1, false)
	_house(Vector3(9.5, 0, -7.5), 2, 2, 2, true)
	_house(Vector3(-14, 0, -1), 2, 3, 1, false)
	_piece(VILLAGE % "Prop_Wagon", Vector3(8.5, 0, 1.5), 0.5)
	for i in 3:
		_piece(VILLAGE % "Prop_Crate", Vector3(-5.5 + i * 0.4, i % 2 * 1.06, -4.2 - (i % 2) * 0.2), i * 0.4)
	for x in range(-9, 11, 2):
		_piece(VILLAGE % "Prop_WoodenFence_Single", Vector3(x, 0, 8))
	target = _training_dummy(Vector3(2.2, 0, -1.6))
	_set_path(Vector3(-4.5, 0, 2.5), Vector3(1.0, 0, -0.9))
	protagonist = HeroActor.new(self, _hero_recipe())
	_set_camera(Vector3(-1.0, 2.0, -2.5), 30.0, 11.5)

## Same layout rule as the lobby: 2 m wall modules, a door in the middle of the front, a gable roof scaled to fit.
func _house(position: Vector3, width_modules: int, depth_modules: int, floors: int, plaster: bool) -> void:
	var root := Node3D.new()
	root.position = position
	world.add_child(root)
	var width := width_modules * 2.0
	var depth := depth_modules * 2.0
	var wall := "Wall_Plaster_" if plaster else "Wall_UnevenBrick_"
	for floor_index in floors:
		var y := floor_index * 3.0
		for i in width_modules:
			var x := -width * 0.5 + 1.0 + i * 2.0
			var is_door := floor_index == 0 and i == width_modules / 2
			_piece(VILLAGE % (wall + ("Door_Round" if is_door else ("Window_Wide_Round" if (i + floor_index) % 2 == 0 else "Straight"))), Vector3(x, y, depth * 0.5), 0.0, Vector3.ONE, root)
			if is_door:
				_piece(VILLAGE % "Door_1_Round", Vector3(x - 0.53, y, depth * 0.5 - 0.05), 0.0, Vector3.ONE, root)
			_piece(VILLAGE % (wall + "Straight"), Vector3(x, y, -depth * 0.5), PI, Vector3.ONE, root)
		for k in depth_modules:
			var z := -depth * 0.5 + 1.0 + k * 2.0
			_piece(VILLAGE % (wall + ("Window_Wide_Round" if (k + floor_index) % 2 == 0 else "Straight")), Vector3(-width * 0.5, y, z), -PI * 0.5, Vector3.ONE, root)
			_piece(VILLAGE % (wall + ("Window_Wide_Round" if (k + floor_index) % 2 == 1 else "Straight")), Vector3(width * 0.5, y, z), PI * 0.5, Vector3.ONE, root)
		for corner_x in [-width * 0.5, width * 0.5]:
			for corner_z in [-depth * 0.5, depth * 0.5]:
				_piece(VILLAGE % "Corner_Exterior_Wood", Vector3(corner_x, y, corner_z), 0.0, Vector3.ONE, root)
	var big_roof := width_modules >= 3 and depth_modules >= 3
	var roof_size := 6.0 if big_roof else 4.0
	var roof := Node3D.new()
	roof.position.y = floors * 3.0 - 0.12
	roof.scale = Vector3(width / roof_size, 1.0, depth / roof_size)
	root.add_child(roof)
	_piece(VILLAGE % ("Roof_RoundTiles_6x6" if big_roof else "Roof_RoundTiles_4x4"), Vector3.ZERO, 0.0, Vector3.ONE, roof)
	var gable := "Roof_Front_Brick6" if big_roof else "Roof_Front_Brick4"
	_piece(VILLAGE % gable, Vector3(0, 0, roof_size * 0.5), 0.0, Vector3.ONE, roof)
	_piece(VILLAGE % gable, Vector3(0, 0, -roof_size * 0.5), PI, Vector3.ONE, roof)
	_piece(VILLAGE % "Prop_Chimney", Vector3(width * 0.5 - 1.0, floors * 3.0 + 0.3, -depth * 0.25), 0.0, Vector3.ONE, root)
	_piece(VILLAGE % "Prop_Vine2", Vector3(-width * 0.5 + 0.6, 2.7, depth * 0.5 + 0.12), 0.0, Vector3.ONE, root)

func _training_dummy(position: Vector3) -> Node3D:
	var dummy := Node3D.new()
	dummy.position = position
	world.add_child(dummy)
	var wood := Color(0.45, 0.3, 0.18)
	for part in [[Vector3(0.14, 1.5, 0.14), Vector3(0, 0.75, 0), wood], [Vector3(0.9, 0.12, 0.12), Vector3(0, 1.25, 0), wood],
			[Vector3(0.42, 0.6, 0.32), Vector3(0, 1.15, 0), Color(0.78, 0.66, 0.42)], [Vector3(0.3, 0.3, 0.3), Vector3(0, 1.62, 0), Color(0.78, 0.66, 0.42)]]:
		var box := _box(part[0], part[1], part[2])
		box.reparent(dummy, false)
	return dummy

func _build_city(night: bool) -> void:
	if night:
		var environment := _environment(Color(0.02, 0.025, 0.07), Color(0.1, 0.06, 0.16), 0.2, Color(0.2, 0.08, 0.3), 0.004)
		environment.glow_intensity = 1.1
		environment.glow_bloom = 0.08
		environment.ssr_enabled = true
		environment.volumetric_fog_enabled = true
		environment.volumetric_fog_density = 0.006
		environment.volumetric_fog_albedo = Color(0.7, 0.6, 0.9)
		_sun(Vector3(-50, 30, 0), Color(0.55, 0.65, 1.0), 0.35)
		_lamp(Vector3(-1.0, 4.5, 1.5), Color(0.8, 0.88, 1.0), 4.5, 13.0) # key light on the fight, like a street light
		var rim := DirectionalLight3D.new() # cool back light so silhouettes read against the dark street
		rim.rotation_degrees = Vector3(-25, 170, 0)
		rim.light_color = Color(0.45, 0.9, 1.0)
		rim.light_energy = 0.8
		world.add_child(rim)
	else:
		_environment(Color(0.3, 0.52, 0.9), Color(0.82, 0.88, 0.96), 0.6, Color(0.85, 0.9, 1.0), 0.004)
		_sun(Vector3(-52, 28, 0), Color(1.0, 0.96, 0.9), 1.6)
	for x in [-18.0, 0.0, 18.0]:
		var street := _piece(CITY % "Street_4Lane", Vector3(x, 0, 0), PI * 0.5)
		_drop_decals(street)
		if night:
			_wet(street)
	for x in range(-27, 30, 3):
		_piece(CITY % "Sidewalk_Straight_3m", Vector3(x, 0.15, -4.5), PI)
		_piece(CITY % "Sidewalk_Straight_3m", Vector3(x, 0.15, 4.5), 0.0)
	_piece(CITY % "Building_Medium_2_001", Vector3(-16, 0, -6.0 - 0.53))
	_piece(CITY % "Building_Small_1", Vector3(-1.5, 0, -6.0 - 2.31))
	_piece(CITY % "Building_Large_2", Vector3(14, 0, -6.0 - 0.32))
	for x in [-9.0, -5.0, 4.0, 8.0]:
		_piece(CITY % "Prop_Bollard", Vector3(x, 0.15, -3.3))
	_piece(CITY % "Prop_Planter_Single", Vector3(-12, 0.15, -4.6))
	_piece(CITY % "Prop_Planter_Single", Vector3(10.5, 0.15, 4.6))
	_piece(CITY % "Prop_ManholeCover", Vector3(3, 0.0, 1.2))
	if night:
		_neon_signs()
	_set_path(Vector3(-5.0, 0.15, -4.2), Vector3(-0.6, 0, -0.9))
	if night:
		protagonist = PersonActor.new(self, "punk_female", ["Sword_Slash", "Sword_Slash", "Kick_Right"])
		protagonist.hold_blade(Color(0.2, 0.95, 1.0))
		target = PersonActor.new(self, "hoodie_male")
		_extra("casual_male", Vector3(-9.5, 0.15, -4.8), 0.4, "Idle_Neutral")
		_extra("punk_male", Vector3(7.5, 0.15, 4.6), PI, "Walk", Vector3(-9, 0.15, 4.6))
	else:
		protagonist = PersonActor.new(self, "hoodie_male", ["Punch_Left", "Punch_Right", "Kick_Right"])
		target = PersonActor.new(self, "punk_male")
		_extra("casual_male", Vector3(-9.5, 0.15, -4.8), 0.4, "Wave")
		_extra("punk_female", Vector3(7.5, 0.15, 4.6), PI, "Walk", Vector3(-9, 0.15, 4.6))
	target.root.position = path_to + Vector3(1.25, 0, 0.35)
	var toward: Vector3 = path_to - target.root.position
	target.root.rotation.y = atan2(toward.x, toward.z)
	target.play("Idle_Neutral" if night else "Idle")
	_set_camera(Vector3(-1.5, 2.2, -2.5), 30.0, 11.0)

## The kit's painted curb decal blurs into a red smear at this camera's grazing angle, so it is left out.
func _drop_decals(node: Node) -> void:
	var hidden := StandardMaterial3D.new()
	hidden.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	hidden.albedo_color = Color(0, 0, 0, 0)
	for mesh: MeshInstance3D in node.find_children("*", "MeshInstance3D", true, false):
		for surface in mesh.mesh.get_surface_count():
			var material := mesh.get_active_material(surface)
			if material and "Decal" in material.resource_name:
				mesh.set_surface_override_material(surface, hidden)

## A soft dark disc under each character, the way older MMOs grounded people without real-time shadows.
func _add_blob_shadows() -> void:
	var disc := Image.create_empty(64, 64, false, Image.FORMAT_RGBA8)
	for y in 64:
		for x in 64:
			var reach := Vector2(x - 31.5, y - 31.5).length() / 32.0
			disc.set_pixel(x, y, Color(0, 0, 0, 0.6 * (1.0 - smoothstep(0.35, 1.0, reach))))
	var material := StandardMaterial3D.new()
	material.albedo_texture = ImageTexture.create_from_image(disc)
	material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.render_priority = 10 # the kit's paving is drawn as transparent too; the shadow must land on top of it
	var holders: Array = actors.map(func(actor) -> Node3D: return actor.model if actor is HeroActor else actor.root)
	if target is Node3D:
		holders.append(target)
	for holder: Node3D in holders:
		var blob := MeshInstance3D.new()
		blob.mesh = PlaneMesh.new()
		(blob.mesh as PlaneMesh).size = Vector2(1.1, 1.1)
		blob.material_override = material
		blob.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		blob.position.y = 0.03
		holder.add_child(blob)

func _wet(node: Node) -> void:
	for mesh: MeshInstance3D in node.find_children("*", "MeshInstance3D", true, false):
		for surface in mesh.get_surface_override_material_count():
			var material := mesh.get_active_material(surface)
			if material is StandardMaterial3D:
				var wet := material.duplicate() as StandardMaterial3D
				wet.roughness = 0.28
				wet.albedo_color = wet.albedo_color.darkened(0.35)
				mesh.set_surface_override_material(surface, wet)

func _neon_signs() -> void:
	for sign in [[Vector3(3.2, 0.5, 0.12), Vector3(-4.6, 3.0, -5.85), Color(1.0, 0.15, 0.6)],
			[Vector3(0.5, 2.4, 0.12), Vector3(3.4, 3.2, -5.85), Color(0.1, 0.9, 1.0)],
			[Vector3(4.0, 0.5, 0.12), Vector3(-16.0, 3.0, -5.85), Color(1.0, 0.55, 0.1)],
			[Vector3(2.4, 0.5, 0.12), Vector3(11.0, 2.8, -5.85), Color(0.6, 0.3, 1.0)]]:
		_box(sign[0], sign[1], sign[2], 7.0)
		_lamp(sign[1] + Vector3(0, -0.8, 2.0), sign[2], 3.5, 9.0)
	# Colored pools on the asphalt around the fight: the scene's mood comes from them, not from the sky.
	_lamp(Vector3(-3.2, 1.6, -1.6), Color(1.0, 0.2, 0.65), 3.0, 6.5)
	_lamp(Vector3(2.6, 1.6, -0.6), Color(0.15, 0.85, 1.0), 3.0, 6.5)
	for x in [-10.0, 9.0]:
		_box(Vector3(0.12, 5.0, 0.12), Vector3(x, 2.65, -3.4), Color(0.12, 0.12, 0.14))
		_box(Vector3(0.6, 0.12, 0.3), Vector3(x, 5.1, -3.1), Color(1.0, 0.82, 0.55), 4.0)
		_lamp(Vector3(x, 4.8, -2.9), Color(1.0, 0.78, 0.5), 2.2, 10.0)

func _extra(model: String, position: Vector3, yaw: float, animation: String, walk_to := Vector3.INF) -> void:
	var person := PersonActor.new(self, model)
	person.root.position = position
	person.root.rotation.y = yaw
	person.play(animation)
	if walk_to != Vector3.INF:
		person.root.rotation.y = atan2(walk_to.x - position.x, walk_to.z - position.z)
		walkers.append([person, position, walk_to, 1.4])

func _build_lineup() -> void:
	var environment := _environment(Color(0.16, 0.17, 0.22), Color(0.3, 0.3, 0.36), 0.5, Color.BLACK, 0.0)
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = Color(0.2, 0.21, 0.26)
	_sun(Vector3(-35, -30, 0), Color(1.0, 0.95, 0.88), 1.4)
	var back_light := DirectionalLight3D.new()
	back_light.rotation_degrees = Vector3(-20, 160, 0)
	back_light.light_energy = 0.7
	back_light.light_color = Color(0.7, 0.8, 1.0)
	world.add_child(back_light)
	var floor_disc := MeshInstance3D.new()
	floor_disc.mesh = CylinderMesh.new()
	(floor_disc.mesh as CylinderMesh).top_radius = 6.0
	(floor_disc.mesh as CylinderMesh).bottom_radius = 6.0
	(floor_disc.mesh as CylinderMesh).height = 0.1
	floor_disc.position.y = -0.05
	var stone := StandardMaterial3D.new()
	stone.albedo_color = Color(0.2, 0.2, 0.23)
	floor_disc.material_override = stone
	world.add_child(floor_disc)
	var hero := HeroActor.new(self, _hero_recipe())
	hero.model.position = Vector3(-3.2, 0, 0)
	hero.model.face(Vector3(0.25, 0, 1))
	hero.model.rotation.y = hero.model.target_yaw
	var x := -1.6
	for model in ["hoodie_male", "casual_male", "punk_female", "punk_male"]:
		var person := PersonActor.new(self, model)
		person.root.position = Vector3(x, 0, 0)
		person.root.rotation.y = -0.15
		person.play("Idle")
		x += 1.6
	camera_center = Vector3(0, 1.0, 0)
	camera.fov = 26.0
	camera_offset = Vector3(0, 1.6, 12.5)

# --- Action ----------------------------------------------------------------------------------------------------

func _set_path(from: Vector3, to: Vector3) -> void:
	path_from = from
	path_to = to

func _set_camera(center: Vector3, pitch_degrees: float, distance: float) -> void:
	camera_center = center
	var pitch := deg_to_rad(float(style.get("camera_pitch", pitch_degrees)))
	camera_offset = Vector3(0, sin(pitch), cos(pitch)) * distance

func _place_camera(weight: float) -> void:
	var focus := camera_center
	if shot != "lineup" and protagonist:
		focus = camera_center.lerp(protagonist.position() + Vector3(0, 1.0, 0), 0.35)
	var wanted := focus + camera_offset
	camera.position = camera.position.lerp(wanted, weight) if weight < 1.0 else wanted
	camera.look_at(camera.position - camera_offset, Vector3.UP)

## The protagonist runs to path_to, faces the target and strikes three times, then idles.
func _simulate(delta: float, preroll: bool) -> void:
	var time := elapsed if not preroll else -1.0
	for walker: Array in walkers:
		var person: PersonActor = walker[0]
		var span: Vector3 = walker[2] - walker[1]
		var travelled := fposmod((elapsed + PREROLL_SECONDS) * float(walker[3]), span.length())
		person.root.position = walker[1] + span.normalized() * travelled
	if protagonist and shot != "lineup":
		var run_seconds := path_from.distance_to(path_to) / RUN_SPEED
		var velocity := Vector3.ZERO
		if time < 0.0:
			protagonist.set_position(path_from)
			protagonist.face(path_to - path_from)
		elif time < run_seconds:
			velocity = (path_to - path_from).normalized() * RUN_SPEED
			protagonist.set_position(path_from.lerp(path_to, time / run_seconds))
			protagonist.face(velocity)
		else:
			protagonist.set_position(path_to)
			protagonist.face(_target_position() - path_to)
			if strikes_left > 0 and protagonist.ready_to_strike():
				strikes_left -= 1
				var impact: float = protagonist.strike()
				hits.append(time + impact)
		protagonist.tick(delta, velocity)
	for hit_time in hits:
		if time >= hit_time and time - delta < hit_time:
			_hit_target()
	for actor in actors:
		if actor != protagonist:
			actor.tick(delta, Vector3.ZERO)
	if target is Node3D:
		target.rotation.z = lerpf(target.rotation.z, 0.0, 1.0 - exp(-6.0 * delta))

func _target_position() -> Vector3:
	return target.position if target is Node3D else target.root.position

func _hit_target() -> void:
	if target is Node3D:
		target.rotation.z = 0.35
	else:
		target.play("HitRecieve" if hits.size() % 2 == 1 else "HitRecieve_2", 0.05, true)

# --- Characters ------------------------------------------------------------------------------------------------

func _hero_recipe() -> Dictionary:
	var recipe: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(HERO_RECIPE))
	if style.has("toon"):
		recipe["style"] = _toon_look()
		recipe["outline_width"] = float(style.get("outline", 0.012))
		var scales: Dictionary = recipe.get("bone_scales", {})
		scales.merge(style.get("bone_scales", {}), true)
		recipe["bone_scales"] = scales
	return recipe

## Toon settings of the style, with the constant "ambient" dimmed at night so lamps and neon carry the scene.
func _toon_look() -> Dictionary:
	var look: Dictionary = style.get("toon", {}).duplicate()
	if theme_name == "city_night":
		look["shade_color"] = "#" + Color(str(look.get("shade_color", "#6b66a0"))).darkened(0.6).to_html(false)
		look["brightness"] = float(look.get("brightness", 1.0)) * 0.9
	return look

class HeroActor:
	var model: LiveHeroModel
	func _init(lab: Node, recipe: Dictionary) -> void:
		model = LiveHeroModel.new()
		lab.world.add_child(model)
		model.setup_with_recipe(recipe, HERO_MANIFEST)
		model.scale = Vector3.ONE
		lab.actors.append(self)
	func position() -> Vector3:
		return model.position
	func set_position(at: Vector3) -> void:
		model.position = at
	func face(direction: Vector3) -> void:
		if direction.length() > 0.01:
			model.face(direction)
	func ready_to_strike() -> bool:
		return not model.is_attacking() or model.state.elapsed > 0.42
	func strike() -> float:
		return float(model.attack()["impact"])
	func tick(delta: float, velocity: Vector3) -> void:
		model.advance(delta, velocity.length() > 0.1, velocity)

class PersonActor:
	var root: Node3D
	var player: AnimationPlayer
	var skeleton: Skeleton3D
	var combo: Array
	var bone_scales := {}
	var busy_until := 0.0
	var rest_animation := "Idle"
	var clock := 0.0
	var yaw := 0.0
	func _init(lab: Node, model: String, strikes: Array = []) -> void:
		root = load(PEOPLE % model).instantiate()
		lab.world.add_child(root)
		player = root.find_children("*", "AnimationPlayer", true, false)[0]
		skeleton = root.find_children("*", "Skeleton3D", true, false)[0]
		player.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
		for clip in player.get_animation_list():
			if _short(clip) in ["Idle", "Idle_Neutral", "Run", "Walk", "Wave", "Idle_Sword"]:
				player.get_animation(clip).loop_mode = Animation.LOOP_LINEAR
		combo = strikes
		for bone: String in lab.style.get("bone_scales", {}):
			bone_scales[MODERN_BONES.get(bone, bone)] = float(lab.style["bone_scales"][bone])
		lab.actors.append(self)
		play("Idle")
	static func _short(clip: String) -> String:
		return clip.get_slice("|", clip.get_slice_count("|") - 1)
	func play(animation: String, blend := 0.15, restart := false) -> void:
		if animation in ["Idle", "Idle_Neutral", "Wave", "Idle_Sword"]:
			rest_animation = animation
		for clip in player.get_animation_list():
			if _short(clip) == animation:
				if restart or player.current_animation != clip:
					player.play(clip, blend)
					if restart:
						player.seek(0.0, true)
				return
	func position() -> Vector3:
		return root.position
	func set_position(at: Vector3) -> void:
		root.position = at
	func face(direction: Vector3) -> void:
		if direction.length() > 0.01:
			yaw = atan2(direction.x, direction.z)
	func ready_to_strike() -> bool:
		return clock >= busy_until - 0.12
	func strike() -> float:
		var animation: String = combo[0]
		combo.push_back(combo.pop_front())
		play(animation, 0.08, true)
		var length := player.current_animation_length
		busy_until = clock + length * 0.8
		return length * 0.35
	func hold_blade(color: Color) -> void:
		var hand := BoneAttachment3D.new()
		hand.bone_name = "Wrist.R"
		skeleton.add_child(hand)
		var blade := MeshInstance3D.new()
		blade.mesh = BoxMesh.new()
		(blade.mesh as BoxMesh).size = Vector3(0.035, 1.0, 0.012)
		# The attachment inherits the rig's x100 armature, so the blade is authored in metres and shrunk back.
		var armature_scale := skeleton.global_transform.basis.get_scale().x
		blade.scale = Vector3.ONE / armature_scale
		blade.position = Vector3(0, 0.6, 0.05) / armature_scale
		var glow := StandardMaterial3D.new()
		glow.albedo_color = color
		glow.emission_enabled = true
		glow.emission = color
		glow.emission_energy_multiplier = 5.0
		blade.material_override = glow
		hand.add_child(blade)
	func tick(delta: float, velocity: Vector3) -> void:
		clock += delta
		var moving := velocity.length() > 0.1
		if clock >= busy_until:
			if moving:
				play("Run", 0.12)
			elif _short(player.current_animation) == "Run" or not player.is_playing():
				play(rest_animation, 0.2)
		if not combo.is_empty() or moving:
			root.rotation.y = lerp_angle(root.rotation.y, yaw, 1.0 - exp(-14.0 * delta))
		player.advance(delta)
		for bone: String in bone_scales:
			var index := skeleton.find_bone(bone)
			if index >= 0:
				skeleton.set_bone_pose_scale(index, Vector3.ONE * float(bone_scales[bone]))

# --- Materials -------------------------------------------------------------------------------------------------

func _apply_style(root: Node) -> void:
	for geometry: GeometryInstance3D in root.find_children("*", "GeometryInstance3D", true, false):
		if geometry.material_override:
			geometry.material_override = _restyle(geometry.material_override, geometry)
		if geometry is MeshInstance3D and geometry.mesh:
			var mesh := geometry as MeshInstance3D
			for surface in mesh.mesh.get_surface_count():
				var material := mesh.get_active_material(surface)
				if material:
					var restyled := _restyle(material, mesh)
					if restyled != material:
						mesh.set_surface_override_material(surface, restyled)

func _is_character(node: Node) -> bool:
	while node:
		if node is LiveHeroModel or (node.get_parent() == world and node.find_child("AnimationPlayer", true, false)):
			return true
		node = node.get_parent()
	return false

func _restyle(material: Material, owner: Node) -> Material:
	# The city kit stores a wear mask in its vertex colors (red channel); read as color it paints edges red.
	if material is BaseMaterial3D and (material as BaseMaterial3D).vertex_color_use_as_albedo and not _is_character(owner):
		material = material.duplicate()
		(material as BaseMaterial3D).vertex_color_use_as_albedo = false
	var toon := material is ShaderMaterial and (material as ShaderMaterial).shader == ToonShader
	if style.get("pbr", false):
		return _toon_to_pbr(material) if toon else material
	if toon or not material is BaseMaterial3D:
		return material
	var base := material as BaseMaterial3D
	if base.transparency != BaseMaterial3D.TRANSPARENCY_DISABLED or base.emission_enabled:
		return material
	material_factory.outline_width = _outline_width(owner)
	return material_factory.make_toon_material({"tint": "#" + base.albedo_color.to_html(false)}, base.albedo_texture)

## Outline width in the mesh's own units: some imported rigs sit under a x100 armature, which would grow the outline too.
func _outline_width(owner: Node) -> float:
	var width := float(style.get("outline", 0.012)) if _is_character(owner) else float(style.get("scenery_outline", style.get("outline", 0.0)))
	if owner is MeshInstance3D:
		var mesh := owner as MeshInstance3D
		for surface in mesh.mesh.get_surface_count():
			var material := mesh.get_active_material(surface) as BaseMaterial3D
			if material and material.transparency != BaseMaterial3D.TRANSPARENCY_DISABLED:
				return 0.0 # foliage cards would get a black halo
		var node: Node = mesh.get_parent()
		while node and node != world:
			if node is Node3D and not node is LiveHeroModel:
				width /= (node as Node3D).transform.basis.get_scale().x
			node = node.get_parent()
	return width

## The Forge recolors cloth in its toon shader; for physically based light the same recolor is baked into a texture.
func _toon_to_pbr(material: ShaderMaterial) -> StandardMaterial3D:
	var pbr := StandardMaterial3D.new()
	var texture: Texture2D = material.get_shader_parameter("albedo_texture")
	var tint: Color = material.get_shader_parameter("tint") if material.get_shader_parameter("tint") != null else Color.WHITE
	if texture:
		pbr.albedo_texture = _bake(material, texture)
	else:
		pbr.albedo_color = tint
	var shine = material.get_shader_parameter("metallic_shine")
	pbr.metallic = clampf(float(shine) if shine != null else 0.0, 0.0, 1.0) * 0.8
	pbr.roughness = 0.45 if pbr.metallic > 0.0 else 0.75
	pbr.cull_mode = BaseMaterial3D.CULL_DISABLED
	return pbr

func _parameter(material: ShaderMaterial, key: String, fallback: Variant) -> Variant:
	var value = material.get_shader_parameter(key)
	return fallback if value == null else value

func _bake(material: ShaderMaterial, texture: Texture2D) -> Texture2D:
	var tint: Color = _parameter(material, "tint", Color.WHITE)
	var green_to: Color = _parameter(material, "green_to", Color.BLACK)
	var green_swap: float = _parameter(material, "green_swap", 0.0)
	var saturation: float = _parameter(material, "saturation", 1.0)
	var recolor: float = _parameter(material, "recolor", 0.0)
	var key := "%s|%s|%s|%s|%s|%s" % [texture.get_rid(), tint, green_to, green_swap, saturation, recolor]
	if baked_textures.has(key):
		return baked_textures[key]
	var image := texture.get_image()
	if image.is_compressed():
		image.decompress()
	image.convert(Image.FORMAT_RGBA8)
	image.resize(BAKED_TEXTURE_SIZE, BAKED_TEXTURE_SIZE, Image.INTERPOLATE_BILINEAR)
	var linear_tint := tint.srgb_to_linear()
	var linear_green := green_to.srgb_to_linear()
	for y in image.get_height():
		for x in image.get_width():
			var source := image.get_pixel(x, y)
			var base := Vector3(source.r, source.g, source.b)
			base = Vector3(pow(base.x, 2.2), pow(base.y, 2.2), pow(base.z, 2.2))
			var luma := base.dot(Vector3(0.30, 0.59, 0.11))
			var greenness := smoothstep(0.02, 0.22, (base.y - maxf(base.x, base.z)) / maxf(base.y, 0.001))
			base = base.lerp(Vector3(linear_green.r, linear_green.g, linear_green.b) * (0.35 + luma * 4.0), greenness * green_swap)
			base = Vector3(luma, luma, luma).lerp(base, saturation) * Vector3(linear_tint.r, linear_tint.g, linear_tint.b)
			base = base.lerp(Vector3(linear_tint.r, linear_tint.g, linear_tint.b) * smoothstep(-0.05, 0.42, luma) * 1.25, recolor)
			image.set_pixel(x, y, Color(pow(base.x, 1.0 / 2.2), pow(base.y, 1.0 / 2.2), pow(base.z, 1.0 / 2.2), source.a))
	image.generate_mipmaps()
	var baked := ImageTexture.create_from_image(image)
	baked_textures[key] = baked
	return baked
