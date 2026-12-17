extends Node

## Check of Mundo 0's style biomes: the hero can walk out of the lab to every biome, standing in one switches the
## world's light toward that biome's preset (and back to the lab's), the sign prompt names it, and the roads, signs and
## solid pieces exist. With BIOME_SHOTS=<dir> (not headless) it saves a gameplay shot per biome plus an overview.
## Run: BIOME_SHOTS=<dir> godot --path client-godot --resolution 1280x720 res://tests/verify_style_biomes.tscn

const SETTLE_SECONDS := 3.5 # long enough for the light blend to arrive

var failures: int = 0

func _ready() -> void:
	GameState.offline_mode = true
	GameState.art_style = "base_3d"
	GameState.lighting_style = LightingStyles.DEFAULT_STYLE
	var world: Node = load("res://scenes/mundo0.tscn").instantiate()
	add_child(world)
	await get_tree().create_timer(1.0).timeout
	var hero: CharacterBody3D = world.get("hero")
	var biomes: StyleBiomes = world.get("style_biomes")
	var hud: CanvasLayer = world.get("hud")
	_expect(biomes != null, "Mundo 0 builds the style biomes")
	if biomes == null:
		_finish()
		return
	_expect(biomes.find_children("*", "Label3D", false, false).size() == StyleBiomes.BIOMES.size() - 1, "one sign per biome")
	_expect(biomes.find_children("*", "StaticBody3D", false, false).size() > 100, "biomes have solid pieces (%d)" % biomes.find_children("*", "StaticBody3D", false, false).size())
	await _shoot("lab")
	for id: String in StyleBiomes.BIOMES:
		if id == "lab":
			continue
		var preset: Dictionary = StyleBiomes.BIOMES[id]
		var center: Vector3 = preset["center"]
		# Stand on the road just inside the biome, then wait for the light to arrive.
		hero.global_position = center - center.normalized() * (StyleBiomes.BIOME_RADIUS - 4.0)
		await get_tree().create_timer(0.2).timeout
		_expect(hero.global_position.distance_to(center) < StyleBiomes.BIOME_RADIUS, "%s: the hero bounds reach it (%s)" % [id, hero.global_position])
		_expect(biomes.current_biome == id, "%s: standing in it is detected (%s)" % [id, biomes.current_biome])
		_expect(str(hud.get("prompt_label").text).contains(str(preset["name"])), "%s: the prompt names it" % id)
		await get_tree().create_timer(SETTLE_SECONDS).timeout
		var environment: Environment = biomes.environment
		var sky_gap := Vector3(environment.background_color.r, environment.background_color.g, environment.background_color.b).distance_to(Vector3(preset["background"].r, preset["background"].g, preset["background"].b))
		_expect(sky_gap < 0.02, "%s: the sky took its color (gap %.3f)" % [id, sky_gap])
		_expect(absf(biomes.sun.light_energy - float(preset["sun_energy"])) < 0.05, "%s: the sun took its energy" % id)
		_expect((environment.background_mode == Environment.BG_SKY) == preset.get("real_sky", false), "%s: photographed sky only where the biome asks for it" % id)
		await _shoot(id)
		# A wider shot from inside the biome.
		world.view.set_zoom(1.55)
		hero.global_position = center + center.normalized() * -10.0 + Vector3(0.0, 0.0, 4.0)
		await get_tree().create_timer(0.6).timeout
		await _shoot(id + "_inside")
		world.view.set_zoom(1.0)
	for id: String in StyleBiomes.BIOMES:
		world.call("_visit_biome", id)
		await get_tree().create_timer(0.3).timeout
		_expect(biomes.current_biome == id, "the biome switcher takes the hero to %s (%s)" % [id, biomes.current_biome])
	await _check_lighting(world, biomes.lighting)
	hero.global_position = Vector3(0.0, 0.0, 4.5)
	await get_tree().create_timer(SETTLE_SECONDS).timeout
	_expect(biomes.current_biome == "lab" and absf(biomes.sun.light_energy - float(StyleBiomes.BIOMES["lab"]["sun_energy"])) < 0.05, "back in the lab, its own light returns")
	await _shoot_overview(world)
	_finish()

## Every lighting style can be chosen, arrives at its own values and leaves nothing behind when the biome's light returns.
func _check_lighting(world: Node, lighting: LightingStyles) -> void:
	world.call("_visit_biome", "village")
	await get_tree().create_timer(0.3).timeout
	for style: String in LightingStyles.STYLES:
		world.call("_light_with", style)
		await get_tree().create_timer(SETTLE_SECONDS).timeout
		var look := LightingStyles.look(StyleBiomes.BIOMES["village"], style)
		_expect(absf(lighting.sun.light_energy - float(look["sun_energy"])) < 0.05 and lighting.environment.volumetric_fog_enabled == (look["haze"] > 0.0), "light style %s arrives" % style)
	world.call("_light_with", LightingStyles.DEFAULT_STYLE)
	await get_tree().create_timer(SETTLE_SECONDS).timeout
	_expect(lighting.environment.background_mode == Environment.BG_COLOR and not lighting.environment.ssil_enabled and (world.get("camera") as Camera3D).attributes == null, "the biome's own light comes back clean")

func _expect(condition: bool, label: String) -> void:
	print(("ok    " if condition else "FAIL  ") + label)
	if not condition:
		failures += 1
		push_error("FAILED: " + label)

func _finish() -> void:
	print("STYLE BIOMES: ", "OK" if failures == 0 else "%d FAILURES" % failures)
	get_tree().quit(1 if failures > 0 else 0)

func _shots_dir() -> String:
	if DisplayServer.get_name() == "headless":
		return ""
	return OS.get_environment("BIOME_SHOTS")

func _shoot(shot_name: String) -> void:
	var dir := _shots_dir()
	if dir == "":
		return
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(dir.path_join(shot_name + ".png"))

## A high view of the whole world, to see the biomes around the lab.
func _shoot_overview(world: Node) -> void:
	var dir := _shots_dir()
	if dir == "":
		return
	world.set_process(false)
	var camera: Camera3D = world.get("camera")
	camera.projection = Camera3D.PROJECTION_PERSPECTIVE
	camera.fov = 50.0
	camera.far = 400.0
	camera.global_position = Vector3(0.0, 150.0, 120.0)
	camera.look_at(Vector3.ZERO, Vector3.UP)
	var environment: Environment = world.get("world_environment")
	environment.fog_enabled = false
	await get_tree().create_timer(0.3).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(dir.path_join("overview.png"))
