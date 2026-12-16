extends Node

## Visual check of the Sprite Studio hero: idle, walk and attack in the 4 directions of Mundo 0.
## Run: STUDIO_HERO_SHOTS=<dir> godot --path client-godot res://tests/verify_studio_hero.tscn

const DIRECTION_KEYS := {"up": KEY_W, "left": KEY_A, "down": KEY_S, "right": KEY_D}
const DIRECTION_ROWS := {"up": 0, "left": 1, "down": 2, "right": 3}
const DIRECTION_VECTORS := {"up": Vector3.FORWARD, "left": Vector3.LEFT, "down": Vector3.BACK, "right": Vector3.RIGHT}

var failures: int = 0

func _ready() -> void:
	GameState.offline_mode = true
	GameState.art_style = "hero_valdoria"
	var world: Node = load("res://scenes/mundo0.tscn").instantiate()
	add_child(world)
	await _wait(1.5)
	var hero: CharacterBody3D = world.get("hero")
	_shoot("idle")
	for direction: String in DIRECTION_KEYS:
		_press(DIRECTION_KEYS[direction], true)
		var columns := {}
		for i in 30:
			await get_tree().physics_frame
			columns[hero.sprite.frame % 4] = true
			if i == 20:
				_shoot("walk_" + direction)
		_press(DIRECTION_KEYS[direction], false)
		_expect(hero.facing_row == DIRECTION_ROWS[direction], "walk " + direction + " faces the right row")
		_expect(columns.size() >= 2, "walk " + direction + " changes frames")
		await _wait(0.2)
		_expect(hero.sprite.texture == hero.studio_atk_tex and hero.sprite.frame % 4 == 3, "idle after " + direction)

		hero.atk_cd = 0.0
		var aim: Vector3 = hero.global_position + DIRECTION_VECTORS[direction] * 3.0
		hero.call("_try_attack", hero.camera_ref.unproject_position(aim))
		var attack_columns := {}
		for i in 17:
			await get_tree().physics_frame
			if hero.sprite.texture == hero.studio_atk_tex:
				attack_columns[hero.sprite.frame % 4] = true
			if i == 6:
				_shoot("attack_" + direction)
		_expect(hero.facing_row == DIRECTION_ROWS[direction], "attack " + direction + " faces the right row")
		_expect(attack_columns.size() == 4, "attack " + direction + " plays its 4 frames")
		await _wait(0.3)
	print("STUDIO HERO: ", "OK" if failures == 0 else "%d FAILURES" % failures)
	get_tree().quit(1 if failures > 0 else 0)

func _wait(seconds: float) -> void:
	await get_tree().create_timer(seconds).timeout

func _press(key: Key, pressed: bool) -> void:
	var event := InputEventKey.new()
	event.keycode = key
	event.physical_keycode = key
	event.pressed = pressed
	Input.parse_input_event(event)

func _expect(condition: bool, label: String) -> void:
	if not condition:
		failures += 1
		push_error("FAILED: " + label)

func _shoot(shot_name: String) -> void:
	var dir := OS.get_environment("STUDIO_HERO_SHOTS")
	if dir == "" or DisplayServer.get_name() == "headless":
		return
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(dir.path_join(shot_name + ".png"))
