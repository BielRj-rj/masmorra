class_name RealisticBiome
extends Node3D

## Mundo 0's realistic area: a forest clearing around a ruined fort, made only of photo-scanned CC0 pieces from
## Poly Haven (assets/biomes/realistic), under a real sky. It stands next to the stylized biomes so both art directions
## can be compared with the same hero, camera and scale. Sources: ferramentas-arte/realistic-biome/.

const MODELS := "res://assets/biomes/realistic/models/%s.glb"
const GROUND := "res://assets/biomes/realistic/ground/%s_%s.jpg"
const SKY := "res://assets/biomes/realistic/sky/kloofendal_48d_partly_cloudy_puresky.hdr"
const FOLIAGE_SHADER := preload("res://shaders/realistic_foliage.gdshader")
const GRASS_SHADER := preload("res://shaders/realistic_grass.gdshader")
const GROUND_SHADER := preload("res://shaders/realistic_ground.gdshader")
const GROUND_LAYERS := {"grass": "leafy_grass", "mud": "brown_mud_leaves_01", "dirt": "forest_ground_04", "paving": "mossy_cobblestone"}
const WORLD_SCALE := 1.28 # world units per metre, as for the hero (ForgedAnimator.PIXEL_SCALE)
const RADIUS := 34.0
const PLAZA_RADIUS := 7.0
const PATH_HALF_WIDTH := 2.0
const CELL := 8.0 # metres per scatter cell; whole cells outside the camera are skipped
const SOLID_LAYER := 1
const GRASS_TUFTS := 46000
const TUFT_KINDS := 5
const BLADES_PER_TUFT := 13
const GRASS_MODEL := "grass_medium_01"

var entrance := Vector3(-1.0, 0.0, 1.0).normalized() # from the center toward the lab
var _rng := RandomNumberGenerator.new()
var _density := FastNoiseLite.new()
var _models: Dictionary = {} # slug -> {piece name: {mesh, transform}}
var _occupied: Array[Vector3] = [] # x, z, radius of what grass must not grow through

func build(center: Vector3) -> void:
	position = center
	entrance = -center.normalized()
	_rng.seed = 20261217
	_density.seed = 7
	_density.frequency = 0.07
	_build_ground()
	_build_ruins()
	_build_trees()
	_build_rocks()
	_build_undergrowth()
	_build_grass()

## The sky that lights the biome, shared by its background and ambient light.
static func create_sky() -> Sky:
	var sky := Sky.new()
	var material := PanoramaSkyMaterial.new()
	material.panorama = load(SKY)
	sky.sky_material = material
	sky.radiance_size = Sky.RADIANCE_SIZE_128
	return sky

# --- Pieces -------------------------------------------------------------------------------------------------------

func _pieces(slug: String) -> Dictionary:
	if not _models.has(slug):
		var scene: Node3D = load(MODELS % slug).instantiate()
		var pieces := {}
		for node: MeshInstance3D in scene.find_children("*", "MeshInstance3D", true, false):
			_use_foliage_shader(node.mesh)
			pieces[str(node.name)] = {"mesh": node.mesh, "transform": node.transform}
		scene.free()
		_models[slug] = pieces
	return _models[slug]

## Leaves and grass swap the imported material for the swaying, translucent one.
func _use_foliage_shader(mesh: Mesh) -> void:
	var height := maxf(mesh.get_aabb().end.y, 0.1) * WORLD_SCALE
	for surface in mesh.get_surface_count():
		var imported := mesh.surface_get_material(surface) as BaseMaterial3D
		if imported != null and imported.transparency == BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR:
			mesh.surface_set_material(surface, _foliage_material(imported, height))

func _foliage_material(imported: BaseMaterial3D, height: float) -> ShaderMaterial:
	var material := ShaderMaterial.new()
	material.shader = FOLIAGE_SHADER
	material.set_shader_parameter("color_texture", imported.albedo_texture)
	material.set_shader_parameter("normal_texture", imported.normal_texture)
	material.set_shader_parameter("sway_height", height)
	material.set_shader_parameter("sway_metres", clampf(height * 0.035, 0.02, 0.16))
	return material

func _piece_names(slug: String) -> Array:
	return _pieces(slug).keys()

func _place(slug: String, piece: String, at: Vector3, yaw := 0.0, size := 1.0, tilt := Vector3.ZERO) -> MeshInstance3D:
	var source: Dictionary = _pieces(slug)[piece]
	var node := MeshInstance3D.new()
	node.mesh = source["mesh"]
	var stand := Transform3D(Basis.from_euler(Vector3(tilt.x, yaw, tilt.z)).scaled(Vector3.ONE * size * WORLD_SCALE), at)
	node.transform = stand * (source["transform"] as Transform3D)
	add_child(node)
	return node

func _solid(at: Vector3, shape: Shape3D, yaw := 0.0) -> void:
	var body := StaticBody3D.new()
	body.collision_layer = SOLID_LAYER
	body.position = at
	body.rotation.y = yaw
	var collision := CollisionShape3D.new()
	collision.shape = shape
	body.add_child(collision)
	add_child(body)

func _solid_round(at: Vector3, radius: float) -> void:
	var shape := CylinderShape3D.new()
	shape.radius = radius
	shape.height = 3.0
	_solid(at + Vector3(0.0, 1.5, 0.0), shape)
	_occupied.append(Vector3(at.x, at.z, radius))

func _solid_box(at: Vector3, size: Vector3, yaw := 0.0) -> void:
	var shape := BoxShape3D.new()
	shape.size = size
	_solid(at + Vector3(0.0, size.y * 0.5, 0.0), shape, yaw)

## Metres outside the plaza and the path; negative on them.
func _paving_distance(point: Vector3) -> float:
	var flat := Vector2(point.x, point.z)
	var along := flat.dot(Vector2(entrance.x, entrance.z))
	var across := absf(flat.dot(Vector2(-entrance.z, entrance.x)))
	return minf(flat.length() - PLAZA_RADIUS, maxf(across - PATH_HALF_WIDTH, -along))

func _is_free(point: Vector3, margin: float) -> bool:
	for spot in _occupied:
		if Vector2(point.x - spot.x, point.z - spot.y).length() < spot.z + margin:
			return false
	return true

func _random_point(outer: float) -> Vector3:
	var angle := _rng.randf() * TAU
	var reach := sqrt(_rng.randf()) * outer
	return Vector3(cos(angle) * reach, 0.0, sin(angle) * reach)

# --- Ground -------------------------------------------------------------------------------------------------------

func _build_ground() -> void:
	var material := ShaderMaterial.new()
	material.shader = GROUND_SHADER
	for layer: String in GROUND_LAYERS:
		for map: String in ["color", "normal", "surface"]:
			material.set_shader_parameter("%s_%s" % [layer, map], load(GROUND % [GROUND_LAYERS[layer], map]))
	var noise := FastNoiseLite.new()
	noise.frequency = 0.012
	noise.fractal_octaves = 4
	var patches := NoiseTexture2D.new()
	patches.noise = noise
	patches.seamless = true
	patches.generate_mipmaps = true
	material.set_shader_parameter("patches", patches)
	material.set_shader_parameter("biome_center", Vector2(position.x, position.z))
	material.set_shader_parameter("biome_radius", RADIUS)
	material.set_shader_parameter("plaza_radius", PLAZA_RADIUS)
	material.set_shader_parameter("path_direction", Vector2(entrance.x, entrance.z))
	material.set_shader_parameter("path_half_width", PATH_HALF_WIDTH)
	var ground := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2.ONE * (RADIUS + 4.0) * 2.0
	ground.mesh = plane
	ground.material_override = material
	ground.position.y = 0.012 # above the world's plain ground
	ground.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(ground)

# --- Ruins --------------------------------------------------------------------------------------------------------

const FORT_SIZE := 0.62 # the scanned fort is 8.5 m high; the ruin keeps the hero readable next to it

## A fort wall along the north side, so it closes the view without ever standing between the camera and the hero.
func _build_ruins() -> void:
	var length := 14.56 * FORT_SIZE * WORLD_SCALE
	_wall("wall_thick_straight_02", Vector3(0.0, 0.0, -16.0), PI * 0.5, length)
	_wall("wall_thick_straight_01", Vector3(length, 0.0, -16.0), PI * 0.5, length)
	_wall("wall_thick_end_02", Vector3(length * 1.5 + 1.6, 0.0, -16.0), -PI * 0.5, 4.0)
	_place("modular_fort_01", "modular_fort_01_tower_round", Vector3(-length * 0.5 - 4.4, 0.0, -17.0), 0.4, FORT_SIZE)
	_solid_round(Vector3(-length * 0.5 - 4.4, 0.0, -17.0), 6.2)
	_place("gothic_statue", "gothic_statue", Vector3(0.0, 0.0, -7.0), 0.0, 1.5)
	_solid_round(Vector3(0.0, 0.0, -7.0), 1.3)
	for supply: Array in [
		["wooden_barrels_01", "wooden_barrels_01_barrel01", Vector3(4.6, 0.0, -11.6), 0.3, 0.6],
		["wooden_barrels_01", "wooden_barrels_01_barrel02", Vector3(5.8, 0.0, -12.0), 1.9, 0.6],
		["wooden_barrels_01", "wooden_barrels_01_piece01", Vector3(3.2, 0.0, -10.6), 0.8, 0.0],
		["wooden_barrels_01", "wooden_barrels_01_piece02", Vector3(6.6, 0.0, -10.4), 2.2, 0.0],
		["wooden_crate_02", "wooden_crate_02_crate", Vector3(-5.0, 0.0, -11.2), 0.35, 0.8],
	]:
		_place(supply[0], supply[1], supply[2], supply[3])
		if supply[4] > 0.0:
			_solid_round(supply[2], supply[4])

func _wall(piece: String, at: Vector3, yaw: float, length: float) -> void:
	_place("modular_fort_01", "modular_fort_01_" + piece, at, yaw, FORT_SIZE)
	var depth := 4.2 * FORT_SIZE * WORLD_SCALE
	_solid_box(at, Vector3(length, 6.0, depth))
	for step in range(-2, 3):
		_occupied.append(Vector3(at.x + length * 0.2 * step, at.z, depth * 0.5))

# --- Nature -------------------------------------------------------------------------------------------------------

func _build_trees() -> void:
	_tree("island_tree_01", "island_tree_01", Vector3(13.0, 0.0, -5.0), 0.6, 1.7, 1.5)
	_tree("island_tree_01", "island_tree_01", Vector3(-15.5, 0.0, 3.5), 2.9, 1.35, 1.2)
	for spot: Vector3 in [Vector3(19.5, 0, 4.0), Vector3(-20.0, 0, -4.5), Vector3(22.0, 0, -10.0), Vector3(17.5, 0, 12.5), Vector3(-24.0, 0, 6.0)]:
		_tree("tree_small_02", "tree_small_02", spot, _rng.randf() * TAU, _rng.randf_range(1.35, 1.75), 0.35)
	# Firs close the horizon on the far sides; the near side (toward the camera) stays open.
	var firs := _piece_names("fir_sapling_medium")
	var planted := 0
	for attempt in 400:
		if planted == 30:
			break
		var spot := _random_point(RADIUS - 2.0)
		if spot.length() < 19.0 or spot.z > 12.0 or _paving_distance(spot) < 3.5 or not _is_free(spot, 2.6):
			continue
		_tree("fir_sapling_medium", firs[planted % firs.size()], spot, _rng.randf() * TAU, _rng.randf_range(0.95, 1.35), 0.4)
		planted += 1

func _tree(slug: String, piece: String, at: Vector3, yaw: float, size: float, trunk_radius: float) -> void:
	_place(slug, piece, at, yaw, size)
	_solid_round(at, trunk_radius)

func _build_rocks() -> void:
	var big := _piece_names("rock_moss_set_01")
	var small := _piece_names("rock_moss_set_02")
	for group: Array in [[Vector3(9.5, 0, 7.5), 3], [Vector3(-10.5, 0, -8.0), 3], [Vector3(15.5, 0, -12.5), 2], [Vector3(-12.0, 0, 13.5), 2], [Vector3(3.0, 0, 16.0), 2], [Vector3(24.5, 0, 1.0), 3]]:
		for index: int in group[1]:
			var rock_set := "rock_moss_set_01" if index == 0 else "rock_moss_set_02"
			var piece: String = big[_rng.randi() % big.size()] if index == 0 else small[_rng.randi() % small.size()]
			var around := _rng.randf() * TAU
			var at: Vector3 = group[0] + Vector3(cos(around), 0.0, sin(around)) * (0.0 if index == 0 else _rng.randf_range(1.9, 2.6))
			if _paving_distance(at) < 0.8:
				continue
			_place(rock_set, piece, at + Vector3(0.0, -0.18, 0.0), _rng.randf() * TAU, _rng.randf_range(0.75, 1.05))
			_solid_round(at, 1.35 if index == 0 else 0.75)
	_place("tree_stump_01", "tree_stump_01", Vector3(-7.5, 0.0, 11.0), 0.7, 1.1)
	_solid_round(Vector3(-7.5, 0.0, 11.0), 0.8)
	_place("dead_tree_trunk_02", "dead_tree_trunk_02", Vector3(11.0, 0.0, 12.5), -0.5, 1.0)
	_solid_box(Vector3(11.0, 0.0, 12.5), Vector3(4.6, 1.2, 1.1), -0.5)
	for step in range(-2, 3):
		_occupied.append(Vector3(11.0 + step * cos(0.5), 12.5 + step * sin(0.5), 0.4))

## Plants gather at the foot of trees, walls and rocks and thin out toward the open grass.
func _build_undergrowth() -> void:
	for group: Array in [
		["fern_02", 170, 1.0, 1.5, 2.2], ["shrub_04", 110, 1.8, 3.0, 3.0], ["nettle_plant", 120, 2.2, 3.4, 3.0],
		["weed_plant_02", 260, 1.2, 1.9, 9.0], ["celandine_01", 380, 1.1, 1.8, 9.0], ["dandelion_01", 240, 1.1, 1.6, 30.0],
	]:
		var placements := {}
		var pieces := _piece_names(group[0])
		for index: int in group[1]:
			var spot := _near_shelter(group[4])
			if spot != Vector3.INF:
				_add_placement(placements, pieces[index % pieces.size()], spot, _rng.randf_range(group[2], group[3]))
		_plant(group[0], placements)

func _near_shelter(reach: float) -> Vector3:
	for attempt in 12:
		var shelter: Vector3 = _occupied[_rng.randi() % _occupied.size()]
		var around := _rng.randf() * TAU
		var distance := shelter.z + 0.15 + _rng.randf() * _rng.randf() * reach
		var spot := Vector3(shelter.x + cos(around) * distance, 0.0, shelter.y + sin(around) * distance)
		if spot.length() < RADIUS - 2.0 and _paving_distance(spot) > 0.5 and _is_free(spot, 0.1):
			return spot
	return Vector3.INF

func _build_grass() -> void:
	var tufts := _tuft_meshes()
	var placements := {}
	for index in GRASS_TUFTS:
		var spot := _random_point(RADIUS - 1.0)
		var edge := _paving_distance(spot)
		var thickness := clampf(0.8 + _density.get_noise_2d(spot.x, spot.z) * 1.4, 0.12, 1.0)
		if edge < 0.3 or _rng.randf() > thickness * clampf(edge * 0.5, 0.15, 1.0) or not _is_free(spot, 0.05):
			continue
		_add_placement(placements, index % tufts.size(), spot, _rng.randf_range(0.6, 1.15) * lerpf(0.7, 1.1, thickness))
	for key: Array in placements:
		_multimesh(tufts[key[0]], Transform3D.IDENTITY, placements[key], false)
	# Scanned clumps among the blades, for the close camera.
	var blades := {}
	var pieces := _piece_names(GRASS_MODEL)
	for index in 1600:
		var spot := _random_point(RADIUS - 6.0)
		if _paving_distance(spot) > 0.1 and _is_free(spot, 0.05):
			_add_placement(blades, pieces[index % pieces.size()], spot, _rng.randf_range(1.3, 2.0))
	_plant(GRASS_MODEL, blades)

## Bent blades fanning out from a common root.
func _tuft_meshes() -> Array[ArrayMesh]:
	var material := ShaderMaterial.new()
	material.shader = GRASS_SHADER
	var meshes: Array[ArrayMesh] = []
	for kind in TUFT_KINDS:
		var builder := SurfaceTool.new()
		builder.begin(Mesh.PRIMITIVE_TRIANGLES)
		for blade in BLADES_PER_TUFT:
			_add_blade(builder)
		var mesh := builder.commit()
		mesh.surface_set_material(0, material)
		meshes.append(mesh)
	return meshes

## Three triangles: a tapering quad and the tip.
func _add_blade(builder: SurfaceTool) -> void:
	var turn := _rng.randf() * TAU
	var outward := Vector3(sin(turn), 0.0, cos(turn))
	var across := Vector3(cos(turn), 0.0, -sin(turn)) * _rng.randf_range(0.008, 0.014)
	var root := Vector3(_rng.randf_range(-0.13, 0.13), 0.0, _rng.randf_range(-0.13, 0.13))
	var length := _rng.randf_range(0.11, 0.27)
	var lean := _rng.randf_range(0.15, 0.6)
	var middle := root + (Vector3.UP * cos(lean) + outward * sin(lean)) * length * 0.55
	var tip := middle + (Vector3.UP * cos(lean * 2.2) + outward * sin(lean * 2.2)) * length * 0.45
	builder.set_color(Color(_rng.randf(), 0.0, 0.0))
	builder.set_normal(Vector3.UP)
	for corner: Array in [
		[root - across, 0.0], [root + across, 0.0], [middle + across * 0.75, 0.55],
		[root - across, 0.0], [middle + across * 0.75, 0.55], [middle - across * 0.75, 0.55],
		[middle - across * 0.75, 0.55], [middle + across * 0.75, 0.55], [tip, 1.0],
	]:
		builder.set_uv(Vector2(0.5, corner[1]))
		builder.add_vertex(corner[0])

# --- Scatter ------------------------------------------------------------------------------------------------------

## Groups placements by piece and ground cell.
func _add_placement(placements: Dictionary, piece: Variant, at: Vector3, size: float) -> void:
	var key := [piece, Vector2i(floori(at.x / CELL), floori(at.z / CELL))]
	if not placements.has(key):
		placements[key] = []
	placements[key].append(Transform3D(Basis(Vector3.UP, _rng.randf() * TAU).scaled(Vector3.ONE * size * WORLD_SCALE), at))

func _plant(slug: String, placements: Dictionary) -> void:
	for key: Array in placements:
		var source: Dictionary = _pieces(slug)[key[0]]
		_multimesh(source["mesh"], source["transform"], placements[key], true)

func _multimesh(mesh: Mesh, piece_transform: Transform3D, transforms: Array, casts_shadow: bool) -> void:
	var group := MultiMesh.new()
	group.transform_format = MultiMesh.TRANSFORM_3D
	group.mesh = mesh
	group.instance_count = transforms.size()
	for index in transforms.size():
		group.set_instance_transform(index, transforms[index] * piece_transform)
	var node := MultiMeshInstance3D.new()
	node.multimesh = group
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if casts_shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(node)
