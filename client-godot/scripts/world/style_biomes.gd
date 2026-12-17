class_name StyleBiomes
extends Node3D

## Mundo 0's style biomes: areas around the arcane lab, so art directions can be compared by walking. Four are built
## from the Quaternius CC0 MegaKits (assets/biomes/{village,props,nature}) and one from photo scans (RealisticBiome),
## each with its own light, fog and color grade. Entering a biome blends the world's environment, sun and fill light toward that biome's preset.

const PACK := "res://assets/biomes/%s/%s.gltf"
const BIOME_RADIUS := 32.0
const PATH_STEP := 1.7 # metres between stepping stones on the roads from the lab
const ROAD_CLEARANCE := 3.5 # metres kept free on each side of a road
const SIGN_SIDE_OFFSET := 4.0 # signs stand beside the road, not on it
const GROUND_SIZE := 210.0
const SOLID_LAYER := 1

## id -> {name, style, center, ground, lighting...}. "lab" is the arcane lab in the middle (Mundo 0's own look).
const BIOMES := {
	"lab": {
		"name": "Laboratório Arcano", "style": "Vazio arcano (estilo atual do Mundo 0)",
		"background": Color(0.04, 0.04, 0.09), "ambient": Color(0.32, 0.36, 0.58), "ambient_energy": 0.65,
		"fog": Color(0.06, 0.05, 0.14), "fog_begin": 28.0, "fog_end": 78.0, "fog_density": 0.65,
		"sun_color": Color(0.84, 0.88, 1.0), "sun_energy": 1.05, "sun_rotation": Vector3(-52.0, -28.0, 0.0),
		"fill_color": Color(0.66, 0.62, 0.86), "fill_energy": 0.3, "saturation": 1.12, "contrast": 1.08,
	},
	"village": {
		"name": "Vila Medieval", "style": "Dia claro · Quaternius Medieval Village + Fantasy Props",
		"center": Vector3(0.0, 0.0, -60.0), "ground": Color(0.36, 0.5, 0.26),
		"background": Color(0.55, 0.72, 0.95), "ambient": Color(0.75, 0.78, 0.86), "ambient_energy": 0.9,
		"fog": Color(0.78, 0.86, 0.96), "fog_begin": 40.0, "fog_end": 130.0, "fog_density": 0.35,
		"sun_color": Color(1.0, 0.93, 0.8), "sun_energy": 1.5, "sun_rotation": Vector3(-50.0, -35.0, 0.0),
		"fill_color": Color(0.6, 0.7, 1.0), "fill_energy": 0.3, "saturation": 1.15, "contrast": 1.05,
	},
	"golden_forest": {
		"name": "Bosque Dourado", "style": "Fim de tarde estilo Ghibli · Quaternius Stylized Nature",
		"center": Vector3(60.0, 0.0, 0.0), "ground": Color(0.42, 0.56, 0.24),
		"background": Color(0.96, 0.8, 0.56), "ambient": Color(0.95, 0.83, 0.62), "ambient_energy": 0.85,
		"fog": Color(0.98, 0.86, 0.62), "fog_begin": 32.0, "fog_end": 100.0, "fog_density": 0.5,
		"sun_color": Color(1.0, 0.82, 0.55), "sun_energy": 1.6, "sun_rotation": Vector3(-28.0, -60.0, 0.0),
		"fill_color": Color(0.5, 0.75, 0.62), "fill_energy": 0.3, "saturation": 1.25, "contrast": 1.04,
	},
	"dark_forest": {
		"name": "Floresta Sombria", "style": "Noite gótica com névoa · Quaternius Stylized Nature",
		"center": Vector3(-60.0, 0.0, 0.0), "ground": Color(0.2, 0.22, 0.2),
		"background": Color(0.04, 0.06, 0.11), "ambient": Color(0.34, 0.42, 0.62), "ambient_energy": 0.75,
		"fog": Color(0.12, 0.16, 0.25), "fog_begin": 26.0, "fog_end": 58.0, "fog_density": 0.85,
		"sun_color": Color(0.6, 0.7, 1.0), "sun_energy": 0.8, "sun_rotation": Vector3(-62.0, 20.0, 0.0),
		"fill_color": Color(0.32, 0.26, 0.52), "fill_energy": 0.2, "saturation": 0.85, "contrast": 1.15,
	},
	"forge_camp": {
		"name": "Acampamento da Forja", "style": "Pôr do sol quente · Quaternius Fantasy Props",
		"center": Vector3(0.0, 0.0, 60.0), "ground": Color(0.36, 0.32, 0.27),
		"background": Color(0.86, 0.47, 0.36), "ambient": Color(0.82, 0.52, 0.46), "ambient_energy": 0.7,
		"fog": Color(0.78, 0.47, 0.4), "fog_begin": 32.0, "fog_end": 90.0, "fog_density": 0.5,
		"sun_color": Color(1.0, 0.6, 0.36), "sun_energy": 1.3, "sun_rotation": Vector3(-18.0, 70.0, 0.0),
		"fill_color": Color(0.4, 0.36, 0.72), "fill_energy": 0.35, "saturation": 1.08, "contrast": 1.06,
	},
	"realistic": {
		"name": "Clareira Realista", "style": "Tudo escaneado de fotos · Poly Haven · céu real",
		"center": Vector3(63.0, 0.0, -63.0), "real_sky": true,
		"background": Color(0.55, 0.68, 0.85), "ambient": Color(0.6, 0.68, 0.8), "ambient_energy": 1.0,
		"fog": Color(0.66, 0.74, 0.82), "fog_begin": 34.0, "fog_end": 130.0, "fog_density": 0.35,
		"sun_color": Color(1.0, 0.94, 0.84), "sun_energy": 2.4, "sun_rotation": Vector3(-42.0, -48.0, 0.0),
		"fill_color": Color(0.6, 0.72, 1.0), "fill_energy": 0.08, "saturation": 1.0, "contrast": 1.06,
	},
	"temple": {
		"name": "Templo", "style": "Formas em planos, sem textura · feito no Blender (veja com a luz Planar)",
		"center": Vector3(-63.0, 0.0, -63.0), "ground": Color(0.45, 0.43, 0.39),
		"background": Color(0.74, 0.8, 0.83), "ambient": Color(0.62, 0.7, 0.82), "ambient_energy": 0.8,
		"fog": Color(0.74, 0.8, 0.83), "fog_begin": 34.0, "fog_end": 90.0, "fog_density": 0.7,
		"sun_color": Color(1.0, 0.94, 0.84), "sun_energy": 1.6, "sun_rotation": Vector3(-47.0, -42.0, 0.0),
		"fill_color": Color(0.6, 0.72, 1.0), "fill_energy": 0.1, "saturation": 1.0, "contrast": 1.08,
	},
}

var environment: Environment
var sun: DirectionalLight3D
var fill: DirectionalLight3D
var current_biome := "lab"
var _rng := RandomNumberGenerator.new()
var lighting: LightingStyles
var temple: TempleBiome

## Builds every biome; the world's environment and lights are blended toward the biome the hero stands in.
func build(world_environment: Environment, sun_light: DirectionalLight3D, fill_light: DirectionalLight3D) -> void:
	environment = world_environment
	sun = sun_light
	fill = fill_light
	_rng.seed = 20261216
	_build_ground()
	for id: String in BIOMES:
		if id != "lab":
			_build_road(BIOMES[id]["center"], BIOME_RADIUS if id in ["realistic", "temple"] else 12.0) # those have their own paving
			_build_sign(id)
	_build_village(BIOMES["village"]["center"])
	_build_golden_forest(BIOMES["golden_forest"]["center"])
	_build_dark_forest(BIOMES["dark_forest"]["center"])
	_build_forge_camp(BIOMES["forge_camp"]["center"])
	lighting = LightingStyles.new()
	add_child(lighting)
	lighting.setup(environment, sun, fill, RealisticBiome.create_sky(), get_parent())
	var realistic := RealisticBiome.new()
	add_child(realistic)
	realistic.build(BIOMES["realistic"]["center"])
	temple = TempleBiome.new()
	temple.position = BIOMES["temple"]["center"]
	add_child(temple)

## The biome id at that point ("lab" between biomes).
static func biome_at(point: Vector3) -> String:
	for id: String in BIOMES:
		if id != "lab" and Vector2(point.x, point.z).distance_to(_flat(BIOMES[id]["center"])) < BIOME_RADIUS:
			return id
	return "lab"

## Blends the environment and lights toward the biome at the hero; returns true when the hero entered another biome.
func update(hero_position: Vector3, delta: float) -> bool:
	var biome := biome_at(hero_position)
	var changed := biome != current_biome
	current_biome = biome
	if biome == "temple":
		temple.face(hero_position)
	lighting.update(biome, BIOMES[biome], hero_position, delta)
	return changed

## Where a visitor of that biome appears: on its road, just inside.
static func arrival_point(id: String) -> Vector3:
	if id == "lab":
		return Vector3(0.0, 0.0, 4.5)
	var center: Vector3 = BIOMES[id]["center"]
	return center - center.normalized() * 11.0

static func _flat(point: Vector3) -> Vector2:
	return Vector2(point.x, point.z)

# --- Shared pieces ------------------------------------------------------------------------------------------------

func _place(pack: String, model: String, position: Vector3, yaw := 0.0, size := 1.0, parent: Node3D = null) -> Node3D:
	var piece: Node3D = load(PACK % [pack, model]).instantiate()
	piece.position = position
	piece.rotation.y = yaw
	piece.scale = Vector3.ONE * size
	(parent if parent else self).add_child(piece)
	return piece

## An invisible box the hero cannot walk through.
func _solid_box(center: Vector3, size: Vector3, yaw := 0.0) -> void:
	var body := StaticBody3D.new()
	body.collision_layer = SOLID_LAYER
	body.position = center + Vector3(0.0, size.y * 0.5, 0.0)
	body.rotation.y = yaw
	var shape := CollisionShape3D.new()
	shape.shape = BoxShape3D.new()
	(shape.shape as BoxShape3D).size = size
	body.add_child(shape)
	add_child(body)

func _solid_trunk(center: Vector3, radius: float) -> void:
	var body := StaticBody3D.new()
	body.collision_layer = SOLID_LAYER
	body.position = center + Vector3(0.0, 1.5, 0.0)
	var shape := CollisionShape3D.new()
	shape.shape = CylinderShape3D.new()
	(shape.shape as CylinderShape3D).radius = radius
	(shape.shape as CylinderShape3D).height = 3.0
	body.add_child(shape)
	add_child(body)

func _ground_patch(center: Vector3, radius: float, color: Color) -> void:
	var patch := MeshInstance3D.new()
	var disc := CylinderMesh.new()
	disc.top_radius = radius
	disc.bottom_radius = radius
	disc.height = 0.02
	disc.radial_segments = 48
	patch.mesh = disc
	patch.position = center + Vector3(0.0, -0.005, 0.0)
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.roughness = 1.0
	patch.material_override = material
	add_child(patch)

func _lamp(position: Vector3, color: Color, energy: float, reach: float) -> void:
	var lamp := OmniLight3D.new()
	lamp.position = position
	lamp.light_color = color
	lamp.light_energy = energy
	lamp.omni_range = reach
	add_child(lamp)

## A random point in a ring around the center (on the ground), kept off the road that comes in from the lab.
func _scatter(center: Vector3, inner: float, outer: float) -> Vector3:
	var point := center
	for attempt in 12:
		var angle := _rng.randf() * TAU
		var reach := sqrt(lerpf(inner * inner, outer * outer, _rng.randf()))
		point = center + Vector3(cos(angle) * reach, 0.0, sin(angle) * reach)
		if not _on_road(point, center):
			break
	return point

## Whether the point lies in the corridor of the road from the lab to that biome's center.
static func _on_road(point: Vector3, center: Vector3) -> bool:
	var direction := center.normalized()
	var along := point.dot(direction)
	var across := (point - direction * along).length()
	return across < ROAD_CLEARANCE and along < center.length()

func _build_ground() -> void:
	var ground := StaticBody3D.new()
	ground.position.y = -0.02
	var mesh := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(GROUND_SIZE, GROUND_SIZE)
	mesh.mesh = plane
	var material := StandardMaterial3D.new()
	material.albedo_color = Color(0.2, 0.24, 0.2)
	material.roughness = 1.0
	mesh.material_override = material
	ground.add_child(mesh)
	var shape := CollisionShape3D.new()
	shape.shape = BoxShape3D.new()
	(shape.shape as BoxShape3D).size = Vector3(GROUND_SIZE, 1.0, GROUND_SIZE)
	shape.position.y = -0.5
	ground.add_child(shape)
	add_child(ground)
	for id: String in BIOMES:
		if id != "lab" and id != "realistic":
			_ground_patch(BIOMES[id]["center"], BIOME_RADIUS + 2.0, BIOMES[id]["ground"])

## Stepping stones from the lab's edge to the biome, ending that many metres before its center.
func _build_road(center: Vector3, stop_before: float) -> void:
	var direction := center.normalized()
	var from := 18.0
	var to := center.length() - stop_before
	var distance := from
	while distance < to:
		var stone := "RockPath_Square_Wide" if int(distance / PATH_STEP) % 2 == 0 else "RockPath_Square_Thin"
		_place("nature", stone, direction * distance, atan2(direction.x, direction.z) + _rng.randf_range(-0.15, 0.15))
		distance += PATH_STEP

func _build_sign(id: String) -> void:
	var center: Vector3 = BIOMES[id]["center"]
	var label := Label3D.new()
	label.text = "%s\n%s" % [BIOMES[id]["name"], BIOMES[id]["style"]]
	label.font_size = 46
	label.outline_size = 12
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	var direction := center.normalized()
	var beside := direction.cross(Vector3.UP) * SIGN_SIDE_OFFSET
	label.position = direction * (center.length() - BIOME_RADIUS + 2.0) + beside + Vector3(0.0, 3.2, 0.0)
	label.modulate = Color(1.0, 0.95, 0.82)
	add_child(label)

# --- Biomes -------------------------------------------------------------------------------------------------------

func _build_village(center: Vector3) -> void:
	for x in range(-8, 9, 2):
		for z in range(-8, 9, 2):
			_place("village", "Floor_UnevenBrick", center + Vector3(x, 0.0, z))
	_house(center + Vector3(-9.0, 0.0, -15.0), 0.0, 3, 3, 2, true)
	_house(center + Vector3(0.5, 0.0, -14.0), 0.0, 3, 2, 1, false)
	_house(center + Vector3(10.0, 0.0, -14.0), 0.0, 2, 2, 2, true)
	_house(center + Vector3(-15.0, 0.0, 1.0), PI * 0.5, 3, 2, 2, false)
	_house(center + Vector3(15.0, 0.0, 1.0), -PI * 0.5, 2, 3, 1, true)
	# Market in the square
	for stall in [[Vector3(-4.0, 0.0, -3.0), 0.3], [Vector3(4.5, 0.0, -2.5), -0.4]]:
		_place("props", "Stall_Empty", center + stall[0], stall[1])
		_solid_box(center + stall[0], Vector3(2.6, 2.2, 1.6), stall[1])
	_place("props", "Stall_Cart_Empty", center + Vector3(0.0, 0.0, 4.5), PI)
	_solid_box(center + Vector3(0.0, 0.0, 4.5), Vector3(2.4, 1.6, 1.4), PI)
	var goods := ["FarmCrate_Apple", "FarmCrate_Carrot", "Barrel_Apples", "Barrel", "Crate_Wooden", "Bucket_Wooden_1", "Bag"]
	for i in goods.size():
		_place("props", goods[i], center + Vector3(-6.5 + i * 2.1, 0.0, 1.0 + (i % 2) * 0.8), _rng.randf() * TAU)
	_place("props", "Banner_1", center + Vector3(-7.5, 0.0, -6.0))
	_place("props", "Banner_2", center + Vector3(7.5, 0.0, -6.0))
	for x in [-6.0, 6.0]:
		_place("props", "Bench", center + Vector3(x, 0.0, 6.5), PI)
	_place("village", "Prop_Wagon", center + Vector3(-10.0, 0.0, 8.0), 0.6)
	_solid_box(center + Vector3(-10.0, 0.0, 8.0), Vector3(3.0, 2.0, 1.8), 0.6)
	for x in range(-9, 10, 2):
		_place("village", "Prop_WoodenFence_Single", center + Vector3(x, 0.0, 11.0))
	for i in 8:
		var spot := _scatter(center, 20.0, 29.0)
		_place("nature", "CommonTree_%d" % (1 + i % 5), spot, _rng.randf() * TAU)
		_solid_trunk(spot, 0.45)

## 2 m wall modules, a door in the middle of the front (+Z before the yaw), a gable roof scaled to fit.
func _house(position: Vector3, yaw: float, width_modules: int, depth_modules: int, floors: int, plaster: bool) -> void:
	var root := Node3D.new()
	root.position = position
	root.rotation.y = yaw
	add_child(root)
	var width := width_modules * 2.0
	var depth := depth_modules * 2.0
	var wall := "Wall_Plaster_" if plaster else "Wall_UnevenBrick_"
	for floor_index in floors:
		var y := floor_index * 3.0
		for i in width_modules:
			var x := -width * 0.5 + 1.0 + i * 2.0
			var is_door := floor_index == 0 and i == width_modules / 2
			_place("village", wall + ("Door_Round" if is_door else ("Window_Wide_Round" if (i + floor_index) % 2 == 0 else "Straight")), Vector3(x, y, depth * 0.5), 0.0, 1.0, root)
			if is_door:
				_place("village", "Door_1_Round", Vector3(x - 0.53, y, depth * 0.5 - 0.05), 0.0, 1.0, root)
			_place("village", wall + "Straight", Vector3(x, y, -depth * 0.5), PI, 1.0, root)
		for k in depth_modules:
			var z := -depth * 0.5 + 1.0 + k * 2.0
			_place("village", wall + ("Window_Wide_Round" if (k + floor_index) % 2 == 0 else "Straight"), Vector3(-width * 0.5, y, z), -PI * 0.5, 1.0, root)
			_place("village", wall + ("Window_Wide_Round" if (k + floor_index) % 2 == 1 else "Straight"), Vector3(width * 0.5, y, z), PI * 0.5, 1.0, root)
		for corner_x in [-width * 0.5, width * 0.5]:
			for corner_z in [-depth * 0.5, depth * 0.5]:
				_place("village", "Corner_Exterior_Wood", Vector3(corner_x, y, corner_z), 0.0, 1.0, root)
	var big_roof := width_modules >= 3 and depth_modules >= 3
	var roof_size := 6.0 if big_roof else 4.0
	var roof := Node3D.new()
	roof.position.y = floors * 3.0 - 0.12
	roof.scale = Vector3(width / roof_size, 1.0, depth / roof_size)
	root.add_child(roof)
	_place("village", "Roof_RoundTiles_6x6" if big_roof else "Roof_RoundTiles_4x4", Vector3.ZERO, 0.0, 1.0, roof)
	var gable := "Roof_Front_Brick6" if big_roof else "Roof_Front_Brick4"
	_place("village", gable, Vector3(0, 0, roof_size * 0.5), 0.0, 1.0, roof)
	_place("village", gable, Vector3(0, 0, -roof_size * 0.5), PI, 1.0, roof)
	_place("village", "Prop_Chimney", Vector3(width * 0.5 - 1.0, floors * 3.0 + 0.3, -depth * 0.25), 0.0, 1.0, root)
	_place("village", "Prop_Vine2", Vector3(-width * 0.5 + 0.6, 2.7, depth * 0.5 + 0.12), 0.0, 1.0, root)
	_solid_box(position, Vector3(width, floors * 3.0, depth), yaw)

func _build_golden_forest(center: Vector3) -> void:
	for i in 26:
		var spot := _scatter(center, 7.0, 29.0)
		_place("nature", "CommonTree_%d" % (1 + i % 5), spot, _rng.randf() * TAU, _rng.randf_range(0.85, 1.2))
		_solid_trunk(spot, 0.45)
	for i in 6:
		var spot := _scatter(center, 9.0, 28.0)
		_place("nature", "TwistedTree_%d" % (1 + i % 5), spot, _rng.randf() * TAU)
		_solid_trunk(spot, 0.5)
	var ground_cover := ["Bush_Common", "Bush_Common_Flowers", "Flower_3_Group", "Flower_4_Group", "Fern_1", "Plant_1", "Plant_7", "Clover_1", "Clover_2", "Mushroom_Common"]
	for i in 90:
		_place("nature", ground_cover[i % ground_cover.size()], _scatter(center, 2.0, 30.0), _rng.randf() * TAU, _rng.randf_range(0.8, 1.3))
	for i in 140:
		_place("nature", "Grass_Common_Short" if i % 3 else "Grass_Wispy_Tall", _scatter(center, 0.0, 30.0), _rng.randf() * TAU)
	for i in 6:
		var spot := _scatter(center, 6.0, 26.0)
		_place("nature", "Rock_Medium_%d" % (1 + i % 3), spot, _rng.randf() * TAU)
		_solid_trunk(spot, 0.8)
	for i in 14:
		_place("nature", "RockPath_Round_Wide" if i % 2 else "RockPath_Round_Small_%d" % (1 + i % 3), center + Vector3(-12.0 + i * 1.8, 0.0, sin(i * 0.6) * 2.0), _rng.randf() * TAU)

func _build_dark_forest(center: Vector3) -> void:
	for i in 24:
		var spot := _scatter(center, 6.0, 29.0)
		_place("nature", "DeadTree_%d" % (1 + i % 5), spot, _rng.randf() * TAU, _rng.randf_range(0.9, 1.3))
		_solid_trunk(spot, 0.4)
	for i in 12:
		var spot := _scatter(center, 8.0, 29.0)
		_place("nature", "Pine_%d" % (1 + i % 5), spot, _rng.randf() * TAU, _rng.randf_range(0.9, 1.25))
		_solid_trunk(spot, 0.45)
	for i in 30:
		_place("nature", ["Mushroom_Laetiporus", "Fern_1", "Grass_Wispy_Short", "Pebble_Round_2"][i % 4], _scatter(center, 1.0, 29.0), _rng.randf() * TAU)
	for i in 8:
		var spot := _scatter(center, 5.0, 24.0)
		_place("nature", "Rock_Medium_%d" % (1 + i % 3), spot, _rng.randf() * TAU, 1.3)
		_solid_trunk(spot, 0.9)
	# Will-o'-wisps: floating cold lights
	var wisp_material := StandardMaterial3D.new()
	wisp_material.albedo_color = Color(0.45, 1.0, 0.85)
	wisp_material.emission_enabled = true
	wisp_material.emission = Color(0.45, 1.0, 0.85)
	wisp_material.emission_energy_multiplier = 4.0
	for i in 7:
		var spot := _scatter(center, 3.0, 22.0) + Vector3(0.0, _rng.randf_range(1.2, 2.4), 0.0)
		var orb := MeshInstance3D.new()
		orb.mesh = SphereMesh.new()
		(orb.mesh as SphereMesh).radius = 0.14
		(orb.mesh as SphereMesh).height = 0.28
		orb.material_override = wisp_material
		orb.position = spot
		add_child(orb)
		_lamp(spot, Color(0.45, 1.0, 0.85), 1.6, 7.0)
	for spot in [center + Vector3(-3.0, 0.0, 4.0), center + Vector3(4.0, 0.0, -3.0)]:
		_place("props", "Torch_Metal", spot)
		_lamp(spot + Vector3(0.0, 1.9, 0.0), Color(1.0, 0.62, 0.3), 2.2, 9.0)

func _build_forge_camp(center: Vector3) -> void:
	# Bonfire in the middle
	var fire_material := StandardMaterial3D.new()
	fire_material.albedo_color = Color(1.0, 0.55, 0.2)
	fire_material.emission_enabled = true
	fire_material.emission = Color(1.0, 0.5, 0.15)
	fire_material.emission_energy_multiplier = 5.0
	var fire := MeshInstance3D.new()
	fire.mesh = SphereMesh.new()
	(fire.mesh as SphereMesh).radius = 0.5
	(fire.mesh as SphereMesh).height = 0.8
	fire.material_override = fire_material
	fire.position = center + Vector3(0.0, 0.3, 0.0)
	add_child(fire)
	_lamp(center + Vector3(0.0, 1.2, 0.0), Color(1.0, 0.6, 0.3), 4.0, 14.0)
	for i in 8:
		var angle := TAU * i / 8.0
		_place("village", "Prop_Brick%d" % (1 + i % 4), center + Vector3(cos(angle), 0.0, sin(angle)) * 1.0, angle)
	_solid_trunk(center, 1.1)
	# Smithy
	var smithy := center + Vector3(-7.0, 0.0, -2.0)
	_place("props", "Anvil_Log", smithy)
	_place("props", "Anvil", smithy + Vector3(0.0, 0.55, 0.0))
	_place("props", "Workbench", smithy + Vector3(-2.5, 0.0, -1.5), 0.4)
	_place("props", "Workbench_Drawers", smithy + Vector3(2.0, 0.0, -2.5), -0.3)
	_place("props", "WeaponStand", smithy + Vector3(-1.0, 0.0, -3.5))
	_place("props", "Whetstone", smithy + Vector3(2.5, 0.0, 0.5))
	for piece in [[smithy, 1.0], [smithy + Vector3(-2.5, 0.0, -1.5), 1.6], [smithy + Vector3(2.0, 0.0, -2.5), 1.6], [smithy + Vector3(-1.0, 0.0, -3.5), 1.4]]:
		_solid_trunk(piece[0], piece[1] * 0.6)
	_lamp(smithy + Vector3(0.0, 2.0, 0.0), Color(1.0, 0.5, 0.25), 2.0, 8.0)
	# Alchemist corner
	var alchemy := center + Vector3(7.0, 0.0, -1.0)
	_place("props", "Cauldron", alchemy)
	_solid_trunk(alchemy, 0.8)
	_lamp(alchemy + Vector3(0.0, 1.0, 0.0), Color(0.4, 1.0, 0.45), 2.5, 7.0)
	_place("props", "Table_Large", alchemy + Vector3(2.5, 0.0, -2.0), 0.3)
	_solid_box(alchemy + Vector3(2.5, 0.0, -2.0), Vector3(2.4, 1.0, 1.4), 0.3)
	for i in 4:
		_place("props", ["Potion_1", "Potion_2", "Potion_4", "SmallBottles_1"][i], alchemy + Vector3(2.0 + i * 0.35, 1.0, -2.0), _rng.randf() * TAU)
	# Supplies and training dummies
	var supplies := ["Chest_Wood", "Barrel", "Crate_Metal", "Crate_Wooden", "Bucket_Metal", "Shield_Wooden", "Pickaxe_Bronze", "Axe_Bronze"]
	for i in supplies.size():
		_place("props", supplies[i], center + Vector3(-5.0 + i * 1.4, 0.0, 6.5), _rng.randf() * TAU)
	for x in [-3.0, 3.0]:
		_place("props", "Dummy", center + Vector3(x, 0.0, -8.0))
		_solid_trunk(center + Vector3(x, 0.0, -8.0), 0.35)
	for spot in [center + Vector3(-11.0, 0.0, 4.0), center + Vector3(11.0, 0.0, 4.0), center + Vector3(-11.0, 0.0, -8.0), center + Vector3(11.0, 0.0, -8.0)]:
		_place("props", "Torch_Metal", spot)
		_lamp(spot + Vector3(0.0, 1.9, 0.0), Color(1.0, 0.62, 0.3), 1.8, 8.0)
	_place("props", "Banner_2", center + Vector3(0.0, 0.0, -11.0))
	for i in 14:
		var spot := _scatter(center, 16.0, 29.0)
		_place("nature", ("Pine_%d" if i % 2 else "DeadTree_%d") % (1 + i % 5), spot, _rng.randf() * TAU)
		_solid_trunk(spot, 0.45)
