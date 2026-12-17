class_name CoveredSkin
extends RefCounted

## Hides the base body's skin under worn clothes, as games with modular outfits do. A piece is conformed out of the
## skin at rest, but in motion the body bends a little differently than the cloth and pokes through, so the cloth
## looks torn. The skin it covers is removed instead: a point of the skin is covered when the ray from it along the
## skin normal (in the shared rest pose) meets a worn piece close by. The body is low-poly, so one triangle can reach
## from under the collar down the back: a triangle goes when its centre and at least two of its corners are covered.
## Skin seen through an opening (the neckline, an open cuff) has its centre's ray leave through the opening, so it stays.
## On a body part covered almost whole, small leftovers go too: generated cloth has holes, and skin right under one
## shows. Larger leftovers are meant to be seen (the forearm below a short sleeve, the chest in a neckline) and stay.

const MAX_COVER_DISTANCE := 0.30 # metres: wide sleeves and hakama hang this far from the limb they cover
const RAY_START_OFFSET := 0.002 # start just off the skin so the ray never hits the triangle it starts on
## Pack cloth (Quaternius outfits) is made over a body that the game hides, so that body's chest pokes a little
## through the shirt; on ours too. Skin with cloth this close behind it (inward, facing the same way) is covered.
const MAX_POKE_DEPTH := 0.03
const MIN_COVERED_CORNERS := 2
const MOSTLY_COVERED := 0.8 # from this share on, small skin leftovers are cloth holes, not openings
const MIN_VISIBLE_PATCH := 24 # triangles: a connected skin patch smaller than this is a leftover
const WRAP_RAY_COUNT := 6 # tilted rays around the normal that test whether the cloth wraps a point
const WRAP_RAY_TILT := deg_to_rad(40.0)

## Rebuilds each body mesh from its original without the triangles the pieces cover; no pieces restores them.
## `originals` keeps each body MeshInstance3D's untouched mesh between calls.
static func apply(skeleton: Skeleton3D, body_meshes: Array[MeshInstance3D], pieces: Array[MeshInstance3D], originals: Dictionary) -> int:
	var cover := _cover_shape(skeleton, pieces)
	var removed := 0
	for body in body_meshes:
		if not originals.has(body):
			originals[body] = body.mesh
		var original: ArrayMesh = originals[body]
		if cover == null:
			body.mesh = original
			continue
		var kept := _without_covered(original, _rest_transform(skeleton, body), cover)
		removed += int(kept["removed"])
		body.mesh = kept["mesh"]
		if kept["mesh"].get_surface_count() == 0:
			body.mesh = original
			body.visible = false
	return removed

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

static func _without_covered(original: ArrayMesh, to_rest: Transform3D, cover: TriangleMesh) -> Dictionary:
	var mesh := ArrayMesh.new()
	mesh.blend_shape_mode = original.blend_shape_mode
	for shape in original.get_blend_shape_count():
		mesh.add_blend_shape(original.get_blend_shape_name(shape))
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
			for t in range(0, indices.size(), 3):
				var a := indices[t]
				var b := indices[t + 1]
				var c := indices[t + 2]
				var corners := covered[a] + covered[b] + covered[c]
				var centre := to_rest * ((vertices[a] + vertices[b] + vertices[c]) / 3.0)
				var centre_normal := (normal_basis * (normals[a] + normals[b] + normals[c])).normalized()
				if corners >= MIN_COVERED_CORNERS and _is_covered(cover, centre, centre_normal):
					removed += 1
				else:
					kept.append_array([a, b, c])
			if kept.size() <= (1.0 - MOSTLY_COVERED) * indices.size():
				kept = _without_small_patches(kept, vertices)
			if kept.is_empty():
				continue
			arrays[Mesh.ARRAY_INDEX] = kept
		var flags := original.surface_get_format(surface) & Mesh.ARRAY_FLAG_USE_8_BONE_WEIGHTS
		mesh.add_surface_from_arrays(original.surface_get_primitive_type(surface), arrays, original.surface_get_blend_shape_arrays(surface), {}, flags)
		mesh.surface_set_material(surface, original.surface_get_material(surface))
		mesh.surface_set_name(surface, original.surface_get_name(surface))
	return {"mesh": mesh, "removed": removed}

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
	if _meets_cover(cover, start, normal) or _pokes_through(cover, point, normal):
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
