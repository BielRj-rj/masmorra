class_name NenAuraVfx
extends Node3D

## The Nen aura around a 3D body (Style Bible: "the character is the clean canvas; the aura is the show", and the type
## is told apart by shape and rhythm, never by color). Every player picks the color; each of the six types of the
## Aura Hexagon has its own signature on top of a shared rising haze:
## - fortificacao: dense flames hugging the body;     - emissao: pulses that spread out from the body;
## - transmutacao: sharp electric sparks;            - manipulacao: wisps orbiting around the body;
## - conjuracao: seals rising slowly;                 - especializacao: irregular bursts.
## It follows the hips (follow_bone) so it stays on the body through lunges and rolls. Its level is low in the
## relaxed stance (Ten) and full when the weapon is drawn (Ren). Child of the body, in the body's own units (meters
## of the model, feet at 0). Textures: Kenney Particle Pack (CC0).

const TEXTURES_FOLDER := "res://assets/vfx/nen/textures/"
const OVERLAY_SHADER := preload("res://assets/vfx/nen/nen_aura.gdshader")
const RELAXED_LEVEL := 0.3 # Ten: the aura is there, quiet
const COMBAT_LEVEL := 1.0 # Ren: the aura flares
const OVERLAY_INTENSITY := 0.14 # body rim at full level: a thin edge glow, the clothes keep their own colors
const LIGHT_ENERGY := 0.45
const PULSE_SECONDS := 1.15 # emissao: one ground pulse every this long
const PULSE_MAX_RADIUS := 1.6
const SEAL_TEXTURES: Array[String] = ["circle_02", "star_03", "circle_02"] # conjuracao: one level seal per entry
const SEAL_SECONDS := 2.2 # a seal takes this long to rise from the feet to the chest
const SEAL_SIZE := 1.15
const SEAL_BRIGHTNESS := 1.6 # brighter than 1 so the rings read on dark floors

## Shared by every type: thin vapor rising off the body.
const HAZE := {
	"texture": "smoke_04", "amount": 22, "lifetime": 1.1, "size": 0.75,
	"shape": "box", "extents": Vector3(0.24, 0.5, 0.18), "center_height": 0.5,
	"direction": Vector3.UP, "spread": 10.0, "velocity": Vector2(0.15, 0.35), "gravity": Vector3(0, 0.2, 0),
	"scale": Vector2(0.6, 1.1), "alpha": 0.3,
}

## Signature layers per aura type (AuraHex.AURAS ids). Heights are fractions of the body height.
const SIGNATURES := {
	"fortificacao": [
		{"texture": "flame_02", "amount": 70, "lifetime": 0.55, "size": 0.6,
			"shape": "box", "extents": Vector3(0.24, 0.48, 0.16), "center_height": 0.48,
			"direction": Vector3.UP, "spread": 8.0, "velocity": Vector2(0.4, 0.8), "gravity": Vector3(0, 0.9, 0),
			"scale": Vector2(0.7, 1.2), "alpha": 0.9},
	],
	"emissao": [
		{"texture": "star_07", "amount": 26, "lifetime": 0.7, "size": 0.36,
			"shape": "sphere", "radius": 0.18, "center_height": 0.55,
			"direction": Vector3.UP, "spread": 180.0, "velocity": Vector2(0.0, 0.1), "radial": Vector2(1.4, 2.2),
			"gravity": Vector3.ZERO, "scale": Vector2(0.6, 1.0), "alpha": 0.85},
	],
	"transmutacao": [
		{"texture": "spark_01", "amount": 40, "lifetime": 0.2, "size": 0.55, "explosiveness": 0.55,
			"shape": "box", "extents": Vector3(0.28, 0.5, 0.2), "center_height": 0.52,
			"direction": Vector3.UP, "spread": 180.0, "velocity": Vector2(0.2, 0.9), "gravity": Vector3.ZERO,
			"scale": Vector2(0.5, 1.2), "alpha": 1.0, "random_angle": true},
		{"texture": "spark_05", "amount": 14, "lifetime": 0.15, "size": 0.8, "explosiveness": 0.7,
			"shape": "box", "extents": Vector3(0.3, 0.5, 0.22), "center_height": 0.55,
			"direction": Vector3.UP, "spread": 180.0, "velocity": Vector2(0.0, 0.2), "gravity": Vector3.ZERO,
			"scale": Vector2(0.6, 1.0), "alpha": 0.9, "random_angle": true},
	],
	"manipulacao": [
		{"texture": "twirl_02", "amount": 9, "lifetime": 2.4, "size": 0.45,
			"shape": "ring", "radius": 0.62, "center_height": 0.45,
			"direction": Vector3.UP, "spread": 4.0, "velocity": Vector2(0.05, 0.15), "gravity": Vector3.ZERO,
			"scale": Vector2(0.8, 1.1), "alpha": 0.85, "spin": 1.6},
		{"texture": "light_01", "amount": 16, "lifetime": 1.6, "size": 0.24,
			"shape": "ring", "radius": 0.55, "center_height": 0.7,
			"direction": Vector3.UP, "spread": 4.0, "velocity": Vector2(0.0, 0.1), "gravity": Vector3.ZERO,
			"scale": Vector2(0.7, 1.0), "alpha": 0.9, "spin": -1.1},
	],
	"conjuracao": [
		# Motes rising with the seals (the seals themselves are level planes, see _add_seals).
		{"texture": "light_01", "amount": 14, "lifetime": 1.4, "size": 0.16,
			"shape": "ring", "radius": 0.45, "center_height": 0.05,
			"direction": Vector3.UP, "spread": 0.0, "velocity": Vector2(0.6, 0.9), "gravity": Vector3.ZERO,
			"scale": Vector2(0.7, 1.0), "alpha": 0.9},
	],
	"especializacao": [
		{"texture": "magic_04", "amount": 34, "lifetime": 0.55, "size": 0.8, "explosiveness": 0.9,
			"randomness": 0.6, "shape": "sphere", "radius": 0.25, "center_height": 0.55,
			"direction": Vector3.UP, "spread": 180.0, "velocity": Vector2(1.2, 2.6), "gravity": Vector3(0, -0.6, 0),
			"scale": Vector2(0.3, 1.4), "alpha": 1.0, "random_angle": true},
	],
}

var aura_id: String = ""
var color: Color = Color.WHITE
var level: float = RELAXED_LEVEL
var body_height: float = 1.78
var layers: Array[GPUParticles3D] = [] # every particle layer of the current type (haze first)
var overlay_material: ShaderMaterial
var _draw_materials: Array[StandardMaterial3D] = []
var _layer_alphas: Array[float] = []
var _spinners: Array[Node3D] = []
var _spin_speeds: Array[float] = []
var _pulse: MeshInstance3D
var _pulse_material: StandardMaterial3D
var _pulse_time := 0.0
var _seals: Array[MeshInstance3D] = []
var _seal_time := 0.0
var _light: OmniLight3D
var _follow_skeleton: Skeleton3D # the aura stays over this bone (the hips) as the body leans, lunges and rolls
var _follow_bone := -1

## Builds the effect of that aura type in that color, for a body that tall (meters).
func setup(new_aura_id: String, new_color: Color, height: float) -> void:
	body_height = height
	aura_id = new_aura_id if SIGNATURES.has(new_aura_id) else "fortificacao"
	color = new_color
	_clear()
	_add_layer(HAZE)
	for spec: Dictionary in SIGNATURES[aura_id]:
		_add_layer(spec)
	if aura_id == "emissao":
		_add_pulse()
	if aura_id == "conjuracao":
		_add_seals()
	_light = OmniLight3D.new()
	_light.position.y = body_height * 0.55
	_light.omni_range = body_height * 1.3
	_light.shadow_enabled = false
	add_child(_light)
	if overlay_material == null:
		overlay_material = ShaderMaterial.new()
		overlay_material.shader = OVERLAY_SHADER
		overlay_material.set_shader_parameter("rim_power", 4.5)
	set_color(color)
	set_level(level)

## Keeps the aura over that bone of the body (horizontally; it stays upright and on the ground).
func follow_bone(skeleton: Skeleton3D, bone_name: String) -> void:
	_follow_skeleton = skeleton
	_follow_bone = skeleton.find_bone(bone_name) if skeleton != null else -1

## Another color, same shape.
func set_color(new_color: Color) -> void:
	color = new_color
	for i in _draw_materials.size():
		_draw_materials[i].albedo_color = Color(color.r, color.g, color.b, _layer_alphas[i] * _alpha_for(level))
	if _pulse_material:
		_pulse_material.albedo_color = Color(color.r, color.g, color.b, 0.0)
	for seal in _seals:
		(seal.mesh.surface_get_material(0) as StandardMaterial3D).albedo_color = Color(color.r * SEAL_BRIGHTNESS, color.g * SEAL_BRIGHTNESS, color.b * SEAL_BRIGHTNESS, 0.0)
	if _light:
		_light.light_color = color
	if overlay_material:
		overlay_material.set_shader_parameter("aura_color", color)

## 0 = off, RELAXED_LEVEL = Ten, COMBAT_LEVEL = Ren.
func set_level(new_level: float) -> void:
	level = clampf(new_level, 0.0, 1.0)
	for layer in layers:
		layer.amount_ratio = maxf(level, 0.001)
		layer.emitting = level > 0.01
	for i in _draw_materials.size():
		_draw_materials[i].albedo_color.a = _layer_alphas[i] * _alpha_for(level)
	if _light:
		_light.light_energy = LIGHT_ENERGY * level
	if overlay_material:
		# The body rim only shows in Ren: in Ten the body stays clean.
		overlay_material.set_shader_parameter("intensity", OVERLAY_INTENSITY * smoothstep(RELAXED_LEVEL, COMBAT_LEVEL, level))

## Puts the body rim on every mesh under that node (call again when pieces are put on or taken off).
func apply_overlay(root: Node) -> void:
	for mesh: MeshInstance3D in root.find_children("*", "MeshInstance3D", true, false):
		if not is_ancestor_of(mesh):
			mesh.material_overlay = overlay_material

static func remove_overlay(root: Node) -> void:
	for mesh: MeshInstance3D in root.find_children("*", "MeshInstance3D", true, false):
		mesh.material_overlay = null

func _process(delta: float) -> void:
	if _follow_skeleton != null and _follow_bone >= 0 and get_parent() is Node3D:
		var bone_world := _follow_skeleton.global_transform * _follow_skeleton.get_bone_global_pose(_follow_bone).origin
		var local := (get_parent() as Node3D).global_transform.affine_inverse() * bone_world
		position = Vector3(local.x, 0.0, local.z)
	for i in _spinners.size():
		_spinners[i].rotation.y += _spin_speeds[i] * delta
	if _pulse != null:
		_pulse_time = fmod(_pulse_time + delta, PULSE_SECONDS)
		var progress := _pulse_time / PULSE_SECONDS
		var radius := lerpf(0.2, PULSE_MAX_RADIUS, 1.0 - pow(1.0 - progress, 2.0))
		_pulse.scale = Vector3(radius, 1.0, radius)
		_pulse_material.albedo_color.a = (1.0 - progress) * 0.85 * _alpha_for(level)
	if not _seals.is_empty():
		_seal_time += delta
		for i in _seals.size():
			var phase := fmod(_seal_time / SEAL_SECONDS + float(i) / _seals.size(), 1.0)
			var seal := _seals[i]
			seal.position.y = lerpf(0.03, body_height * 0.8, phase)
			var size := lerpf(1.0, 0.55, phase)
			seal.scale = Vector3(size, 1.0, size)
			seal.rotation.y += (0.8 if i % 2 == 0 else -0.8) * delta
			(seal.mesh.surface_get_material(0) as StandardMaterial3D).albedo_color.a = sin(phase * PI) * 0.95 * _alpha_for(level)

## Alpha of the particles at a level: never fully gone while the aura is on, so Ten still reads.
static func _alpha_for(at_level: float) -> float:
	return 0.0 if at_level <= 0.01 else lerpf(0.45, 1.0, at_level)

func _clear() -> void:
	for child in get_children():
		child.queue_free()
	layers.clear()
	_draw_materials.clear()
	_layer_alphas.clear()
	_spinners.clear()
	_spin_speeds.clear()
	_pulse = null
	_pulse_material = null
	_seals.clear()
	_light = null

func _add_layer(spec: Dictionary) -> void:
	var holder := Node3D.new()
	holder.position.y = body_height * float(spec["center_height"])
	add_child(holder)
	if spec.has("spin"):
		_spinners.append(holder)
		_spin_speeds.append(float(spec["spin"]))
	var particles := GPUParticles3D.new()
	particles.amount = int(spec["amount"])
	particles.lifetime = float(spec["lifetime"])
	particles.explosiveness = float(spec.get("explosiveness", 0.0))
	particles.randomness = float(spec.get("randomness", 0.2))
	particles.local_coords = true # the aura moves with the body
	particles.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	particles.visibility_aabb = AABB(Vector3(-1.5, -body_height, -1.5), Vector3(3.0, body_height * 2.0, 3.0))
	particles.process_material = _process_material(spec)
	var quad := QuadMesh.new()
	quad.size = Vector2.ONE * float(spec["size"])
	var draw := StandardMaterial3D.new()
	draw.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	draw.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	draw.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	draw.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	draw.vertex_color_use_as_albedo = true
	draw.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	draw.albedo_texture = load(TEXTURES_FOLDER + str(spec["texture"]) + ".png")
	quad.material = draw
	particles.draw_pass_1 = quad
	holder.add_child(particles)
	layers.append(particles)
	_draw_materials.append(draw)
	_layer_alphas.append(float(spec.get("alpha", 1.0)))

func _process_material(spec: Dictionary) -> ParticleProcessMaterial:
	var process := ParticleProcessMaterial.new()
	match str(spec["shape"]):
		"box":
			process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
			process.emission_box_extents = spec["extents"] * (body_height / 1.78)
		"sphere":
			process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
			process.emission_sphere_radius = float(spec["radius"])
		"ring":
			process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_RING
			process.emission_ring_axis = Vector3.UP
			process.emission_ring_radius = float(spec["radius"])
			process.emission_ring_inner_radius = float(spec["radius"]) * 0.85
			process.emission_ring_height = 0.05
	process.direction = spec["direction"]
	process.spread = float(spec["spread"])
	var velocity: Vector2 = spec["velocity"]
	process.initial_velocity_min = velocity.x
	process.initial_velocity_max = velocity.y
	if spec.has("radial"):
		var radial: Vector2 = spec["radial"]
		process.radial_velocity_min = radial.x
		process.radial_velocity_max = radial.y
	process.gravity = spec["gravity"]
	var scale_range: Vector2 = spec["scale"]
	process.scale_min = scale_range.x
	process.scale_max = scale_range.y
	if spec.get("random_angle", false):
		process.angle_min = -180.0
		process.angle_max = 180.0
	# Fade in fast, fade out over the life; the color itself comes from the draw material (the player's color).
	var ramp := Gradient.new()
	ramp.set_color(0, Color(1, 1, 1, 0))
	ramp.set_color(1, Color(1, 1, 1, 0))
	ramp.add_point(0.15, Color(1, 1, 1, 1))
	ramp.add_point(0.6, Color(1, 1, 1, 0.7))
	var ramp_texture := GradientTexture1D.new()
	ramp_texture.gradient = ramp
	process.color_ramp = ramp_texture
	var shrink := Curve.new()
	shrink.add_point(Vector2(0.0, 0.6))
	shrink.add_point(Vector2(0.3, 1.0))
	shrink.add_point(Vector2(1.0, 0.75))
	var shrink_texture := CurveTexture.new()
	shrink_texture.curve = shrink
	process.scale_curve = shrink_texture
	return process

func _add_pulse() -> void:
	_pulse = MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(2.0, 2.0)
	_pulse_material = StandardMaterial3D.new()
	_pulse_material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_pulse_material.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	_pulse_material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_pulse_material.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	_pulse_material.albedo_texture = load(TEXTURES_FOLDER + "circle_03.png")
	plane.material = _pulse_material
	_pulse.mesh = plane
	_pulse.position.y = 0.06
	_pulse.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_pulse)

## conjuracao: summoning rings lying level, rising from the feet to the chest one after the other.
func _add_seals() -> void:
	for texture_name in SEAL_TEXTURES:
		var plane := PlaneMesh.new()
		plane.size = Vector2.ONE * SEAL_SIZE
		var material := StandardMaterial3D.new()
		material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		material.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		material.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
		material.cull_mode = BaseMaterial3D.CULL_DISABLED
		material.albedo_texture = load(TEXTURES_FOLDER + texture_name + ".png")
		plane.material = material
		var seal := MeshInstance3D.new()
		seal.mesh = plane
		seal.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(seal)
		_seals.append(seal)
