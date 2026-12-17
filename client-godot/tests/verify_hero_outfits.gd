extends Node

## Check of the one playable body, the planar Quaternius hero, in each of its outfits (PlayerBody.PLANAR_OUTFITS):
## every piece is there and painted in its colour, gloves and rigid plates come and go with the outfit, and no skin
## stands out of the clothes at rest. O (and the HUD) changes the outfit and saves it; B no longer changes the body. The
## Lobby and the character creator show the same hero.
## Run: OUTFIT_SHOTS=<dir> godot --path client-godot res://tests/verify_hero_outfits.tscn

const MAX_DRESS_MS := 700 # loaded pieces; mostly CoveredSkin
const MAX_POKING := 2 # vertices: a fold touching the cloth's edge

var failures: int = 0

func _ready() -> void:
	GameState.offline_mode = true
	GameState.art_style = "base_3d"
	GameState.planar_outfit = "peasant"
	GameState.avatar_config["body"] = "male"
	GameState.worn_wearables = BodyWardrobe.STARTER_OUTFIT.duplicate()
	var world: Node = load("res://scenes/mundo0.tscn").instantiate()
	add_child(world)
	await get_tree().create_timer(1.0).timeout
	var hero: CharacterBody3D = world.get("hero")
	var body: PlayerBody = hero.get("player_body")
	_expect(body.variant == PlayerBody.PLANAR_VARIANT, "the hero plays the planar body")
	_expect(is_equal_approx(float(body.creature.meta["height"]), 1.78), "it stands 1.78 m tall")
	for action in ["idle", "run", "attack", "draw"]:
		_expect(body.creature.has_action(action), "it plays %s" % action)
	await _press(KEY_B)
	_expect(hero.get("player_body") == body, "B does not change the body")

	hero.global_position = world.WARDROBE_POSITION + Vector3(0.0, 0.0, 1.7)
	hero.call("toggle_combat_stance")
	for id: String in PlayerBody.PLANAR_OUTFITS: # each piece loads from disk once
		body.set_planar_outfit(id)
	hero.call("set_planar_outfit", "peasant")
	await _frames(5)
	for id: String in PlayerBody.PLANAR_OUTFITS:
		_expect(GameState.planar_outfit == id and body.planar_outfit == id, "O reaches %s and saves it" % id)
		await _check_outfit(body, id)
		_expect(body.in_combat, "%s: the combat stance carries over" % id)
		await _shoot(id)
		await _press(KEY_O)
	_expect(GameState.planar_outfit == "peasant", "O comes back to the first outfit")
	world.get("hud").emit_signal("planar_outfit_selected", "scout")
	_expect(body.planar_outfit == "scout", "the HUD button changes the outfit")
	hero.call("toggle_combat_stance")
	world.open_wardrobe()
	await _check_close_up(world)
	world.queue_free()
	await _frames(3)

	GameState.planar_outfit = "sentinel"
	var lobby: Node = load("res://scenes/reino.tscn").instantiate()
	add_child(lobby)
	await get_tree().create_timer(0.5).timeout
	_expect_painted(lobby.get("hero").get("player_body"), "the Lobby")
	await _shoot("lobby")
	lobby.queue_free()
	await _frames(3)
	var creator: Node = load("res://scenes/character_creator.tscn").instantiate()
	add_child(creator)
	await _frames(5)
	_expect_painted(creator.get("preview_body"), "the character creator")
	_expect((creator.get("wearable_buttons")["outfit"] as Dictionary).keys() == PlayerBody.PLANAR_OUTFITS.keys(), "the creator offers every outfit")
	(creator.get("wearable_buttons")["outfit"]["wayfarer"] as Button).pressed.emit()
	_expect(creator.get("preview_body").planar_outfit == "wayfarer", "choosing one dresses the preview")
	await _frames(20)
	await _shoot("creator")

	print("HERO OUTFITS: %s" % ("OK" if failures == 0 else "%d FAILED" % failures))
	get_tree().quit(1 if failures > 0 else 0)

func _check_outfit(body: PlayerBody, id: String) -> void:
	var look: Dictionary = PlayerBody.PLANAR_OUTFITS[id]
	var other := "ranger" if id == "peasant" else "peasant"
	body.set_planar_outfit(other)
	var started := Time.get_ticks_msec()
	body.set_planar_outfit(id)
	var dress_ms := Time.get_ticks_msec() - started
	_expect(dress_ms < MAX_DRESS_MS, "%s: changing into it is quick (%d ms)" % [id, dress_ms])
	await _frames(3)
	for slot: String in look["clothes"]:
		_expect(body.wearing(slot) == look["clothes"][slot], "%s: wears %s" % [id, look["clothes"][slot]])
		_expect(look["colors"].has(slot), "%s: has a colour for %s" % [id, slot])
	_expect(body.wearing("Hair") == look.get("hair", PlayerBody.PLANAR_HAIR), "%s: wears its hair" % id)
	var hands: MeshInstance3D = body.find_children(PlayerBody.HANDS_MESH, "MeshInstance3D", true, false)[0]
	_expect(hands.get_meta(PlayerBody.SURFACE, "skin") == ("leather" if look.has("gloves") else "skin"), "%s: gloves as the outfit says" % id)
	var plates: Array = look.get("rigid", [])
	_expect(body.rigid_pieces.size() == plates.size(), "%s: %d rigid plates" % [id, plates.size()])
	for index in body.rigid_pieces.size():
		_expect((body.rigid_pieces[index].get_parent() as BoneAttachment3D).bone_name == plates[index]["bone"], "%s: the plate follows %s" % [id, plates[index]["bone"]])
	_expect_painted(body, id)
	var poking := _skin_out_of_cloth(body)
	print("%s: dressed in %d ms, %d skin vertices out of the cloth" % [id, dress_ms, poking])
	_expect(poking <= MAX_POKING, "%s: no skin stands out of the clothes (%d vertices)" % [id, poking])

func _expect_painted(body: PlayerBody, where: String) -> void:
	for mesh: MeshInstance3D in body.creature.rig.skeleton.find_children("*", "MeshInstance3D", true, false):
		if not mesh.has_meta("piece_file") or not str(mesh.get_meta("piece_file")).begins_with(BodyWardrobe.FOLDER):
			continue
		var material := mesh.get_active_material(0) as ShaderMaterial
		_expect(material != null and material.shader == PlanarMatte.SHADER, "%s: %s has the planar look" % [where, mesh.get_meta("piece_file").get_file()])

## How many vertices of the visible skin have cloth right behind them, at rest.
func _skin_out_of_cloth(body: PlayerBody) -> int:
	var skeleton := body.creature.rig.skeleton
	var cloth: Array[MeshInstance3D] = []
	for slot: String in body.worn:
		if slot != "Hair" and slot != "Head":
			cloth.append_array(body.worn[slot]["meshes"])
	var cover := CoveredSkin._cover_shape(skeleton, cloth)
	var poking := 0
	for skin: MeshInstance3D in skeleton.find_children("Slot_*", "MeshInstance3D", false, false):
		if not skin.visible or skin.name == "Slot_Hair":
			continue
		var to_rest := CoveredSkin._rest_transform(skeleton, skin)
		for surface in skin.mesh.get_surface_count():
			var arrays := skin.mesh.surface_get_arrays(surface)
			var used := {}
			for index: int in arrays[Mesh.ARRAY_INDEX]:
				used[index] = true
			for index: int in used:
				var normal: Vector3 = (to_rest.basis * arrays[Mesh.ARRAY_NORMAL][index]).normalized()
				var start: Vector3 = to_rest * arrays[Mesh.ARRAY_VERTEX][index] + normal * CoveredSkin.RAY_START_OFFSET
				if CoveredSkin._pokes_through(cover, start, normal) and not CoveredSkin._meets_cover(cover, start, normal): # not between two layers
					poking += 1
	return poking

## The wheel closes in to the face (and back), Z/X turn around the hero.
func _check_close_up(world: Node) -> void:
	for notch in 30:
		world.view.zoom_by(-1)
	await get_tree().create_timer(1.2).timeout
	var hero: Node3D = world.get("hero")
	var camera: Camera3D = world.get("camera")
	_expect(camera.global_position.distance_to(hero.global_position + Vector3(0, 2.05, 0)) < 2.5, "the camera gets close to the face")
	await _shoot("close_face")
	world.view.drag(Vector2(0, -300))
	await get_tree().create_timer(0.8).timeout
	await _shoot("close_feet")
	world.view.drag(Vector2(220, 180))
	for notch in 5:
		world.view.zoom_by(1)
	await get_tree().create_timer(0.8).timeout
	await _shoot("close_turned")
	for notch in 40:
		world.view.zoom_by(1)
	_expect(world.view.turn == 0.0 and world.view.zoom == CloseUpView.FARTHEST, "zooming out brings the game view back")
	world.view.set_zoom(world.WARDROBE_ZOOM)

func _shoot(shot_name: String) -> void:
	var dir := OS.get_environment("OUTFIT_SHOTS")
	if dir == "" or DisplayServer.get_name() == "headless":
		return
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(dir.path_join(shot_name + ".png"))

func _press(keycode: Key) -> void:
	for pressed in [true, false]:
		var event := InputEventKey.new()
		event.keycode = keycode
		event.physical_keycode = keycode
		event.pressed = pressed
		Input.parse_input_event(event)
		await _frames(2)

func _frames(count: int) -> void:
	for i in count:
		await get_tree().process_frame

func _expect(condition: bool, label: String) -> void:
	if not condition:
		failures += 1
		push_error("FAILED: " + label)
