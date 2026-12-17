class_name CoveredSkin
extends RefCounted

## Hides the base body's skin under worn clothes, as games with modular outfits do. A piece is conformed out of the
## skin at rest, but in motion the body bends a little differently than the cloth and pokes through, so the cloth
## looks torn. The skin it covers is removed instead: a point of the skin is covered when the ray from it along the
## skin normal (in the shared rest pose) meets a worn piece close by. The body is low-poly, so one triangle can reach
## from under the collar down the back: a triangle goes when its centre and at least two of its corners are covered.
## Skin seen through an opening (the neckline, an open cuff) has its centre's ray leave through the opening, so it stays.
## Small leftovers cut off from the rest go too: they are skin poking through a fold or a hole of the cloth, on the
## back of a short-sleeved shirt as well. Larger leftovers are meant to be seen (the forearm below a short sleeve, the chest in a neckline) and stay.

const MAX_COVER_DISTANCE := 0.30 # metres: wide sleeves and hakama hang this far from the limb they cover
const RAY_START_OFFSET := 0.002 # start just off the skin so the ray never hits the triangle it starts on
## Pack cloth (Quaternius outfits) is made over a body that the game hides, so that body's chest pokes a little
## through the shirt; on ours too. Skin with cloth this close behind it (inward, facing the same way) is covered.
const MAX_POKE_DEPTH := 0.03
const TUCK_DEPTH := 0.014 # metres under the cloth where tucked skin ends up
const TUCK_SPREAD := 0.035 # metres around it over which the rest of the skin follows
const MIN_COVERED_CORNERS := 2
const LOOSE_CLOTH := 0.012 # cloth this far off the skin leaves room for it: the skin reaches one triangle further in
const MIN_VISIBLE_PATCH := 16 # triangles: a connected skin patch smaller than this is a leftover; the chest in a laced neckline has 16
const WRAP_RAY_COUNT := 6 # tilted rays around the normal that test whether the cloth wraps a point
const WRAP_RAY_TILT := deg_to_rad(40.0)

## Rebuilds each body mesh from its original without the triangles the pieces cover; no pieces restores them.
## `originals` keeps each body MeshInstance3D's untouched mesh between calls. `tucked_meshes` are tucked afterwards, so
## their skin may reach further in under any cloth.
static func apply(skeleton: Skeleton3D, body_meshes: Array[MeshInstance3D], pieces: Array[MeshInstance3D], originals: Dictionary, tucked_meshes: Array[MeshInstance3D] = []) -> int:
	var cover := _cover_shape(skeleton, pieces)
	var removed := 0
	for body in body_meshes:
		if not originals.has(body):
			originals[body] = body.mesh
		var original: ArrayMesh = originals[body]
		if cover == null:
			body.mesh = original
			continue
		var kept := _without_covered(original, _rest_transform(skeleton, body), cover, tucked_meshes.has(body))
		removed += int(kept["removed"])
		body.mesh = kept["mesh"]
		if kept["mesh"].get_surface_count() == 0:
			body.mesh = original
			body.visible = false
	return removed

## Moves the skin that stands out of the pieces, or lies right against them, to TUCK_DEPTH under them: where it leaves the clothes (the neck at a collar,
## the forearm at a cuff), so it comes out from inside them instead of over their edge.
static func tuck(skeleton: Skeleton3D, body_meshes: Array[MeshInstance3D], pieces: Array[MeshInstance3D], originals: Dictionary) -> void:
	var cover := _cover_shape(skeleton, pieces)
	for body in body_meshes:
		if not originals.has(body):
			originals[body] = body.mesh
		if cover != null:
			body.mesh = _tucked(body.mesh, _rest_transform(skeleton, body), cover)

static func _tucked(original: ArrayMesh, to_rest: Transform3D, cover: TriangleMesh) -> ArrayMesh:
	var mesh := _empty_copy(original)
	var to_mesh := to_rest.affine_inverse()
	var normal_basis := to_rest.basis.inverse().transposed()
	for surface in original.get_surface_count():
		var arrays := original.surface_get_arrays(surface)
		var vertices: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
		var normals: PackedVector3Array = arrays[Mesh.ARRAY_NORMAL]
		var moves := {} # where skin stood out of the cloth -> how it moved
		for i in vertices.size():
			var point := to_rest * vertices[i]
			var normal := (normal_basis * normals[i]).normalized()
			var start := point + normal * RAY_START_OFFSET
			if _pokes_through(cover, start, normal):
				var hit := cover.intersect_ray(start, -normal)
				moves[point] = (hit["position"] as Vector3) - normal * TUCK_DEPTH - point
			else: # already under the cloth, but so close that it would come out when the body bends
				var above := cover.intersect_ray(start, normal)
				if not above.is_empty() and point.distance_to(above["position"]) < TUCK_DEPTH:
					moves[point] = (above["position"] as Vector3) - normal * TUCK_DEPTH - point
		for i in vertices.size():
			vertices[i] = to_mesh * (to_rest * vertices[i] + _spread_move(to_rest * vertices[i], moves))
		arrays[Mesh.ARRAY_VERTEX] = vertices
		_add_surface(mesh, original, surface, arrays)
	return mesh

## The move of the nearest tucked point, fading over TUCK_SPREAD: the skin slopes into the collar instead of stepping.
static func _spread_move(point: Vector3, moves: Dictionary) -> Vector3:
	var nearest := TUCK_SPREAD
	var move := Vector3.ZERO
	for start: Vector3 in moves:
		var distance := point.distance_to(start)
		if distance < nearest:
			nearest = distance
			move = moves[start]
	return move * (1.0 - nearest / TUCK_SPREAD)

static func _empty_copy(original: ArrayMesh) -> ArrayMesh:
	var mesh := ArrayMesh.new()
	mesh.blend_shape_mode = original.blend_shape_mode
	for shape in original.get_blend_shape_count():
		mesh.add_blend_shape(original.get_blend_shape_name(shape))
	return mesh

static func _add_surface(mesh: ArrayMesh, original: ArrayMesh, surface: int, arrays: Array) -> void:
	var flags := original.surface_get_format(surface) & Mesh.ARRAY_FLAG_USE_8_BONE_WEIGHTS
	mesh.add_surface_from_arrays(original.surface_get_primitive_type(surface), arrays, original.surface_get_blend_shape_arrays(surface), {}, flags)
	mesh.surface_set_material(mesh.get_surface_count() - 1, original.surface_get_material(surface))
	mesh.surface_set_name(mesh.get_surface_count() - 1, original.surface_get_name(surface))

## Every piece triangle in the skeleton's rest space, as one ray-testable shape; null when nothing is worn.
static func _cover_shape(skeleton: Skeleton3D, pieces: Array[MeshInstance3D]) -> TriangleMesh:
	var faces := PackedVector3Array()
	for piece in pieces:
		if piece.mesh == null:
			continue
		var to_rest := _rest_transform(skeleton, piece)
		for point in piece.mesh.get_faces():
			faces.append(to_rest * point)
	if faces.is_empty():
		return null
	var shape := TriangleMesh.new()
	return shape if shape.create_from_faces(faces) else null

## Mesh space -> skeleton rest space of a skinned mesh: the rest of its first bound bone times that bind pose.
static func _rest_transform(skeleton: Skeleton3D, mesh: MeshInstance3D) -> Transform3D:
	var skin := mesh.skin
	if skin == null or skin.get_bind_count() == 0:
		return Transform3D.IDENTITY
	var bone := skin.get_bind_bone(0)
	if bone < 0:
		bone = skeleton.find_bone(skin.get_bind_name(0))
	if bone < 0:
		return Transform3D.IDENTITY
	return skeleton.get_bone_global_rest(bone) * skin.get_bind_pose(0)

static func _without_covered(original: ArrayMesh, to_rest: Transform3D, cover: TriangleMesh, body_is_tucked: bool) -> Dictionary:
	var mesh := _empty_copy(original)
	var normal_basis := to_rest.basis.inverse().transposed()
	var removed := 0
	for surface in original.get_surface_count():
		var arrays := original.surface_get_arrays(surface)
		var indices: PackedInt32Array = arrays[Mesh.ARRAY_INDEX] if arrays[Mesh.ARRAY_INDEX] != null else PackedInt32Array()
		var vertices: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
		var normals: PackedVector3Array = arrays[Mesh.ARRAY_NORMAL] if arrays[Mesh.ARRAY_NORMAL] != null else PackedVector3Array()
		if not indices.is_empty() and normals.size() == vertices.size():
			var covered := PackedByteArray()
			covered.resize(vertices.size())
			for i in vertices.size():
				covered[i] = 1 if _is_covered(cover, to_rest * vertices[i], (normal_basis * normals[i]).normalized()) else 0
			var kept := PackedInt32Array()
			var under_loose_cloth := PackedInt32Array()
			var covered_triangles := PackedInt32Array()
			for t in range(0, indices.size(), 3):
				var a := indices[t]
				var b := indices[t + 1]
				var c := indices[t + 2]
				var corners := covered[a] + covered[b] + covered[c]
				var centre := to_rest * ((vertices[a] + vertices[b] + vertices[c]) / 3.0)
				var centre_normal := (normal_basis * (normals[a] + normals[b] + normals[c])).normalized()
				if corners >= MIN_COVERED_CORNERS and _is_covered(cover, centre, centre_normal):
					removed += 1
					covered_triangles.append_array([a, b, c])
					if not _is_touched(cover, centre, centre_normal):
						under_loose_cloth.append_array([a, b, c])
				else:
					kept.append_array([a, b, c])
			if kept.size() < indices.size():
				kept = _without_small_patches(kept, vertices) # before its border grows it past the limit
			kept.append_array(_bordering(covered_triangles if body_is_tucked else under_loose_cloth, kept, vertices))
			if kept.is_empty():
				continue
			arrays[Mesh.ARRAY_INDEX] = kept
		_add_surface(mesh, original, surface, arrays)
	return {"mesh": mesh, "removed": removed}

## The triangles that share a corner with the visible skin: under an open collar its edge would show as a ragged cut.
static func _bordering(candidates: PackedInt32Array, kept: PackedInt32Array, vertices: PackedVector3Array) -> PackedInt32Array:
	var visible := {}
	for index in kept:
		visible[vertices[index].snapped(Vector3.ONE * 0.0001)] = true
	var bordering := PackedInt32Array()
	for t in range(0, candidates.size(), 3):
		var triangle := candidates.slice(t, t + 3)
		if Array(triangle).any(func(index: int) -> bool: return visible.has(vertices[index].snapped(Vector3.ONE * 0.0001))):
			bordering.append_array(triangle)
	return bordering

static func _is_touched(cover: TriangleMesh, point: Vector3, normal: Vector3) -> bool:
	for direction: Vector3 in [normal, -normal]:
		var hit := cover.intersect_ray(point - direction * RAY_START_OFFSET, direction)
		if not hit.is_empty() and point.distance_to(hit["position"]) < LOOSE_CLOTH:
			return true
	return false

## Drops the connected patches smaller than MIN_VISIBLE_PATCH triangles. Corners connect by position, because the
## mesh repeats vertices along its UV seams.
static func _without_small_patches(indices: PackedInt32Array, vertices: PackedVector3Array) -> PackedInt32Array:
	var triangles_at := {} # corner position -> the triangles that use it
	for i in indices.size():
		var corner := vertices[indices[i]].snapped(Vector3.ONE * 0.0001)
		if not triangles_at.has(corner):
			triangles_at[corner] = []
		triangles_at[corner].append(i / 3)
	var seen := {}
	var visible := PackedInt32Array()
	for first in indices.size() / 3:
		if seen.has(first):
			continue
		seen[first] = true
		var patch: Array[int] = [first]
		var next := 0
		while next < patch.size():
			for corner_index in 3:
				var corner := vertices[indices[patch[next] * 3 + corner_index]].snapped(Vector3.ONE * 0.0001)
				for neighbour: int in triangles_at[corner]:
					if not seen.has(neighbour):
						seen[neighbour] = true
						patch.append(neighbour)
			next += 1
		if patch.size() >= MIN_VISIBLE_PATCH:
			for triangle in patch:
				visible.append_array(indices.slice(triangle * 3, triangle * 3 + 3))
	return visible

## Covered when the ray along the normal meets the cloth, or when the cloth wraps the point on nearly every side
## (generated cloth has small holes: skin right under one would show through it as a speck).
static func _is_covered(cover: TriangleMesh, point: Vector3, normal: Vector3) -> bool:
	var start := point + normal * RAY_START_OFFSET
	if _meets_cover(cover, start, normal) or _pokes_through(cover, start, normal): # from the same start: no gap between
		return true
	var side := normal.cross(Vector3.UP if absf(normal.y) < 0.9 else Vector3.RIGHT).normalized()
	var hits := 0
	for turn in WRAP_RAY_COUNT:
		var tilt_axis := side.rotated(normal, TAU * turn / WRAP_RAY_COUNT)
		if _meets_cover(cover, start, normal.rotated(tilt_axis, WRAP_RAY_TILT)):
			hits += 1
	return hits >= WRAP_RAY_COUNT - 1

## The ray into the body meets cloth facing the same way as the skin, close by: the skin is out of the cloth there.
static func _pokes_through(cover: TriangleMesh, point: Vector3, normal: Vector3) -> bool:
	var hit := cover.intersect_ray(point, -normal)
	if hit.is_empty() or point.distance_to(hit["position"]) > MAX_POKE_DEPTH:
		return false
	var cloth_normal: Vector3 = hit["normal"]
	return absf(cloth_normal.dot(normal)) > 0.5

static func _meets_cover(cover: TriangleMesh, start: Vector3, direction: Vector3) -> bool:
	var hit := cover.intersect_ray(start, direction)
	return not hit.is_empty() and start.distance_to(hit["position"]) <= MAX_COVER_DISTANCE
