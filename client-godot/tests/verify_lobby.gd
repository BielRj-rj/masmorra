extends Node

## Check of the Lobby interactions (#28): NPCs stand in the square, walking up to one shows the talk prompt and the
## talk button, talking opens the dialogue balloon (next / close, Esc), I opens the bag with the account's items and
## equipping one is saved, and the hero's class, spot and gear are still there when the Lobby is opened again.
## Run: LOBBY_SHOTS=<dir> godot --path client-godot --resolution 1280x720 res://tests/verify_lobby.tscn

var failures: int = 0
var shots_dir := OS.get_environment("LOBBY_SHOTS")

func _ready() -> void:
	DirAccess.remove_absolute(ProjectSettings.globalize_path(GameState.OFFLINE_SAVE_PATH))
	GameState.set_offline("arqueiro")
	GameState.account.class_save("arqueiro")["inv"] = [
		{"u": "w1", "s": "arma", "c": 0, "p": 0, "st": {"dmg": 1.0}},
		{"u": "w2", "s": "arma", "c": 3, "p": 2, "st": {"dmg": 1.1, "crit": 0.9}},
		{"u": "r1", "s": "armadura", "c": 1, "p": 0, "st": {"hp": 1.0}},
	]
	GameState.account.equip("arqueiro", "arma", "w1")
	GameState.art_style = "lpc"

	var world := await _open_lobby()
	var npcs: Array = world.get("npcs")
	_expect(npcs.size() >= 5, "the square has the town NPCs (%d)" % npcs.size())
	var borin: TownNpc = null
	for npc: TownNpc in npcs:
		if npc.npc_id == "ferreiro":
			borin = npc
	_expect(borin != null, "Borin the blacksmith is in the Lobby")
	if borin == null:
		_finish()
		return

	var hero: CharacterBody3D = world.get("hero")
	var hud: CanvasLayer = world.get("hud")
	hero.global_position = borin.global_position + Vector3(0.0, 0.0, 1.6)
	await get_tree().create_timer(0.3).timeout
	_expect(world.get("nearest_npc") == borin, "walking up to Borin makes him the one to talk to")
	_expect(str(hud.get("prompt_label").text).contains("Borin") and hud.get("talk_button").visible, "the prompt and the talk button show his name")
	await _shot("01_prompt")

	world.call("talk_to_nearest_npc")
	await get_tree().process_frame
	var dialogue: DialoguePanel = world.get("dialogue")
	_expect(dialogue.visible and dialogue.speaker_label.text.contains("Borin"), "talking opens Borin's balloon")
	_expect(dialogue.text_label.text == borin.lines[0], "the balloon shows his first line")
	await _shot("02_dialogue")
	dialogue.advance()
	_expect(dialogue.visible and dialogue.text_label.text == borin.lines[1], "next shows his second line")
	var esc := InputEventKey.new()
	esc.keycode = KEY_ESCAPE
	esc.pressed = true
	Input.parse_input_event(esc)
	await get_tree().process_frame
	await get_tree().process_frame
	_expect(not dialogue.visible, "Esc closes the balloon")

	var key_i := InputEventKey.new()
	key_i.keycode = KEY_I
	key_i.pressed = true
	Input.parse_input_event(key_i)
	await get_tree().process_frame
	await get_tree().process_frame
	var bag: InventoryPanel = world.get("inventory")
	_expect(bag.visible, "I opens the bag")
	_expect(bag.item_rows.size() == 3, "the bag lists the account's three items (%d)" % bag.item_rows.size())
	_expect(bag.equipped_names["arma"] == "Arco Curto", "the equipped bow is shown in its slot")
	await _shot("03_bag")
	_expect(bag.equip_from_row("w2"), "equipping the pistol from the bag works")
	_expect(bag.equipped_names["arma"] == "Pistola de Pederneira +2", "the weapon slot now shows the pistol")
	await _shot("04_bag_equipped")
	Input.parse_input_event(key_i)
	await get_tree().process_frame
	await get_tree().process_frame
	_expect(not bag.visible, "I closes the bag")

	hero.global_position = Vector3(4.0, 0.0, 9.0)
	await get_tree().create_timer(0.4).timeout
	world.queue_free()
	await get_tree().process_frame
	GameState.flush_account_save()
	GameState.set_offline("guerreiro") # reopening the client: the saved archer wins over the login default
	var reopened := await _open_lobby()
	var hero2: CharacterBody3D = reopened.get("hero")
	_expect(GameState.hero_class == "arqueiro", "the class is still the archer after reopening")
	_expect(hero2.global_position.distance_to(Vector3(4.0, 0.0, 9.0)) < 0.6, "the hero is back where he left the Lobby")
	_expect(str(GameState.account.equipped_item("arma").get("u", "")) == "w2", "the pistol is still equipped after reopening")
	await _shot("05_reopened")
	_finish()

func _open_lobby() -> Node:
	var world: Node = load("res://scenes/reino.tscn").instantiate()
	add_child(world)
	await get_tree().create_timer(0.8).timeout
	return world

func _shot(name: String) -> void:
	if shots_dir == "":
		return
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(shots_dir.path_join(name + ".png"))

func _expect(ok: bool, what: String) -> void:
	if ok:
		print("  ok  ", what)
	else:
		failures += 1
		push_error("FAIL: " + what)

func _finish() -> void:
	print("LOBBY: ", "OK" if failures == 0 else "%d FAILURE(S)" % failures)
	get_tree().quit(0 if failures == 0 else 1)
