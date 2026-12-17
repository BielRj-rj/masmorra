class_name CharacterRig
extends Node3D

## Assembles a character from modular glTF parts on one shared skeleton and poses it from animation clips.

const ANIMATION_LIBRARIES := ["res://assets/forge3d/models/UAL1_Standard.glb", "res://assets/forge3d/models/UAL2_Standard.glb"]
const ToonShader := preload("res://shaders/forge/toon.gdshader")
const OutlineShader := preload("res://shaders/forge/outline.gdshader")

var skeleton: Skeleton3D
var player: AnimationPlayer
var outline_width: float = 0.008
var raw: bool = false # true keeps the models' own materials: no toon shading, no recolor, no outline
var style: Dictionary = {} # material defaults shared by every part: shading, rim, outline
var bone_scales: Dictionary = {} # stylized proportions, e.g. a slightly larger head

func build(recipe: Dictionary, keep_original_materials: bool = false) -> void:
	raw = keep_original_materials
	outline_width = float(recipe.get("outline_width", outline_width))
	bone_scales = recipe.get("bone_scales", {})
	style = recipe.get("style", {})
	var base: Node3D = load(ANIMATION_LIBRARIES[0]).instantiate()
	add_child(base)
	skeleton = base.find_children("*", "Skeleton3D", true, false)[0]
	player = base.find_children("*", "AnimationPlayer", true, false)[0]
	for mannequin in skeleton.find_children("*", "MeshInstance3D", true, false):
		mannequin.free()
	for i in range(1, ANIMATION_LIBRARIES.size()):
		_merge_animations(ANIMATION_LIBRARIES[i])
	for part: Dictionary in recipe["parts"]:
		add_part(part)

## Builds the character from exported files instead of source parts: an animated base body (.glb) whose skeleton
## every equippable piece binds to. Materials stay as exported (raw).
func build_from_files(base_file: String, recipe: Dictionary) -> void:
	raw = true
	bone_scales = recipe.get("bone_scales", {})
	var base: Node3D = load(base_file).instantiate()
	add_child(base)
	skeleton = base.find_children("*", "Skeleton3D", true, false)[0]
	player = base.find_children("*", "AnimationPlayer", true, false)[0]

## Binds every mesh of an exported piece (.glb on the same skeleton) to this character; returns the new meshes.
func attach_piece(file: String) -> Array[MeshInstance3D]:
	var source: Node = load(file).instantiate()
	var attached := attach_meshes_from(source, file)
	source.free()
	return attached

## Binds the skinned meshes of any scene on the same bone names to this skeleton; `origin` is kept as the
## "piece_file" meta so they can be told apart from the base body. The caller frees `source`.
func attach_meshes_from(source: Node, origin: String) -> Array[MeshInstance3D]:
	var attached: Array[MeshInstance3D] = []
	for mesh_node: MeshInstance3D in source.find_children("*", "MeshInstance3D", true, false):
		var instance := MeshInstance3D.new()
		instance.name = mesh_node.name
		instance.mesh = mesh_node.mesh
		instance.skin = _skin_bound_by_name(mesh_node)
		instance.set_layer_mask_value(LightingStyles.CHARACTER_LAYER, true)
		instance.set_meta("piece_file", origin)
		skeleton.add_child(instance)
		instance.skeleton = instance.get_path_to(skeleton)
		_soften_shading(instance.mesh)
		attached.append(instance)
	return attached

## Light fades around a body instead of stopping at a hard line: with a warm sun on one side and a cold sky on the
## other, that line split faces and torsos into two colors.
static func _soften_shading(mesh: Mesh) -> void:
	for surface in mesh.get_surface_count():
		var material := mesh.surface_get_material(surface) as BaseMaterial3D
		if material != null:
			material.diffuse_mode = BaseMaterial3D.DIFFUSE_LAMBERT_WRAP

## Skins point at bones by index in their own file's skeleton; a model with fewer bones (a four-fingered goblin)
## numbers them differently from this rig, so each bind is tied to the bone's name instead.
static func _skin_bound_by_name(mesh_node: MeshInstance3D) -> Skin:
	var source_skeleton := mesh_node.get_node_or_null(mesh_node.skeleton) as Skeleton3D
	if mesh_node.skin == null or source_skeleton == null:
		return mesh_node.skin
	var skin: Skin = mesh_node.skin.duplicate()
	for bind in skin.get_bind_count():
		var bone := skin.get_bind_bone(bind)
		if skin.get_bind_name(bind) == &"" and bone >= 0 and bone < source_skeleton.get_bone_count():
			skin.set_bind_name(bind, source_skeleton.get_bone_name(bone))
	return skin

func has_clip(clip: String) -> bool:
	return player.has_animation(clip)

func clip_length(clip: String) -> float:
	return player.get_animation(clip).length

func pose(clip: String, time: float) -> void:
	if player.current_animation != clip:
		player.play(clip, 0.0)
		player.pause()
	player.seek(time, true)
	apply_bone_scales()
	skeleton.force_update_all_bone_transforms()

## Stylized proportions are applied on top of whatever pose the animation produced.
func apply_bone_scales() -> void:
	for bone: String in bone_scales:
		skeleton.set_bone_pose_scale(skeleton.find_bone(bone), Vector3.ONE * float(bone_scales[bone]))
	skeleton.force_update_all_bone_transforms()

## Bone transform in character space (before the character is turned to a direction).
func bone_transform(bone: String) -> Transform3D:
	return skeleton.get_bone_global_pose(skeleton.find_bone(bone))

func bone_rest(bone: String) -> Transform3D:
	return skeleton.get_bone_global_rest(skeleton.find_bone(bone))

## Material for procedural pieces (cape, sword): toon shaded, or plain PBR when the character is raw.
func make_material(look: Dictionary) -> Material:
	if not raw:
		return make_toon_material(look)
	var material := StandardMaterial3D.new()
	material.albedo_color = Color(str(look.get("tint", "#ffffff")))
	var shine := float(look.get("metallic_shine", 0.0))
	material.metallic = shine * 0.9
	material.roughness = lerpf(0.85, 0.3, shine)
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	return material

func make_toon_material(part_look: Dictionary, texture: Texture2D = null) -> ShaderMaterial:
	var look: Dictionary = style.duplicate()
	look.merge(part_look, true)
	var material := ShaderMaterial.new()
	material.shader = ToonShader
	if texture:
		material.set_shader_parameter("albedo_texture", texture)
	material.set_shader_parameter("tint", Color(str(look.get("tint", "#ffffff"))))
	if look.has("green_to"):
		material.set_shader_parameter("green_to", Color(str(look["green_to"])))
		material.set_shader_parameter("green_swap", 1.0)
	for key: String in ["shade_color", "rim_color"]:
		if look.has(key):
			material.set_shader_parameter(key, Color(str(look[key])))
	for key: String in ["saturation", "recolor", "brightness", "rim_strength", "metallic_shine", "shade_softness", "flat_shading", "texture_blur"]:
		if look.has(key):
			material.set_shader_parameter(key, float(look[key]))
	var width := float(look.get("outline_width", outline_width))
	if width > 0.0:
		var outline := ShaderMaterial.new()
		outline.shader = OutlineShader
		outline.set_shader_parameter("width", width)
		outline.set_shader_parameter("color", Color(str(look.get("outline_color", "#120d1a"))))
		material.next_pass = outline
	return material

func _merge_animations(path: String) -> void:
	var source: Node = load(path).instantiate()
	var source_player: AnimationPlayer = source.find_children("*", "AnimationPlayer", true, false)[0]
	var library := player.get_animation_library("")
	for clip in source_player.get_animation_list():
		if not library.has_animation(clip):
			library.add_animation(clip, source_player.get_animation(clip))
	source.free()

## Adds one model's meshes to the shared skeleton; each mesh remembers its source file as "part_file".
func add_part(part: Dictionary) -> void:
	var source: Node = load("res://assets/forge3d/models/" + str(part["file"])).instantiate()
	var skipped: Array = part.get("skip_meshes", [])
	for mesh_node: MeshInstance3D in source.find_children("*", "MeshInstance3D", true, false):
		if skipped.has(str(mesh_node.name)):
			continue
		var mesh: ArrayMesh = mesh_node.mesh
		if part.has("keep_bones"):
			mesh = _keep_bones(mesh, mesh_node.skin, part["keep_bones"])
		var instance := MeshInstance3D.new()
		instance.name = mesh_node.name
		instance.mesh = mesh
		instance.skin = mesh_node.skin
		instance.set_meta("part_file", str(part["file"]))
		skeleton.add_child(instance)
		instance.skeleton = instance.get_path_to(skeleton)
		var look: Dictionary = part.get("mesh_looks", {}).get(str(mesh_node.name), part)
		for surface in mesh.get_surface_count():
			var original := mesh_node.mesh.surface_get_material(surface) as BaseMaterial3D
			if raw:
				mesh.surface_set_material(surface, original)
			else:
				instance.set_surface_override_material(surface, make_toon_material(look, original.albedo_texture if original else null))
	source.free()

## Cuts a skinned body into one mesh per body region (Body_Head, Body_Torso, Body_Pelvis, Body_Arms, Body_Hands,
## Body_Thighs, Body_Calves, Body_Feet), so a worn piece can hide just the skin under it. Each triangle goes to the
## region most of its vertices belong to, so the regions meet without gaps. Returns the region names.
func split_by_regions(body: MeshInstance3D) -> Array[String]:
	var triangles_by_region := {} # region -> {surface -> PackedInt32Array}
	var mesh: ArrayMesh = body.mesh
	for surface in mesh.get_surface_count():
		var arrays := mesh.surface_get_arrays(surface)
		var bones: PackedInt32Array = arrays[Mesh.ARRAY_BONES]
		var weights: PackedFloat32Array = arrays[Mesh.ARRAY_WEIGHTS]
		var vertex_count: int = arrays[Mesh.ARRAY_VERTEX].size()
		var influences := bones.size() / vertex_count
		var vertex_region := PackedStringArray()
		vertex_region.resize(vertex_count)
		for v in vertex_count:
			var strongest := v * influences
			for i in range(v * influences, (v + 1) * influences):
				if weights[i] > weights[strongest]:
					strongest = i
			vertex_region[v] = _body_region(str(body.skin.get_bind_name(bones[strongest])))
		var indices: PackedInt32Array = arrays[Mesh.ARRAY_INDEX]
		for t in range(0, indices.size(), 3):
			var a := vertex_region[indices[t]]
			var b := vertex_region[indices[t + 1]]
			var region := a if a == b or a == vertex_region[indices[t + 2]] else (b if b == vertex_region[indices[t + 2]] else a)
			var by_surface: Dictionary = triangles_by_region.get_or_add(region, {})
			var kept: PackedInt32Array = by_surface.get(surface, PackedInt32Array())
			kept.append_array(indices.slice(t, t + 3))
			by_surface[surface] = kept
	var regions: Array[String] = []
	for region: String in triangles_by_region:
		var part := ArrayMesh.new()
		for surface: int in triangles_by_region[region]:
			var arrays := mesh.surface_get_arrays(surface)
			arrays[Mesh.ARRAY_INDEX] = triangles_by_region[region][surface]
			for custom in range(Mesh.ARRAY_CUSTOM0, Mesh.ARRAY_CUSTOM3 + 1):
				arrays[custom] = null
			part.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
			part.surface_set_material(part.get_surface_count() - 1, mesh.surface_get_material(surface))
		var instance := MeshInstance3D.new()
		instance.name = "Body_" + region
		instance.mesh = part
		instance.skin = body.skin
		for surface in body.get_surface_override_material_count():
			if body.get_surface_override_material(surface):
				instance.set_surface_override_material(surface, body.get_surface_override_material(surface))
		instance.set_meta("part_file", body.get_meta("part_file", ""))
		skeleton.add_child(instance)
		instance.skeleton = instance.get_path_to(skeleton)
		regions.append(region)
	return regions

static func _body_region(bone: String) -> String:
	if bone in ["Head", "neck_01"]:
		return "Head"
	if bone == "pelvis":
		return "Pelvis"
	for prefix: String in ["upperarm", "lowerarm"]:
		if bone.begins_with(prefix):
			return "Arms"
	for prefix: String in ["hand", "thumb", "index", "middle", "ring", "pinky"]:
		if bone.begins_with(prefix):
			return "Hands"
	if bone.begins_with("thigh"):
		return "Thighs"
	if bone.begins_with("calf"):
		return "Calves"
	if bone.begins_with("foot") or bone.begins_with("ball"):
		return "Feet"
	return "Torso"

## Drops every triangle not driven by the given bones (e.g. keep only the head of a full body).
func _keep_bones(mesh: ArrayMesh, skin: Skin, kept: Array) -> ArrayMesh:
	var trimmed := ArrayMesh.new()
	for surface in mesh.get_surface_count():
		var arrays := mesh.surface_get_arrays(surface)
		var bones: PackedInt32Array = arrays[Mesh.ARRAY_BONES]
		var weights: PackedFloat32Array = arrays[Mesh.ARRAY_WEIGHTS]
		var vertex_count: int = arrays[Mesh.ARRAY_VERTEX].size()
		var influences := bones.size() / vertex_count
		var is_kept := PackedByteArray()
		is_kept.resize(vertex_count)
		for v in vertex_count:
			var strongest := v * influences
			for i in range(v * influences, (v + 1) * influences):
				if weights[i] > weights[strongest]:
					strongest = i
			is_kept[v] = 1 if kept.has(str(skin.get_bind_name(bones[strongest]))) else 0
		var indices := PackedInt32Array()
		var source_indices: PackedInt32Array = arrays[Mesh.ARRAY_INDEX]
		for t in range(0, source_indices.size(), 3):
			if is_kept[source_indices[t]] and is_kept[source_indices[t + 1]] and is_kept[source_indices[t + 2]]:
				indices.append_array(source_indices.slice(t, t + 3))
		arrays[Mesh.ARRAY_INDEX] = indices
		for custom in range(Mesh.ARRAY_CUSTOM0, Mesh.ARRAY_CUSTOM3 + 1):
			arrays[custom] = null
		trimmed.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	return trimmed
