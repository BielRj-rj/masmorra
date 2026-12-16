class_name WeaponRack
extends Node3D

## The Mundo 0 armory: a wooden rack showing every weapon of the game (AuraHex.WEAPONS) on its own stand, facing +Z
## (the camera side). Standing in front of a weapon and pressing E takes it (the world calls equip on the hero); the
## stand in reach glows and the weapon in use is marked.

const AuraHex := preload("res://scripts/data/aura_hexagon.gd")
const SLOT_SPACING := 1.95
const REACH := 1.45 # from the spot in front of a stand
const FRONT := Vector3(0.0, 0.0, 1.25) # where the hero stands to take a weapon, from its stand
## Height of each kind's grip on display, so every weapon stands upright above its peg.
const DISPLAY_GRIP_HEIGHT := {"sword": 0.3, "dagger": 0.75, "staff": 0.62, "bow": 1.0}

var slots: Array[Dictionary] = [] # {id, label, stand: Node3D, ring: MeshInstance3D, tag: Label3D}
var highlighted: String = ""
var equipped: String = ""

func _ready() -> void:
	var wood := _material(Color(0.42, 0.26, 0.15), 0.75)
	var dark_wood := _material(Color(0.3, 0.18, 0.1), 0.8)
	var width := SLOT_SPACING * AuraHex.WEAPONS.size()
	var body := StaticBody3D.new()
	add_child(body)
	var shape := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(width, 2.0, 0.5)
	shape.shape = box
	shape.position = Vector3(0, 1.0, -0.15)
	body.add_child(shape)
	_box(Vector3(width + 0.3, 0.14, 0.7), Vector3(0, 0.07, 0), dark_wood) # base
	_box(Vector3(width + 0.3, 0.12, 0.12), Vector3(0, 1.95, -0.25), dark_wood) # top bar
	for side in [-1.0, 1.0]:
		_box(Vector3(0.14, 1.95, 0.14), Vector3(side * (width * 0.5 + 0.08), 1.0, -0.25), wood) # posts
	var sign := Label3D.new()
	sign.text = "Arsenal"
	sign.font_size = 60
	sign.outline_size = 10
	sign.modulate = Color(1.0, 0.82, 0.55)
	sign.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	sign.position = Vector3(0, 3.0, 0)
	add_child(sign)
	var light := OmniLight3D.new()
	light.position = Vector3(0, 2.6, 1.8)
	light.light_color = Color(1.0, 0.82, 0.6)
	light.light_energy = 2.0
	light.omni_range = 7.0
	add_child(light)
	for i in AuraHex.WEAPONS.size():
		var weapon: Dictionary = AuraHex.WEAPONS[i]
		_add_slot(weapon, Vector3((i - (AuraHex.WEAPONS.size() - 1) * 0.5) * SLOT_SPACING, 0.0, 0.0), wood)

## The weapon whose stand the hero is in front of (closest one in reach), or "" when none.
func weapon_in_reach(hero_position: Vector3) -> String:
	var best := ""
	var best_distance := REACH
	for slot in slots:
		var spot: Vector3 = (slot["stand"] as Node3D).global_position + FRONT
		var distance := Vector2(hero_position.x - spot.x, hero_position.z - spot.z).length()
		if distance < best_distance:
			best_distance = distance
			best = slot["id"]
	return best

func label_of(weapon_id: String) -> String:
	return str(AuraHex.find_by_id(AuraHex.WEAPONS, weapon_id).get("label", weapon_id))

## Where the hero should stand to take this weapon.
func front_of(weapon_id: String) -> Vector3:
	for slot in slots:
		if slot["id"] == weapon_id:
			return (slot["stand"] as Node3D).global_position + FRONT
	return global_position + FRONT

func set_highlighted(weapon_id: String) -> void:
	highlighted = weapon_id
	_refresh()

func set_equipped(weapon_id: String) -> void:
	equipped = weapon_id
	_refresh()

func _refresh() -> void:
	for slot in slots:
		(slot["ring"] as MeshInstance3D).visible = slot["id"] == highlighted
		var tag: Label3D = slot["tag"]
		tag.text = label_of(slot["id"]) + ("\n(em uso)" if slot["id"] == equipped else "")
		tag.modulate = Color(0.65, 1.0, 0.72) if slot["id"] == equipped else Color(1.0, 0.92, 0.7)

func _add_slot(weapon: Dictionary, at: Vector3, wood: Material) -> void:
	var stand := Node3D.new()
	stand.position = at
	add_child(stand)
	var peg := MeshInstance3D.new()
	var peg_mesh := BoxMesh.new()
	peg_mesh.size = Vector3(0.5, 0.05, 0.3)
	peg.mesh = peg_mesh
	peg.material_override = wood
	peg.position = Vector3(0, 0.17, 0)
	stand.add_child(peg)
	var kit := WeaponKits.kit(str(weapon["id"]))
	var models: Array = kit["pieces"]
	for i in models.size():
		var kind := str(models[i]["kind"])
		var model := WeaponModel.create(kind)
		var spread := (i - (models.size() - 1) * 0.5) * 0.22
		model.position = Vector3(spread, float(DISPLAY_GRIP_HEIGHT[kind]), 0.0)
		if kind == "bow":
			model.rotation.y = PI * 0.5 # the limbs bend toward the camera's left-right, so their curve shows
		stand.add_child(model)
	var ring := MeshInstance3D.new()
	var torus := TorusMesh.new()
	torus.inner_radius = 0.42
	torus.outer_radius = 0.52
	ring.mesh = torus
	var glow := StandardMaterial3D.new()
	glow.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	glow.albedo_color = Color(1.0, 0.85, 0.4, 0.85)
	glow.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	ring.material_override = glow
	ring.position = FRONT + Vector3(0, 0.05, 0)
	ring.visible = false
	stand.add_child(ring)
	var tag := Label3D.new()
	tag.font_size = 34
	tag.outline_size = 8
	tag.autowrap_mode = TextServer.AUTOWRAP_WORD
	tag.width = 240.0
	tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	tag.position = Vector3(0, 2.35, 0.1)
	stand.add_child(tag)
	slots.append({"id": str(weapon["id"]), "stand": stand, "ring": ring, "tag": tag})
	_refresh()

func _box(size: Vector3, offset: Vector3, material: Material) -> void:
	var mesh := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = size
	mesh.mesh = box
	mesh.material_override = material
	mesh.position = offset
	add_child(mesh)

static func _material(color: Color, roughness: float) -> StandardMaterial3D:
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.roughness = roughness
	return material
