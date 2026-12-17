class_name SkinMap
extends RefCounted

## Paints a PlayerBody in flat colours that ferramentas-arte/outfit-check/check_skin.py reads: one per zone of the
## skin, at half brightness where cloth covers that skin at rest, so skin that only motion brings out can be told
## from skin meant to be seen; hair is at half brightness where it stands out of a hood. Cloth, hair and background have their own colours. The pictures are taken in a viewport
## of its own, with no light, grading, antialiasing or scenery, so every pixel has exactly one of these colours.

const COLORS := {"head": Color.GREEN, "chest": Color.MAGENTA, "arms": Color.CYAN, "hands": Color.BLUE, "lower": Color.YELLOW, "hair": Color.WHITE}
const CLOTH := Color.RED
const BACKGROUND := Color.BLACK
const SLOT_ZONES := {"Slot_Head": "head", "Slot_Hair": "head", "Eyes": "head", "Eyebrows": "head", "Slot_Torso": "chest", "Slot_Hands": "hands", "Slot_Legs": "lower", "Slot_Feet": "lower"}
const ARMS_FROM := 0.26 # metres from the body's middle in the rest T-pose: the torso's skin past it is the arms'
const CLOTH_ON_SKIN := 0.06 # metres between skin and the cloth said to cover it
const GRID := 4 # as in skin_map.gdshader
const LAYER := 1 << 18
const SIZE := Vector2i(1280, 1080)
const DISTANCE := 5.0
const SKIN_SHADER := preload("res://tools/style_lab/skin_map.gdshader")

var viewport := SubViewport.new()
var camera := Camera3D.new()

func _init(host: Node) -> void:
	viewport.size = SIZE
	viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	viewport.positional_shadow_atlas_size = 0
	viewport.world_3d = host.get_viewport().find_world_3d()
	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = BACKGROUND
	environment.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	camera.environment = environment
	camera.attributes = CameraAttributesPractical.new() # not the world's exposure
	camera.cull_mask = LAYER
	camera.fov = 32
	viewport.add_child(camera)
	host.add_child(viewport)
	camera.make_current()

func paint(body: PlayerBody) -> void:
	var skeleton := body.creature.rig.skeleton
	var cover := CoveredSkin._cover_shape(skeleton, _clothes(body))
	var hood := CoveredSkin._cover_shape(skeleton, _worn_meshes(body, ["Head"]))
	for mesh: MeshInstance3D in body.find_children("*", "MeshInstance3D", true, false):
		mesh.layers = LAYER
		var zone: String = SLOT_ZONES.get(str(mesh.name), "")
		if mesh.has_meta("piece_file") and str(mesh.get_meta("piece_file")).begins_with(BodyWardrobe.FOLDER):
			zone = ""
		if _is_hair(body, mesh):
			_paint(skeleton, mesh, "hair", _stands_out_of.bind(hood))
		elif zone == "":
			_flatten(mesh)
		elif mesh.visible:
			_paint(skeleton, mesh, zone, _is_under.bind(cover))

func photograph(body: Node3D, direction: Vector3) -> Image:
	camera.global_position = body.position + direction * DISTANCE + Vector3(0.0, 2.0, 0.0)
	camera.look_at(body.position + Vector3(0.0, 1.12, 0.0))
	await viewport.get_tree().process_frame
	await RenderingServer.frame_post_draw
	return viewport.get_texture().get_image()

static func _clothes(body: PlayerBody) -> Array[MeshInstance3D]:
	return _worn_meshes(body, body.worn.keys().filter(func(slot: String) -> bool: return not body.worn[slot]["piece"]["isHair"]))

static func _worn_meshes(body: PlayerBody, slots: Array) -> Array[MeshInstance3D]:
	var meshes: Array[MeshInstance3D] = []
	for slot: String in slots:
		if body.worn.has(slot):
			meshes.append_array(body.worn[slot]["meshes"])
	return meshes

## Cloth lies on it: skin seen inside a hood or a wide sleeve is not under the cloth around it.
static func _is_under(point: Vector3, normal: Vector3, cover: TriangleMesh) -> bool:
	if cover == null:
		return false
	var start := point + normal * CoveredSkin.RAY_START_OFFSET
	var hit := cover.intersect_ray(start, normal)
	return (not hit.is_empty() and start.distance_to(hit["position"]) < CLOTH_ON_SKIN) or CoveredSkin._pokes_through(cover, start, normal)

static func _stands_out_of(point: Vector3, normal: Vector3, cover: TriangleMesh) -> bool:
	var start := point + normal * CoveredSkin.RAY_START_OFFSET
	return cover != null and CoveredSkin._pokes_through(cover, start, normal) and not CoveredSkin._meets_cover(cover, start, normal)

static func _is_hair(body: PlayerBody, mesh: MeshInstance3D) -> bool:
	return body.worn.has("Hair") and (body.worn["Hair"]["meshes"] as Array).has(mesh)

static func _flatten(mesh: MeshInstance3D) -> void:
	var flat := StandardMaterial3D.new()
	flat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	flat.cull_mode = BaseMaterial3D.CULL_DISABLED
	flat.disable_fog = true
	flat.albedo_color = CLOTH
	mesh.material_override = flat

## `is_marked` (point, normal, both at rest) says what is drawn at half brightness. The body's triangles are large next
## to a collar or a neckline, so each one is asked in GRID * GRID cells (skin_map.gdshader reads them back).
static func _paint(skeleton: Skeleton3D, mesh: MeshInstance3D, zone: String, is_marked: Callable) -> void:
	var to_rest := CoveredSkin._rest_transform(skeleton, mesh)
	var painted := ArrayMesh.new()
	var zone_of_surface: Array[String] = []
	for surface in mesh.mesh.get_surface_count():
		var arrays := mesh.mesh.surface_get_arrays(surface)
		var indices: PackedInt32Array = arrays[Mesh.ARRAY_INDEX]
		var flags: int = mesh.mesh.surface_get_format(surface) & Mesh.ARRAY_FLAG_USE_8_BONE_WEIGHTS
		var groups := _split_arms(arrays, to_rest) if zone == "chest" else {zone: indices}
		for group: String in groups:
			if (groups[group] as PackedInt32Array).is_empty():
				continue
			painted.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, _marked_triangles(arrays, groups[group], to_rest, is_marked), [], {}, flags)
			zone_of_surface.append(group)
	mesh.mesh = painted
	for surface in zone_of_surface.size():
		var material := ShaderMaterial.new()
		material.shader = SKIN_SHADER
		material.set_shader_parameter("open_color", COLORS[zone_of_surface[surface]])
		mesh.set_surface_override_material(surface, material)

static func _split_arms(arrays: Array, to_rest: Transform3D) -> Dictionary:
	var groups := {"chest": PackedInt32Array(), "arms": PackedInt32Array()}
	var indices: PackedInt32Array = arrays[Mesh.ARRAY_INDEX]
	for t in range(0, indices.size(), 3):
		var triangle := indices.slice(t, t + 3)
		var across := absf((to_rest * arrays[Mesh.ARRAY_VERTEX][triangle[0]]).x)
		groups["arms" if across > ARMS_FROM else "chest"].append_array(triangle)
	return groups

## The triangles with their own three corners each: COLOR.rg says where in the triangle a pixel is, UV2 holds its
## marked cells as bits (x: cells pointing like the triangle, y: those between them).
static func _marked_triangles(source: Array, indices: PackedInt32Array, to_rest: Transform3D, is_marked: Callable) -> Array:
	var vertices: PackedVector3Array = source[Mesh.ARRAY_VERTEX]
	var normals: PackedVector3Array = source[Mesh.ARRAY_NORMAL]
	var bones: PackedInt32Array = source[Mesh.ARRAY_BONES]
	var weights: PackedFloat32Array = source[Mesh.ARRAY_WEIGHTS]
	var influences := bones.size() / vertices.size()
	var normal_basis := to_rest.basis.inverse().transposed()
	var result := []
	result.resize(Mesh.ARRAY_MAX)
	result[Mesh.ARRAY_VERTEX] = PackedVector3Array()
	result[Mesh.ARRAY_COLOR] = PackedColorArray()
	result[Mesh.ARRAY_TEX_UV2] = PackedVector2Array()
	result[Mesh.ARRAY_BONES] = PackedInt32Array()
	result[Mesh.ARRAY_WEIGHTS] = PackedFloat32Array()
	for t in range(0, indices.size(), 3):
		var points: Array[Vector3] = []
		var directions: Array[Vector3] = []
		for corner in 3:
			var index := indices[t + corner]
			points.append(to_rest * vertices[index])
			directions.append(normal_basis * normals[index])
			result[Mesh.ARRAY_VERTEX].append(vertices[index])
			result[Mesh.ARRAY_COLOR].append([Color(1, 0, 0), Color(0, 1, 0), Color(0, 0, 1)][corner])
			result[Mesh.ARRAY_BONES].append_array(bones.slice(index * influences, (index + 1) * influences))
			result[Mesh.ARRAY_WEIGHTS].append_array(weights.slice(index * influences, (index + 1) * influences))
		var marks := _marked_cells(points, directions, is_marked)
		result[Mesh.ARRAY_TEX_UV2].append_array([marks, marks, marks])
	return result

static func _marked_cells(points: Array[Vector3], directions: Array[Vector3], is_marked: Callable) -> Vector2:
	var bits := [0, 0]
	for i in GRID:
		for j in GRID - i:
			for kind in (2 if i + j < GRID - 1 else 1):
				var u := (i + (kind + 1) / 3.0) / GRID
				var v := (j + (kind + 1) / 3.0) / GRID
				var w := 1.0 - u - v
				var point := points[0] * u + points[1] * v + points[2] * w
				if is_marked.call(point, (directions[0] * u + directions[1] * v + directions[2] * w).normalized()):
					bits[kind] |= 1 << (i * GRID + j)
	return Vector2(bits[0], bits[1])
