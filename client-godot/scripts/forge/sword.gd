class_name Sword
extends Node3D

## Procedural longsword held by the right hand, plus the light trail its blade leaves.

const TrailShader := preload("res://shaders/forge/blade_trail.gdshader")
const GRIP_IN_PALM := Vector3(-0.035, 0.095, 0.0) # hand_r local: X out of the back of the hand, Y to the fingers

var rig: CharacterRig
var blade_length: float = 0.98
var trail: MeshInstance3D
var grip := Transform3D.IDENTITY

func setup(character: CharacterRig, look: Dictionary) -> void:
	rig = character
	blade_length = float(look.get("blade_length", blade_length))
	var hand := rig.bone_rest("hand_r")
	var across_palm := (rig.bone_rest("index_01_r").origin - rig.bone_rest("pinky_01_r").origin).normalized()
	var blade_axis := (hand.basis.inverse() * across_palm).normalized()
	var thickness_axis := Vector3.RIGHT
	var width_axis := blade_axis.cross(thickness_axis).normalized()
	grip = Transform3D(Basis(width_axis, blade_axis, width_axis.cross(blade_axis)), GRIP_IN_PALM)
	var steel := rig.make_material(look.get("steel", {}))
	var gold := rig.make_material(look.get("gold", {}))
	var leather := rig.make_material(look.get("leather", {}))
	_add_shape(_blade_mesh(), steel, Vector3.ZERO)
	_add_shape(_box(Vector3(0.23, 0.035, 0.045)), gold, Vector3(0, 0.085, 0))
	_add_shape(_cylinder(0.017, 0.19), leather, Vector3(0, -0.02, 0))
	_add_shape(_sphere(0.032), gold, Vector3(0, -0.13, 0))
	trail = MeshInstance3D.new()
	var material := ShaderMaterial.new()
	material.shader = TrailShader
	material.set_shader_parameter("edge_color", Color(str(look.get("trail_color", "#49a8ff"))))
	trail.material_override = material

func follow_hand() -> void:
	transform = rig.bone_transform("hand_r") * grip

func blade_segment() -> PackedVector3Array:
	var hold := rig.bone_transform("hand_r") * grip
	return PackedVector3Array([hold * Vector3(0, 0.30, 0), hold * Vector3(0, 0.09 + blade_length, 0)])

## `segments` goes from oldest to newest; `strength` (0-1) is the swing speed at each one.
func build_trail(segments: Array, strength: PackedFloat32Array) -> void:
	trail.mesh = null
	if segments.size() < 2:
		return
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	for i in segments.size():
		var age := float(i) / (segments.size() - 1)
		for side in 2:
			tool.set_color(Color(1, 1, 1, strength[i]))
			tool.set_uv(Vector2(age, side))
			tool.add_vertex(segments[i][side])
	trail.mesh = tool.commit()

func _blade_mesh() -> ArrayMesh:
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	var profile := [[0.09, 0.036, 0.011], [0.09 + blade_length * 0.82, 0.027, 0.008], [0.09 + blade_length, 0.0, 0.0]]
	for i in profile.size() - 1:
		var low := _blade_ring(profile[i])
		var high := _blade_ring(profile[i + 1])
		for side in 4:
			var next := (side + 1) % 4
			for point: Vector3 in [low[side], high[side], low[next], low[next], high[side], high[next]]:
				tool.add_vertex(point)
	tool.generate_normals()
	return tool.commit()

func _blade_ring(section: Array) -> PackedVector3Array:
	var y: float = section[0]
	return PackedVector3Array([Vector3(section[1], y, 0), Vector3(0, y, section[2]), Vector3(-section[1], y, 0), Vector3(0, y, -section[2])])

func _add_shape(shape: Mesh, material: Material, offset: Vector3) -> void:
	var instance := MeshInstance3D.new()
	instance.mesh = shape
	instance.material_override = material
	instance.position = offset
	add_child(instance)

func _box(size: Vector3) -> BoxMesh:
	var box := BoxMesh.new()
	box.size = size
	return box

func _cylinder(radius: float, height: float) -> CylinderMesh:
	var cylinder := CylinderMesh.new()
	cylinder.top_radius = radius
	cylinder.bottom_radius = radius
	cylinder.height = height
	return cylinder

func _sphere(radius: float) -> SphereMesh:
	var sphere := SphereMesh.new()
	sphere.radius = radius
	sphere.height = radius * 2.0
	return sphere
