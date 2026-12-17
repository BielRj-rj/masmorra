extends Node

## Check of the body switch in Mundo 0: B (and the "Corpo" buttons) shows the hero on the other playable body
## (BodyWardrobe.BODY_VARIANTS) at the same height, in the same outfit with the pieces fitted to that body, keeping
## the stance, and the choice is saved. Every piece of the main base exists for the variant.
## Run: BODY_SHOTS=<dir> godot --path client-godot res://tests/verify_body_variant.tscn

const OUTFITS := {
	"bare": {},
	"ranger": {"Torso": "patrulheiro_torso", "Legs": "patrulheiro_legs", "Feet": "patrulheiro_feet"},
	"peasant": {"Torso": "campones_torso", "Legs": "campones_legs", "Feet": "campones_feet"},
}

var failures: int = 0

func _ready() -> void:
	GameState.offline_mode = true
	GameState.art_style = "base_3d"
	GameState.body_variant = ""
	GameState.avatar_config["body"] = "male"
	GameState.worn_wearables = OUTFITS["ranger"].duplicate()
	var main_pieces := BodyWardrobe.pieces_for("m")
	for slot: String in main_pieces:
		for piece: Dictionary in main_pieces[slot]:
			_expect(not BodyWardrobe.find("m", slot, piece["slug"], "quaternius").is_empty(), "%s is fitted to the Quaternius body" % piece["slug"])
	var world: Node = load("res://scenes/mundo0.tscn").instantiate()
	add_child(world)
	await get_tree().create_timer(1.0).timeout
	var hero: CharacterBody3D = world.get("hero")
	hero.global_position = world.WARDROBE_POSITION + Vector3(0.0, 0.0, 1.7)
	await _frames(10)
	world.open_wardrobe()
	_expect(hero.get("player_body").variant == "", "the hero starts on the main body")
	await _check_close_up(world)
	await _shoot_outfits(world, "realistic")
	world._wear_outfit(OUTFITS["ranger"])
	hero.call("toggle_combat_stance")

	var started := Time.get_ticks_msec()
	await _press(KEY_B)
	print("switch took %d ms" % (Time.get_ticks_msec() - started))
	var body: PlayerBody = hero.get("player_body")
	_expect(body.variant == "quaternius" and GameState.body_variant == "quaternius", "B shows the Quaternius body and saves it")
	_expect(body.outfit() == OUTFITS["ranger"], "the outfit carries over (%s)" % body.outfit())
	_expect(body.worn["Torso"]["piece"]["file"].begins_with(BodyWardrobe.FOLDER + "_quaternius/"), "its pieces are the ones fitted to it")
	_expect(body.in_combat, "the combat stance carries over")
	_expect(is_equal_approx(float(body.creature.meta["height"]), 1.78), "both bodies have the same height")
	for action in ["idle", "run", "attack", "draw"]:
		_expect(body.creature.has_action(action), "the Quaternius body plays %s" % action)
	hero.call("toggle_combat_stance")
	await _shoot_outfits(world, "quaternius")

	world.get("hud").emit_signal("body_variant_selected", "")
	await _frames(3)
	started = Time.get_ticks_msec()
	hero.call("set_body_variant", "quaternius")
	var switch_ms := Time.get_ticks_msec() - started
	print("switch between loaded bodies took %d ms" % switch_ms)
	_expect(switch_ms < 400, "switching between loaded bodies is quick (%d ms)" % switch_ms)
	hero.call("set_body_variant", "")
	await _frames(3)
	_expect(hero.find_children("*", "PlayerBody", false, false).filter(func(node: Node) -> bool: return node.visible).size() <= 1, "only one body shows")
	_expect(hero.get("player_body").variant == "", "the Corpo button brings the main body back")
	print("BODY VARIANT: %s" % ("OK" if failures == 0 else "%d FAILED" % failures))
	get_tree().quit(1 if failures > 0 else 0)

## The wheel closes in to the face (and back), Z/X turn around the hero.
func _check_close_up(world: Node) -> void:
	for notch in 30:
		world.view.zoom_by(-1)
	await get_tree().create_timer(1.2).timeout
	var hero: Node3D = world.get("hero")
	var camera: Camera3D = world.get("camera")
	_expect(camera.global_position.distance_to(hero.global_position + Vector3(0, 2.05, 0)) < 2.5, "the camera gets close to the face")
	await _shoot("close_face")
	world.view.drag(Vector2(0, -300))
	await get_tree().create_timer(0.8).timeout
	await _shoot("close_feet")
	world.view.drag(Vector2(220, 180))
	for notch in 5:
		world.view.zoom_by(1)
	await get_tree().create_timer(0.8).timeout
	await _shoot("close_turned")
	for notch in 40:
		world.view.zoom_by(1)
	_expect(world.view.turn == 0.0 and world.view.zoom == CloseUpView.FARTHEST, "zooming out brings the game view back")
	world.view.set_zoom(world.WARDROBE_ZOOM)

func _shoot(shot_name: String) -> void:
	var dir := OS.get_environment("BODY_SHOTS")
	if dir == "" or DisplayServer.get_name() == "headless":
		return
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(dir.path_join(shot_name + ".png"))

func _shoot_outfits(world: Node, prefix: String) -> void:
	var dir := OS.get_environment("BODY_SHOTS")
	if dir == "" or DisplayServer.get_name() == "headless":
		return
	for outfit_name: String in OUTFITS:
		world._wear_outfit(OUTFITS[outfit_name])
		await get_tree().create_timer(1.2).timeout
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png(dir.path_join("%s_%s.png" % [prefix, outfit_name]))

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
