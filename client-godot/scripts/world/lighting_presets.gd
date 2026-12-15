extends RefCounted

## Presets de iluminação 2.5D / HD-2D para Godot 4.8 Forward+:
## - Tonemapping AgX (evita estouro branco e preserva saturação)
## - Contraste de temperatura: Key Light quente vs Sombras/Ambiente frias + Fill Light suave
## - Glow seletivo apenas acima do HDR threshold (glow_bloom = 0.0 para não lavar a cena)
## - Fog de profundidade (começa longe da câmera, mantendo a área de jogo cristalina)
## - Sombras de 2 cascatas otimizadas (cortam draw calls/triângulos pela metade)

static func create_world_environment() -> Environment:
	var env := Environment.new()
	var sky := Sky.new()
	var sky_mat := ProceduralSkyMaterial.new()
	sky.sky_material = sky_mat
	env.background_mode = Environment.BG_SKY
	env.sky = sky

	# Ambiente controlado por cor (temperatura fria nas sombras) com leve contribuição do céu
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_sky_contribution = 0.20

	# AgX preserva cores ricas sem estourar brancos como Linear/ACES exagerado
	env.tonemap_mode = Environment.TONE_MAPPER_AGX
	env.tonemap_exposure = 0.96

	# Color grading sutil de jogo estilizado
	env.adjustment_enabled = true
	env.adjustment_brightness = 1.0
	env.adjustment_contrast = 1.07
	env.adjustment_saturation = 1.12

	# Glow ESTRITAMENTE seletivo (apenas emissivos > 1.15 HDR brilham; bloom=0 evita véu branco)
	env.glow_enabled = true
	env.glow_normalized = true
	env.glow_intensity = 0.55
	env.glow_strength = 0.85
	env.glow_bloom = 0.0
	env.glow_hdr_threshold = 1.15
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_ADDITIVE

	# SSAO discreto para ancorar bases de casas e objetos no chão sem sujar
	env.ssao_enabled = true
	env.ssao_radius = 0.85
	env.ssao_intensity = 0.85

	# Fog de profundidade (só aparece no horizonte, nunca lava o centro)
	env.fog_enabled = true
	env.fog_mode = Environment.FOG_MODE_DEPTH
	env.fog_depth_begin = 36.0
	env.fog_depth_end = 105.0
	env.fog_density = 0.45
	return env

static func configure_sun(sun: DirectionalLight3D) -> void:
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sun.directional_shadow_split_1 = 0.25
	sun.directional_shadow_max_distance = 56.0
	sun.shadow_bias = 0.04
	sun.shadow_normal_bias = 1.4
	sun.shadow_blur = 1.6

static func create_fill_light() -> DirectionalLight3D:
	# Luz de preenchimento oposta ao sol (sem sombra): dá volume sem apagar sombras
	var fill := DirectionalLight3D.new()
	fill.shadow_enabled = false
	fill.light_color = Color(0.55, 0.72, 1.0)
	fill.light_energy = 0.22
	fill.rotation_degrees = Vector3(-35.0, 145.0, 0.0)
	return fill

static func apply_reino_time(env: Environment, sun: DirectionalLight3D, fill: DirectionalLight3D, lamps: Array[OmniLight3D], mode: String) -> void:
	var sky_mat := env.sky.sky_material as ProceduralSkyMaterial
	match mode:
		"sunset":
			# Golden Hour: sol âmbar baixo vs sombras violeta-azuladas
			sun.light_color = Color(1.0, 0.58, 0.28)
			sun.light_energy = 1.25
			sun.rotation_degrees = Vector3(-22.0, -52.0, 0.0)
			fill.light_color = Color(0.45, 0.38, 0.75)
			fill.light_energy = 0.26
			env.ambient_light_color = Color(0.28, 0.22, 0.42)
			env.ambient_light_energy = 0.48
			env.tonemap_exposure = 0.94
			sky_mat.sky_top_color = Color(0.22, 0.24, 0.48)
			sky_mat.sky_horizon_color = Color(0.92, 0.52, 0.30)
			env.fog_light_color = Color(0.84, 0.50, 0.36)
			env.fog_depth_begin = 30.0
			env.fog_depth_end = 92.0
			for l in lamps:
				l.light_energy = 2.4
				l.visible = true
		"night":
			# Noite Mágica: luar frio prateado vs bolsões quentes dos postes/forja/portal
			sun.light_color = Color(0.46, 0.64, 1.0)
			sun.light_energy = 0.36
			sun.rotation_degrees = Vector3(-52.0, 38.0, 0.0)
			fill.light_color = Color(0.22, 0.32, 0.58)
			fill.light_energy = 0.16
			env.ambient_light_color = Color(0.10, 0.14, 0.26)
			env.ambient_light_energy = 0.36
			env.tonemap_exposure = 1.02
			sky_mat.sky_top_color = Color(0.03, 0.05, 0.12)
			sky_mat.sky_horizon_color = Color(0.08, 0.12, 0.24)
			env.fog_light_color = Color(0.07, 0.10, 0.20)
			env.fog_depth_begin = 26.0
			env.fog_depth_end = 82.0
			for l in lamps:
				l.light_energy = 4.2
				l.visible = true
		_:
			# Dia Dourado nítido: sol quente moderado vs sombras azul-ardósia frias
			sun.light_color = Color(1.0, 0.93, 0.78)
			sun.light_energy = 1.05
			sun.rotation_degrees = Vector3(-46.0, -34.0, 0.0)
			fill.light_color = Color(0.56, 0.74, 1.0)
			fill.light_energy = 0.22
			env.ambient_light_color = Color(0.30, 0.42, 0.60)
			env.ambient_light_energy = 0.46
			env.tonemap_exposure = 0.94
			sky_mat.sky_top_color = Color(0.26, 0.56, 0.88)
			sky_mat.sky_horizon_color = Color(0.68, 0.82, 0.94)
			env.fog_light_color = Color(0.66, 0.80, 0.92)
			env.fog_depth_begin = 38.0
			env.fog_depth_end = 108.0
			for l in lamps:
				l.light_energy = 0.0
				l.visible = false

static func create_limbo_environment() -> Environment:
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.04, 0.04, 0.09)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.32, 0.36, 0.58)
	env.ambient_light_energy = 0.65
	env.tonemap_mode = Environment.TONE_MAPPER_AGX
	env.tonemap_exposure = 1.0
	env.adjustment_enabled = true
	env.adjustment_contrast = 1.08
	env.adjustment_saturation = 1.12
	env.glow_enabled = true
	env.glow_normalized = true
	env.glow_intensity = 0.6
	env.glow_strength = 0.9
	env.glow_bloom = 0.0
	env.glow_hdr_threshold = 1.15
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_ADDITIVE
	env.fog_enabled = true
	env.fog_mode = Environment.FOG_MODE_DEPTH
	env.fog_light_color = Color(0.06, 0.05, 0.14)
	env.fog_depth_begin = 28.0
	env.fog_depth_end = 78.0
	env.fog_density = 0.65
	return env

static func create_contact_shadow(radius: float = 0.55) -> MeshInstance3D:
	# Sombra de contato macia no chão para ancorar sprites 2D no terreno 3D
	var img := Image.create(32, 32, false, Image.FORMAT_RGBA8)
	for y in range(32):
		for x in range(32):
			var d := Vector2((x - 15.5) / 15.5, (y - 15.5) / 15.5).length()
			var a := clampf(1.0 - d * d, 0.0, 1.0) * 0.42
			img.set_pixel(x, y, Color(0.02, 0.03, 0.08, a))
	var tex := ImageTexture.create_from_image(img)
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.albedo_texture = tex
	mat.no_depth_test = false

	var mi := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(radius * 2.0, radius * 2.0)
	mi.mesh = plane
	mi.material_override = mat
	mi.position.y = 0.02
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi

static func make_matte_sprite_material(tex: Texture2D) -> StandardMaterial3D:
	# Material fosco sem brilho plástico para Sprite3D sob luzes 3D
	var mat := StandardMaterial3D.new()
	mat.albedo_texture = tex
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	mat.alpha_scissor_threshold = 0.45
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat.roughness = 1.0
	mat.metallic = 0.0
	mat.specular_mode = BaseMaterial3D.SPECULAR_DISABLED
	mat.vertex_color_use_as_albedo = true
	return mat
