extends Node

## Check of the playable modular body in Mundo 0 ("base_3d", the default hero) and its two weapon stances:
## - relaxed: the sword rests on the back socket (spine_03), a click does not attack and asks for R;
## - R draws the sword: it glides from the back into the hand (hand_r) without jumping, the body idles on guard;
## - attacks run the combo (attack, attack_2, attack_3); damage lands at each strike's impactAt, when the blade tip
##   moves fastest, not on the click;
## - R again puts the sword back on the back and attacks stop.
## Run (STANCE_BODY=female for the female body): STANCE_SHOTS=<dir> godot --path client-godot --resolution 1280x720 res://tests/verify_combat_stance.tscn

const MAX_SWORD_STEP := 0.3 # meters the sword may move in one 60 Hz frame while drawn or sheathed
const IMPACT_TOLERANCE := 0.06 # seconds between the declared impact and the measured blade-tip speed peak

var failures: int = 0

func _ready() -> void:
	GameState.offline_mode = true
	var defaults: Node = GameState.get_script().new() # not in the tree: no saved settings loaded
	_expect(defaults.art_style == "base_3d" and defaults.avatar_config["model_pack"] == "realistic", "the modular body is the default hero (style %s)" % defaults.art_style)
	defaults.free()
	GameState.art_style = "base_3d"
	GameState.avatar_config["weapon"] = "wpn_sword"
	GameState.avatar_config["body"] = "female" if OS.get_environment("STANCE_BODY") == "female" else "male"
	var world: Node = load("res://scenes/mundo0.tscn").instantiate()
	add_child(world)
	await get_tree().create_timer(1.0).timeout
	var hero: CharacterBody3D = world.get("hero")
	var hud: CanvasLayer = world.get("hud")
	var body: PlayerBody = hero.get("player_body")
	_expect(body != null and hero.get("current_art_style") == "base_3d", "the hero is the modular 3D body")
	if body == null:
		_finish()
		return
	for slot: String in ["Slot_Head", "Slot_Hair", "Slot_Torso", "Slot_Hands", "Slot_Legs", "Slot_Feet"]:
		_expect(body.creature.rig.skeleton.has_node(slot), "the body has %s" % slot)
	var sword: PlayerBody.WeaponPiece = body.pieces[0]
	_expect(body.pieces.size() == 1 and sword.model.kind == "sword", "the sword kit has one sword")
	_expect(sword.hand.bone_name == "hand_r" and sword.stow.bone_name == "spine_03", "weapon sockets are BoneAttachment3D on hand_r and spine_03")

	var dummy: Node3D = world.get("dummies")[0]
	hero.global_position = dummy.global_position + Vector3(0.0, 0.0, 1.7)
	hero.set("base_hero_yaw", PI) # facing the dummy (-Z)
	await _frames(20)
	_expect(is_equal_approx(body.scale.y, ForgedAnimator.PIXEL_SCALE), "the body uses the world scale of the other 3D heroes")
	await _shoot("gameplay", hero, Vector3.INF)

	# Relaxed stance.
	_expect(not body.in_combat and not body.weapon_in_hand() and sword.model.get_parent() == sword.stow, "relaxed: the sword rests on the back")
	_expect(body.creature.action_playing == "idle", "relaxed: plain idle (%s)" % body.creature.action_playing)
	_expect(hud.get("stance_label").visible and not hud.get("stance_in_combat"), "the HUD shows the relaxed stance")
	await _shoot("relaxed_back", hero, Vector3(1.4, 2.0, 3.0))
	var hints := [0]
	hero.connect("attack_needs_combat_stance", func(): hints[0] += 1)
	var damage_before := int(dummy.get("total_dmg"))
	_click_attack(hero, dummy)
	await _frames(30)
	_expect(int(dummy.get("total_dmg")) == damage_before and hints[0] == 1, "relaxed: a click does not attack and asks for R")
	_expect(str(hud.get("stance_label").text).contains("R"), "the HUD tells which key draws the weapon")

	# Draw.
	await _press(KEY_R)
	_expect(body.in_combat and body.creature.action_playing == "draw", "R draws the weapon (%s)" % body.creature.action_playing)
	var biggest_step := await _track_sword_until_done(body, "draw")
	_expect(biggest_step < MAX_SWORD_STEP, "the sword glides to the hand without jumping (largest step %.2f m)" % biggest_step)
	_expect(body.weapon_in_hand() and body.creature.action_playing == "combat_idle", "combat: the sword is in the hand and the body is on guard (%s)" % body.creature.action_playing)
	_expect(hud.get("stance_in_combat"), "the HUD shows the combat stance")
	await _frames(10)
	await _shoot("combat_idle", hero, Vector3(-1.4, 2.0, 3.0))

	# Combo, with damage at the impact moment.
	for action: String in body.combo():
		hero.set("atk_cd", 0.0)
		damage_before = int(dummy.get("total_dmg"))
		var clicked_at := Engine.get_physics_frames()
		_click_attack(hero, dummy)
		await _frames(1)
		_expect(body.creature.action_playing == action, "the combo plays %s (%s)" % [action, body.creature.action_playing])
		_expect(int(dummy.get("total_dmg")) == damage_before, "%s: no damage on the click" % action)
		var config := body.creature.action_config(action)
		var impact_seconds := (float(config["impactAt"]) - float(config["from"])) / float(config["speed"])
		var landed_at := await _seconds_until_damage(dummy, damage_before, clicked_at, 2.0)
		_expect(absf(landed_at - impact_seconds) < 0.08, "%s: damage lands at the impact (%.2fs, declared %.2fs)" % [action, landed_at, impact_seconds])
		if action == "attack_2":
			await _shoot("strike", hero, Vector3(2.6, 2.0, 2.6))
		await _wait_action_end(body, action)
		await _frames(3)

	# The declared impact is when the blade moves fastest.
	for action: String in body.combo():
		var config := body.creature.action_config(action)
		var peak := await _blade_peak_seconds(body, action)
		var declared := (float(config["impactAt"]) - float(config["from"])) / float(config["speed"])
		_expect(absf(peak - declared) < IMPACT_TOLERANCE, "%s: blade tip peaks at %.2fs, impact declared %.2fs" % [action, peak, declared])

	# Sheathe.
	await _press(KEY_R)
	_expect(not body.in_combat and body.creature.action_playing == "sheathe", "R again puts the weapon away")
	biggest_step = await _track_sword_until_done(body, "sheathe")
	_expect(biggest_step < MAX_SWORD_STEP, "the sword glides back without jumping (largest step %.2f m)" % biggest_step)
	_expect(not body.weapon_in_hand() and body.creature.action_playing == "idle", "relaxed again: sword on the back, plain idle")
	damage_before = int(dummy.get("total_dmg"))
	hero.set("atk_cd", 0.0)
	_click_attack(hero, dummy)
	await _frames(40)
	_expect(int(dummy.get("total_dmg")) == damage_before, "relaxed again: no attacks")
	_finish()

func _click_attack(hero: CharacterBody3D, target: Node3D) -> void:
	hero.call("_try_attack", hero.get("camera_ref").unproject_position(target.global_position))

## Follows the sword frame by frame until the action ends. Returns its largest single-frame jump measured against
## the body: how much its offset from the hand grip and from the back holster changed (the smaller of the two). A
## sword carried by either socket, or gliding between them, changes little; one that teleports changes both a lot.
func _track_sword_until_done(body: PlayerBody, action: String) -> float:
	var last := _sword_offsets(body)
	var biggest := 0.0
	var frames := 0
	var trace := ""
	while body.creature.action_playing == action and frames < 240:
		await get_tree().process_frame
		var now := _sword_offsets(body)
		var jump := minf(now[0].distance_to(last[0]), now[1].distance_to(last[1]))
		trace += " %.2f@%.2f" % [jump, body.creature.clip_position()]
		biggest = maxf(biggest, jump)
		last = now
		frames += 1
	print("%s sword jumps:%s" % [action, trace])
	await _frames(3)
	return biggest

func _sword_offsets(body: PlayerBody) -> Array[Vector3]:
	var piece: PlayerBody.WeaponPiece = body.pieces[0]
	var weapon := piece.model.global_position
	var in_palm := (piece.hand.global_transform * piece.grip).origin
	var on_back := (piece.stow.global_transform * piece.holster).origin
	return [weapon - in_palm, weapon - on_back]

## Game seconds (physics ticks, the clock the strike delay runs on) until the dummy takes damage. Wall-clock time
## would drift when a slow rendered frame makes the engine run several physics ticks at once.
func _seconds_until_damage(dummy: Node3D, damage_before: int, start: int, limit: float) -> float:
	var tick := 1.0 / Engine.physics_ticks_per_second
	while int(dummy.get("total_dmg")) == damage_before:
		await get_tree().physics_frame
		if (Engine.get_physics_frames() - start) * tick > limit:
			return INF
	return (Engine.get_physics_frames() - start) * tick

func _wait_action_end(body: PlayerBody, action: String) -> void:
	var frames := 0
	while body.creature.action_playing == action and frames < 300:
		await get_tree().process_frame
		frames += 1

## Seconds into the strike at which the blade tip moves fastest, sampled on the clip at 120 Hz.
func _blade_peak_seconds(body: PlayerBody, action: String) -> float:
	var config := body.creature.action_config(action)
	var player := body.creature.player
	var clip := body.creature._resolve_clip(str(config["clip"]))
	var step := 1.0 / 120.0
	var from := float(config["from"])
	var to := float(config["to"])
	var last := Vector3.INF
	var peak_speed := 0.0
	var peak_time := from
	body.creature.set_process(false)
	var t := from
	while t <= to:
		player.play(clip, 0.0)
		player.seek(t, true)
		await get_tree().process_frame
		await get_tree().process_frame
		var piece: PlayerBody.WeaponPiece = body.pieces[0]
		var tip: Vector3 = piece.hand.global_transform * piece.grip * Vector3(0.0, 1.0, 0.0)
		if last != Vector3.INF and tip.distance_to(last) / step > peak_speed:
			peak_speed = tip.distance_to(last) / step
			peak_time = t - step * 0.5
		last = tip
		t += step
	body.creature.set_process(true)
	body.creature.play("combat_idle")
	return (peak_time - from) / float(config["speed"])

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
	print("COMBAT STANCE: ", "OK" if failures == 0 else "%d FAILURES" % failures)
	get_tree().quit(1 if failures > 0 else 0)

## A close shot of the hero from the given offset, or the gameplay camera when the offset is Vector3.INF.
func _shoot(shot_name: String, hero: Node3D, offset: Vector3) -> void:
	var dir := OS.get_environment("STANCE_SHOTS")
	if dir == "" or DisplayServer.get_name() == "headless":
		return
	if offset == Vector3.INF: # the gameplay camera as the player sees it
		await _frames(2)
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png(dir.path_join(shot_name + ".png"))
		return
	var camera := Camera3D.new()
	camera.fov = 40.0
	add_child(camera)
	camera.global_position = hero.global_position + offset
	camera.look_at(hero.global_position + Vector3(0.0, 1.0, 0.0), Vector3.UP)
	camera.make_current()
	await _frames(2)
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(dir.path_join(shot_name + ".png"))
	(hero.get("camera_ref") as Camera3D).make_current()
	camera.queue_free()
