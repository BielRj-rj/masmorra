class_name AccountSave
extends RefCounted

## The account save, in the exact JSON format of the Web client (src/client/game/legacy-types.ts SaveData),
## so GET /api/me and PUT /api/save work for both clients. Godot only touches what it uses and keeps every
## other field untouched; its own data lives under "godot" (the Web client ignores it).

const CLASS_IDS: Array[String] = ["guerreiro", "mago", "arqueiro", "assassino", "curandeiro"]
const CLASS_NAMES := {
	"guerreiro": "Guerreiro",
	"mago": "Mago",
	"arqueiro": "Arqueiro",
	"assassino": "Assassino",
	"curandeiro": "Curandeiro",
}

var data: Dictionary = {}
var account_name: String = ""

static func from_dict(raw: Variant, account: String) -> AccountSave:
	var save := AccountSave.new()
	save.account_name = account
	save.data = (raw as Dictionary).duplicate(true) if raw is Dictionary else {}
	if not (save.data.get("cl") is Dictionary):
		save.data["cl"] = {}
	if not (save.data.get("chars") is Array):
		save.data["chars"] = []
	if account != "":
		save.data["acc"] = account
	return save

func to_dict() -> Dictionary:
	return data.duplicate(true)

# ---------- hero ----------

func active_class() -> String:
	var last := str(data.get("lastCls", ""))
	if last in CLASS_IDS:
		return last
	for entry in data["chars"]:
		if entry is Dictionary and str(entry.get("cls", "")) in CLASS_IDS:
			return str(entry["cls"])
	return "guerreiro"

func hero_name() -> String:
	var entry := _roster_entry(active_class())
	var name := str(entry.get("name", "")) if not entry.is_empty() else ""
	return name if name != "" else (account_name if account_name != "" else "Herói")

func level() -> int:
	return ItemCatalog.level_from_xp(int(class_save(active_class()).get("xp", 0)))

## Switches the hero the account plays; a class never played gets a roster entry, like creating it on the Web.
func set_active_class(class_id: String, new_hero_name: String = "") -> void:
	if not (class_id in CLASS_IDS):
		return
	data["lastCls"] = class_id
	if _roster_entry(class_id).is_empty():
		var name := new_hero_name if new_hero_name != "" else str(CLASS_NAMES[class_id])
		(data["chars"] as Array).append({"id": class_id, "name": name, "cls": class_id})
	class_save(class_id)

# ---------- items ----------

## Per-class progress, created with the Web defaults when missing (getClassSave in character-save.ts).
func class_save(class_id: String) -> Dictionary:
	var classes: Dictionary = data["cl"]
	if not (classes.get(class_id) is Dictionary):
		classes[class_id] = {"coins": 0, "up": {"vida": 0, "dano": 0, "vel": 0, "ima": 0}}
	var progress: Dictionary = classes[class_id]
	if not (progress.get("inv") is Array):
		progress["inv"] = []
	if not (progress.get("eq") is Dictionary):
		progress["eq"] = {"arma": null, "armadura": null, "amuleto": null}
	if not progress.has("xp"):
		progress["xp"] = 0
	return progress

## Items of the active class for one slot, best first (rarity, then +level), like the Web bag.
func items_for_slot(slot: String) -> Array:
	var found: Array = []
	for item in class_save(active_class())["inv"]:
		if item is Dictionary and str(item.get("s", "")) == slot:
			found.append(item)
	found.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		if int(a.get("c", 0)) != int(b.get("c", 0)):
			return int(a.get("c", 0)) > int(b.get("c", 0))
		return int(a.get("p", 0)) > int(b.get("p", 0)))
	return found

func equipped_item(slot: String) -> Dictionary:
	return equipped_item_of(active_class(), slot)

func equipped_item_of(class_id: String, slot: String) -> Dictionary:
	var progress := class_save(class_id)
	var uid: Variant = progress["eq"].get(slot)
	if uid == null:
		return {}
	for item in progress["inv"]:
		if item is Dictionary and str(item.get("u", "")) == str(uid):
			return item
	return {}

## Puts an owned item of that slot on the hero; anything else is refused and changes nothing.
func equip(class_id: String, slot: String, uid: String) -> bool:
	if not (slot in ItemCatalog.EQUIP_SLOTS):
		return false
	var progress := class_save(class_id)
	for item in progress["inv"]:
		if item is Dictionary and str(item.get("u", "")) == uid and str(item.get("s", "")) == slot:
			progress["eq"][slot] = uid
			return true
	return false

func unequip(class_id: String, slot: String) -> void:
	if slot in ItemCatalog.EQUIP_SLOTS:
		class_save(class_id)["eq"][slot] = null

# ---------- Godot-only data ----------

## Last spot in the Lobby, in 2D town pixels (same space the WebSocket uses); Vector2.INF when never saved.
func town_position() -> Vector2:
	var godot_data: Variant = data.get("godot")
	if godot_data is Dictionary and godot_data.get("pos") is Array and (godot_data["pos"] as Array).size() == 2:
		return Vector2(float(godot_data["pos"][0]), float(godot_data["pos"][1]))
	return Vector2.INF

func set_town_position(pos: Vector2) -> void:
	if not (data.get("godot") is Dictionary):
		data["godot"] = {}
	data["godot"]["pos"] = [roundf(pos.x), roundf(pos.y)]

func _roster_entry(class_id: String) -> Dictionary:
	for entry in data["chars"]:
		if entry is Dictionary and str(entry.get("cls", "")) == class_id:
			return entry
	return {}
