extends Node

## Check of the Mundo 0 armory: every weapon of the game stands on the rack; in front of one, E takes it (saved), the
## body carries its 3D model(s) at rest (back or small of the back), R draws them into the right hand(s), the guard
## pose and combo follow the weapon, and its strikes hurt: melee weapons when the blow lands, the staff and the bow
## by shooting. Taking another weapon with the weapon drawn puts the new one straight in hand.
## Run: ARMORY_SHOTS=<dir> godot --path client-godot --resolution 1280x720 res://tests/verify_armory.tscn

const AuraHex := preload("res://scripts/data/aura_hexagon.gd")
const ProjectileScript := preload("res://scripts/actors/projectile.gd")
const MAX_HOLD_DISTANCE := 0.25 # meters between a drawn weapon's grip and its hand bone

var failures: int = 0
var shots_fired: int = 0 # projectiles that entered the world (they vanish once they hit)

func _ready() -> void:
	GameState.offline_mode = true
	GameState.art_style = "base_3d"
	GameState.avatar_config["weapon"] = "wpn_sword"
	GameState.avatar_config["body"] = "female" if OS.get_environment("ARMORY_BODY") == "female" else "male"
	var world: Node = load("res://scenes/mundo0.tscn").instantiate()
	add_child(world)
	await get_tree().create_timer(1.0).timeout
	var hero: CharacterBody3D = world.get("hero")
	var hud: CanvasLayer = world.get("hud")
	var body: PlayerBody = hero.get("player_body")
	var armory: WeaponRack = world.get("armory")
	world.child_entered_tree.connect(func(node: Node) -> void:
		if node.get_script() == ProjectileScript:
			shots_fired += 1)
	_expect(armory != null and armory.slots.size() == AuraHex.WEAPONS.size(), "the armory shows every weapon (%d)" % AuraHex.WEAPONS.size())
	if body == null or armory == null:
		_finish()
		return
	hero.global_position = armory.global_position + Vector3(0.0, 0.0, 3.2)
	await get_tree().create_timer(0.3).timeout
	await _shoot("armory", hero, Vector3.INF)

	var dummy: Node3D = world.get("dummies")[0]
	for weapon: Dictionary in AuraHex.WEAPONS:
		var weapon_id := str(weapon["id"])
		var kit := WeaponKits.kit(weapon_id)
		# Take it from the rack.
		if body.in_combat:
			await _press(KEY_R)
			await get_tree().create_timer(0.5).timeout
		hero.global_position = armory.front_of(weapon_id)
		await _frames(6)
		_expect(world.get("weapon_in_reach") == weapon_id, "%s: in front of its stand (%s)" % [weapon_id, world.get("weapon_in_reach")])
		_expect(str(hud.get("prompt_label").text).contains(str(weapon["label"])), "%s: the prompt names it" % weapon_id)
		await _press(KEY_E)
		_expect(GameState.avatar_config["weapon"] == weapon_id and body.weapon_id == weapon_id, "%s: E takes it" % weapon_id)
		_expect(body.pieces.size() == kit["pieces"].size(), "%s: carries %d model(s)" % [weapon_id, kit["pieces"].size()])
		for i in body.pieces.size():
			var piece: PlayerBody.WeaponPiece = body.pieces[i]
			var spec: Dictionary = kit["pieces"][i]
			_expect(piece.model.kind == spec["kind"] and piece.model.get_parent() == piece.stow and piece.stow.bone_name == spec["stow_bone"], "%s: %s rests on %s" % [weapon_id, spec["kind"], spec["stow_bone"]])
		_expect(str(armory.slots.filter(func(slot: Dictionary) -> bool: return slot["id"] == weapon_id)[0]["tag"].text).contains("em uso"), "%s: the rack marks it in use" % weapon_id)
		await _shoot("relaxed_" + weapon_id, hero, Vector3(1.2, 2.0, 2.8), PI)

		# Draw and fight.
		hero.global_position = dummy.global_position + Vector3(0.0, 0.0, 2.2)
		hero.set("base_hero_yaw", PI)
		await _frames(4)
		await _press(KEY_R)
		await get_tree().create_timer(0.6).timeout
		_expect(body.weapon_in_hand() and body.creature.action_playing == kit["idle"], "%s: drawn, on guard (%s)" % [weapon_id, body.creature.action_playing])
		for piece: PlayerBody.WeaponPiece in body.pieces:
			var hand_bone := piece.hand.global_position
			_expect(piece.model.global_position.distance_to(hand_bone) < MAX_HOLD_DISTANCE, "%s: %s held in %s" % [weapon_id, piece.model.kind, piece.hand.bone_name])
		await _shoot("guard_" + weapon_id, hero, Vector3(2.2, 1.7, -2.4))
		var played: Array[String] = []
		for strike in kit["combo"].size():
			hero.set("atk_cd", 0.0)
			var damage_before := int(dummy.get("total_dmg"))
			var shots_before := shots_fired
			hero.call("_try_attack", hero.get("camera_ref").unproject_position(dummy.global_position))
			await _frames(1)
			played.append(body.creature.action_playing)
			if not bool(weapon["melee"]):
				await get_tree().create_timer(0.3).timeout
				_expect(shots_fired > shots_before, "%s: %s shoots" % [weapon_id, body.creature.action_playing])
			var landed := await _wait_damage(dummy, damage_before, 2.0)
			_expect(landed, "%s: %s hurts the dummy" % [weapon_id, played.back()])
			await get_tree().create_timer(0.3).timeout # within the combo window, so the next strike follows
		_expect(played == Array(kit["combo"], TYPE_STRING, "", null), "%s: plays its combo %s (%s)" % [weapon_id, kit["combo"], played])

	# Taking a weapon while one is drawn: the new one goes straight to the hand.
	hero.global_position = armory.front_of("wpn_sword")
	await _frames(6)
	await _press(KEY_E)
	await _frames(4)
	_expect(body.in_combat and body.weapon_id == "wpn_sword" and body.weapon_in_hand() and body.creature.action_playing == "combat_idle", "a weapon taken while drawn is in hand at once")
	_finish()

func _wait_damage(dummy: Node3D, damage_before: int, limit: float) -> bool:
	var waited := 0.0
	while int(dummy.get("total_dmg")) == damage_before and waited < limit:
		await get_tree().physics_frame
		waited += 1.0 / Engine.physics_ticks_per_second
	return int(dummy.get("total_dmg")) != damage_before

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
	print(("ok    " if condition else "FAIL  ") + label)
	if not condition:
		failures += 1
		push_error("FAILED: " + label)

func _finish() -> void:
	print("ARMORY: ", "OK" if failures == 0 else "%d FAILURES" % failures)
	get_tree().quit(1 if failures > 0 else 0)

## A close shot of the hero from the given offset (turned to face_yaw first when given), or the gameplay camera when
## the offset is Vector3.INF.
func _shoot(shot_name: String, hero: Node3D, offset: Vector3, face_yaw: float = INF) -> void:
	var dir := OS.get_environment("ARMORY_SHOTS")
	if dir == "" or DisplayServer.get_name() == "headless":
		return
	if face_yaw != INF:
		hero.set("base_hero_yaw", face_yaw)
		await get_tree().create_timer(0.3).timeout
	if offset == Vector3.INF:
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png(dir.path_join(shot_name + ".png"))
		return
	var camera := Camera3D.new()
	camera.fov = 40.0
	add_child(camera)
	camera.global_position = hero.global_position + offset
	camera.look_at(hero.global_position + Vector3(0.0, 1.1, 0.0), Vector3.UP)
	camera.make_current()
	await _frames(2)
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(dir.path_join(shot_name + ".png"))
	(hero.get("camera_ref") as Camera3D).make_current()
	camera.queue_free()
