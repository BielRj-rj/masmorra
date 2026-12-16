class_name HeroActionState
extends RefCounted

## Which hero action is playing and for how long: looped idle/run and a 3-hit combo whose recovery
## can be cancelled by walking or by the next attack. Shared by the sprite and the live 3D hero.

const COMBO := ["attack_1", "attack_2", "attack_3"]
const COMBO_RESET_SECONDS := 0.45 # grace after an attack ends before the combo starts over
const CHAIN_DELAY := 0.04 # breathing room between a strike and the next attack

var animations: Dictionary # manifest entries: seconds, loop, impactSeconds, strikeEndSeconds
var current: String = ""
var elapsed: float = 0.0
var combo_step: int = 0
var since_attack: float = INF

func _init(manifest_animations: Dictionary) -> void:
	animations = manifest_animations
	start("idle")

static func load_manifest(folder: String) -> Dictionary:
	return JSON.parse_string(FileAccess.get_file_as_string(folder.path_join("manifest.json")))

func is_attacking() -> bool:
	return COMBO.has(current)

## Starts the next combo attack and returns its timing: {"impact": seconds, "cooldown": seconds}.
func attack() -> Dictionary:
	combo_step = (combo_step + 1) % COMBO.size() if since_attack < COMBO_RESET_SECONDS else 0
	since_attack = 0.0
	start(COMBO[combo_step])
	var config: Dictionary = animations[current]
	return {"impact": float(config["impactSeconds"]), "cooldown": float(config["strikeEndSeconds"]) + CHAIN_DELAY}

## Returns true when a different action started.
func advance(delta: float, moving: bool) -> bool:
	elapsed += delta
	if is_attacking():
		var config: Dictionary = animations[current]
		var can_cancel := moving and elapsed >= float(config["strikeEndSeconds"])
		if elapsed < float(config["seconds"]) and not can_cancel:
			return false
	else:
		since_attack += delta
	var next := "run" if moving else "idle"
	if current == next:
		return false
	start(next)
	return true

func start(action: String) -> void:
	current = action
	elapsed = 0.0
