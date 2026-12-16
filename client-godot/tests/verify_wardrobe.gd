extends Node

## Check of the Mundo 0 wardrobe: E next to it opens the panel and switches the hero to the model built from
## exported pieces; each toggle binds or drops that piece's .glb on the skeleton, and the choice is saved. Closing it
## brings back the hero style that was being played.
## Run: WARDROBE_SHOTS=<dir> godot --path client-godot res://tests/verify_wardrobe.tscn

var failures: int = 0

func _ready() -> void:
	GameState.offline_mode = true
	GameState.art_style = "hades_modular"
	GameState.worn_pieces = HeroWardrobe.default_worn()
	var world: Node = load("res://scenes/mundo0.tscn").instantiate()
	add_child(world)
	await get_tree().create_timer(1.0).timeout
	var hero: CharacterBody3D = world.get("hero")
	hero.global_position = world.WARDROBE_POSITION + Vector3(0.0, 0.0, 1.7)
	await _frames(10)
	_expect(world.near_wardrobe, "hero is next to the wardrobe")
	await _shoot("prompt")

	await _press_e()
	_expect(world.is_wardrobe_open(), "E opens the wardrobe")
	_expect(GameState.art_style == "valdoria_pieces", "the hero switches to the model built from pieces")
	var model: LiveHeroModel = hero.call("pieces_model")
	_expect_worn(model, HeroWardrobe.default_worn(), "starts with the recipe outfit")
	_expect(not model.rig.skeleton.get_node("Body_Feet").visible and model.rig.skeleton.get_node("Body_Head").visible, "pieces hide only the skin under them")
	await _frames(30)
	await _shoot("default")

	var panel: CanvasLayer = world.wardrobe_panel
	panel.piece_buttons["hood"].button_pressed = true
	await _frames(20)
	_expect_worn(model, HeroWardrobe.default_worn() + ["hood"], "the hood goes on")
	_expect(not model.rig.skeleton.get_node("Hair_SimpleParted").visible, "the hood hides the hair")
	await _shoot("hood")

	panel.call("_set_all", false)
	await _frames(20)
	_expect_worn(model, [], "everything comes off")
	_expect(model.rig.skeleton.get_node("Hair_SimpleParted").visible, "the hair is back without the hood")
	_expect(GameState.worn_pieces.is_empty(), "the empty outfit is saved")
	var regions := model.rig.skeleton.get_children().filter(func(node: Node) -> bool: return str(node.name).begins_with("Body_"))
	_expect(regions.size() == 8 and regions.all(func(node: MeshInstance3D) -> bool: return node.visible), "with nothing on, the whole body shows (%d regions)" % regions.size())
	await _shoot("bare")

	for outfit: Array in [["pants"], ["shirt", "sleeves"], ["boots", "bracers"]]:
		for piece: String in outfit:
			panel.piece_buttons[piece].button_pressed = true
		await _frames(20)
		await _shoot("only_" + "_".join(outfit))
		panel.call("_set_all", false)

	panel.call("_set_all", true)
	world.spinning_hero = true
	await _frames(45)
	_expect_worn(model, HeroWardrobe.pieces(), "everything goes on")
	_expect(GameState.worn_pieces.size() == HeroWardrobe.pieces().size(), "the full outfit is saved")
	await _shoot("all_turning")
	world.spinning_hero = false

	# A Model Studio outfit (saved in assets/model_studio/outfits) puts on its pieces with its colors.
	var outfits := HeroWardrobe.studio_outfits()
	if not outfits.is_empty():
		var outfit: Dictionary = outfits.values()[0]
		world.call("_wear_outfit", outfit)
		await _frames(20)
		_expect_worn(model, outfit["worn"], "the Studio outfit puts on its pieces")
		for piece: String in outfit.get("tints", {}):
			var tinted: Material = model.worn_meshes[piece][0].get_surface_override_material(0)
			_expect(tinted is BaseMaterial3D and tinted.albedo_color.is_equal_approx(Color.html(outfit["tints"][piece])), "%s takes the outfit color" % piece)
		_expect(GameState.piece_tints.size() == outfit.get("tints", {}).size(), "the outfit colors are saved")
		await _shoot("studio_outfit")
		world.call("_wear_outfit", {"worn": HeroWardrobe.pieces(), "tints": {}})
		_expect(GameState.piece_tints.is_empty(), "plain outfit clears the colors")

	# The pieces follow the animation: a piece's skinned bounds move with the attack pose.
	var boots: MeshInstance3D = model.worn_meshes["boots"][0]
	_expect(boots.skeleton == boots.get_path_to(model.rig.skeleton), "pieces are bound to the base skeleton")
	await _press_e()
	_expect(not world.is_wardrobe_open(), "E closes the wardrobe")
	_expect(GameState.art_style == "hades_modular", "closing goes back to the hero being played (%s)" % GameState.art_style)
	world.call("_apply_art_style", "valdoria_pieces")
	await _frames(4)
	hero.call("_try_attack", hero.camera_ref.unproject_position(hero.global_position + Vector3(2, 0, 0)))
	await _frames(8)
	_expect(model.current == HeroActionState.COMBO[0], "the dressed hero still attacks")
	await _shoot("attack")

	print("WARDROBE: ", "OK" if failures == 0 else "%d FAILURES" % failures)
	get_tree().quit(1 if failures > 0 else 0)

func _expect_worn(model: LiveHeroModel, pieces: Array, label: String) -> void:
	var bound := model.rig.skeleton.get_children().filter(func(node: Node) -> bool: return node.has_meta("piece_file") and not node.is_queued_for_deletion())
	var ok := model.worn_meshes.size() == pieces.size() and bound.size() == pieces.size()
	for piece: String in pieces:
		ok = ok and model.is_wearing(piece)
	_expect(ok, "%s (worn %s, %d meshes bound)" % [label, model.worn_meshes.keys(), bound.size()])

func _press_e() -> void:
	for pressed in [true, false]:
		var event := InputEventKey.new()
		event.keycode = KEY_E
		event.physical_keycode = KEY_E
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
