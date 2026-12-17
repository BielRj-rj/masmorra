class_name PlanarMatte
extends Node

## Gives every lit, opaque surface under `world` the chiselled matte look (planar_matte.gdshader) while it is on, and
## the original materials back when it is turned off. Bodies and pieces that appear meanwhile are converted too.
## The planar body (PlayerBody.PLANAR_VARIANT) keeps the look under every light: it is what tells it from its source.

const SHADER := preload("res://shaders/planar_matte.gdshader")
const SHADOW_SIZE := 4096 # the clean-cut shadows show every step of a coarser map
const HAIR_DARKENING := 0.45
## Organic, smooth meshes show a hard light edge as a jagged line: characters get a softer one and a brighter blue shade.
const CHARACTER_LIGHT := {"shadow_cut": 0.18, "shadow_softness": 0.32, "shadow_tint": Color(0.6, 0.7, 0.88), "shadow_fill": 0.34, "rim_strength": 0.1}
## How each kind of material answers the light. A mesh names its own in the metadata PlayerBody.SURFACE.
const SURFACES := {
	"scenery": {"matte_roughness": 0.88, "specular_level": 0.2, "roughness_patches": 0.05},
	"cloth": {"matte_roughness": 0.84, "specular_level": 0.22},
	"leather": {"matte_roughness": 0.47, "specular_level": 0.48},
	"skin": {"matte_roughness": 0.57, "specular_level": 0.36, "skin_scatter": 0.15, "shadow_tint": Color(0.78, 0.7, 0.74)},
	"hair": {"matte_roughness": 0.48, "specular_level": 0.25, "hair_sheen": 0.35},
	"brows": {"matte_roughness": 0.8, "specular_level": 0.1},
	"eyes": {"matte_roughness": 0.35, "specular_level": 0.35, "shade_relief": 0.45}, # the sclera stays readable under the brow
	"metal": {"matte_roughness": 0.36, "specular_level": 0.5, "metalness": 0.82},
}
const SKIN_MESHES := "Slot_" # the base body's parts
const NAMED_SURFACE := "Planar_" # material name: this, a key of SURFACES, "_" and any part name
const METALLIC_FROM := 0.6 # a source material this metallic is metal
const CHARACTER_RELIEF := 0.8 # large folds and seams of the clothes, the planes of the face
const FACE_MESHES: Array[String] = ["Slot_Head", "Eyes", "Eyebrows"] # their textures stay sharp
const EYES_MESH := "Eyes"
const GROUP := "planar_matte"
const ORIGINAL := "planar_original" # metadata: surface -> the override it had

var world: Node
var is_on := false
var _converted: Dictionary = {} # source material + use -> ShaderMaterial, so meshes keep sharing materials

## For scenes without LightingStyles (the Lobby, the character creator): off, it still paints the planar body.
static func over(scene: Node) -> PlanarMatte:
	var matte := PlanarMatte.new()
	matte.world = scene
	return matte

func _ready() -> void:
	add_to_group(GROUP)
	get_tree().node_added.connect(_on_node_added)
	for mesh: MeshInstance3D in world.find_children("*", "MeshInstance3D", true, false):
		_convert_later.call_deferred(mesh.get_instance_id())

func switch(on: bool) -> void:
	if on == is_on or world == null:
		return
	is_on = on
	RenderingServer.directional_soft_shadow_filter_set_quality(RenderingServer.SHADOW_QUALITY_SOFT_HIGH if on else int(ProjectSettings.get_setting("rendering/lights_and_shadows/directional_shadow/soft_shadow_filter_quality")))
	RenderingServer.directional_shadow_atlas_set_size(SHADOW_SIZE if on else int(ProjectSettings.get_setting("rendering/lights_and_shadows/directional_shadow/size")), true)
	for mesh: MeshInstance3D in world.find_children("*", "MeshInstance3D", true, false):
		if on:
			_convert(mesh)
		elif not _is_of_planar_body(mesh):
			_restore(mesh)
	if not on:
		_converted.clear()

func _on_node_added(node: Node) -> void:
	if node is MeshInstance3D and world.is_ancestor_of(node):
		_convert_later.call_deferred(node.get_instance_id())

func _convert_later(mesh_id: int) -> void:
	var mesh := instance_from_id(mesh_id) as MeshInstance3D # it may be gone already
	if mesh != null:
		_convert(mesh)

func _convert(mesh: MeshInstance3D) -> void:
	if mesh.mesh == null or mesh.has_meta(ORIGINAL) or not (is_on or _is_of_planar_body(mesh)):
		return
	var originals := {}
	if mesh.material_override != null:
		var converted := _matte(mesh.material_override, mesh)
		if converted != null:
			originals[-1] = mesh.material_override
			mesh.material_override = converted
	else:
		for surface in mesh.mesh.get_surface_count():
			var converted := _matte(mesh.get_active_material(surface), mesh)
			if converted != null:
				originals[surface] = mesh.get_surface_override_material(surface)
				mesh.set_surface_override_material(surface, converted)
	mesh.set_meta(ORIGINAL, originals)

static func _surface_of(mesh: MeshInstance3D, source: BaseMaterial3D, is_character: bool) -> String:
	if mesh.has_meta(PlayerBody.SURFACE):
		return mesh.get_meta(PlayerBody.SURFACE)
	if source == null:
		return "hair"
	if source.resource_name.begins_with(NAMED_SURFACE): # imported characters say it in the material: Planar_leather_belt
		return source.resource_name.get_slice("_", 1)
	if source.metallic > METALLIC_FROM and source.metallic_texture == null:
		return "metal"
	if mesh.name == EYES_MESH:
		return "eyes"
	if str(mesh.name).begins_with(SKIN_MESHES):
		return "skin"
	return "cloth" if is_character else "scenery"

static func _set_all(material: ShaderMaterial, parameters: Dictionary) -> void:
	for parameter: String in parameters:
		material.set_shader_parameter(parameter, parameters[parameter])

static func _is_of_planar_body(mesh: MeshInstance3D) -> bool:
	var ancestor := mesh.get_parent()
	while ancestor != null and not ancestor is PlayerBody:
		ancestor = ancestor.get_parent()
	return ancestor != null and (ancestor as PlayerBody).variant == PlayerBody.PLANAR_VARIANT

## For a mesh whose metadata changed after it was converted (gloves put on or taken off).
func repaint(mesh: MeshInstance3D) -> void:
	if world.is_ancestor_of(mesh):
		_restore(mesh)
		_convert(mesh)

func _restore(mesh: MeshInstance3D) -> void:
	if not mesh.has_meta(ORIGINAL):
		return
	var originals: Dictionary = mesh.get_meta(ORIGINAL)
	for surface: int in originals:
		if surface < 0:
			mesh.material_override = originals[surface]
		else:
			mesh.set_surface_override_material(surface, originals[surface])
	mesh.remove_meta(ORIGINAL)

## The matte version of a material; null for what should stay as it is (glowing, see-through or special materials).
func _matte(material: Material, mesh: MeshInstance3D) -> ShaderMaterial:
	var is_hair: bool = material is ShaderMaterial and material.shader == PlayerBody.HAIR_TINT_SHADER
	var source := material as BaseMaterial3D
	if source == null and not is_hair:
		return null
	if source != null and (source.shading_mode == BaseMaterial3D.SHADING_MODE_UNSHADED or source.emission_enabled or source.transparency == BaseMaterial3D.TRANSPARENCY_ALPHA):
		return null
	var is_character := mesh.get_layer_mask_value(LightingStyles.CHARACTER_LAYER)
	var block: Color = mesh.get_meta(PlayerBody.BLOCK_COLOR, Color(1, 1, 1, 0))
	var trim: Color = mesh.get_meta(PlayerBody.TRIM_COLOR, Color(1, 1, 1, 0))
	var face_mesh: String = str(mesh.name) if FACE_MESHES.has(str(mesh.name)) else ""
	var surface := _surface_of(mesh, source, is_character)
	var leather: Color = mesh.get_meta(PlayerBody.LEATHER_COLOR, Color(1, 1, 1, 0))
	var metal: Color = mesh.get_meta(PlayerBody.METAL_COLOR, Color(1, 1, 1, 0))
	var key := "%d %s %s %s %s %s %s %s" % [material.get_instance_id(), is_character, block, trim, face_mesh, surface, leather, metal]
	if _converted.has(key):
		return _converted[key]
	var matte := ShaderMaterial.new()
	matte.shader = SHADER
	matte.set_shader_parameter("is_character", is_character)
	matte.set_shader_parameter("block_color", block)
	matte.set_shader_parameter("trim_color", trim)
	matte.set_shader_parameter("sash_color", mesh.get_meta(PlayerBody.SASH_COLOR, Color(1, 1, 1, 0)))
	matte.set_shader_parameter("keep_detail", face_mesh != "")
	if is_character:
		_set_all(matte, CHARACTER_LIGHT)
	_set_all(matte, SURFACES[surface])
	if is_hair:
		var hair: Color = material.get_shader_parameter("hair_color")
		matte.set_shader_parameter("albedo_texture", material.get_shader_parameter("albedo_texture"))
		if block.a == 0.0:
			matte.set_shader_parameter("block_color", Color(hair.darkened(HAIR_DARKENING), 1.0))
		matte.set_shader_parameter("average_value", pow(float(material.get_shader_parameter("average_luminance")), 2.2))
	else:
		matte.set_shader_parameter("albedo_texture", source.albedo_texture)
		matte.set_shader_parameter("albedo_color", source.albedo_color)
		matte.set_shader_parameter("vertex_paint", source.vertex_color_use_as_albedo)
		matte.set_shader_parameter("cut_out", source.transparency != BaseMaterial3D.TRANSPARENCY_DISABLED)
		matte.set_shader_parameter("cut_threshold", source.alpha_scissor_threshold)
		if source.metallic_texture != null and source.metallic > METALLIC_FROM:
			matte.set_shader_parameter("metal_map", source.metallic_texture)
			if metal.a > 0.0:
				matte.set_shader_parameter("metal_color", metal)
		if leather.a > 0.0 and source.roughness_texture != null:
			matte.set_shader_parameter("roughness_map", source.roughness_texture)
			matte.set_shader_parameter("leather_color", leather)
			matte.set_shader_parameter("leather_roughness", SURFACES["leather"]["matte_roughness"])
			matte.set_shader_parameter("leather_specular", SURFACES["leather"]["specular_level"])
		if source.normal_enabled and source.normal_texture != null:
			matte.set_shader_parameter("normal_texture", source.normal_texture)
			matte.set_shader_parameter("relief", CHARACTER_RELIEF if is_character else (0.45 if source.albedo_texture == null else 0.15))
	_converted[key] = matte
	return matte
