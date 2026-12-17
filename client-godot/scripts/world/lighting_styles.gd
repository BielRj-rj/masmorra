class_name LightingStyles
extends Node3D

## The ways of lighting the same place that games of each art style use, to compare them in any biome. A style is a set
## of changes over the biome's own light (StyleBiomes.BIOMES); "biome" changes nothing. Values blend over a moment;
## the render effects switch at once.

const DEFAULT_STYLE := "biome"
const CHARACTER_LAYER := 2 # render layer of the bodies, lit apart from the scenery by the character light
const CHARACTER_LIGHT_LAYERS := 1 << (CHARACTER_LAYER - 1)
const HERO_LIGHT_HEIGHT := 3.2
const BLEND_SPEED := 2.2 # per second

## What every look starts from. The biome's preset comes over it, then the style.
const BASE := {
	"exposure": 1.0, "glow": 0.6, "glow_threshold": 1.15, "fill_rotation": Vector3(-35.0, 145.0, 0.0), "shadow_blur": 1.6,
	"haze": 0.0, "character_color": Color.WHITE, "character_energy": 0.0, "character_rotation": Vector3(-28.0, 165.0, 0.0),
	"hero_light_color": Color(1.0, 0.72, 0.45), "hero_light_energy": 0.0, "vignette": 0.0,
	"sky_ambient": false, "real_sky": false, "corner_shade": 0.0, "bounce": false, "miniature": false, "planar": false, "grade": {}, "tonemap": Environment.TONE_MAPPER_AGX,
}

const STYLES := {
	"biome": {"name": "Bioma", "about": "a luz própria de cada bioma"},
	# A photographed sky lights everything and light bounces between nearby surfaces; no tricks to help the reading.
	"natural": {
		"name": "Natural", "about": "céu real, luz que rebate, cor neutra (realista)",
		"real_sky": true, "sky_ambient": true, "corner_shade": 1.8, "bounce": true,
		"ambient_energy": 1.0, "sun_color": Color(1.0, 0.94, 0.85), "sun_energy": 2.5, "sun_rotation": Vector3(-44.0, -48.0, 0.0),
		"fill_energy": 0.0, "fog": Color(0.66, 0.74, 0.82), "fog_begin": 40.0, "fog_end": 150.0, "fog_density": 0.3,
		"saturation": 1.0, "contrast": 1.05, "shadow_blur": 1.1,
	},
	# Low warm sun against cool shadows, with haze that shows the sunbeams.
	"cinema": {
		"name": "Cinema", "about": "sol baixo dourado, sombra fria, raios de luz na névoa",
		"corner_shade": 2.0, "haze": 0.006, "exposure": 1.3, "background": Color(0.8, 0.62, 0.46),
		"ambient": Color(0.42, 0.56, 0.78), "ambient_energy": 0.85, "sun_color": Color(1.0, 0.79, 0.54), "sun_energy": 3.6,
		"sun_rotation": Vector3(-27.0, -58.0, 0.0), "fill_color": Color(0.32, 0.55, 0.75), "fill_energy": 0.18,
		"fog": Color(0.86, 0.66, 0.48), "fog_begin": 30.0, "fog_end": 120.0, "fog_density": 0.4,
		"saturation": 1.06, "contrast": 1.14, "glow": 0.9, "glow_threshold": 1.0, "vignette": 0.4,
		"character_color": Color(1.0, 0.78, 0.55), "character_energy": 0.35,
	},
	# Shadows are never grey: strong lavender ambient, clean key light and a bright edge around the characters.
	"anime": {
		"name": "Anime", "about": "sombra colorida, cor viva, contorno de luz no herói",
		"ambient": Color(0.64, 0.62, 1.0), "ambient_energy": 0.78, "sun_color": Color(1.0, 0.95, 0.82), "sun_energy": 1.3,
		"sun_rotation": Vector3(-52.0, -35.0, 0.0), "fill_color": Color(0.7, 0.8, 1.0), "fill_energy": 0.12,
		"background": Color(0.5, 0.76, 1.0), "fog": Color(0.7, 0.86, 1.0), "fog_begin": 45.0, "fog_end": 150.0, "fog_density": 0.35,
		"saturation": 1.3, "contrast": 1.05, "exposure": 0.86, "shadow_blur": 0.5, "tonemap": Environment.TONE_MAPPER_FILMIC,
		"character_color": Color(0.85, 0.93, 1.0), "character_energy": 0.8, "glow": 0.5,
	},
	# Everything readable at a glance: high, even light, short shadows, characters brighter than the ground.
	"bright_arpg": {
		"name": "ARPG claro", "about": "tudo legível, herói um pouco mais claro que o chão (Lost Ark)",
		"corner_shade": 1.0, "ambient": Color(0.74, 0.8, 0.92), "ambient_energy": 0.78, "sun_color": Color(1.0, 0.94, 0.84), "sun_energy": 1.75,
		"sun_rotation": Vector3(-58.0, -32.0, 0.0), "fill_color": Color(0.72, 0.82, 1.0), "fill_energy": 0.25,
		"fog_begin": 45.0, "fog_end": 160.0, "fog_density": 0.3, "saturation": 1.16, "contrast": 1.12, "exposure": 1.04,
		"character_color": Color(1.0, 0.95, 0.88), "character_energy": 0.8,
	},
	# The world is dark and cold; a warm light walks with the hero and decides what the player sees.
	"dark_arpg": {
		"name": "ARPG sombrio", "about": "mundo escuro, luz quente que anda com o herói (Diablo)",
		"corner_shade": 2.2, "background": Color(0.02, 0.03, 0.05), "ambient": Color(0.3, 0.38, 0.55), "ambient_energy": 0.5,
		"sun_color": Color(0.55, 0.68, 1.0), "sun_energy": 0.35, "sun_rotation": Vector3(-55.0, 35.0, 0.0), "fill_energy": 0.0,
		"fog": Color(0.04, 0.05, 0.08), "fog_begin": 20.0, "fog_end": 60.0, "fog_density": 0.8,
		"saturation": 0.88, "contrast": 1.12, "exposure": 1.2, "vignette": 0.55, "glow": 0.8,
		"hero_light_energy": 7.5, "character_color": Color(0.6, 0.72, 1.0), "character_energy": 0.5,
	},
	# A lit miniature: only the strip around the hero is sharp, lights bloom and the edges fall dark.
	"diorama": {
		"name": "Diorama", "about": "desfoque de miniatura e brilho (Octopath, HD-2D)",
		"corner_shade": 1.4, "miniature": true, "ambient": Color(0.6, 0.64, 0.86), "ambient_energy": 0.75,
		"sun_color": Color(1.0, 0.86, 0.62), "sun_energy": 2.1, "sun_rotation": Vector3(-38.0, -50.0, 0.0),
		"fill_color": Color(0.6, 0.66, 1.0), "fill_energy": 0.2, "saturation": 1.18, "contrast": 1.1,
		"glow": 1.2, "glow_threshold": 0.85, "vignette": 0.5, "hero_light_energy": 0.8, "character_energy": 0.4,
	},
	# "Estilizado Planar (PBR leve)": chiselled matte shapes, a hard sun cutting clean shadows on a calm pale floor.
	"planar": {
		"name": "Planar", "about": "formas em planos, PBR leve, dia claro com sombra recortada",
		"planar": true, "corner_shade": 1.3, "background": Color(0.74, 0.8, 0.83), "tonemap": Environment.TONE_MAPPER_FILMIC,
		"ambient": Color(0.6, 0.71, 0.86), "ambient_energy": 0.6, "sun_color": Color(1.0, 0.94, 0.83), "sun_energy": 1.4,
		"sun_rotation": Vector3(-47.0, -42.0, 0.0), "fill_energy": 0.0,
		"fog": Color(0.74, 0.8, 0.83), "fog_begin": 33.0, "fog_end": 78.0, "fog_density": 0.85,
		"saturation": 0.95, "contrast": 1.1, "exposure": 1.0, "shadow_blur": 0.5, "glow": 0.5, "glow_threshold": 1.3,
		"character_color": Color(1.0, 0.95, 0.88), "character_energy": 0.25,
		"grade": {"dark_tone": Color(0.07, 0.12, 0.19), "middle_tone": Color(0.5, 0.51, 0.48), "light_tone": Color(1.0, 0.96, 0.88), "strength": 0.3},
	},
	# The same shapes with one colour ruling the place, as stylized games give each level its own.
	"planar_dusk": {
		"name": "Planar âmbar", "about": "os mesmos planos com uma cor só dominando o lugar",
		"planar": true, "corner_shade": 1.6, "background": Color(0.95, 0.6, 0.26), "tonemap": Environment.TONE_MAPPER_FILMIC,
		"ambient": Color(0.5, 0.4, 0.42), "ambient_energy": 0.5, "sun_color": Color(1.0, 0.72, 0.4), "sun_energy": 2.3,
		"sun_rotation": Vector3(-26.0, -60.0, 0.0), "fill_energy": 0.0,
		"fog": Color(0.95, 0.6, 0.26), "fog_begin": 32.0, "fog_end": 80.0, "fog_density": 0.8,
		"saturation": 1.0, "contrast": 1.14, "exposure": 1.0, "shadow_blur": 0.25, "glow": 0.5, "glow_threshold": 1.3, "vignette": 0.35,
		"character_color": Color(1.0, 0.8, 0.55), "character_energy": 0.25,
		"grade": {"dark_tone": Color(0.08, 0.045, 0.04), "middle_tone": Color(0.68, 0.38, 0.13), "light_tone": Color(1.0, 0.86, 0.55), "strength": 0.62},
	},
}

var environment: Environment
var sun: DirectionalLight3D
var fill: DirectionalLight3D
var sky: Sky
var style := DEFAULT_STYLE
var _character_light: DirectionalLight3D
var _hero_light: OmniLight3D
var _vignette: ShaderMaterial
var _grade: ColorRect
var _matte := PlanarMatte.new()
var _applied := "" # biome and style whose render effects are on
var _lens := CameraAttributesPractical.new()

func setup(world_environment: Environment, sun_light: DirectionalLight3D, fill_light: DirectionalLight3D, real_sky: Sky, world: Node) -> void:
	environment = world_environment
	sun = sun_light
	fill = fill_light
	sky = real_sky
	_character_light = DirectionalLight3D.new()
	_character_light.light_cull_mask = CHARACTER_LIGHT_LAYERS
	_character_light.light_energy = 0.0
	_character_light.light_volumetric_fog_energy = 0.0
	_character_light.sky_mode = DirectionalLight3D.SKY_MODE_LIGHT_ONLY
	_character_light.rotation_degrees = BASE["character_rotation"]
	add_child(_character_light)
	_hero_light = OmniLight3D.new()
	_hero_light.omni_range = 16.0
	_hero_light.omni_attenuation = 1.3
	_hero_light.light_energy = 0.0
	_hero_light.shadow_enabled = true
	_hero_light.visible = false
	add_child(_hero_light)
	_matte.world = world
	add_child(_matte)
	_build_screen_effects()

func _build_screen_effects() -> void:
	var layer := CanvasLayer.new()
	layer.layer = 0 # over the world, under the HUD
	add_child(layer)
	_grade = _add_screen_cover(layer, preload("res://shaders/scene_grade.gdshader"))
	_grade.visible = false
	_vignette = _add_screen_cover(layer, preload("res://shaders/vignette.gdshader")).material

static func _add_screen_cover(layer: CanvasLayer, shader: Shader) -> ColorRect:
	var cover := ColorRect.new()
	cover.set_anchors_preset(Control.PRESET_FULL_RECT)
	cover.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var material := ShaderMaterial.new()
	material.shader = shader
	cover.material = material
	layer.add_child(cover)
	return cover

## The full set of values for a biome in a style.
static func look(biome_preset: Dictionary, style_id: String) -> Dictionary:
	var values := BASE.duplicate()
	if biome_preset.get("real_sky", false):
		values.merge({"sky_ambient": true, "corner_shade": 1.6}, true)
	values.merge(biome_preset, true)
	var changes: Dictionary = STYLES[style_id]
	if changes.has("ambient") and not changes.has("sky_ambient"):
		values["sky_ambient"] = false
	if changes.has("background"):
		values["real_sky"] = style_id != "dark_arpg" and values["real_sky"] # a night has no midday sky
	values.merge(changes, true)
	return values

## Moves the light toward the look of that biome in the current style.
func update(biome: String, biome_preset: Dictionary, hero_position: Vector3, delta: float) -> void:
	var values := look(biome_preset, style)
	if _applied != biome + style:
		_applied = biome + style
		_switch_effects(values)
	var t := minf(1.0, delta * BLEND_SPEED)
	environment.background_color = environment.background_color.lerp(values["background"], t)
	environment.ambient_light_color = environment.ambient_light_color.lerp(values["ambient"], t)
	environment.ambient_light_energy = lerpf(environment.ambient_light_energy, values["ambient_energy"], t)
	environment.fog_light_color = environment.fog_light_color.lerp(values["fog"], t)
	environment.fog_depth_begin = lerpf(environment.fog_depth_begin, values["fog_begin"], t)
	environment.fog_depth_end = lerpf(environment.fog_depth_end, values["fog_end"], t)
	environment.fog_density = lerpf(environment.fog_density, values["fog_density"], t)
	environment.adjustment_saturation = lerpf(environment.adjustment_saturation, values["saturation"], t)
	environment.adjustment_contrast = lerpf(environment.adjustment_contrast, values["contrast"], t)
	environment.tonemap_exposure = lerpf(environment.tonemap_exposure, values["exposure"], t)
	environment.glow_intensity = lerpf(environment.glow_intensity, values["glow"], t)
	environment.glow_hdr_threshold = lerpf(environment.glow_hdr_threshold, values["glow_threshold"], t)
	_blend_light(sun, values, "sun", t)
	sun.rotation_degrees = sun.rotation_degrees.lerp(values["sun_rotation"], t)
	_blend_light(fill, values, "fill", t)
	_blend_light(_character_light, values, "character", t)
	_blend_light(_hero_light, values, "hero_light", t)
	_hero_light.visible = _hero_light.light_energy > 0.02
	_hero_light.global_position = hero_position + Vector3(0.6, HERO_LIGHT_HEIGHT, 1.0)
	_vignette.set_shader_parameter("strength", lerpf(_vignette.get_shader_parameter("strength") if _vignette.get_shader_parameter("strength") != null else 0.0, values["vignette"], t))

## The miniature look keeps only the hero's distance in focus; it has to follow the zoom.
func focus(camera: Camera3D, hero_position: Vector3) -> void:
	var miniature: bool = STYLES[style].get("miniature", false) and camera.projection == Camera3D.PROJECTION_PERSPECTIVE
	camera.attributes = _lens if miniature else null
	if miniature:
		var distance := camera.global_position.distance_to(hero_position)
		_lens.dof_blur_far_enabled = true
		_lens.dof_blur_far_distance = distance * 1.1
		_lens.dof_blur_far_transition = distance * 0.3
		_lens.dof_blur_near_enabled = true
		_lens.dof_blur_near_distance = distance * 0.88
		_lens.dof_blur_near_transition = distance * 0.2
		_lens.dof_blur_amount = 0.06

static func _blend_light(light: Light3D, values: Dictionary, prefix: String, t: float) -> void:
	light.light_color = light.light_color.lerp(values.get(prefix + "_color", light.light_color), t)
	light.light_energy = lerpf(light.light_energy, values[prefix + "_energy"], t)

func _switch_effects(values: Dictionary) -> void:
	environment.sky = sky if values["real_sky"] or values["sky_ambient"] else null
	environment.background_mode = Environment.BG_SKY if values["real_sky"] else Environment.BG_COLOR
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_SKY if values["sky_ambient"] else Environment.AMBIENT_SOURCE_COLOR
	_matte.switch(values["planar"])
	_grade.visible = not values["grade"].is_empty()
	for tone: String in values["grade"]:
		_grade.material.set_shader_parameter(tone, values["grade"][tone])
	environment.tonemap_mode = values["tonemap"]
	environment.ssao_enabled = values["corner_shade"] > 0.0
	environment.ssao_radius = 1.2
	environment.ssao_intensity = values["corner_shade"]
	environment.ssil_enabled = values["bounce"]
	environment.ssil_radius = 4.0
	environment.volumetric_fog_enabled = values["haze"] > 0.0
	environment.volumetric_fog_density = values["haze"]
	environment.volumetric_fog_length = 70.0
	environment.volumetric_fog_anisotropy = 0.55 # brighter when looking toward the sun
	environment.volumetric_fog_ambient_inject = 0.25
	sun.shadow_blur = values["shadow_blur"]
	fill.rotation_degrees = values["fill_rotation"]
