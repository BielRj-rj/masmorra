class_name BodyWardrobe
extends RefCounted

## Clothing and armor made for the playable base body (chr_player_base_{m,f}.glb): the Model Studio's wearables,
## one skinned <slug>.glb per piece in assets/characters/wearables/<Slot>/ with a <slug>.json beside it
## ({name, slug, slot, gender, hidesBaseSlots, hidesWornSlots}). Every piece is fitted and rigged on the base of its
## gender, so only those are offered. One piece per slot is worn (docs/ARQUITETURA_PERSONAGEM_MODULAR.md); the worn set lives in
## GameState.worn_wearables as slot -> slug.

const FOLDER := "res://assets/characters/wearables"
## Slots in wardrobe order, with their labels.
const SLOT_LABELS := {
	"Head": "Cabeça",
	"Hair": "Cabelo",
	"Torso": "Tronco",
	"Hands": "Mãos",
	"Legs": "Pernas",
	"Feet": "Pés",
	"Accessory": "Acessório",
}
## What a new hero wears: the Guardian kimono (male base).
const STARTER_OUTFIT := {
	"Torso": "kimono_do_guardiao_torso",
	"Legs": "kimono_do_guardiao_legs",
	"Feet": "kimono_do_guardiao_feet",
}

static var _cache: Dictionary = {} # gender -> {slot -> Array[Dictionary]}

## "m" or "f" for a GameState.avatar_config "body" id.
static func gender_of(body_id: String) -> String:
	return "f" if body_id == "female" else "m"

## slot -> pieces for that base (each {name, slug, slot, gender, hidesBaseSlots, hidesWornSlots, file}), sorted by
## name; slots without pieces are left out.
static func pieces_for(gender: String) -> Dictionary:
	if _cache.has(gender):
		return _cache[gender]
	var by_slot := {}
	for slot: String in SLOT_LABELS:
		var folder := FOLDER.path_join(slot)
		if not DirAccess.dir_exists_absolute(folder):
			continue
		var pieces: Array[Dictionary] = []
		for file in DirAccess.get_files_at(folder):
			if not file.ends_with(".json"):
				continue
			var entry: Variant = JSON.parse_string(FileAccess.get_file_as_string(folder.path_join(file)))
			if not entry is Dictionary or str(entry.get("gender", "m")) != gender:
				continue
			var glb := folder.path_join(file.get_basename() + ".glb")
			if not ResourceLoader.exists(glb):
				continue
			var piece: Dictionary = entry.duplicate()
			piece["slot"] = slot
			piece["file"] = glb
			pieces.append(piece)
		if not pieces.is_empty():
			pieces.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return str(a["name"]) < str(b["name"]))
			by_slot[slot] = pieces
	_cache[gender] = by_slot
	return by_slot

## The piece with that slug in that slot for that base, or {} if there is none.
static func find(gender: String, slot: String, slug: String) -> Dictionary:
	for piece: Dictionary in pieces_for(gender).get(slot, []):
		if piece["slug"] == slug:
			return piece
	return {}

## The starter outfit limited to the pieces that exist for that base.
static func starter_outfit(gender: String) -> Dictionary:
	var outfit := {}
	for slot: String in STARTER_OUTFIT:
		if not find(gender, slot, STARTER_OUTFIT[slot]).is_empty():
			outfit[slot] = STARTER_OUTFIT[slot]
	return outfit

## Wearable sets made together (an outfit cut by the Model Studio: "<set>_torso", "<set>_legs"...), as
## display name -> outfit (slot -> slug). Hair is left out: it is chosen on its own.
static func outfit_sets(gender: String) -> Dictionary:
	var sets := {}
	var names := {}
	for slot: String in pieces_for(gender):
		if slot == "Hair":
			continue
		var suffix := "_" + slot.to_lower()
		for piece: Dictionary in pieces_for(gender)[slot]:
			var slug := str(piece["slug"])
			var set_id := slug.trim_suffix(suffix) if slug.ends_with(suffix) else slug
			if not sets.has(set_id):
				sets[set_id] = {}
				names[set_id] = str(piece["name"]).trim_suffix(" " + slot).strip_edges()
			sets[set_id][slot] = slug
	var by_name := {}
	for set_id: String in sets:
		by_name[names[set_id]] = sets[set_id]
	return by_name

static func clear_cache() -> void:
	_cache.clear()
