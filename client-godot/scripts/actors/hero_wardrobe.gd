class_name HeroWardrobe
extends RefCounted

## What the 3D hero can wear, read from wardrobe.json (shared with the Model Studio). The base body is whole, in
## underwear, and cut into regions (Body_Torso, Body_Feet...); each piece is its own <id>.glb bound to that body's
## skeleton (tools/sprite_forge/export_raw.gd) and hides the regions under it, so nothing pokes through and no part
## of the body goes missing. Worn pieces live in GameState; outfits saved by the Model Studio live in OUTFITS_FOLDER.

const FOLDER := "res://assets/hero3d/valdoria_warrior"
const OUTFITS_FOLDER := "res://assets/model_studio/outfits"

static var _catalog: Dictionary = {}

static func catalog() -> Dictionary:
	if _catalog.is_empty():
		_catalog = JSON.parse_string(FileAccess.get_file_as_string(FOLDER.path_join("wardrobe.json")))
	return _catalog

## Group label -> {piece id -> label}, in display order.
static func groups() -> Dictionary:
	var result := {}
	for group: Dictionary in catalog()["groups"]:
		var labels := {}
		for piece: Dictionary in group["pieces"]:
			labels[piece["id"]] = piece["label"]
		result[group["label"]] = labels
	return result

static func pieces() -> Array[String]:
	var all: Array[String] = []
	for group: Dictionary in catalog()["groups"]:
		for piece: Dictionary in group["pieces"]:
			all.append(str(piece["id"]))
	return all

static func default_worn() -> Array:
	return catalog()["default_worn"].duplicate()

static func base_file() -> String:
	return FOLDER.path_join(str(catalog()["base"]))

static func piece_file(piece: String) -> String:
	return FOLDER.path_join("%s.glb" % piece)

## Base body meshes the piece covers.
static func hidden_by(piece: String) -> Array:
	for group: Dictionary in catalog()["groups"]:
		for entry: Dictionary in group["pieces"]:
			if entry["id"] == piece:
				return entry["hides"]
	return []

## Outfits saved by the Model Studio: name -> {"worn": [...], "tints": {piece: "#rrggbb"}}.
static func studio_outfits() -> Dictionary:
	var outfits := {}
	for file in DirAccess.get_files_at(OUTFITS_FOLDER):
		if file.ends_with(".json"):
			var outfit: Variant = JSON.parse_string(FileAccess.get_file_as_string(OUTFITS_FOLDER.path_join(file)))
			if outfit is Dictionary:
				outfits[str(outfit.get("name", file.get_basename()))] = outfit
	return outfits
