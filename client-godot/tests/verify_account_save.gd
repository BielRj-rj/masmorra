extends Node

## Check of AccountSave, the account save shared with the Web client (same JSON as /api/save):
## it reads a real Web save, keeps every field it does not know, and the class, the town position
## and the equipped items chosen in Godot survive a JSON round trip (what PUT /api/save + GET /api/me do).
## Run: godot --headless --path client-godot res://tests/verify_account_save.tscn

var failures: int = 0

func _ready() -> void:
	var web_save := {
		"acc": "gabriel",
		"coins": 120,
		"lastCls": "arqueiro",
		"chars": [{"id": "guerreiro", "name": "Bruto", "cls": "guerreiro"}, {"id": "arqueiro", "name": "Falcão", "cls": "arqueiro"}],
		"cl": {
			"arqueiro": {
				"coins": 50, "xp": 400, "up": {"vida": 0, "dano": 0, "vel": 0, "ima": 0},
				"inv": [
					{"u": "a1", "s": "arma", "c": 0, "p": 0, "st": {"dmg": 1.0}},
					{"u": "a2", "s": "arma", "c": 3, "p": 1, "st": {"dmg": 1.2, "crit": 0.8}},
					{"u": "b1", "s": "armadura", "c": 1, "p": 0, "st": {"hp": 1.0}},
				],
				"eq": {"arma": "a1", "armadura": null, "amuleto": null},
				"tal": {"x": 2},
			},
		},
		"mundo": 3,
		"quests": {"keep": true},
	}

	var save := AccountSave.from_dict(web_save, "gabriel")
	_expect(save.active_class() == "arqueiro", "the last class played on the Web is the active one")
	_expect(save.hero_name() == "Falcão", "the hero name comes from the roster")
	_expect(save.level() == ItemCatalog.level_from_xp(400) and save.level() > 1, "the level comes from the class XP")
	_expect(save.items_for_slot("arma").size() == 2, "the bag lists the two weapons")
	_expect(str(save.equipped_item("arma").get("u", "")) == "a1", "the equipped weapon is read")
	_expect(ItemCatalog.display_name(save.equipped_item("arma"), "arqueiro") == "Arco Curto", "item names match the Web client")
	_expect(ItemCatalog.display_name(save.items_for_slot("arma")[0], "arqueiro") == "Pistola de Pederneira +1", "best item first, with its +level")

	_expect(save.equip("arqueiro", "arma", "a2"), "equipping an owned item works")
	_expect(not save.equip("arqueiro", "arma", "zz"), "equipping an unknown item is refused")
	_expect(not save.equip("arqueiro", "armadura", "a1"), "an item only goes in its own slot")
	save.set_town_position(Vector2(612.0, 701.0))
	save.set_active_class("mago", "Merlin")

	var reloaded := AccountSave.from_dict(JSON.parse_string(JSON.stringify(save.to_dict())), "gabriel")
	_expect(reloaded.active_class() == "mago", "the class chosen in Godot survives the round trip")
	_expect(reloaded.hero_name() == "Merlin", "a new class gets a roster entry like on the Web")
	_expect(str(reloaded.equipped_item_of("arqueiro", "arma").get("u", "")) == "a2", "the equipped weapon survives the round trip")
	_expect(reloaded.town_position() == Vector2(612.0, 701.0), "the town position survives the round trip")
	var raw := reloaded.to_dict()
	_expect(raw.get("quests", {}) == {"keep": true} and int(raw.get("mundo", 0)) == 3, "fields Godot does not use are kept for the Web client")
	_expect(int(((raw["cl"]["arqueiro"] as Dictionary).get("tal", {}) as Dictionary).get("x", 0)) == 2, "per-class fields Godot does not use are kept")
	_expect(raw.get("chars", []).size() == 3, "the roster keeps the Web characters and adds the new one")

	var empty := AccountSave.from_dict(null, "novato")
	_expect(empty.active_class() == "guerreiro" and empty.hero_name() == "novato", "a brand-new account starts as a warrior named after the account")
	_expect(empty.town_position() == Vector2.INF, "a brand-new account has no saved position")
	_finish()

func _expect(ok: bool, what: String) -> void:
	if ok:
		print("  ok  ", what)
	else:
		failures += 1
		push_error("FAIL: " + what)

func _finish() -> void:
	print("ACCOUNT SAVE: ", "OK" if failures == 0 else "%d FAILURE(S)" % failures)
	get_tree().quit(0 if failures == 0 else 1)
