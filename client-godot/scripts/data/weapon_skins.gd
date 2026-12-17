class_name WeaponSkins
extends RefCounted

## Alternative 3D models for a weapon kind (WeaponModel kinds), fitted by the Model Studio (POST /api/weapons) into
## assets/weapons/<kind>/<slug>.glb + .json. A skin only changes the looks: damage and combo stay the weapon's own.
## "" is the built-in model.

const FOLDER := "res://assets/weapons"
const KIND_LABELS := {"bow": "Arco"}
const WEAPON_OF_KIND := {"bow": "wpn_bow"} # kind -> AuraHex.WEAPONS id that carries it
const BUILT_IN_LABEL := "Arco Composto (padrão)"

## The skins of a kind in name order: [{slug, name}].
static func skins_for(kind: String) -> Array[Dictionary]:
	var skins: Array[Dictionary] = []
	var folder := FOLDER.path_join(kind)
	if not DirAccess.dir_exists_absolute(folder):
		return skins
	for file in DirAccess.get_files_at(folder):
		if not file.ends_with(".json"):
			continue
		var entry: Variant = JSON.parse_string(FileAccess.get_file_as_string(folder.path_join(file)))
		if entry is Dictionary and ResourceLoader.exists(_file(kind, file.get_basename())):
			skins.append({"slug": file.get_basename(), "name": str(entry.get("name", file.get_basename()))})
	skins.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a["name"].naturalnocasecmp_to(b["name"]) < 0)
	return skins

## The model of a skin, or null for the built-in one (and for a skin whose file is gone).
static func instantiate(kind: String, slug: String) -> Node3D:
	if slug == "" or not ResourceLoader.exists(_file(kind, slug)):
		return null
	return (load(_file(kind, slug)) as PackedScene).instantiate()

static func _file(kind: String, slug: String) -> String:
	return FOLDER.path_join(kind).path_join(slug + ".glb")
