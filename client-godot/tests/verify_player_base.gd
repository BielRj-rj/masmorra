extends Node

## Check of the playable base bodies (docs/ARQUITETURA_PERSONAGEM_MODULAR.md + docs/BIBLIA_ESTILO_3D.md):
## chr_player_base_{m,f}.glb have one 65-bone UAL Skeleton3D with the six skinned slot meshes (Slot_Head, Slot_Hair,
## Slot_Torso, Slot_Hands, Slot_Legs, Slot_Feet), fit the playable budget (12k-22k tris, 1.66-1.80 m, pivot between
## the feet), every slot hides on its own (Slot_Head keeps a scalp under the hair), and the Model Studio copies
## (heroi_masculino / heroi_feminino) play every player action.
## Run: PLAYER_BASE_SHOTS=<dir> godot --path client-godot --resolution 1280x720 res://tests/verify_player_base.tscn

const BASES := {"m": "heroi_masculino", "f": "heroi_feminino"}
const BASE_PATH := "res://assets/characters/player/chr_player_base_%s.glb"
const SLOT_NODES := ["Slot_Head", "Slot_Hair", "Slot_Torso", "Slot_Hands", "Slot_Legs", "Slot_Feet"]
const UAL_BONE_COUNT := 65
const MIN_TRIANGLES := 12000
const MAX_TRIANGLES := 22000
const MIN_HEIGHT := 1.66
const MAX_HEIGHT := 1.80
const PIVOT_TOLERANCE := 0.03
const PLAYER_ACTIONS := ["idle", "walk", "run", "sprint", "attack", "hit", "dodge", "death", "combat_idle", "draw", "sheathe", "attack_2", "attack_3"]
const QA_CAMERA_PITCH := 50.0 # BIBLIA_ESTILO_3D: isometric QA at 50 degrees

var failures: int = 0
var camera: Camera3D

func _ready() -> void:
	_build_stage()
	for gender in BASES:
		await _check_base_file(gender)
		await _check_studio_actions(BASES[gender])
	_finish()

func _check_base_file(gender: String) -> void:
	var path: String = BASE_PATH % gender
	var scene := load(path) as PackedScene
	_expect(scene != null, "%s loads" % path)
	if scene == null:
		return
	var body := scene.instantiate() as Node3D
	add_child(body)
	await _frames(2)
	var skeletons := body.find_children("*", "Skeleton3D", true, false)
	_expect(skeletons.size() == 1, "%s: exactly one Skeleton3D (found %d)" % [gender, skeletons.size()])
	if skeletons.is_empty():
		body.queue_free()
		return
	var skeleton := skeletons[0] as Skeleton3D
	_expect(skeleton.get_bone_count() == UAL_BONE_COUNT, "%s: UAL skeleton with %d bones (has %d)" % [gender, UAL_BONE_COUNT, skeleton.get_bone_count()])
	for bone in ["root", "pelvis", "spine_03", "neck_01", "Head", "hand_r", "hand_l", "foot_r", "foot_l"]:
		_expect(skeleton.find_bone(bone) >= 0, "%s: bone %s exists" % [gender, bone])

	var slots := {}
	for slot_name in SLOT_NODES:
		var slot := skeleton.find_child(slot_name, false, false) as MeshInstance3D
		_expect(slot != null, "%s: %s is a MeshInstance3D child of the Skeleton3D" % [gender, slot_name])
		if slot:
			_expect(slot.skin != null and slot.mesh != null, "%s: %s is skinned to the skeleton" % [gender, slot_name])
			slots[slot_name] = slot
	if slots.size() != SLOT_NODES.size():
		body.queue_free()
		return

	var triangles := 0
	var bounds := AABB()
	var first := true
	for slot: MeshInstance3D in slots.values():
		triangles += _triangle_count(slot.mesh)
		var box := _rest_transform(slot, skeleton) * slot.mesh.get_aabb()
		bounds = box if first else bounds.merge(box)
		first = false
	_expect(triangles >= MIN_TRIANGLES and triangles <= MAX_TRIANGLES, "%s: %d triangles within the playable budget %d-%d" % [gender, triangles, MIN_TRIANGLES, MAX_TRIANGLES])
	var height := bounds.size.y
	_expect(height >= MIN_HEIGHT - 0.005 and height <= MAX_HEIGHT + 0.005, "%s: %.3f m tall (%.2f-%.2f)" % [gender, height, MIN_HEIGHT, MAX_HEIGHT])
	var center := bounds.get_center()
	_expect(absf(bounds.position.y) < PIVOT_TOLERANCE and absf(center.x) < PIVOT_TOLERANCE * 2.0 and absf(center.z) < PIVOT_TOLERANCE * 2.0, "%s: pivot on the ground between the feet (min y %.3f, center x %.3f z %.3f)" % [gender, bounds.position.y, center.x, center.z])

	var head: MeshInstance3D = slots["Slot_Head"]
	_expect(head.mesh.get_surface_count() >= 2, "%s: Slot_Head carries a scalp surface for when Slot_Hair is hidden" % gender)
	for slot_name in SLOT_NODES:
		slots[slot_name].visible = false
		var others_visible := SLOT_NODES.all(func(other: String) -> bool: return other == slot_name or slots[other].visible)
		_expect(not slots[slot_name].visible and others_visible, "%s: %s hides on its own" % [gender, slot_name])
		slots[slot_name].visible = true

	body.position = Vector3(-0.6 if gender == "m" else 0.6, 0.0, 0.0)
	await _shoot("base_%s" % gender)
	slots["Slot_Hair"].visible = false
	await _shoot("base_%s_no_hair" % gender)
	body.queue_free()
	await _frames(2)

func _check_studio_actions(model_slug: String) -> void:
	var creature := StudioCreature.new()
	add_child(creature)
	_expect(creature.setup(model_slug), "%s: Model Studio copy loads" % model_slug)
	if creature.rig == null:
		creature.queue_free()
		return
	var skeleton := creature.rig.skeleton
	for slot_name in SLOT_NODES:
		_expect(skeleton.find_child(slot_name, true, false) != null, "%s: runtime body has %s" % [model_slug, slot_name])
	var hand := skeleton.find_bone("hand_r")
	for action in PLAYER_ACTIONS:
		_expect(creature.has_action(action), "%s: has the %s action" % [model_slug, action])
		if not creature.has_action(action):
			continue
		creature.play(action)
		var rest_pose := skeleton.get_bone_global_pose(hand).origin
		var moved := 0.0
		for frame in 20:
			await get_tree().process_frame
			moved = maxf(moved, skeleton.get_bone_global_pose(hand).origin.distance_to(rest_pose))
		_expect(creature.action_playing == action and moved > 0.002, "%s: %s animates the skinned body (hand moved %.3f m)" % [model_slug, action, moved])
	creature.queue_free()
	await _frames(2)

## Where the engine draws a skinned mesh in its rest pose: skeleton * bone rest * bind pose (the node's own
## transform is ignored for skinned meshes).
func _rest_transform(slot: MeshInstance3D, skeleton: Skeleton3D) -> Transform3D:
	var skin := slot.skin
	var bone := skin.get_bind_bone(0)
	if bone < 0:
		bone = skeleton.find_bone(skin.get_bind_name(0))
	return skeleton.global_transform * skeleton.get_bone_global_rest(bone) * skin.get_bind_pose(0)

func _triangle_count(mesh: Mesh) -> int:
	var count := 0
	for surface in mesh.get_surface_count():
		var arrays := mesh.surface_get_arrays(surface)
		var indices: PackedInt32Array = arrays[Mesh.ARRAY_INDEX]
		count += (indices.size() if indices.size() > 0 else (arrays[Mesh.ARRAY_VERTEX] as PackedVector3Array).size()) / 3
	return count

func _build_stage() -> void:
	camera = Camera3D.new()
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 2.6
	camera.rotation_degrees = Vector3(-QA_CAMERA_PITCH, 0.0, 0.0)
	camera.position = Vector3(0.0, 0.9, 0.0) + camera.basis.z * 6.0
	add_child(camera)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-55.0, 35.0, 0.0)
	add_child(sun)
	var environment := WorldEnvironment.new()
	environment.environment = Environment.new()
	environment.environment.background_mode = Environment.BG_COLOR
	environment.environment.background_color = Color(0.78, 0.8, 0.82) # bright neutral floor, as in the QA checklist
	environment.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.environment.ambient_light_color = Color(0.7, 0.7, 0.72)
	add_child(environment)

func _finish() -> void:
	print("PLAYER BASE: ", "OK" if failures == 0 else "%d FAILURES" % failures)
	get_tree().quit(1 if failures > 0 else 0)

func _frames(count: int) -> void:
	for i in count:
		await get_tree().process_frame

func _expect(condition: bool, label: String) -> void:
	if not condition:
		failures += 1
		push_error("FAILED: " + label)
	else:
		print("ok: ", label)

func _shoot(shot_name: String) -> void:
	var dir := OS.get_environment("PLAYER_BASE_SHOTS")
	if dir == "" or DisplayServer.get_name() == "headless":
		return
	await _frames(3)
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(dir.path_join(shot_name + ".png"))
