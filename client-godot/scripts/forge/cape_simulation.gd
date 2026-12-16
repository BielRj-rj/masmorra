class_name CapeSimulation
extends MeshInstance3D

## Verlet cloth hanging from the shoulders. Runs in character space, so one simulation serves every direction.

const COLUMNS := 9
const ROWS := 13
const GRAVITY := 11.0
const AIR_DRAG := 2.6
const THICKNESS := 0.010
const MAX_SPEED := 5.0 # heavy cloth: fast spins must not throw it over the head
const FLOOR_HEIGHT := 0.04
## [from bone, to bone, radius]
const BODY_CAPSULES := [
	["pelvis", "spine_03", 0.175], ["spine_03", "neck_01", 0.16],
	["upperarm_l", "lowerarm_l", 0.075], ["upperarm_r", "lowerarm_r", 0.075],
	["thigh_l", "calf_l", 0.115], ["thigh_r", "calf_r", 0.115],
	["calf_l", "foot_l", 0.095], ["calf_r", "foot_r", 0.095],
]

var rig: CharacterRig
## Constraint passes per step: the Forge can afford many; the live game uses few to stay cheap.
var iterations: int = 14
var length: float = 1.05
var positions := PackedVector3Array()
var previous := PackedVector3Array()
var anchors := PackedVector3Array() # top row in spine_03 local space
var row_rest: float
var column_rest := PackedFloat32Array() # per row: the cape flares towards the hem

func setup(character: CharacterRig, look: Dictionary) -> void:
	rig = character
	length = float(look.get("length", length))
	var top_width := float(look.get("top_width", 0.34))
	var hem_width := float(look.get("hem_width", 0.86))
	row_rest = length / (ROWS - 1)
	var to_spine := rig.bone_rest("spine_03").affine_inverse()
	for row in ROWS:
		var width := lerpf(top_width, hem_width, pow(float(row) / (ROWS - 1), 0.8))
		column_rest.append(width / (COLUMNS - 1))
		for column in COLUMNS:
			var side := float(column) / (COLUMNS - 1) * 2.0 - 1.0
			var point := Vector3(side * width * 0.5, 1.475 - row * row_rest, -0.155 + 0.075 * side * side - row * 0.012)
			positions.append(point)
			if row == 0:
				anchors.append(to_spine * point)
	previous = positions.duplicate()
	material_override = rig.make_material(look)

func step(delta: float, wind: Vector3) -> void:
	var damping := exp(-AIR_DRAG * delta)
	for i in range(COLUMNS, positions.size()):
		var velocity := (positions[i] - previous[i]) / delta
		velocity = wind + (velocity - wind) * damping
		velocity.y -= GRAVITY * delta
		velocity = velocity.limit_length(MAX_SPEED)
		previous[i] = positions[i]
		positions[i] += velocity * delta
	var spine := rig.bone_transform("spine_03")
	for column in COLUMNS:
		positions[column] = spine * anchors[column]
		previous[column] = positions[column]
	var capsules := _current_capsules()
	for iteration in iterations:
		_satisfy_lengths()
		if iteration % 3 == 2 or iteration == iterations - 1:
			_push_out_of_body(capsules)

func _satisfy_lengths() -> void:
	for row in ROWS:
		for column in COLUMNS:
			var i := row * COLUMNS + column
			if row > 0:
				_pull(i - COLUMNS, i, row_rest)
			if row > 1:
				_keep_apart(i - COLUMNS * 2, i, row_rest * 1.75)
			if column > 0 and row > 0:
				_pull(i - 1, i, column_rest[row])
			if column > 1 and row > 0:
				_keep_apart(i - 2, i, column_rest[row] * 1.5)

func _pull(a: int, b: int, rest: float) -> void:
	var offset := positions[b] - positions[a]
	var distance := offset.length()
	if distance > 0.00001:
		_shift(a, b, offset * ((distance - rest) / distance))

## Bending resistance: only acts when the cloth folds tighter than allowed.
func _keep_apart(a: int, b: int, minimum: float) -> void:
	var offset := positions[b] - positions[a]
	var distance := offset.length()
	if distance > 0.00001 and distance < minimum:
		_shift(a, b, offset * ((distance - minimum) / distance) * 0.4)

func _shift(a: int, b: int, correction: Vector3) -> void:
	if a < COLUMNS:
		positions[b] -= correction
	else:
		positions[a] += correction * 0.5
		positions[b] -= correction * 0.5

func _current_capsules() -> Array:
	return BODY_CAPSULES.map(func(c: Array) -> Array:
		return [rig.bone_transform(c[0]).origin, rig.bone_transform(c[1]).origin, c[2]])

func _push_out_of_body(capsules: Array) -> void:
	for i in range(COLUMNS, positions.size()):
		var point := positions[i]
		for capsule: Array in capsules:
			var closest := Geometry3D.get_closest_point_to_segment(point, capsule[0], capsule[1])
			var offset := point - closest
			var distance := offset.length()
			if distance < float(capsule[2]) and distance > 0.0001:
				point = closest + offset * (float(capsule[2]) / distance)
		point.y = maxf(point.y, FLOOR_HEIGHT)
		positions[i] = point

## Thin closed shell: the outline shader needs an inside and an outside.
func build_mesh(points: PackedVector3Array) -> void:
	var normals := PackedVector3Array()
	for row in ROWS:
		for column in COLUMNS:
			var across := points[row * COLUMNS + mini(column + 1, COLUMNS - 1)] - points[row * COLUMNS + maxi(column - 1, 0)]
			var down := points[mini(row + 1, ROWS - 1) * COLUMNS + column] - points[maxi(row - 1, 0) * COLUMNS + column]
			normals.append(across.cross(down).normalized())
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	for face in [1.0, -1.0]:
		for i in points.size():
			tool.set_normal(normals[i] * face)
			tool.set_uv(Vector2(0.5, 0.5))
			tool.add_vertex(points[i] + normals[i] * face * THICKNESS)
	var back := points.size()
	for row in ROWS - 1:
		for column in COLUMNS - 1:
			var a := row * COLUMNS + column
			var quad := [a, a + COLUMNS, a + 1, a + 1, a + COLUMNS, a + COLUMNS + 1]
			for index: int in quad:
				tool.add_index(index)
			for n in range(quad.size() - 1, -1, -1):
				tool.add_index(int(quad[n]) + back)
	mesh = tool.commit()
