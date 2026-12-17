extends Node

## Check of the Mundo 0 wardrobe. The hero (planar body) picks whole outfits (PlayerBody.PLANAR_OUTFITS). The heroine,
## still on the older base, picks pieces: E next to the wardrobe opens the panel with the pieces fitted to her base
## (BodyWardrobe), one per slot, and the choice is saved. Pieces bind on the body's skeleton and leave the base visible under them. Mundo 0 offers no other hero
## style (no style buttons, V does nothing); closing the wardrobe brings back the style that was being played.
## Run: WARDROBE_SHOTS=<dir> godot --path client-godot res://tests/verify_wardrobe.tscn

const HEROINE_CLOTHES := {"Torso": "camponesa_torso", "Legs": "camponesa_legs", "Feet": "camponesa_feet"}

var failures: int = 0

func _ready() -> void:
	GameState.offline_mode = true
	await _check_outfit_choice()
	GameState.art_style = "hades_modular"
	GameState.avatar_config["body"] = "female"
	GameState.worn_wearables = HEROINE_CLOTHES.duplicate()
	var starter := HEROINE_CLOTHES.duplicate()
	var world: Node = load("res://scenes/mundo0.tscn").instantiate()
	add_child(world)
	await get_tree().create_timer(1.0).timeout
	var hud: CanvasLayer = world.get("hud")
	_expect((hud.get("style_buttons") as Dictionary).is_empty(), "Mundo 0 shows no hero style buttons")
	await _press(KEY_V)
	_expect(GameState.art_style == "hades_modular", "V does not switch the hero style in Mundo 0")

	var hero: CharacterBody3D = world.get("hero")
	hero.global_position = world.WARDROBE_POSITION + Vector3(0.0, 0.0, 1.7)
	await _frames(10)
	_expect(world.near_wardrobe, "hero is next to the wardrobe")
	await _press(KEY_E)
	_expect(world.is_wardrobe_open(), "E opens the wardrobe")
	_expect(GameState.art_style == "base_3d", "the wardrobe shows the modular base body")
	var body: PlayerBody = hero.get("player_body")
	_expect(body != null and body.outfit() == starter, "the hero starts in the starter clothes (%s)" % (body.outfit() if body else {}))
	_expect_bound(body, 3, "the three starter pieces are bound")
	_expect(_slot(body, "Head").visible and _slot(body, "Hands").visible, "the base head and hands show out of the clothes")
	_expect(not _slot(body, "Feet").visible, "the boots replace the base's feet")
	var torso := _slot(body, "Torso")
	var torso_hidden: bool = not torso.visible or torso.mesh.get_faces().size() < body.get("_uncovered_skin")[torso].get_faces().size()
	_expect(torso_hidden, "the skin under the clothes is removed, so it never pokes through the cloth")
	await _frames(30)
	await _shoot("starter")

	var panel: CanvasLayer = world.wardrobe_panel
	var torso_choices: Dictionary = panel.choice_buttons["Torso"]
	_expect(torso_choices["camponesa_torso"].button_pressed, "the panel marks the worn torso")
	torso_choices[""].button_pressed = true
	await _frames(10)
	_expect(body.wearing("Torso") == "" and not GameState.worn_wearables.has("Torso"), "Nenhum takes the torso off and saves it")
	_expect_bound(body, 2, "legs and feet stay on")
	await _shoot("no_torso")

	panel.emit_signal("outfit_chosen", {})
	await _frames(10)
	_expect(body.outfit().is_empty() and GameState.worn_wearables.is_empty(), "Tirar tudo leaves the body bare")
	_expect_bound(body, 0, "no piece is bound")
	_expect(panel.choice_buttons["Legs"][""].button_pressed, "the panel shows the bare slots")
	await _shoot("bare")

	panel.emit_signal("outfit_chosen", starter)
	await _frames(10)
	_expect(body.outfit() == starter and GameState.worn_wearables == starter, "a whole outfit goes on at once")
	var yaw_before := float(hero.get("base_hero_yaw"))
	world.spinning_hero = true
	await _frames(30)
	_expect(not is_equal_approx(float(hero.get("base_hero_yaw")), yaw_before), "Girar o herói turns the body")
	world.spinning_hero = false
	await _shoot("turning")

	# Hair: one of the pieces fitted to the base, recolored by the hair color; the scalp hides only if the piece says so.
	var hairs: Array = BodyWardrobe.pieces_for("f").get("Hair", [])
	_expect(hairs.size() >= 1, "the female base has hair pieces (%d)" % hairs.size())
	if not hairs.is_empty():
		var hair_slug := str(hairs[0]["slug"])
		panel.choice_buttons["Hair"][hair_slug].button_pressed = true
		await _frames(10)
		_expect(body.wearing("Hair") == hair_slug and GameState.worn_wearables.get("Hair") == hair_slug, "the hair goes on and is saved")
		_expect(body.creature.rig.skeleton.get_node("Slot_Hair").visible != ("Hair" in hairs[0]["hidesBaseSlots"]), "the scalp shows under the hair unless the piece hides it")
		var hair_mesh: MeshInstance3D = body.worn["Hair"]["meshes"][0]
		var tint: Material = hair_mesh.get_surface_override_material(0)
		_expect(tint is ShaderMaterial, "the hair is drawn with the hair tint")
		body.set_hair_color(Color(0.9, 0.2, 0.2))
		_expect(tint is ShaderMaterial and (hair_mesh.get_surface_override_material(0) as ShaderMaterial).get_shader_parameter("hair_color").is_equal_approx(Color(0.9, 0.2, 0.2)), "the hair color can be changed")
		await _shoot("hair")
		# Helmet: fitted to the skull by its hollow; it hides the worn hair, which comes back when it is taken off.
		var helmets: Array = BodyWardrobe.pieces_for("f").get("Head", [])
		_expect(helmets.size() >= 1, "the female base has helmets (%d)" % helmets.size())
		if not helmets.is_empty():
			panel.choice_buttons["Head"][str(helmets[0]["slug"])].button_pressed = true
			await _frames(10)
			_expect(body.wearing("Head") == str(helmets[0]["slug"]), "the helmet goes on")
			_expect(not hair_mesh.visible and body.wearing("Hair") == hair_slug, "the helmet hides the worn hair without taking it off")
			await _shoot("helmet")
			panel.choice_buttons["Head"][""].button_pressed = true
			await _frames(10)
			_expect(hair_mesh.visible, "taking the helmet off shows the hair again")
		panel.choice_buttons["Hair"][""].button_pressed = true
		await _frames(10)
		_expect(body.creature.rig.skeleton.get_node("Slot_Hair").visible, "bald again: the skin cap is back")

	var torso_mesh: MeshInstance3D = body.worn["Torso"]["meshes"][0]
	var skeleton: Skeleton3D = body.creature.rig.skeleton
	_expect(torso_mesh.skeleton == torso_mesh.get_path_to(skeleton), "pieces are bound to the base skeleton")
	await _press(KEY_E)
	_expect(not world.is_wardrobe_open(), "E closes the wardrobe")
	_expect(GameState.art_style == "hades_modular", "closing goes back to the hero being played (%s)" % GameState.art_style)

	print("WARDROBE: ", "OK" if failures == 0 else "%d FAILURES" % failures)
	get_tree().quit(1 if failures > 0 else 0)

## The planar hero: the panel lists outfits instead of slots, marks the one worn, and choosing one dresses and saves it.
func _check_outfit_choice() -> void:
	GameState.art_style = "base_3d"
	GameState.avatar_config["body"] = "male"
	GameState.planar_outfit = "peasant"
	GameState.worn_wearables = BodyWardrobe.STARTER_OUTFIT.duplicate()
	_expect(BodyWardrobe.starter_outfit("m").size() == BodyWardrobe.STARTER_OUTFIT.size(), "the starter pieces exist for the hero")
	var world: Node = load("res://scenes/mundo0.tscn").instantiate()
	add_child(world)
	await get_tree().create_timer(1.0).timeout
	world.open_wardrobe()
	var outfits: Dictionary = world.wardrobe_panel.outfit_buttons
	_expect(outfits.keys() == PlayerBody.PLANAR_OUTFITS.keys() and (world.wardrobe_panel.choice_buttons as Dictionary).is_empty(), "the hero's wardrobe lists the outfits")
	_expect((outfits["peasant"] as Button).button_pressed, "the outfit worn is marked")
	(outfits["wayfarer"] as Button).button_pressed = true
	await _frames(5)
	_expect(GameState.planar_outfit == "wayfarer" and world.get("hero").get("player_body").wearing("Hands") == "ranger_bracers", "choosing an outfit dresses the hero and saves it")
	await _shoot("outfits")
	world.queue_free()
	await _frames(3)

func _slot(body: PlayerBody, slot: String) -> MeshInstance3D:
	return body.creature.rig.skeleton.get_node("Slot_" + slot)

func _base_slots(body: PlayerBody) -> Array:
	return body.creature.rig.skeleton.get_children().filter(func(node: Node) -> bool: return str(node.name).begins_with("Slot_"))

func _expect_bound(body: PlayerBody, count: int, label: String) -> void:
	var bound := body.creature.rig.skeleton.get_children().filter(func(node: Node) -> bool: return str(node.get_meta("piece_file", "")).begins_with(BodyWardrobe.FOLDER) and not node.is_queued_for_deletion())
	_expect(bound.size() == count, "%s (%d meshes bound)" % [label, bound.size()])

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

func _shoot(shot_name: String) -> void:
	var dir := OS.get_environment("WARDROBE_SHOTS")
	if dir == "" or DisplayServer.get_name() == "headless":
		return
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(dir.path_join(shot_name + ".png"))
