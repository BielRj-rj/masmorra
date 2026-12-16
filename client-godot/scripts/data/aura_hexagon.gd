extends RefCounted

## Sistema data-driven do Hexágono de 6 Auras + catálogo modular estilo Hades.
## Ordem circular dos vértices: distância 0 = 100%, 1 = 80%, 2 = 60%, 3 (oposto) = 40%.

const AURAS: Array[Dictionary] = [
	{
		"id": "fortificacao",
		"name": "Fortificação",
		"short": "Força & Vigor",
		"desc": "Potencializa golpes diretos, resistência e impacto físico.",
		"color": Color(1.0, 0.78, 0.22),
		"dmg_mult": 1.18,
		"speed_mult": 1.0,
		"crit_bonus": 0.05,
		"cd_mult": 1.0,
	},
	{
		"id": "emissao",
		"name": "Emissão",
		"short": "Projéteis & Alcance",
		"desc": "Dispara energia à distância com rajadas rápidas e alcance maior.",
		"color": Color(1.0, 0.45, 0.16),
		"dmg_mult": 1.08,
		"speed_mult": 1.04,
		"crit_bonus": 0.06,
		"cd_mult": 0.90,
	},
	{
		"id": "transmutacao",
		"name": "Transmutação",
		"short": "Elemental & Fluxo",
		"desc": "Altera a natureza da aura (gelo, raio, lâmina) com ataques fluidos.",
		"color": Color(0.26, 0.82, 1.0),
		"dmg_mult": 1.05,
		"speed_mult": 1.10,
		"crit_bonus": 0.10,
		"cd_mult": 0.92,
	},
	{
		"id": "manipulacao",
		"name": "Manipulação",
		"short": "Controle & Pressão",
		"desc": "Empurra, controla espaço e domina hordas com ondas amplas.",
		"color": Color(0.68, 0.38, 1.0),
		"dmg_mult": 1.04,
		"speed_mult": 1.02,
		"crit_bonus": 0.06,
		"cd_mult": 0.95,
	},
	{
		"id": "conjuracao",
		"name": "Conjuração",
		"short": "Armas & Selos",
		"desc": "Materializa armas rúnicas e selos de impacto crítico preciso.",
		"color": Color(0.24, 0.90, 0.62),
		"dmg_mult": 1.12,
		"speed_mult": 1.03,
		"crit_bonus": 0.12,
		"cd_mult": 0.94,
	},
	{
		"id": "especializacao",
		"name": "Especialização",
		"short": "Crítico & Pactos",
		"desc": "Acesso a mecânicas raras, alta velocidade e picos explosivos.",
		"color": Color(0.98, 0.28, 0.52),
		"dmg_mult": 1.10,
		"speed_mult": 1.12,
		"crit_bonus": 0.18,
		"cd_mult": 0.88,
	},
]

const MODEL_PACKS: Array[Dictionary] = [
	{"id": "realistic", "label": "1. Semi-Realista Modular (Bíblia 3D · padrão)"},
	{"id": "quaternius", "label": "2. Estilizado Limpo (Quaternius CC0 · Guarda-Roupas)"},
]

const BODIES: Array[Dictionary] = [
	{"id": "male", "label": "Masculino", "path": "res://assets/hades/body_male.png"},
	{"id": "female", "label": "Feminino", "path": "res://assets/hades/body_female.png"},
]

const HEADS: Array[Dictionary] = [
	{"id": "none", "label": "Padrão", "path": "", "tintable": false},
	{"id": "hair_spiky", "label": "Cabelo Espetado", "path": "res://assets/hades/gear/hair_spiky.png", "tintable": true},
	{"id": "hair_ponytail", "label": "Rabo de Cavalo", "path": "res://assets/hades/gear/hair_ponytail.png", "tintable": true},
	{"id": "head_hood", "label": "Capuz Arcano", "path": "res://assets/hades/gear/head_hood.png", "tintable": false},
	{"id": "head_helm", "label": "Elmo Alado", "path": "res://assets/hades/gear/head_helm.png", "tintable": false},
]

const HAIR_COLORS: Array[Dictionary] = [
	{"id": "brown", "label": "Castanho", "color": Color(0.55, 0.34, 0.22)},
	{"id": "black", "label": "Ébano", "color": Color(0.20, 0.22, 0.28)},
	{"id": "silver", "label": "Prata", "color": Color(0.92, 0.94, 0.98)},
	{"id": "gold", "label": "Dourado", "color": Color(1.0, 0.80, 0.32)},
	{"id": "crimson", "label": "Ruivo", "color": Color(0.86, 0.28, 0.22)},
	{"id": "cyan", "label": "Arcano", "color": Color(0.32, 0.78, 1.0)},
	{"id": "violet", "label": "Violeta", "color": Color(0.68, 0.42, 0.98)},
]

const CHESTS: Array[Dictionary] = [
	{"id": "none", "label": "Túnica Inicial", "path": ""},
	{"id": "chest_plate", "label": "Peitoral de Aço", "path": "res://assets/hades/gear/chest_plate.png"},
	{"id": "chest_arcane", "label": "Casaco Arcano", "path": "res://assets/hades/gear/chest_arcane.png"},
	{"id": "chest_leather", "label": "Colete de Couro", "path": "res://assets/hades/gear/chest_leather.png"},
]

const CAPES: Array[Dictionary] = [
	{"id": "none", "label": "Sem Capa", "path": ""},
	{"id": "cape_crimson", "label": "Capa Carmesim", "path": "res://assets/hades/gear/cape_crimson.png"},
]

const WEAPONS: Array[Dictionary] = [
	{"id": "wpn_sword", "label": "Espada Rúnica", "path": "res://assets/hades/gear/wpn_sword.png", "melee": true, "dmg": 34, "cd": 0.32, "range": 3.4},
	{"id": "wpn_staff", "label": "Cajado de Cristal", "path": "res://assets/hades/gear/wpn_staff.png", "melee": false, "dmg": 30, "cd": 0.30, "range": 14.0},
	{"id": "wpn_bow", "label": "Arco Composto", "path": "res://assets/hades/gear/wpn_bow.png", "melee": false, "dmg": 26, "cd": 0.23, "range": 16.0},
	{"id": "wpn_daggers", "label": "Adagas Gêmeas", "path": "res://assets/hades/gear/wpn_daggers.png", "melee": true, "dmg": 25, "cd": 0.20, "range": 2.9},
]

static func efficiency(affinity_idx: int, target_idx: int) -> float:
	var a := posmod(affinity_idx, 6)
	var b := posmod(target_idx, 6)
	var d := absi(a - b)
	var ring_dist := mini(d, 6 - d) # 0, 1, 2 or 3
	return 1.0 - float(ring_dist) * 0.20

static func get_aura(idx: int) -> Dictionary:
	return AURAS[posmod(idx, AURAS.size())]

static func find_by_id(list: Array[Dictionary], item_id: String) -> Dictionary:
	for item in list:
		if str(item.get("id", "")) == item_id:
			return item
	return list[0]
