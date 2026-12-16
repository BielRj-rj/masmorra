class_name StudioBestiary
extends Node3D

## Bestiary in Mundo 0: one pedestal per model saved in the Model Studio, each playing the actions picked there.
## Walking up to a creature makes it show its attack (or special), so the whole Studio -> game path is visible.
## Monsters (Style Bible categories common / elite / boss) take the first pedestals; other models fill the rest.

const SPACING := 2.6
const MAX_SHOWN := 6
const REACT_DISTANCE := 2.4
const REACT_COOLDOWN := 2.5
const SHOWCASE_ACTIONS := ["attack", "special", "hit"]
const MONSTER_CATEGORIES := ["common", "elite", "boss", "monster"]

var creatures: Array[StudioCreature] = []
var _cooldowns: Dictionary = {} # creature -> seconds until it reacts again

func _ready() -> void:
	var slugs := showcase_order(StudioCreature.available_slugs()).slice(0, MAX_SHOWN)
	var title_sign := _build_sign(not slugs.is_empty())
	title_sign.position.x = -SPACING * 0.5 - 0.6
	for index in slugs.size():
		var creature := StudioCreature.new()
		creature.position = Vector3(index * SPACING, 0.25, 0.0)
		creature.scale = Vector3.ONE * ForgedAnimator.PIXEL_SCALE # same world scale as the 3D hero
		add_child(creature)
		if not creature.setup(slugs[index]):
			creature.queue_free()
			continue
		_add_pedestal(creature.position, creature.display_name())
		creatures.append(creature)
		_cooldowns[creature] = 0.0

## Monsters first, then the other models, each group in name order.
static func showcase_order(slugs: Array[String]) -> Array[String]:
	var monsters: Array[String] = []
	var others: Array[String] = []
	for slug in slugs:
		var meta := StudioCreature._read_json(StudioCreature.MODELS_FOLDER.path_join(slug).path_join("meta.json"))
		if MONSTER_CATEGORIES.has(str(meta.get("category", ""))):
			monsters.append(slug)
		else:
			others.append(slug)
	return monsters + others

## Creatures near the hero turn to it and play a showcase action now and then.
func react_to(hero_position: Vector3, delta: float) -> void:
	for creature in creatures:
		_cooldowns[creature] = maxf(0.0, _cooldowns[creature] - delta)
		var offset := hero_position - creature.global_position
		offset.y = 0.0
		if offset.length() > REACT_DISTANCE:
			continue
		creature.rotation.y = lerp_angle(creature.rotation.y, atan2(offset.x, offset.z), minf(1.0, delta * 6.0))
		if _cooldowns[creature] > 0.0:
			continue
		for action: String in SHOWCASE_ACTIONS:
			if creature.has_action(action):
				creature.play(action)
				_cooldowns[creature] = REACT_COOLDOWN
				break

func _add_pedestal(at: Vector3, title: String) -> void:
	var stone := StandardMaterial3D.new()
	stone.albedo_color = Color(0.22, 0.2, 0.3)
	stone.roughness = 0.85
	var pedestal := MeshInstance3D.new()
	var cylinder := CylinderMesh.new()
	cylinder.top_radius = 0.95
	cylinder.bottom_radius = 1.05
	cylinder.height = 0.25
	cylinder.material = stone
	pedestal.mesh = cylinder
	pedestal.position = Vector3(at.x, 0.125, at.z)
	add_child(pedestal)
	var label := Label3D.new()
	label.text = title
	label.font_size = 30
	label.outline_size = 8
	label.modulate = Color(0.75, 0.9, 1.0)
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.position = Vector3(at.x, 3.3, at.z)
	add_child(label)

func _build_sign(has_models: bool) -> Label3D:
	var title_sign := Label3D.new()
	title_sign.text = "Bestiário\n(Model Studio)" if has_models else "Bestiário vazio\nCrie modelos no Model Studio"
	title_sign.font_size = 34
	title_sign.outline_size = 10
	title_sign.modulate = Color(0.6, 0.85, 1.0)
	title_sign.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	title_sign.position.y = 2.6
	add_child(title_sign)
	return title_sign
