class_name WeaponModel
extends Node3D

## Procedural 3D weapons (sword, dagger, staff, bow) built from simple shapes, so every weapon of the game has a
## model with no asset to buy or download; a WeaponSkins model can take its place. The origin is the point held in the hand; +Y runs along the weapon (blade
## or shaft toward its tip, bow limbs upward), +Z is its flat side.

const GRIP_IN_PALM := Vector3(0.035, 0.095, 0.0) # hand local: X toward the palm side (mirrored per hand), Y to the fingers
const LOOK := {
	"steel": {"color": Color("#cfdcec"), "metallic": 0.9, "roughness": 0.3},
	"gold": {"color": Color("#d8a53c"), "metallic": 0.75, "roughness": 0.35},
	"leather": {"color": Color("#5a3524"), "metallic": 0.0, "roughness": 0.85},
	"wood": {"color": Color("#6b4a2b"), "metallic": 0.0, "roughness": 0.8},
	"string": {"color": Color("#e8e0cc"), "metallic": 0.0, "roughness": 0.9},
	"crystal": {"color": Color("#7fd8ff"), "metallic": 0.0, "roughness": 0.15, "glow": 2.2},
}

var kind: String
var length: float # from the grip to the tip, meters

static func create(weapon_kind: String, skin: String = "") -> WeaponModel:
	var weapon := WeaponModel.new()
	weapon.kind = weapon_kind
	weapon.name = "Weapon_" + weapon_kind
	var skin_model := WeaponSkins.instantiate(weapon_kind, skin)
	if skin_model != null:
		weapon.add_child(skin_model)
		return weapon
	match weapon_kind:
		"sword": weapon._build_blade(0.98, 0.036, 0.23, 0.19)
		"dagger": weapon._build_blade(0.30, 0.024, 0.11, 0.11)
		"staff": weapon._build_staff()
		"bow": weapon._build_bow()
		_: push_warning("unknown weapon kind " + weapon_kind)
	return weapon

## How the weapon sits in a hand ("r" or "l") of the rig: +Y across the palm (from the pinky to the index finger),
## held in the palm. The left hand's bones are mirrored on X, so the palm side flips.
static func grip_for(rig: CharacterRig, side: String) -> Transform3D:
	var hand := rig.bone_rest("hand_" + side)
	var across_palm := (rig.bone_rest("index_01_" + side).origin - rig.bone_rest("pinky_01_" + side).origin).normalized()
	var along := (hand.basis.inverse() * across_palm).normalized()
	var width := along.cross(Vector3.RIGHT).normalized()
	var palm := GRIP_IN_PALM * Vector3(-1.0 if side == "r" else 1.0, 1.0, 1.0)
	return Transform3D(Basis(width, along, width.cross(along)), palm)

func _build_blade(blade_length: float, half_width: float, guard_width: float, grip_length: float) -> void:
	length = blade_length + 0.09
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	var profile := [[0.09, half_width, half_width * 0.3], [0.09 + blade_length * 0.82, half_width * 0.75, half_width * 0.22], [0.09 + blade_length, 0.0, 0.0]]
	for i in profile.size() - 1:
		var low := _ring(profile[i])
		var high := _ring(profile[i + 1])
		for side in 4:
			var next := (side + 1) % 4
			for point: Vector3 in [low[side], high[side], low[next], low[next], high[side], high[next]]:
				tool.add_vertex(point)
	tool.generate_normals()
	_add(tool.commit(), "steel", Vector3.ZERO)
	_add(_box(Vector3(guard_width, 0.035, 0.045)), "gold", Vector3(0, 0.085, 0))
	_add(_cylinder(0.017, grip_length), "leather", Vector3(0, 0.07 - grip_length * 0.5, 0))
	_add(_sphere(0.03), "gold", Vector3(0, 0.05 - grip_length, 0))

func _build_staff() -> void:
	length = 1.15
	_add(_cylinder(0.022, 1.7), "wood", Vector3(0, 0.3, 0))
	_add(_cylinder(0.03, 0.06), "gold", Vector3(0, 1.12, 0))
	var crystal := SphereMesh.new() # 4 x 2 segments: a cut gem
	crystal.radius = 0.075
	crystal.height = 0.26
	crystal.radial_segments = 4
	crystal.rings = 2
	_add(crystal, "crystal", Vector3(0, 1.28, 0))
	var light := OmniLight3D.new()
	light.light_color = LOOK["crystal"]["color"]
	light.light_energy = 0.8
	light.omni_range = 1.6
	light.position = Vector3(0, 1.28, 0)
	add_child(light)

## Limbs bend away from the archer (+Z) with the string straight between the tips, behind the grip (the origin).
func _build_bow() -> void:
	length = 0.62
	var segments := 10
	var curve := 0.16
	var tips: Array[Vector3] = []
	for i in segments:
		var t0 := -1.0 + 2.0 * i / segments
		var t1 := -1.0 + 2.0 * (i + 1) / segments
		var a := Vector3(0, t0 * length, -curve * t0 * t0)
		var b := Vector3(0, t1 * length, -curve * t1 * t1)
		var limb := MeshInstance3D.new()
		limb.mesh = _box(Vector3(0.03, a.distance_to(b) + 0.01, 0.022 + 0.012 * (1.0 - absf(t0))))
		limb.material_override = _material("wood")
		limb.position = (a + b) * 0.5
		limb.basis = Basis(Quaternion(Vector3.UP, (b - a).normalized()))
		add_child(limb)
		if i == 0:
			tips.append(a)
		if i == segments - 1:
			tips.append(b)
	_add(_cylinder(0.024, 0.14), "leather", Vector3.ZERO)
	var string := MeshInstance3D.new()
	string.mesh = _cylinder(0.004, tips[0].distance_to(tips[1]))
	string.material_override = _material("string")
	string.position = (tips[0] + tips[1]) * 0.5
	add_child(string)

func _ring(section: Array) -> PackedVector3Array:
	var y: float = section[0]
	return PackedVector3Array([Vector3(section[1], y, 0), Vector3(0, y, section[2]), Vector3(-section[1], y, 0), Vector3(0, y, -section[2])])

func _add(shape: Mesh, look: String, offset: Vector3) -> void:
	var instance := MeshInstance3D.new()
	instance.mesh = shape
	instance.material_override = _material(look)
	instance.position = offset
	add_child(instance)

static func _material(look: String) -> StandardMaterial3D:
	var spec: Dictionary = LOOK[look]
	var material := StandardMaterial3D.new()
	material.albedo_color = spec["color"]
	material.metallic = spec["metallic"]
	material.roughness = spec["roughness"]
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	if spec.has("glow"):
		material.emission_enabled = true
		material.emission = spec["color"]
		material.emission_energy_multiplier = spec["glow"]
	return material

static func _box(size: Vector3) -> BoxMesh:
	var box := BoxMesh.new()
	box.size = size
	return box

static func _cylinder(radius: float, height: float) -> CylinderMesh:
	var cylinder := CylinderMesh.new()
	cylinder.top_radius = radius
	cylinder.bottom_radius = radius
	cylinder.height = height
	return cylinder

static func _sphere(radius: float) -> SphereMesh:
	var sphere := SphereMesh.new()
	sphere.radius = radius
	sphere.height = radius * 2.0
	return sphere
