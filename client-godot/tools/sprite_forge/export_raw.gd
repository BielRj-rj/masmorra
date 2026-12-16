extends Node

## Exports the Forge character "raw": assembled parts on one skeleton with their original materials,
## the sword on the right hand and the animations the recipe uses, as a .glb, plus a lit preview sheet.
## The cape is left out: it only exists as a live cloth simulation.
## It also splits the character into equippable files under <recipe>_parts/: the animated base body (the whole
## body in underwear, cut into regions a piece can hide), one file per clothing or armor piece, and the sword.
## They all share the base skeleton, so any piece can be bound to it.
## Run: godot --path client-godot res://tools/sprite_forge/export_raw.tscn [-- --recipe=valdoria_warrior --out=<dir>]

const PREVIEW_CELL := 360
const PREVIEW_ANGLES := 8
const PREVIEW_POSES := [["Sword_Idle", 0.4], ["Jog_Fwd", 0.25], ["Sword_Regular_C", 0.85]]

## Wearable piece name -> source model. The hood is not worn in the recipe; it is exported as an extra piece.
const WEARABLE_PIECES := {
	"shirt": "Male_Ranger_Body.gltf",
	"sleeves": "Male_Ranger_Arms.gltf",
	"pants": "Male_Ranger_Legs.gltf",
	"hood": "Male_Ranger_Head_Hood.gltf",
	"pauldron": "Male_Ranger_Acc_Pauldron.gltf",
	"bracers": "Male_Ranger_Arms_Bracer.gltf",
	"belts": "Male_Ranger_Body_Belts.gltf",
	"knee_pads": "Male_Ranger_Feet_KneePads.gltf",
	"boots": "Male_Ranger_Feet_Boots.gltf",
}
const PIECE_PREVIEW_YAW := -PI / 5.0
## The full body the base is made of, and the mesh in it that holds the skin (the others are eyes and brows).
const BODY_FILE := "Superhero_Male_FullBody.gltf"
const BODY_SKIN_MESH := "SuperHero_Male"

var recipe: Dictionary
var rig: CharacterRig

func _ready() -> void:
	var options := {"recipe": "valdoria_warrior"}
	for argument in OS.get_cmdline_user_args():
		var pair := argument.trim_prefix("--").split("=", true, 1)
		if pair.size() == 2:
			options[pair[0]] = pair[1]
	recipe = JSON.parse_string(FileAccess.get_file_as_string("res://assets/forge3d/recipes/%s.json" % options["recipe"]))
	var output: String = options.get("out", ProjectSettings.globalize_path("res://tools/sprite_forge/output/raw"))
	DirAccess.make_dir_recursive_absolute(output)

	var stage := SubViewport.new()
	stage.own_world_3d = true
	stage.size = Vector2i(PREVIEW_CELL, PREVIEW_CELL)
	stage.msaa_3d = Viewport.MSAA_4X
	stage.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(stage)
	rig = CharacterRig.new()
	rig.name = options["recipe"]
	stage.add_child(rig)
	rig.build(recipe, true)
	_keep_used_animations()
	_attach_sword()

	var file := output.path_join(str(options["recipe"]) + ".glb")
	var error := _write_glb(file)
	_check_export(file)
	await _render_preview(stage, output.path_join(str(options["recipe"]) + "_preview.png"))
	var pieces_folder := output.path_join(str(options["recipe"]) + "_parts")
	if error == OK:
		_rebuild_with_full_body(stage)
		error = await _export_pieces(stage, pieces_folder)
	get_tree().quit(0 if error == OK else 1)

## Every file is written in the rest pose, so pieces exported separately share identical bind transforms.
func _write_glb(file: String) -> Error:
	rig.skeleton.reset_bone_poses()
	var document := GLTFDocument.new()
	var state := GLTFState.new()
	var error := document.append_from_scene(rig, state)
	if error == OK:
		error = document.write_to_filesystem(state, file)
	print("RAW EXPORT: ", file, " -> ", error_string(error), " (", FileAccess.get_file_as_bytes(file).size() / 1024, " KB)")
	return error

## For the pieces the base must be a whole body: the recipe keeps only the head of the full body and dresses the rest.
## The rig is rebuilt with the full body, its skin cut into regions (Body_Torso, Body_Feet...) that pieces hide.
func _rebuild_with_full_body(stage: SubViewport) -> void:
	var rig_name := rig.name
	rig.free()
	var full_recipe: Dictionary = recipe.duplicate(true)
	for part: Dictionary in full_recipe["parts"]:
		if part["file"] == BODY_FILE:
			part.erase("keep_bones")
	rig = CharacterRig.new()
	rig.name = rig_name
	stage.add_child(rig)
	rig.build(full_recipe, true)
	_keep_used_animations()
	_attach_sword()
	var skin: MeshInstance3D = rig.skeleton.get_node(BODY_SKIN_MESH)
	rig.split_by_regions(skin)
	skin.free()

## Base body (with the animations), each wearable piece and the sword, each as its own .glb on the shared skeleton.
func _export_pieces(stage: SubViewport, folder: String) -> Error:
	DirAccess.make_dir_recursive_absolute(folder)
	var worn := {}
	for part: Dictionary in recipe["parts"]:
		worn[str(part["file"])] = true
	for piece: String in WEARABLE_PIECES:
		if not worn.has(WEARABLE_PIECES[piece]):
			rig.add_part({"file": WEARABLE_PIECES[piece]})
	var piece_files := WEARABLE_PIECES.values()
	var groups := {"base": []}
	for piece: String in WEARABLE_PIECES:
		groups[piece] = []
	for mesh: MeshInstance3D in rig.skeleton.get_children().filter(func(child: Node) -> bool: return child.has_meta("part_file")):
		var source := str(mesh.get_meta("part_file"))
		groups[WEARABLE_PIECES.find_key(source) if piece_files.has(source) else "base"].append(mesh)
	var sword: Node = rig.skeleton.get_node("Hand_R_Sword")
	var cells: Array[Image] = []
	var labels: Array[String] = []
	for piece: String in groups:
		var file := folder.path_join("%s.glb" % piece)
		var error := await _export_subset(groups[piece], null, piece == "base", file, stage, cells)
		if error != OK:
			return error
		labels.append(piece)
	var error := await _export_subset([], sword, false, folder.path_join("weapon_sword.glb"), stage, cells)
	labels.append("weapon_sword")
	_save_strip(cells, folder.path_join("pieces_preview.png"))
	print("RAW EXPORT: pieces ", labels, " -> ", folder)
	return error

## Writes only the given meshes (and optionally the sword) on the skeleton; animations only for the base body.
func _export_subset(kept: Array, sword: Node, with_animations: bool, file: String, stage: SubViewport, cells: Array[Image]) -> Error:
	var detached: Array[Node] = []
	for child in rig.skeleton.get_children():
		if (child.has_meta("part_file") and not kept.has(child)) or (child.name == "Hand_R_Sword" and child != sword):
			detached.append(child)
	if not with_animations:
		detached.append(rig.player)
	var parents := {}
	for node in detached:
		parents[node] = node.get_parent()
		node.get_parent().remove_child(node)
	var error := _write_glb(file)
	rig.pose("Sword_Idle", 0.4)
	rig.rotation.y = PIECE_PREVIEW_YAW
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	var image := stage.get_texture().get_image()
	image.convert(Image.FORMAT_RGBA8)
	cells.append(image)
	for node in detached:
		parents[node].add_child(node)
	return error

func _save_strip(cells: Array[Image], file: String) -> void:
	var strip := Image.create_empty(PREVIEW_CELL * cells.size(), PREVIEW_CELL, false, Image.FORMAT_RGBA8)
	for i in cells.size():
		strip.blit_rect(cells[i], Rect2i(Vector2i.ZERO, cells[i].get_size()), Vector2i(i * PREVIEW_CELL, 0))
	strip.save_png(file)

func _keep_used_animations() -> void:
	var used := {}
	for action: String in recipe["animations"]:
		for segment: Array in recipe["animations"][action]["segments"]:
			used[segment[0]] = true
	var library := rig.player.get_animation_library("")
	for clip in library.get_animation_list():
		if not used.has(str(clip)):
			library.remove_animation(clip)

## In the Forge the sword follows the hand each frame; in a file it has to be bound to the hand bone.
func _attach_sword() -> void:
	var sword := Sword.new()
	rig.add_child(sword)
	sword.setup(rig, recipe["sword"])
	var looks: Dictionary = recipe["sword"]
	var materials := {
		"steel": _material(looks["steel"]["tint"], 0.9, 0.25),
		"gold": _material(looks["gold"]["tint"], 1.0, 0.35),
		"leather": _material(looks["leather"]["tint"], 0.0, 0.8),
	}
	var order := ["steel", "gold", "leather", "gold"] # blade, guard, grip, pommel
	var shapes := sword.get_children().filter(func(child: Node) -> bool: return child is MeshInstance3D and child != sword.trail)
	var attachment := BoneAttachment3D.new()
	attachment.name = "Hand_R_Sword"
	attachment.bone_name = "hand_r"
	rig.skeleton.add_child(attachment)
	var holder := Node3D.new()
	holder.name = "Sword"
	holder.transform = sword.grip
	attachment.add_child(holder)
	for i in shapes.size():
		var shape: MeshInstance3D = shapes[i]
		var mesh := shape.mesh.duplicate() as Mesh
		mesh.surface_set_material(0, materials[order[i]])
		var piece := MeshInstance3D.new()
		piece.name = "Sword_" + order[i].capitalize() + str(i)
		piece.mesh = mesh
		piece.position = shape.position
		holder.add_child(piece)
	sword.free()

func _material(color: String, metallic: float, roughness: float) -> StandardMaterial3D:
	var material := StandardMaterial3D.new()
	material.albedo_color = Color(color)
	material.metallic = metallic
	material.roughness = roughness
	return material

func _check_export(file: String) -> void:
	var document := GLTFDocument.new()
	var state := GLTFState.new()
	if document.append_from_file(file, state) != OK:
		push_error("RAW EXPORT: the file does not load back")
		return
	var scene := document.generate_scene(state)
	var meshes := scene.find_children("*", "MeshInstance3D", true, false)
	var players := scene.find_children("*", "AnimationPlayer", true, false)
	var skeletons := scene.find_children("*", "Skeleton3D", true, false)
	print("RAW EXPORT: reloads with %d meshes, %d skeleton(s), %d bones, animations %s" % [
		meshes.size(), skeletons.size(), skeletons[0].get_bone_count() if skeletons.size() > 0 else 0,
		players[0].get_animation_list() if players.size() > 0 else []])
	scene.free()

func _render_preview(stage: SubViewport, file: String) -> void:
	var environment := WorldEnvironment.new()
	environment.environment = Environment.new()
	environment.environment.background_mode = Environment.BG_COLOR
	environment.environment.background_color = Color(0.36, 0.39, 0.45)
	environment.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.environment.ambient_light_color = Color(0.75, 0.78, 0.85)
	environment.environment.ambient_light_energy = 0.6
	environment.environment.tonemap_mode = Environment.TONE_MAPPER_AGX
	stage.add_child(environment)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-45, -35, 0)
	sun.shadow_enabled = true
	stage.add_child(sun)
	var camera := Camera3D.new()
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 2.6
	camera.rotation_degrees.x = -12.0
	camera.position = Vector3(0, 1.0, 0) + camera.basis.z * 6.0
	stage.add_child(camera)
	var sheet := Image.create_empty(PREVIEW_CELL * PREVIEW_ANGLES, PREVIEW_CELL * PREVIEW_POSES.size(), false, Image.FORMAT_RGBA8)
	for row in PREVIEW_POSES.size():
		rig.pose(PREVIEW_POSES[row][0], PREVIEW_POSES[row][1])
		for column in PREVIEW_ANGLES:
			rig.rotation.y = column * TAU / PREVIEW_ANGLES
			await RenderingServer.frame_post_draw
			await RenderingServer.frame_post_draw
			var image := stage.get_texture().get_image()
			image.convert(Image.FORMAT_RGBA8)
			sheet.blit_rect(image, Rect2i(Vector2i.ZERO, image.get_size()), Vector2i(column, row) * PREVIEW_CELL)
	sheet.save_png(file)
	print("RAW EXPORT: preview ", file)
