extends Node

## Check of the Nen aura of the playable 3D body (NenAuraVfx):
## - the type is its shape: each of the six types builds the shared haze plus its own signature layers;
## - the color is the player's: every layer takes avatar_config "aura_color", whatever the type, and changing the
##   color keeps the shape;
## - Ten / Ren: quiet in the relaxed stance (no body rim), flaring with the weapon drawn (R);
## - the old floor seal is gone from the 3D body, and a piece put on gets the body rim too;
## - the character creator offers the color swatches and a free color picker, and the hexagon draws in that color.
## Run (AURA_SHOTS=<dir> for one picture per type): godot --path client-godot res://tests/verify_aura.tscn

const AuraHex := preload("res://scripts/data/aura_hexagon.gd")
const PICKED := "#ff4fa3"

var failures: int = 0

func _ready() -> void:
	GameState.offline_mode = true
	GameState.art_style = "base_3d"
	GameState.avatar_config["body"] = "male"
	GameState.avatar_config["weapon"] = "wpn_sword"
	GameState.avatar_config["aura_color"] = PICKED
	var world: Node = load("res://scenes/mundo0.tscn").instantiate()
	add_child(world)
	await get_tree().create_timer(1.0).timeout
	var hero: CharacterBody3D = world.get("hero")
	var body: PlayerBody = hero.get("player_body")
	var vfx: NenAuraVfx = hero.get("nen_vfx")
	_expect(vfx != null and vfx.get_parent() == body, "the 3D body carries its aura")
	_expect(not (hero.get("hex_seal_mesh") as Node3D).visible, "the old floor seal is gone from the 3D body")
	if vfx == null:
		_finish()
		return

	var signatures := {}
	for index in AuraHex.AURAS.size():
		var aura := AuraHex.get_aura(index)
		GameState.avatar_config["aura_index"] = index
		hero.call("apply_aura")
		await _frames(2)
		var expected_layers := 1 + (NenAuraVfx.SIGNATURES[aura["id"]] as Array).size()
		_expect(vfx.aura_id == aura["id"] and vfx.layers.size() == expected_layers, "%s builds its haze and signature (%d layers)" % [aura["id"], vfx.layers.size()])
		_expect(_all_layers_colored(vfx, Color.html(PICKED)), "%s takes the player's color" % aura["id"])
		var textures: Array[String] = []
		for layer in vfx.layers:
			textures.append(((layer.draw_pass_1 as QuadMesh).material as StandardMaterial3D).albedo_texture.resource_path.get_file())
		signatures[aura["id"]] = ",".join(textures)
		await _shoot(str(aura["id"]), world, hero)
	var distinct := {}
	for id: String in signatures:
		distinct[signatures[id]] = true
	_expect(distinct.size() == AuraHex.AURAS.size(), "each type has its own shape (%d distinct of %d)" % [distinct.size(), AuraHex.AURAS.size()])

	GameState.avatar_config["aura_color"] = "#59e38a"
	hero.call("apply_aura")
	_expect(vfx.aura_id == str(AuraHex.get_aura(AuraHex.AURAS.size() - 1)["id"]) and _all_layers_colored(vfx, Color.html("#59e38a")), "another color keeps the shape")

	# Ten / Ren.
	_expect(is_equal_approx(vfx.level, body.resting_aura_level()) and float(vfx.overlay_material.get_shader_parameter("intensity")) == 0.0, "relaxed: quiet aura, clean body (Ten)")
	await _press(KEY_R)
	_expect(is_equal_approx(vfx.level, NenAuraVfx.COMBAT_LEVEL) and float(vfx.overlay_material.get_shader_parameter("intensity")) > 0.1, "weapon drawn: the aura flares (Ren)")
	_expect(vfx.layers.all(func(layer: GPUParticles3D) -> bool: return layer.emitting and is_equal_approx(layer.amount_ratio, 1.0)), "Ren: every layer at full flow")
	var helmets: Array = BodyWardrobe.pieces_for("m", body.variant).get("Head", [])
	if not helmets.is_empty():
		body.wear("Head", str(helmets[0]["slug"]))
		var helmet_mesh: MeshInstance3D = body.worn["Head"]["meshes"][0]
		_expect(helmet_mesh.material_overlay == vfx.overlay_material, "a piece put on gets the aura rim too")
		body.wear("Head", "")
	await _press(KEY_R)
	_expect(is_equal_approx(vfx.level, body.resting_aura_level()), "putting the weapon away calms the aura")

	# The creator: the player picks the color.
	world.queue_free()
	GameState.avatar_config["aura_color"] = AuraHex.DEFAULT_AURA_COLOR
	var creator: Node = load("res://scenes/character_creator.tscn").instantiate()
	add_child(creator)
	await get_tree().create_timer(1.0).timeout
	var swatches: Dictionary = creator.get("option_buttons").get("aura_color", {})
	_expect(swatches.size() == AuraHex.AURA_COLORS.size() and creator.get("aura_color_picker") != null, "the creator offers %d aura color swatches and a free color picker" % swatches.size())
	if swatches.has(PICKED):
		(swatches[PICKED] as Button).pressed.emit()
		await _frames(3)
		_expect(GameState.avatar_config["aura_color"] == PICKED, "a swatch sets the aura color")
		var preview: NenAuraVfx = creator.get("preview_aura")
		_expect(preview != null and _all_layers_colored(preview, Color.html(PICKED)), "the preview shows the aura in that color")
	_finish()

func _all_layers_colored(vfx: NenAuraVfx, color: Color) -> bool:
	for layer in vfx.layers:
		var albedo := ((layer.draw_pass_1 as QuadMesh).material as StandardMaterial3D).albedo_color
		if not Color(albedo.r, albedo.g, albedo.b).is_equal_approx(Color(color.r, color.g, color.b)):
			return false
	return true

func _shoot(shot_name: String, world: Node, hero: Node3D) -> void:
	var dir := OS.get_environment("AURA_SHOTS")
	if dir == "" or DisplayServer.get_name() == "headless":
		return
	world.view.set_zoom(0.4)
	world.call("_clear_spawned_mobs")
	for enemy in get_tree().get_nodes_in_group("enemies"):
		(enemy as Node3D).visible = false # a clean background for the picture
	var body: PlayerBody = hero.get("player_body")
	if not body.in_combat:
		body.set_combat_stance(true)
		(hero.get("nen_vfx") as NenAuraVfx).set_level(NenAuraVfx.COMBAT_LEVEL)
	await get_tree().create_timer(1.0).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(dir.path_join("aura_%s.png" % shot_name))
	body.set_combat_stance(false)
	(hero.get("nen_vfx") as NenAuraVfx).set_level(NenAuraVfx.RELAXED_LEVEL)
	await get_tree().create_timer(0.5).timeout

func _press(key: Key) -> void:
	for pressed in [true, false]:
		var event := InputEventKey.new()
		event.keycode = key
		event.physical_keycode = key
		event.pressed = pressed
		Input.parse_input_event(event)
		await _frames(2)
	await get_tree().create_timer(0.6).timeout

func _frames(count: int) -> void:
	for i in count:
		await get_tree().process_frame

func _expect(condition: bool, label: String) -> void:
	if not condition:
		failures += 1
		push_error("FAILED: " + label)

func _finish() -> void:
	print("AURA: ", "OK" if failures == 0 else "%d FAILURES" % failures)
	get_tree().quit(1 if failures > 0 else 0)
