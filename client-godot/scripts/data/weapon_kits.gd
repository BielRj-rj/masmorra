class_name WeaponKits
extends RefCounted

## How the playable body carries and fights with each weapon of the game (ids from AuraHex.WEAPONS):
## - pieces: the 3D models (WeaponModel kinds), the hand each one is drawn into ("r"/"l") and where it rests in the
##   relaxed stance: a bone plus, in character space at rest (the body faces +Z, its right hand is on -X), the
##   offset of the grip from that bone, the direction the weapon points
##   and the side of the body its flat side (+Z) faces, out of the back unless told otherwise;
## - idle: the guard pose of the combat stance; combo: the strikes in order (meta.json actions with "impactAt").

const DEFAULT_WEAPON := "wpn_sword"

const KITS := {
	"wpn_sword": {
		"idle": "combat_idle",
		"combo": ["attack", "attack_2", "attack_3"],
		"pieces": [
			# Across the back: hilt over the right shoulder, blade toward the left hip, the guard clear of the collar.
			{"kind": "sword", "hand": "r", "stow_bone": "spine_03", "stow_offset": Vector3(-0.14, 0.2, -0.205), "stow_direction": Vector3(0.65, -1.0, 0.0)},
		],
	},
	"wpn_daggers": {
		"idle": "combat_idle",
		"combo": ["dagger_jab", "dagger_cross"], # left jab, right cross
		"pieces": [
			# Crossed at the small of the back, handles out to each side.
			{"kind": "dagger", "hand": "r", "stow_bone": "spine_01", "stow_offset": Vector3(-0.15, -0.02, -0.15), "stow_direction": Vector3(1.0, -0.35, 0.0)},
			{"kind": "dagger", "hand": "l", "stow_bone": "spine_01", "stow_offset": Vector3(0.15, 0.04, -0.16), "stow_direction": Vector3(-1.0, -0.35, 0.0)},
		],
	},
	"wpn_staff": {
		"idle": "staff_idle",
		"combo": ["staff_cast"],
		"pieces": [
			# Slung across the back, the crystal over the right shoulder.
			{"kind": "staff", "hand": "r", "stow_bone": "spine_03", "stow_offset": Vector3(0.05, -0.12, -0.19), "stow_direction": Vector3(-0.5, 1.0, 0.0)},
		],
	},
	"wpn_bow": {
		"idle": "bow_idle",
		"combo": ["bow_shoot"],
		"pieces": [
			# Across the back, upper limb over the left shoulder: grip against the back, so the string clears the shoulders.
			{"kind": "bow", "hand": "l", "stow_bone": "spine_03", "stow_offset": Vector3(0.0, 0.0, -0.2), "stow_direction": Vector3(0.55, 1.0, 0.0), "stow_facing": Vector3.BACK},
		],
	},
}

static func kit(weapon_id: String) -> Dictionary:
	return KITS.get(weapon_id, KITS[DEFAULT_WEAPON])

## Every action a kit plays (guard and strikes), for checks and for the Model Studio defaults.
static func all_actions() -> Array[String]:
	var actions: Array[String] = []
	for weapon_id: String in KITS:
		for action: String in [KITS[weapon_id]["idle"]] + KITS[weapon_id]["combo"]:
			if not actions.has(action):
				actions.append(action)
	return actions
