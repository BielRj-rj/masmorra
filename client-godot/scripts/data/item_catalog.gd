class_name ItemCatalog
extends RefCounted

## Item names, rarities and stat math of the account save, ported 1:1 from src/client/data/items.ts
## and src/client/game/equipment.ts so the Godot client shows the same items as the Web client.

const EQUIP_SLOTS: Array[String] = ["arma", "armadura", "amuleto"]

const SLOT_LABELS := {
	"arma": "Arma",
	"armadura": "Armadura",
	"amuleto": "Acessório",
}

const SLOT_ICONS := {
	"arma": "⚔",
	"armadura": "◆",
	"amuleto": "✦",
}

## [label, color] per rarity tier (ItemRecord.c).
const RARITY_TIERS := [
	["Comum", Color("#b8b0a4")],
	["Rara", Color("#4fb3ff")],
	["Épica", Color("#b07cff")],
	["Lendária", Color("#ffb703")],
	["Mítica", Color("#ff5a5a")],
]

const RARITY_MULTIPLIERS := [1.0, 1.6, 2.4, 3.5, 5.0]

## [label, is_percent, base] per stat key.
const STAT_DEFS := {
	"dmg": ["Dano", true, 0.06],
	"hp": ["Vida", false, 12.0],
	"spd": ["Velocidade", true, 0.03],
	"crit": ["Crítico", true, 0.025],
	"cd": ["Recarga", true, 0.03],
	"area": ["Área", true, 0.04],
}

const CLASS_SLOT_NAMES := {
	"mago": {"arma": "Cajado", "armadura": "Manto", "amuleto": "Orbe"},
	"guerreiro": {"arma": "Espada", "armadura": "Armadura", "amuleto": "Medalhão"},
	"assassino": {"arma": "Adagas", "armadura": "Capa sombria", "amuleto": "Anel"},
	"arqueiro": {"arma": "Arco", "armadura": "Gibão", "amuleto": "Aljava"},
	"curandeiro": {"arma": "Cetro", "armadura": "Túnica", "amuleto": "Relicário"},
	"necromante": {"arma": "Foice", "armadura": "Mortalha", "amuleto": "Crânio"},
}

const CLASS_SET_NAMES := {
	"mago": "do Arquimago",
	"guerreiro": "do Rei",
	"assassino": "da Sombra",
	"arqueiro": "do Falcão",
	"curandeiro": "da Luz",
	"necromante": "da Cripta",
}

const CLASS_ITEM_NAMES := {
	"mago": {
		"arma": ["Varinha", "Cajado", "Cajado de Cristal", "Cetro Arcano", "Báculo Estelar"],
		"armadura": ["Túnica de Aprendiz", "Manto", "Manto Rúnico", "Vestes Arcanas", "Manto Celestial"],
		"amuleto": ["Pingente", "Orbe", "Grimório", "Cristal Flutuante", "Olho do Cosmos"],
	},
	"guerreiro": {
		"arma": ["Espada Curta", "Espada Longa", "Machado de Batalha", "Martelo de Guerra", "Montante Rúnico"],
		"armadura": ["Gibão de Couro", "Cota de Malha", "Armadura de Placas", "Armadura Real", "Armadura do Dragão"],
		"amuleto": ["Broquel", "Escudo Redondo", "Escudo de Torre", "Escudo Real", "Égide Dourada"],
	},
	"assassino": {
		"arma": ["Adaga", "Kunais", "Garras", "Katana", "Lâminas Gêmeas"],
		"armadura": ["Capuz de Couro", "Capa Sombria", "Couro Noturno", "Manto da Sombra", "Véu do Vazio"],
		"amuleto": ["Anel de Ferro", "Anel de Prata", "Anel de Rubi", "Anel Sombrio", "Anel do Eclipse"],
	},
	"arqueiro": {
		"arma": ["Arco Curto", "Arco Longo", "Besta", "Pistola de Pederneira", "Bacamarte Dourado"],
		"armadura": ["Colete de Couro", "Gibão", "Couro de Caçador", "Cota do Patrulheiro", "Manto do Falcão"],
		"amuleto": ["Aljava", "Aljava Reforçada", "Bolsa de Virotes", "Cartucheira", "Cartucheira Dourada"],
	},
	"curandeiro": {
		"arma": ["Maça", "Cetro", "Martelo Sagrado", "Báculo da Luz", "Cetro Solar"],
		"armadura": ["Túnica", "Hábito", "Túnica Sagrada", "Armadura de Templário", "Vestes Divinas"],
		"amuleto": ["Rosário", "Relicário", "Livro de Orações", "Cálice Sagrado", "Auréola"],
	},
	"necromante": {
		"arma": ["Foice Pequena", "Foice", "Cajado de Osso", "Foice Ceifadora", "Foice do Lich"],
		"armadura": ["Mortalha", "Manto de Ossos", "Manto da Cripta", "Couraça Óssea", "Mortalha do Lich"],
		"amuleto": ["Crânio", "Lanterna de Almas", "Tomo Proibido", "Filactéria", "Coroa de Ossos"],
	},
}

static func rarity_index(item: Dictionary) -> int:
	return clampi(int(item.get("c", 0)), 0, RARITY_TIERS.size() - 1)

static func rarity_label(item: Dictionary) -> String:
	return str(RARITY_TIERS[rarity_index(item)][0])

static func rarity_color(item: Dictionary) -> Color:
	return RARITY_TIERS[rarity_index(item)][1]

## Same rule as itemDisplayName() in src/client/game/equipment.ts.
static func display_name(item: Dictionary, class_id: String) -> String:
	var cls := class_id if CLASS_ITEM_NAMES.has(class_id) else "mago"
	var slot := str(item.get("s", "arma"))
	var names: Array = CLASS_ITEM_NAMES[cls].get(slot, [])
	var base := str(names[mini(4, rarity_index(item))]) if not names.is_empty() else str(CLASS_SLOT_NAMES[cls].get(slot, slot))
	var set_name: String = CLASS_SET_NAMES[cls]
	var set_word := set_name.substr(set_name.find(" ") + 1)
	if bool(item.get("set", false)) and not base.ends_with(set_word):
		base += " " + set_name
	var plus := int(item.get("p", 0))
	return base + (" +%d" % plus if plus > 0 else "")

## Same formula as itemStatValue() in src/client/data/items.ts.
static func stat_value(item: Dictionary, stat_key: String) -> float:
	var rolls: Dictionary = item.get("st", {}) if item.get("st", {}) is Dictionary else {}
	var roll := float(rolls.get(stat_key, 0.0))
	var base := float(STAT_DEFS[stat_key][2]) if STAT_DEFS.has(stat_key) else 0.0
	var plus := float(item.get("p", 0))
	var lv := float(maxi(1, int(item.get("lv", 1))))
	return base * roll * float(RARITY_MULTIPLIERS[rarity_index(item)]) * (1.0 + 0.15 * plus) * (1.0 + 0.05 * (lv - 1.0))

## "Dano +12% · Crítico +3%"
static func stat_summary(item: Dictionary) -> String:
	var parts: PackedStringArray = []
	var rolls: Variant = item.get("st", {})
	if not (rolls is Dictionary):
		return ""
	for key in rolls.keys():
		if not STAT_DEFS.has(key):
			continue
		var value := stat_value(item, key)
		var is_percent: bool = STAT_DEFS[key][1]
		parts.append("%s +%s" % [STAT_DEFS[key][0], ("%d%%" % roundi(value * 100.0)) if is_percent else str(roundi(value))])
	return " · ".join(parts)

## Same curve as xpRequiredForLevel() in src/client/data/classes.ts.
static func xp_required_for_level(level: int) -> int:
	return roundi(40.0 * pow(maxf(0.0, float(level - 1)), 2.3))

static func level_from_xp(xp: int) -> int:
	var level := 1
	while level < 99 and xp_required_for_level(level + 1) <= xp:
		level += 1
	return level
