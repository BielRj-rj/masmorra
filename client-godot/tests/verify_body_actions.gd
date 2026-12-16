extends Node

## Check of the UAL clips the playable body gained beyond walking and striking (meta.json actions from the Model
## Studio's player defaults):
## - Space: a roll when relaxed ("dodge"), the low lunge of Sword_Dash in the combat stance ("dash");
## - a blow: light ones alternate "hit" / "hit_head", a heavy one plays "knockback"; a strike is not interrupted;
## - a monster's shown attack next to the hero makes the hero flinch when the blow lands (no damage);
## - relaxed only (a drawn weapon keeps its guard): E on the armory "pick_up", opening the wardrobe "interact";
##   walking off ends a gesture.
## Run: godot --headless --path client-godot res://tests/verify_body_actions.tscn

const NEW_ACTIONS: Array[String] = ["dash", "dodge", "hit", "hit_head", "knockback", "interact", "pick_up"]

var failures: int = 0

func _ready() -> void:
	GameState.offline_mode = true
	GameState.art_style = "base_3d"
	GameState.avatar_config["weapon"] = "wpn_sword"
	GameState.avatar_config["body"] = "male"
	var world: Node = load("res://scenes/mundo0.tscn").instantiate()
	add_child(world)
	await get_tree().create_timer(1.0).timeout
	var hero: CharacterBody3D = world.get("hero")
	var body: PlayerBody = hero.get("player_body")
	_expect(body != null, "the hero is the modular 3D body")
	if body == null:
		_finish()
		return
	for action in NEW_ACTIONS:
		_expect(body.creature.has_action(action), "the body has the action %s" % action)

	# Dash.
	await _press(KEY_SPACE)
	_expect(body.creature.action_playing == "dodge", "relaxed: Space rolls (%s)" % body.creature.action_playing)
	await _until_rest(body)
	await _press(KEY_R)
	await _until_rest(body)
	_expect(body.in_combat, "R draws the weapon")
	await _press(KEY_SPACE)
	_expect(body.creature.action_playing == "dash", "combat: Space lunges (%s)" % body.creature.action_playing)
	var dash_seconds := body.creature.action_seconds("dash")
	_expect(dash_seconds > 0.4 and dash_seconds < 0.9, "the dash lasts about its cooldown (%.2f s)" % dash_seconds)
	await _until_rest(body)

	# Hit reactions.
	_expect(body.react_to_hit(false) == "hit", "a light blow: chest flinch")
	await _until_rest(body)
	_expect(body.react_to_hit(false) == "hit_head", "the next light blow: head flinch")
	await _until_rest(body)
	_expect(body.react_to_hit(true) == "knockback", "a heavy blow knocks the body back")
	await _until_rest(body)
	body.strike()
	_expect(body.react_to_hit(true) == "" and body.is_striking(), "a strike is not cut by a blow")
	await _until_rest(body)

	# A monster's shown attack lands on the hero.
	world.call("_spawn_enemy", "skeleton", hero.global_position + Vector3(1.0, 0.0, 0.0))
	var flinched := false
	for i in 300:
		await get_tree().physics_frame
		if body.creature.action_playing in ["hit", "hit_head", "knockback"]:
			flinched = true
			break
	_expect(flinched, "a monster's blow next to the hero makes it flinch")
	world.call("_clear_spawned_mobs")
	await _press(KEY_R)
	await _until_rest(body)

	# Gestures.
	world.call("take_weapon", "wpn_staff")
	_expect(body.creature.action_playing == "pick_up", "taking a weapon from the armory reaches for it (%s)" % body.creature.action_playing)
	body.advance(1.0 / 60.0, Vector3(3.0, 0.0, 0.0))
	_expect(body.creature.action_playing != "pick_up", "walking off ends the gesture")
	world.call("take_weapon", "wpn_sword")
	await _until_rest(body)
	world.call("open_wardrobe")
	await _frames(2)
	_expect(body.creature.action_playing == "interact", "opening the wardrobe plays the interact gesture (%s)" % body.creature.action_playing)
	world.call("close_wardrobe")
	_finish()

## Waits until the body is back in its stance's idle (one-shots done), at most 3 s.
func _until_rest(body: PlayerBody) -> void:
	for i in 180:
		if not body.creature.is_one_shot(body.creature.action_playing):
			return
		await get_tree().process_frame

func _press(key: Key) -> void:
	for pressed in [true, false]:
		var event := InputEventKey.new()
		event.keycode = key
		event.physical_keycode = key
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

func _finish() -> void:
	print("BODY ACTIONS: ", "OK" if failures == 0 else "%d FAILURES" % failures)
	get_tree().quit(1 if failures > 0 else 0)
