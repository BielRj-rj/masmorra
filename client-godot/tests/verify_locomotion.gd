extends Node

## Check that the playable body does not slide: while it runs in Mundo 0, the foot planted on the ground must stay
## (nearly) still in the world. The gait (walk / run / sprint) is picked from the real speed and its playback is
## matched to it (stride matching, meta.json "groundSpeed"). Also checks the movement weight: it speeds up and stops
## over a few frames, stands its ground while a strike plays, and a dash cancels the strike.
## Run: LOCOMOTION_SHOTS=<dir> godot --path client-godot --resolution 1280x720 res://tests/verify_locomotion.tscn

const MAX_FOOT_SLIP := 0.18 # planted-foot speed as a fraction of the body speed (playing walk at run speed: ~5)
const GROUND_BAND := 0.035 # a foot this close to its lowest height counts as planted

var failures: int = 0

func _ready() -> void:
	GameState.offline_mode = true
	GameState.art_style = "base_3d"
	GameState.avatar_config["weapon"] = "wpn_sword"
	GameState.avatar_config["body"] = "female" if OS.get_environment("LOCOMOTION_BODY") == "female" else "male"
	var world: Node = load("res://scenes/mundo0.tscn").instantiate()
	add_child(world)
	await get_tree().create_timer(1.0).timeout
	var hero: CharacterBody3D = world.get("hero")
	var body: PlayerBody = hero.get("player_body")
	if body == null:
		_expect(false, "the hero is the modular body")
		_finish()
		return
	for slug_gait in [["walk", 1.0], ["run", 1.0], ["sprint", 1.0]]:
		_expect(body.creature.has_action(slug_gait[0]) and body.ground_speed(slug_gait[0]) > 0.0, "%s has a measured ground speed" % slug_gait[0])

	# Gait choice by speed, each gait's own speed picks it, with no flicker at a boundary.
	var walk_speed := body.ground_speed("walk")
	var run_speed := body.ground_speed("run")
	var sprint_speed := body.ground_speed("sprint")
	body.gait = ""
	_expect(body._pick_gait(walk_speed) == "walk" and body._pick_gait(run_speed) == "run" and body._pick_gait(sprint_speed) == "sprint", "each gait plays at its own ground speed")
	var boundary := sqrt(walk_speed * run_speed)
	body.gait = "run"
	_expect(body._pick_gait(boundary * 0.95) == "run", "a run near the walk boundary stays a run (hysteresis)")

	# Run across the open floor.
	hero.global_position = Vector3(-12.0, 0.0, 9.0)
	await _frames(10)
	_hold(KEY_D, true)
	await get_tree().create_timer(0.12).timeout
	var early_speed := hero.get_real_velocity().length()
	await get_tree().create_timer(0.35).timeout
	var full_speed: float = hero.get("move_speed")
	_expect(early_speed > 0.5 and early_speed < full_speed * 0.98, "it speeds up over a few frames (%.1f of %.1f after 0.12 s)" % [early_speed, full_speed])
	_expect(absf(hero.get_real_velocity().length() - full_speed) < 0.2, "then runs at full speed (%.1f)" % hero.get_real_velocity().length())
	_expect(body.gait == "run" and body.creature.action_playing == "run", "at full speed it runs (gait %s, playing %s)" % [body.gait, body.creature.action_playing])
	var expected_rate := full_speed / body.ground_speed("run")
	_expect(absf(body.gait_rate - expected_rate) < 0.01, "the run plays at %.2fx, matched to the speed" % body.gait_rate)
	var slip := await _median_planted_foot_speed(body, 1.2)
	_expect(slip < MAX_FOOT_SLIP * full_speed, "the planted foot stays put while running (slides %.2f u/s at %.1f u/s, %.0f%%)" % [slip, full_speed, 100.0 * slip / full_speed])
	await _shoot("running")

	# Stop.
	_hold(KEY_D, false)
	await get_tree().create_timer(0.2).timeout
	_expect(hero.get_real_velocity().length() < 0.05 and body.gait == "", "it stops within 0.2 s and stands (%.2f u/s)" % hero.get_real_velocity().length())

	# Strikes root the body; a dash cancels them.
	await _press(KEY_R)
	await get_tree().create_timer(0.6).timeout
	_hold(KEY_D, true)
	await get_tree().create_timer(0.4).timeout
	hero.set("atk_cd", 0.0)
	hero.call("_try_attack", hero.get("camera_ref").unproject_position(hero.global_position + Vector3(3.0, 0.0, 0.0)))
	await get_tree().create_timer(0.15).timeout
	_expect(body.is_striking() and hero.get_real_velocity().length() < 0.5, "the body stands its ground while striking (%.2f u/s)" % hero.get_real_velocity().length())
	await _press(KEY_SPACE)
	_expect(not body.is_striking() and (hero.get("pending_strike") as Dictionary).is_empty(), "a dash cancels the strike and its blow")
	await get_tree().create_timer(0.08).timeout
	_expect(body.gait == "sprint", "the dash plays the sprint (%s)" % body.gait)
	_hold(KEY_D, false)
	await get_tree().create_timer(0.5).timeout
	_finish()

## Median world speed of the planted foot (the lower ball bone, near the ground) over the given seconds, as drawn on
## screen (the body is drawn between physics ticks).
func _median_planted_foot_speed(body: PlayerBody, seconds: float) -> float:
	var skeleton := body.creature.rig.skeleton
	var feet := [skeleton.find_bone("ball_l"), skeleton.find_bone("ball_r")]
	var samples: Array[Array] = []
	var elapsed := 0.0
	while elapsed < seconds:
		await RenderingServer.frame_pre_draw # after every _process: exactly what is about to be drawn
		var delta := get_process_delta_time()
		elapsed += delta
		var positions: Array[Vector3] = []
		for bone: int in feet:
			positions.append(skeleton.global_transform * skeleton.get_bone_global_pose(bone).origin)
		samples.append([positions, delta])
	var lowest := INF
	for sample: Array in samples:
		lowest = minf(lowest, minf(sample[0][0].y, sample[0][1].y))
	var speeds: Array[float] = []
	for i in range(1, samples.size()):
		var now: Array = samples[i][0]
		var before: Array = samples[i - 1][0]
		var foot := 0 if now[0].y < now[1].y else 1
		var other := 1 - foot
		var still_lowest: bool = before[foot].y < before[other].y
		if still_lowest and now[foot].y < lowest + GROUND_BAND and before[foot].y < lowest + GROUND_BAND:
			var step: Vector3 = now[foot] - before[foot]
			speeds.append(Vector2(step.x, step.z).length() / float(samples[i][1]))
	if speeds.is_empty():
		return INF
	speeds.sort()
	return speeds[speeds.size() / 2]

func _hold(key: Key, pressed: bool) -> void:
	var event := InputEventKey.new()
	event.keycode = key
	event.physical_keycode = key
	event.pressed = pressed
	Input.parse_input_event(event)

func _press(key: Key) -> void:
	_hold(key, true)
	await _frames(2)
	_hold(key, false)
	await _frames(2)

func _frames(count: int) -> void:
	for i in count:
		await get_tree().process_frame

func _expect(condition: bool, label: String) -> void:
	print(("ok    " if condition else "FAIL  ") + label)
	if not condition:
		failures += 1
		push_error("FAILED: " + label)

func _finish() -> void:
	print("LOCOMOTION: ", "OK" if failures == 0 else "%d FAILURES" % failures)
	get_tree().quit(1 if failures > 0 else 0)

func _shoot(shot_name: String) -> void:
	var dir := OS.get_environment("LOCOMOTION_SHOTS")
	if dir == "" or DisplayServer.get_name() == "headless":
		return
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(dir.path_join(shot_name + ".png"))
