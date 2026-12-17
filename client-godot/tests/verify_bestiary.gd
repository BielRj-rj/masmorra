extends Node

## Check of the Mundo 0 bestiary: every model saved by the Model Studio stands on a pedestal at the hero's scale,
## plays its idle action, and shows its attack when the hero walks up to it; models with an asset-manifest.json
## (build-rigged-game-assets contract) must match it; Studio monsters walk, attack, flinch and die in combat.
## Run: BESTIARY_SHOTS=<dir> godot --path client-godot res://tests/verify_bestiary.tscn

var failures: int = 0

func _ready() -> void:
	GameState.offline_mode = true
	GameState.art_style = "valdoria_pieces"
	var world: Node = load("res://scenes/mundo0.tscn").instantiate()
	add_child(world)
	await get_tree().create_timer(1.0).timeout
	var bestiary: StudioBestiary = world.get("bestiary")
	if not bestiary.is_complete:
		await bestiary.all_shown
	var slugs := StudioBestiary.showcase_order(StudioCreature.available_slugs())
	_expect(bestiary.creatures.size() == mini(slugs.size(), StudioBestiary.MAX_SHOWN), "one creature per Studio monster or NPC (%d of %d)" % [bestiary.creatures.size(), slugs.size()])
	if bestiary.creatures.is_empty():
		_finish()
		return

	var hero: CharacterBody3D = world.get("hero")
	# Only monsters and NPCs are shown, tallest first (the back row); the ones with their own rig (e.g. KayKit skeletons + their clip pack) idle
	# and show their attack like the auto-rigged ones.
	var shown: Array[String] = []
	for shown_creature in bestiary.creatures:
		shown.append(shown_creature.slug)
	_expect(shown == slugs.slice(0, shown.size()), "monsters and NPCs stand tallest first (%s)" % [shown])
	var own_rigs := bestiary.creatures.filter(func(shown_creature: StudioCreature) -> bool: return shown_creature.rig == null)
	for monster_creature: StudioCreature in own_rigs:
		if not monster_creature.player.is_playing():
			await _frames(2) # a clip that does not loop by itself stops for one frame before it starts over
		_expect(monster_creature.action_playing == "idle" and monster_creature.player.is_playing(), "%s (own rig) plays its idle (%s)" % [monster_creature.slug, monster_creature.action_playing])
	for monster_creature: StudioCreature in own_rigs:
		if monster_creature.has_action("attack"):
			hero.global_position = monster_creature.global_position + Vector3(0.8, 0.0, 1.6)
			await _frames(6)
			_expect(monster_creature.action_playing == "attack", "%s (own rig) attacks when the hero comes close" % monster_creature.slug)
			hero.global_position = monster_creature.global_position + Vector3(0.0, 0.0, 9.0)
			await _frames(2)
	var creature: StudioCreature = null
	for candidate in bestiary.creatures:
		if candidate.rig != null:
			creature = candidate
			break
	if creature == null:
		_finish()
		return
	hero.global_position = creature.global_position + Vector3(4.5, 0.0, 2.5)
	await _frames(40)
	var head := creature.rig.skeleton.find_bone("Head")
	var head_height := (creature.rig.skeleton.global_transform * creature.rig.skeleton.get_bone_global_rest(head)).origin.y - creature.global_position.y
	var expected := float(creature.meta.get("height", 1.75)) * ForgedAnimator.PIXEL_SCALE
	# The head bone sits just above the neck: ~0.82 of the height for a regular body, lower on big heads
	# (the auto-rig measures the neck and reports it as neck_height).
	var neck := float(creature.report.get("neck_height", 0.82)) if creature.report.get("big_head_fit", false) else 0.82
	_expect(head_height > expected * neck and head_height < expected * (neck + 0.14), "%s: head bone above its neck (head %.2f of %.2f, neck at %.2f)" % [creature.slug, head_height, expected, neck])
	_expect(creature.action_playing == "idle" and creature.player.is_playing(), "%s plays its idle action" % creature.slug)
	world.view.set_zoom(0.3)
	await _frames(10)
	await _shoot("idle")
	await _check_manifests(bestiary)

	if creature.has_action("attack"):
		hero.global_position = creature.global_position + Vector3(0.8, 0.0, 1.6)
		await _frames(6)
		_expect(creature.action_playing == "attack", "%s attacks when the hero comes close" % creature.slug)
		await _frames(12)
		await _shoot("attack")
		hero.global_position = creature.global_position + Vector3(6.0, 0.0, 4.0)
		await get_tree().create_timer(float(creature.meta["actions"]["attack"]["to"]) + 0.6).timeout
		_expect(creature.action_playing == "idle", "%s goes back to idle after the attack" % creature.slug)

	# Monster kinds with a Studio model (Enemy.STUDIO_MODELS) fight with that 3D body instead of the sprite.
	for kind: String in Enemy.STUDIO_MODELS:
		if not StudioCreature.model_exists(Enemy.STUDIO_MODELS[kind]):
			continue
		var monster: Node3D = null
		for enemy in get_tree().get_nodes_in_group("enemies"):
			if enemy.get("kind") == kind:
				monster = enemy
		_expect(monster != null and monster.creature != null and not monster.sprite.visible, "the %s uses its Studio model" % kind)
		if monster == null:
			continue
		monster.global_position = Vector3(2.0, 0.0, -3.0) # open floor, framed by the camera above the hero
		monster.home_pos = monster.global_position
		hero.global_position = Vector3(2.0, 0.0, 3.0)
		world.view.set_zoom(0.45)
		monster.creature.play("idle") # ends a swing already under way (it may have chased the hero earlier)
		await _frames(10)
		_expect(monster.creature.action_playing == "walk", "the %s walks toward the hero (%s)" % [kind, monster.creature.action_playing])
		await _shoot("%s_walk" % kind)
		hero.global_position = monster.global_position + Vector3(0.6, 0.0, 1.3)
		var deadline := Time.get_ticks_msec() + 5000 # the swing repeats every Enemy.ATTACK_SHOW_SECONDS
		while monster.creature.action_playing != "attack" and Time.get_ticks_msec() < deadline:
			await get_tree().process_frame
		_expect(monster.creature.action_playing == "attack", "the %s attacks next to the hero (%s)" % [kind, monster.creature.action_playing])
		await _shoot("%s_attack" % kind)
		monster.take_damage(10, Vector3(1, 0, 0))
		await _frames(2)
		_expect(monster.creature.action_playing == "hit", "the %s flinches when hit" % kind)
		await get_tree().create_timer(monster.creature.action_seconds("hit") + 0.2).timeout
		var creature_of_monster: StudioCreature = monster.creature
		monster.take_damage(monster.hp, Vector3.ZERO)
		await _frames(2)
		_expect(creature_of_monster.action_playing == "death" and monster.collision_layer == 0 and not monster.hp_bar.visible, "the %s plays its death and stops colliding" % kind)
		await get_tree().create_timer(creature_of_monster.action_seconds("death") + 0.15).timeout
		_expect(creature_of_monster.is_holding_last_frame(), "the %s lies still on the last death frame" % kind)
		await _shoot("%s_death" % kind)
		await get_tree().create_timer(Enemy.CORPSE_LINGER_SECONDS + 0.3).timeout
		_expect(not is_instance_valid(monster) or not monster.visible, "the %s body is removed after its death" % kind)
	_finish()

## Every model with an asset-manifest.json: each declared action resolves to a real clip with the declared loop
## policy and on-screen duration, each socket is a bone of the rig, and the attack's measured swing (peak speed of
## its origin socket) falls inside the declared active window.
func _check_manifests(bestiary: StudioBestiary) -> void:
	for creature: StudioCreature in bestiary.creatures:
		var manifest := StudioCreature._read_json(StudioCreature.MODELS_FOLDER.path_join(creature.slug).path_join("asset-manifest.json"))
		if manifest.is_empty():
			continue
		var actions: Dictionary = creature.meta.get("actions", {})
		for action: Dictionary in manifest["actions"]:
			var id := str(action["id"])
			var config: Dictionary = actions.get(id, {})
			_expect(not config.is_empty() and creature._resolve_clip(str(config["clip"])) != "" and str(config["clip"]) == str(action["clip"]), "%s: %s (%s) plays clip %s" % [creature.slug, id, action["role"], action["clip"]])
			_expect(bool(config.get("loop", true)) == bool(action["loop"]), "%s: %s loop policy matches the manifest" % [creature.slug, id])
			_expect(absf(creature.action_seconds(id) - float(action["durationSeconds"])) < 0.02, "%s: %s lasts %.2fs on screen (manifest %.2fs)" % [creature.slug, id, creature.action_seconds(id), float(action["durationSeconds"])])
		var bones := {}
		for socket: Dictionary in manifest["rig"]["sockets"]:
			bones[str(socket["role"])] = str(socket["name"])
			_expect(creature.rig.skeleton.find_bone(str(socket["name"])) >= 0, "%s: socket %s is bone %s" % [creature.slug, socket["role"], socket["name"]])
		# Character manifests (playable heroes) carry no combat section; only monsters declare attack windows.
		var combat: Dictionary = manifest.get("combat", {})
		for attack: Dictionary in combat.get("attacks", []):
			var peak := await _measure_swing_peak(creature, str(attack["actionId"]), bones[str(attack["originSocket"])])
			var active_start := float(attack["telegraphSeconds"])
			var active_end := active_start + float(attack["activeSeconds"])
			_expect(peak >= active_start and peak <= active_end, "%s: %s swing peaks at %.2fs, inside its active window %.2f-%.2fs" % [creature.slug, attack["id"], peak, active_start, active_end])
		creature.play("idle")

## Seconds into the action at which the socket bone moves fastest (the moment the blow lands).
func _measure_swing_peak(creature: StudioCreature, action: String, bone_name: String) -> float:
	var skeleton := creature.rig.skeleton
	var bone := skeleton.find_bone(bone_name)
	creature.play(action)
	var elapsed := 0.0
	var peak_time := 0.0
	var peak_speed := 0.0
	var last := (skeleton.global_transform * skeleton.get_bone_global_pose(bone)).origin
	var duration := creature.action_seconds(action)
	while elapsed < duration and creature.action_playing == action:
		var delta := get_process_delta_time()
		await get_tree().process_frame
		elapsed += delta
		var now := (skeleton.global_transform * skeleton.get_bone_global_pose(bone)).origin
		var speed := now.distance_to(last) / maxf(delta, 0.001)
		last = now
		if speed > peak_speed:
			peak_speed = speed
			peak_time = elapsed
	return peak_time

func _finish() -> void:
	print("BESTIARY: ", "OK" if failures == 0 else "%d FAILURES" % failures)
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
	var dir := OS.get_environment("BESTIARY_SHOTS")
	if dir == "" or DisplayServer.get_name() == "headless":
		return
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(dir.path_join(shot_name + ".png"))
