extends Node

## Check of the Sprite Forge hero in Mundo 0, as sprites or as the live 3D model: run in 8 directions
## and the 3-hit combo. Run: [HERO_STYLE=valdoria_3d] FORGED_HERO_SHOTS=<dir> godot --path client-godot res://tests/verify_forged_hero.tscn

const RUN_KEYS := [[KEY_S], [KEY_S, KEY_D], [KEY_D], [KEY_W, KEY_D], [KEY_W], [KEY_W, KEY_A], [KEY_A], [KEY_S, KEY_A]]

var failures: int = 0
var movie_frame: int = 0

func _ready() -> void:
	GameState.offline_mode = true
	var style := OS.get_environment("HERO_STYLE")
	GameState.art_style = style if style != "" else "valdoria_forged"
	var world: Node = load("res://scenes/mundo0.tscn").instantiate()
	add_child(world)
	await get_tree().create_timer(1.5).timeout
	var hero: CharacterBody3D = world.get("hero")
	var animator: Variant = hero.call("_action_view")
	var is_3d := animator is LiveHeroModel
	var frame_times := PackedFloat32Array()
	_expect(animator.current == "idle", "starts idle")
	_shoot("idle")
	for row in RUN_KEYS.size():
		var columns := {}
		_press(RUN_KEYS[row], true)
		for i in 44:
			await get_tree().physics_frame
			columns[hero.sprite.frame_coords.x if not is_3d else animator.rig.player.current_animation_position] = true
			frame_times.append(Performance.get_monitor(Performance.TIME_PROCESS) + Performance.get_monitor(Performance.TIME_PHYSICS_PROCESS))
			_shoot_movie()
		if is_3d:
			var expected_yaw := atan2(hero.velocity.x, hero.velocity.z)
			_expect(animator.current == "run" and absf(angle_difference(animator.rotation.y, expected_yaw)) < 0.15, "3D hero turns to direction %d" % row)
			_expect(columns.size() > 30, "3D run animates every frame")
		else:
			_expect(animator.current == "run" and hero.sprite.frame_coords.y == row, "run uses row %d" % row)
			_expect(columns.size() == 16, "run row %d plays all 16 frames" % row)
		_press(RUN_KEYS[row], false)
	await get_tree().create_timer(0.6).timeout

	var dummy := Node3D.new()
	dummy.set_script(preload("res://tests/strike_probe.gd"))
	dummy.add_to_group("enemies")
	world.add_child(dummy)
	dummy.global_position = hero.global_position + Vector3(1.8, 0, 0)
	var aim: Vector2 = hero.camera_ref.unproject_position(dummy.global_position)
	for step in 3:
		while hero.atk_cd > 0.0:
			await get_tree().physics_frame
			_shoot_movie()
		hero.call("_try_attack", aim)
		_expect(animator.current == HeroActionState.COMBO[step], "combo step %d" % (step + 1))
		_expect(dummy.hits == step, "no damage before the blade lands")
		while not hero.pending_strike.is_empty():
			await get_tree().physics_frame
			_shoot_movie()
		_shoot("attack_%d" % (step + 1))
		_expect(dummy.hits == step + 1, "hit %d lands" % (step + 1))
	for i in 40:
		await get_tree().physics_frame
		_shoot_movie()
	_expect(animator.current == "idle", "returns to idle after the combo")
	frame_times.sort()
	print("CPU per frame (process + physics) median %.2f ms, p95 %.2f ms" % [frame_times[frame_times.size() / 2] * 1000.0, frame_times[int(frame_times.size() * 0.95)] * 1000.0])
	print("FORGED HERO (", GameState.art_style, "): ", "OK" if failures == 0 else "%d FAILURES" % failures)
	get_tree().quit(1 if failures > 0 else 0)

func _press(keys: Array, pressed: bool) -> void:
	for key: Key in keys:
		var event := InputEventKey.new()
		event.keycode = key
		event.physical_keycode = key
		event.pressed = pressed
		Input.parse_input_event(event)

func _expect(condition: bool, label: String) -> void:
	if not condition:
		failures += 1
		push_error("FAILED: " + label)

func _shoot_movie() -> void:
	movie_frame += 1
	_shoot("movie_%04d" % movie_frame)

func _shoot(shot_name: String) -> void:
	var dir := OS.get_environment("FORGED_HERO_SHOTS")
	if dir == "" or DisplayServer.get_name() == "headless":
		return
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(dir.path_join(shot_name + ".png"))
