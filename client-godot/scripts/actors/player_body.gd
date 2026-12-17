class_name PlayerBody
extends Node3D

## The playable base body (Model Studio "heroi_masculino" / "heroi_feminino", cut into the modular Slot_* meshes)
## carrying its weapon (a WeaponKits kit: sword, twin daggers, staff or bow) in one of two stances:
## - relaxed: the weapon rests on the body (back or small of the back); it idles, walks and runs, and cannot strike;
## - combat: the weapon is drawn into the hand(s); the body stands in the kit's guard and strikes in its combo.
## Switching plays "draw" / "sheathe". The library has no weapon-draw clip, so the reach back of a throw is used and
## the weapon glides between its rest spot and the hand over meta.json "weaponGlide" ([start, end] in clip seconds):
## it never jumps or floats. Sockets are BoneAttachment3D nodes, as docs/ARQUITETURA_PERSONAGEM_MODULAR.md asks.

signal stance_changed(in_combat: bool)
signal outfit_changed() # a piece was put on or taken off (effects that cover the body's meshes re-apply)

const RELAXED_IDLE := "idle"
const DRAW := "draw"
const SHEATHE := "sheathe"
const COMBO_RESET_SECONDS := 0.5 # a pause this long after a strike ends starts the combo over
const NEXT_STRIKE_FRACTION := 0.8 # the next strike may start once this much of the current one has played
const DASH_ACTION := "dash"
const RELAXED_DASH_ACTION := "dodge"
const HEAVY_HIT_ACTION := "knockback"
const LIGHT_HIT_ACTIONS: Array[String] = ["hit", "hit_head"]
const GESTURES: Array[String] = ["interact", "pick_up"]
## Base slots whose skin is removed where clothes cover it (the head keeps its own, tucked in at the collar: faces show through visors).
const SKIN_CULLED_SLOTS: Array[String] = ["Torso", "Hands", "Legs", "Feet"]
## Gaits, slowest first. Each has a meta.json "groundSpeed" (model m/s): the speed at which its planted foot stays
## still on the ground. The gait closest to the body's real speed plays, sped up or slowed down to match it exactly
## (stride matching), so the feet do not slide.
const GAITS: Array[String] = ["walk", "run", "sprint"]
const GAIT_RATE_LIMITS := Vector2(0.6, 1.8) # beyond this the clip looks wrong; the next gait takes over first
const GAIT_HYSTERESIS := 0.12 # a gait is kept until the speed passes the boundary by this fraction
const STANDING_SPEED := 0.25 # world units/s below which the body stands
## Without a measured "groundSpeed": the UAL clips' ground speed per meter of body height (measured on the 1.78 m and
## 1.66 m bases, which agree within 1%).
const GAIT_SPEED_PER_METER := {"walk": 0.534, "run": 3.25, "sprint": 5.06}

## One weapon model of the kit, with its two sockets and its pose inside each.
class WeaponPiece:
	var model: WeaponModel
	var hand: BoneAttachment3D # drawn: in this hand
	var stow: BoneAttachment3D # relaxed: resting on this bone
	var grip: Transform3D # pose inside the hand socket
	var holster: Transform3D # pose inside the stow socket

var creature: StudioCreature
var weapon_id: String = ""
var weapon_skins: Dictionary = {}
var kit: Dictionary = {}
var pieces: Array[WeaponPiece] = []
const BLOCK_COLOR := "block_color" # mesh metadata: the flat colour PlanarMatte paints it with
const TRIM_COLOR := "trim_color" # mesh metadata: the colour of its collar, laces and cuffs
const SASH_COLOR := "sash_color" # mesh metadata: the colour of its waist sash
const SURFACE := "surface" # mesh metadata: its material, one of PlanarMatte.SURFACES
const LEATHER_COLOR := "leather_color" # mesh metadata: the colour of its leather parts (rough in the ORM map, not cloth)
const METAL_COLOR := "metal_color" # mesh metadata: the colour of its buckles and plates
const SLOT_SURFACES := {"Feet": "leather", "Hands": "leather", "Accessory": "leather", "Hair": "hair"} # the other clothes are cloth
const PIECES_WITHOUT_LEATHER: Array[String] = ["campones_torso", "campones_legs"] # cloth as smooth as leather in their ORM map
const PLANAR_VARIANT := "planar"
## The outfits of the planar body (planar_variant.sh, planar_loose_parts.sh): it wears one of them whatever the hero has on (key O in Mundo 0,
## the wardrobe, the character creator). Colour blocks are never near black, so their lit planes show; the sun lifts them on screen under the
## "Planar" light (the peasant tunic shows as #2B4B6E, its trims as natural linen, the sash as a sober crimson).
## "leather" paints the parts the texture marks as leather (belts, straps, bracers, boots), "metal" the buckles,
## "gloves" the hands, "trim" the laces and cuffs of a torso with a sash. "rigid" hangs unskinned armour on bones:
## {"model": RIGID_FOLDER file, "bone" it follows, "joint" it sits on (a plate that followed the arm would turn to the
## back when it rises), "size", "tilt": degrees turned around the body's front axis in the rest T-pose}.
## "hair" replaces the neutral cut. The outfits from "wayfarer" on mix loose parts of the peasant and the ranger.
const PLANAR_OUTFITS := {
	"peasant": {
		"name": "Camponês",
		"clothes": {"Torso": "campones_torso", "Legs": "campones_legs", "Feet": "campones_feet"},
		"colors": {"Torso": Color("19324F"), "Legs": Color("2B323D"), "Feet": Color("1E2228")},
		"sash": Color("6B2824"),
	},
	"ranger": {
		"name": "Patrulheiro",
		"clothes": {"Torso": "ranger_vest", "Accessory": "ranger_harness", "Hands": "ranger_bracers", "Legs": "patrulheiro_legs", "Feet": "ranger_boots"},
		"colors": {"Torso": Color("2B372C"), "Accessory": Color("3A2A1F"), "Hands": Color("3A2A1F"), "Legs": Color("26282B"), "Feet": Color("3A2A1F")},
		"leather": Color("3A2A1F"),
		"metal": Color(0.34, 0.35, 0.37),
		"gloves": Color("2B1E16"),
	},
	"wayfarer": {
		"name": "Viajante",
		"clothes": {"Torso": "campones_torso", "Hands": "ranger_bracers", "Legs": "patrulheiro_legs", "Feet": "ranger_boots"},
		"colors": {"Torso": Color("2C2F34"), "Hands": Color("241F1C"), "Legs": Color("252E39"), "Feet": Color("241F1C")},
		"sash": Color("3A2A1F"),
		"trim": Color("5C6166"),
		"leather": Color("241F1C"),
		"metal": Color("5A6067"),
		"gloves": Color("241F1C"),
	},
	"scout": {
		"name": "Batedor",
		"hair": "cabelo_raspado", # the neutral cut is taller than the hood
		"clothes": {"Head": "ranger_hood", "Torso": "ranger_vest", "Hands": "ranger_bracers", "Legs": "campones_legs", "Feet": "ranger_boots"},
		"colors": {"Head": Color("2F3020"), "Torso": Color("3A3B25"), "Hands": Color("3F2C1E"), "Legs": Color("2B2D30"), "Feet": Color("3F2C1E")},
		"leather": Color("3F2C1E"),
		"metal": Color("4B5056"),
	},
	"sentinel": {
		"name": "Sentinela",
		"clothes": {"Torso": "ranger_vest", "Accessory": "ranger_belts", "Hands": "ranger_bracers", "Legs": "patrulheiro_legs", "Feet": "ranger_boots"},
		"colors": {"Torso": Color("26333F"), "Accessory": Color("241F1C"), "Hands": Color("241F1C"), "Legs": Color("26282B"), "Feet": Color("241F1C")},
		"leather": Color("241F1C"),
		"metal": Color("5A6067"),
		"gloves": Color("241F1C"),
		"rigid": [
			{"model": "steel_pauldron_l", "bone": "clavicle_l", "joint": "upperarm_l", "size": 0.8, "tilt": -15.0},
			{"model": "steel_pauldron_r", "bone": "clavicle_r", "joint": "upperarm_r", "size": 0.8, "tilt": 15.0},
		],
	},
}
const RIGID_FOLDER := "res://assets/characters/rigid_pieces"
const PLANAR_HAIR_COLOR := Color("33251D")
const PLANAR_LIGHT_TRIM := Color("9B927C")
const PLANAR_DARK_TRIM := Color("2A2622")
const PLANAR_PALE_CLOTH := 0.45 # a torso brighter than this takes the dark trim
const PLANAR_BROWS := Color("5A3B2A") # shows as dark brown (#3A2C24) under the brow ridge, near the hair's tone
const BROWS_MESH := "Eyebrows"
const HANDS_MESH := "Slot_Hands"
const HEAD_MESH := "Slot_Head"
const SCALP_MESH := "Slot_Hair" # the base's own short hair, under the worn cut
const TUCKED_MESHES: Array[String] = ["Slot_Head", "Slot_Torso", "Slot_Hands"] # they come out of the shirt's collar and cuffs
const TUCKING_SLOTS := ["Torso", "Hands"] # the shirt and the bracers they go under
const PLANAR_HAIR := "cabelo_repartido" # neutral short cut, a base for the character creator
var planar_outfit: String = "peasant" # PLANAR_OUTFITS id
var _own_hair: String = "" # the planar body's chosen cut, which some outfits replace while worn
var outfit_colors: Dictionary = {} # slot -> colour replacing the outfit's own (the temple's rivals)
const SKIN_GLOW := Color(0.2, 0.09, 0.065)
var sockets: Dictionary = {} # bone name -> BoneAttachment3D
var rigid_pieces: Array[Node3D] = [] # the outfit's unskinned armour, each on its bone's socket
var in_combat := false
var combo_step := 0
var _weapon_visible := true
var _since_last_strike := INF
var _last_strike_seconds := 0.0
var _light_hits := 0 # light flinches so far, to alternate chest and head
var gait: String = "" # the locomotion action now chosen ("" = standing)
var gait_rate: float = 1.0 # playback multiplier that matches the gait to the real speed
var gender: String = "m" # which base the wearables must be fitted to
var variant: String = "" # which body of that gender (variant_for)
var worn: Dictionary = {} # slot -> {"piece": BodyWardrobe entry, "meshes": Array[MeshInstance3D]}
var hair_color: Color = Color(0.55, 0.34, 0.22) # applied to any Hair wearable (hair_tint.gdshader)
var _uncovered_skin: Dictionary = {} # body Slot or hair mesh -> its mesh before CoveredSkin changed it

const HAIR_TINT_SHADER := preload("res://shaders/hair_tint.gdshader")

## The variant every hero of that gender plays: the Quaternius body in the planar style. There is no female one yet, so
## she keeps the main base.
static func variant_for(body_gender: String) -> String:
	return PLANAR_VARIANT if model_slug(body_gender, PLANAR_VARIANT) != model_slug(body_gender) else ""

## PLANAR_OUTFITS id -> name, for menus.
static func outfit_names() -> Dictionary:
	var names := {}
	for id: String in PLANAR_OUTFITS:
		names[id] = PLANAR_OUTFITS[id]["name"]
	return names

## The model of the playable body of that gender and variant; the main base when that variant was not made.
static func model_slug(body_gender: String, body_variant: String = "") -> String:
	var main_slug := "heroi_feminino" if body_gender == "f" else "heroi_masculino"
	var variant_slug := main_slug + "_" + body_variant
	return variant_slug if body_variant != "" and StudioCreature.model_exists(variant_slug) else main_slug

func setup(slug: String) -> bool:
	gender = "f" if slug.begins_with("heroi_feminino") else "m"
	variant = slug.trim_prefix(model_slug(gender)).trim_prefix("_")
	creature = StudioCreature.new()
	add_child(creature)
	if not creature.setup(slug):
		creature.queue_free()
		creature = null
		return false
	_warm_skin_shadows()
	if variant == PLANAR_VARIANT:
		_tint_brows()
	set_weapon(WeaponKits.DEFAULT_WEAPON)
	return true

## Light travels through skin: the side away from the sun keeps a warm tone instead of turning grey or purple.
## A body whose meta.json "style" is "toon" (anime) is cel-shaded instead; "retro" (PS1-era) keeps its texels sharp.
func _warm_skin_shadows() -> void:
	var style := str(creature.meta.get("style", "realistic"))
	for mesh: MeshInstance3D in creature.rig.skeleton.find_children("*", "MeshInstance3D", false, false):
		for surface in mesh.mesh.get_surface_count():
			var material := mesh.mesh.surface_get_material(surface) as BaseMaterial3D
			if material == null:
				continue
			match style:
				"toon":
					material.diffuse_mode = BaseMaterial3D.DIFFUSE_TOON
					material.specular_mode = BaseMaterial3D.SPECULAR_TOON
					material.backlight_enabled = false
				"retro":
					material.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST_WITH_MIPMAPS
					material.roughness = 1.0
				_:
					material.backlight_enabled = true
					material.backlight = SKIN_GLOW

## The author's brows are near white, meant to be tinted with the hair. In shade they would read as black at its colour.
func _tint_brows() -> void:
	for brows: MeshInstance3D in find_children(BROWS_MESH, "MeshInstance3D", true, false):
		brows.set_meta(BLOCK_COLOR, PLANAR_BROWS)
		brows.set_meta(SURFACE, "brows")

## slot -> block colour of everything the planar body wears.
func _planar_colors() -> Dictionary:
	return {"Hair": PLANAR_HAIR_COLOR}.merged(PLANAR_OUTFITS[planar_outfit]["colors"], true).merged(outfit_colors, true)

func _paint_blocks(mesh: MeshInstance3D, slot: String, slug: String) -> void:
	var look: Dictionary = PLANAR_OUTFITS[planar_outfit]
	var cloth: Color = _planar_colors()[slot]
	mesh.set_meta(BLOCK_COLOR, cloth)
	mesh.set_meta(SURFACE, SLOT_SURFACES.get(slot, "cloth"))
	if slot == "Torso" and look.has("sash"):
		mesh.set_meta(TRIM_COLOR, look.get("trim", PLANAR_DARK_TRIM if cloth.get_luminance() > PLANAR_PALE_CLOTH else PLANAR_LIGHT_TRIM))
		mesh.set_meta(SASH_COLOR, look["sash"])
	if look.has("leather") and slot != "Hair" and not slug in PIECES_WITHOUT_LEATHER:
		mesh.set_meta(LEATHER_COLOR, look["leather"])
	if look.has("metal") and slot != "Hair":
		mesh.set_meta(METAL_COLOR, look["metal"])

## Dresses the planar body in another of PLANAR_OUTFITS (the hair stays).
func set_planar_outfit(id: String) -> void:
	if not PLANAR_OUTFITS.has(id):
		return
	planar_outfit = id
	if variant == PLANAR_VARIANT:
		dress({"Hair": _own_hair} if _own_hair != "" else {})

## Level of the Nen aura with the weapon put away. Its additive wisps drift in front of the body and read as light
## blue scratches over the planar body's flat colours, so that one is clean until it fights.
func resting_aura_level() -> float:
	return 0.0 if variant == PLANAR_VARIANT else NenAuraVfx.RELAXED_LEVEL

## Puts on exactly this outfit (slot -> slug); slots left out are bare. Unknown pieces are skipped.
func dress(chosen: Dictionary) -> void:
	var outfit := chosen
	if variant == PLANAR_VARIANT:
		_own_hair = chosen.get("Hair", "")
		outfit = PLANAR_OUTFITS[planar_outfit]["clothes"].duplicate()
		if chosen.has("Hair"):
			var cut := _own_hair if not BodyWardrobe.find(gender, "Hair", _own_hair, variant).is_empty() else PLANAR_HAIR
			outfit["Hair"] = PLANAR_OUTFITS[planar_outfit].get("hair", cut)
	var changed := false
	for slot: String in worn.keys():
		if not outfit.has(slot):
			changed = _put_on(slot, "") or changed
	for slot: String in outfit:
		changed = _put_on(slot, str(outfit[slot])) or changed
	if changed: # once for the whole outfit: finding the covered skin takes most of the time
		_update_hidden_slots()
		outfit_changed.emit()
	if variant == PLANAR_VARIANT:
		_glove_hands()
		_hang_rigid_pieces(PLANAR_OUTFITS[planar_outfit].get("rigid", []))

## The outfit's armour plates: each follows one bone as it is, without skinning.
func _hang_rigid_pieces(specs: Array) -> void:
	for piece in rigid_pieces:
		piece.queue_free()
	rigid_pieces.clear()
	var skeleton := creature.rig.skeleton
	for spec: Dictionary in specs:
		var bone: String = spec["bone"]
		var piece := (load(RIGID_FOLDER.path_join(spec["model"] + ".glb")) as PackedScene).instantiate() as Node3D
		var tilt := Basis(Vector3.BACK, deg_to_rad(float(spec.get("tilt", 0.0))))
		var at_joint := Transform3D(tilt.scaled(Vector3.ONE * float(spec.get("size", 1.0))), skeleton.get_bone_global_rest(skeleton.find_bone(spec["joint"])).origin)
		piece.transform = skeleton.get_bone_global_rest(skeleton.find_bone(bone)).affine_inverse() * at_joint
		for mesh: MeshInstance3D in piece.find_children("*", "MeshInstance3D", true, false):
			mesh.set_layer_mask_value(LightingStyles.CHARACTER_LAYER, true)
		_socket(skeleton, bone).add_child(piece)
		rigid_pieces.append(piece)

## An outfit with "gloves" paints the body's own hands as leather: their fingers are modelled, unlike the flat block
## the ranger's piece brings (planar_loose_parts.sh cuts it off). The cuff is hidden under the bracer.
func _glove_hands() -> void:
	var look: Dictionary = PLANAR_OUTFITS[planar_outfit]
	for hands: MeshInstance3D in find_children(HANDS_MESH, "MeshInstance3D", true, false):
		if look.has("gloves"):
			hands.set_meta(BLOCK_COLOR, look["gloves"])
			hands.set_meta(SURFACE, "leather")
		else:
			hands.remove_meta(BLOCK_COLOR)
			hands.remove_meta(SURFACE)
		get_tree().call_group(PlanarMatte.GROUP, "repaint", hands)

## Binds a wearable on the body's skeleton in that slot ("" takes the slot off). The base stays visible under the
## piece (fit_wearable.py conforms it out of the skin) except the base slots it hides (hair hides the bald cap); a
## helmet also hides the worn hair, which comes back when the helmet is taken off.
func wear(slot: String, slug: String) -> void:
	if _put_on(slot, slug):
		_update_hidden_slots()
		outfit_changed.emit()

func _put_on(slot: String, slug: String) -> bool:
	if wearing(slot) == slug or creature == null or creature.rig == null:
		return false
	if worn.has(slot):
		for mesh: MeshInstance3D in worn[slot]["meshes"]:
			_uncovered_skin.erase(mesh)
			mesh.queue_free()
		worn.erase(slot)
	var piece := BodyWardrobe.find(gender, slot, slug, variant) if slug != "" else {}
	if not piece.is_empty():
		var meshes := creature.rig.attach_piece(piece["file"])
		for mesh in meshes:
			mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
			if variant == PLANAR_VARIANT and _planar_colors().has(slot):
				_paint_blocks(mesh, slot, slug)
		worn[slot] = {"piece": piece, "meshes": meshes}
		if piece["isHair"]:
			_tint_hair()
	return true

## The slug worn in that slot, or "".
func wearing(slot: String) -> String:
	return str(worn[slot]["piece"]["slug"]) if worn.has(slot) else ""

## slot -> slug of everything worn.
func outfit() -> Dictionary:
	var result := {}
	for slot: String in worn:
		result[slot] = wearing(slot)
	return result

## Recolors the worn hair and beard (and any put on later) keeping the shading of its locks.
func set_hair_color(color: Color) -> void:
	hair_color = color
	_tint_hair()

func _tint_hair() -> void:
	if variant == PLANAR_VARIANT:
		return # painted as a colour block (_planar_colors)
	var meshes: Array = []
	for slot: String in worn:
		if worn[slot]["piece"]["isHair"]:
			meshes.append_array(worn[slot]["meshes"])
	for mesh: MeshInstance3D in meshes:
		for surface in mesh.mesh.get_surface_count():
			var source := mesh.mesh.surface_get_material(surface)
			var texture: Texture2D = source.albedo_texture if source is BaseMaterial3D else null
			if texture == null:
				continue
			var material := ShaderMaterial.new()
			material.shader = HAIR_TINT_SHADER
			material.set_shader_parameter("albedo_texture", texture)
			material.set_shader_parameter("hair_color", hair_color)
			material.set_shader_parameter("average_luminance", _average_luminance(texture))
			mesh.set_surface_override_material(surface, material)

## Mean luminance of the opaque, non-background pixels, sampled on a small copy of the texture.
static func _average_luminance(texture: Texture2D) -> float:
	var image := texture.get_image()
	if image == null:
		return 0.3
	if image.is_compressed():
		image.decompress()
	image.resize(64, 64, Image.INTERPOLATE_BILINEAR)
	var total := 0.0
	var count := 0
	for y in image.get_height():
		for x in image.get_width():
			var pixel := image.get_pixel(x, y)
			if pixel.a > 0.5 and pixel.get_luminance() > 0.02:
				total += pixel.get_luminance()
				count += 1
	return total / count if count > 0 else 0.3

func _update_hidden_slots() -> void:
	var hidden := {}
	var hidden_worn := {}
	for slot: String in worn:
		for base_slot in worn[slot]["piece"].get("hidesBaseSlots", []):
			hidden[str(base_slot)] = true
		for worn_slot in worn[slot]["piece"].get("hidesWornSlots", []):
			hidden_worn[str(worn_slot)] = true
	for slot: String in worn:
		for mesh: MeshInstance3D in worn[slot]["meshes"]:
			mesh.visible = not hidden_worn.has(slot)
	var skin_meshes: Array[MeshInstance3D] = []
	for node in creature.rig.skeleton.get_children():
		var node_name := str(node.name)
		if node is MeshInstance3D and node_name.begins_with("Slot_"):
			(node as MeshInstance3D).visible = not hidden.has(node_name.trim_prefix("Slot_"))
			if node_name.trim_prefix("Slot_") in SKIN_CULLED_SLOTS:
				skin_meshes.append(node)
	_hide_covered_skin(skin_meshes, hidden_worn)

## Removes the skin under the worn clothes so it never pokes through them in motion (CoveredSkin). Hair is never a
## cover: the scalp shows between its strands.
func _hide_covered_skin(skin_meshes: Array[MeshInstance3D], hidden_worn: Dictionary) -> void:
	var covers: Array[MeshInstance3D] = []
	for slot: String in worn:
		if worn[slot]["piece"]["isHair"] or hidden_worn.has(slot):
			continue
		for mesh: MeshInstance3D in worn[slot]["meshes"]:
			covers.append(mesh)
	_hide_under_hood(hidden_worn) # the head as made, less what a hood covers
	var showing: Array[MeshInstance3D] = []
	for mesh: MeshInstance3D in creature.rig.skeleton.find_children("Slot_*", "MeshInstance3D", false, false):
		if str(mesh.name) in TUCKED_MESHES:
			showing.append(mesh)
	CoveredSkin.apply(creature.rig.skeleton, skin_meshes, covers, _uncovered_skin, showing)
	var tucking: Array[MeshInstance3D] = []
	for slot: String in TUCKING_SLOTS:
		if worn.has(slot) and not hidden_worn.has(slot):
			tucking.append_array(worn[slot]["meshes"])
	CoveredSkin.tuck(creature.rig.skeleton, showing, tucking, _uncovered_skin)

## A hood (a piece in the Head slot, worn over the buzz cut) is made over a bald head, and in motion the scalp and the
## hair would come through it. What it covers goes, as under a helmet: only the face and the hair in its opening stay.
## Each change of outfit starts again from the head and hair as they were made.
func _hide_under_hood(hidden_worn: Dictionary) -> void:
	var hood: Array[MeshInstance3D] = []
	if worn.has("Head") and not hidden_worn.has("Head") and not worn["Head"]["piece"]["isHair"]:
		hood.assign(worn["Head"]["meshes"])
	var head: Array[MeshInstance3D] = []
	for mesh_name in [HEAD_MESH, SCALP_MESH]:
		head.assign(head + creature.rig.skeleton.find_children(mesh_name, "MeshInstance3D", false, false))
	if worn.has("Hair") and not hidden_worn.has("Hair"):
		head.assign(head + (worn["Hair"]["meshes"] as Array))
	CoveredSkin.apply(creature.rig.skeleton, head, hood, _uncovered_skin)

## Takes another weapon (an AuraHex.WEAPONS id; skins: weapon kind -> WeaponSkins slug): its models replace the old ones, in the hand when the body is in the
## combat stance, at rest otherwise; the guard pose and the combo follow the new kit.
func set_weapon(new_weapon_id: String, skins: Dictionary = {}) -> void:
	if creature == null or (new_weapon_id == weapon_id and skins == weapon_skins):
		return
	weapon_id = new_weapon_id
	weapon_skins = skins.duplicate()
	kit = WeaponKits.kit(weapon_id)
	combo_step = 0
	for piece in pieces:
		piece.model.queue_free()
	pieces.clear()
	var skeleton := creature.rig.skeleton
	for spec: Dictionary in kit["pieces"]:
		var piece := WeaponPiece.new()
		piece.model = WeaponModel.create(str(spec["kind"]), str(weapon_skins.get(spec["kind"], "")))
		piece.hand = _socket(skeleton, "hand_" + str(spec["hand"]))
		piece.stow = _socket(skeleton, str(spec["stow_bone"]))
		piece.grip = WeaponModel.grip_for(creature.rig, str(spec["hand"]))
		piece.holster = _holster_in_bone(skeleton, skeleton.find_bone(str(spec["stow_bone"])), spec["stow_offset"], spec["stow_direction"], spec.get("stow_facing", Vector3.FORWARD))
		piece.model.visible = _weapon_visible
		piece.stow.add_child(piece.model)
		for node in piece.model.find_children("*", "GeometryInstance3D", true, false):
			node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		pieces.append(piece)
	creature.rest_action = guard_idle() if in_combat else RELAXED_IDLE
	if in_combat and not is_switching_stance() and not is_striking():
		creature.play(creature.rest_action)
	_place_weapons(1.0 if in_combat else 0.0)

## The guard pose of the current weapon in the combat stance.
func guard_idle() -> String:
	return str(kit.get("idle", "combat_idle"))

func combo() -> Array:
	return kit.get("combo", [])

## Draws the weapon (combat) or puts it away (relaxed). The body plays the matching action; attacks wait for it.
func set_combat_stance(on: bool) -> void:
	if creature == null or on == in_combat:
		return
	in_combat = on
	combo_step = 0
	creature.rest_action = guard_idle() if on else RELAXED_IDLE
	creature.play(DRAW if on else SHEATHE)
	stance_changed.emit(on)

func toggle_stance() -> void:
	set_combat_stance(not in_combat)

func is_switching_stance() -> bool:
	return creature != null and creature.action_playing in [DRAW, SHEATHE]

func can_strike() -> bool:
	return in_combat and not is_switching_stance()

func is_striking() -> bool:
	return creature != null and creature.action_playing in combo()

## A dodge or dash cuts the strike short: the body goes straight back to its locomotion (no damage is dealt).
func interrupt_strike() -> void:
	if is_striking():
		creature.play(guard_idle() if in_combat else RELAXED_IDLE)

## The dash's body motion (the hero moves the body): the low lunge in the combat stance, a roll when relaxed. It cuts
## any strike or gesture short.
func dash() -> void:
	if creature == null or is_switching_stance():
		return
	var action := DASH_ACTION if in_combat else RELAXED_DASH_ACTION
	if creature.has_action(action):
		creature.play(action)

## Flinches at a blow (monsters only show their attacks for now): a heavy one knocks the body back, lighter ones
## alternate chest and head. A strike, a dash or a stance switch keeps going (the body does not flinch out of them).
func react_to_hit(heavy: bool) -> String:
	if creature == null or is_striking() or is_switching_stance() or creature.action_playing in [DASH_ACTION, RELAXED_DASH_ACTION]:
		return ""
	var action := HEAVY_HIT_ACTION if heavy else LIGHT_HIT_ACTIONS[_light_hits % LIGHT_HIT_ACTIONS.size()]
	if not heavy:
		_light_hits += 1
	if not creature.has_action(action):
		return ""
	creature.play(action)
	return action

## Plays a one-shot gesture (GESTURES: reaching for an object, handling something). Only in the relaxed stance: the
## hands are free there, while a drawn weapon would cut through the reach.
func gesture(action: String) -> bool:
	if creature == null or in_combat or not GESTURES.has(action) or not creature.has_action(action) or is_switching_stance():
		return false
	creature.play(action)
	return true

func weapon_in_hand() -> bool:
	return not pieces.is_empty() and pieces.all(func(piece: WeaponPiece) -> bool: return piece.model.get_parent() == piece.hand)

## Starts the next strike of the combo. Returns {action, impact, next_strike} in seconds (impact: when the blade
## lands; next_strike: when the following strike may start), or {} when the body cannot strike now.
func strike() -> Dictionary:
	if not can_strike():
		return {}
	if _since_last_strike > _last_strike_seconds + COMBO_RESET_SECONDS:
		combo_step = 0
	var strikes := combo()
	combo_step %= strikes.size()
	var action := str(strikes[combo_step])
	if not creature.has_action(action):
		action = str(strikes[0])
	combo_step = (combo_step + 1) % strikes.size()
	creature.play(action)
	var config := creature.action_config(action)
	var start := float(config.get("from", 0.0))
	var speed := maxf(0.01, float(config.get("speed", 1.0)))
	_last_strike_seconds = creature.action_seconds(action)
	_since_last_strike = 0.0
	return {
		"action": action,
		"impact": (float(config.get("impactAt", start)) - start) / speed,
		"next_strike": _last_strike_seconds * NEXT_STRIKE_FRACTION,
	}

## Called every physics frame with the body's real velocity (world units/s): picks the gait for that speed and
## matches its playback to it, or the stance's idle when standing.
func advance(delta: float, velocity: Vector3) -> void:
	if creature == null:
		return
	_since_last_strike += delta
	var speed := Vector2(velocity.x, velocity.z).length()
	gait = _pick_gait(speed)
	var locomotion := gait if gait != "" else (guard_idle() if in_combat else RELAXED_IDLE)
	if gait != "" and creature.action_playing in GESTURES:
		creature.play(locomotion) # walking off ends a gesture, or the feet would slide under it
	creature.keep_playing(locomotion)
	if gait != "" and creature.action_playing == gait:
		gait_rate = clampf(speed / ground_speed(gait), GAIT_RATE_LIMITS.x, GAIT_RATE_LIMITS.y)
		creature.set_rate_scale(gait_rate)

## World units per second at which the gait's feet stay planted (its measured ground speed at this body's scale).
func ground_speed(action: String) -> float:
	var config := creature.action_config(action)
	var meters_per_second := float(config.get("groundSpeed", float(GAIT_SPEED_PER_METER.get(action, 1.0)) * float(creature.meta.get("height", 1.75))))
	return meters_per_second * scale.y

## The gait whose ground speed is closest to the speed (boundaries at the geometric mean of two neighbors, so each
## gait is stretched by the same factor at its edge), keeping the current one inside a small hysteresis band.
func _pick_gait(speed: float) -> String:
	if speed < STANDING_SPEED:
		return ""
	var available := GAITS.filter(func(action: String) -> bool: return creature.has_action(action))
	if available.is_empty():
		return "walk"
	var choice: String = available[0]
	for i in range(1, available.size()):
		var boundary := sqrt(ground_speed(available[i - 1]) * ground_speed(available[i]))
		if gait == available[i]:
			boundary *= 1.0 - GAIT_HYSTERESIS
		elif gait == available[i - 1]:
			boundary *= 1.0 + GAIT_HYSTERESIS
		if speed >= boundary:
			choice = available[i]
	return choice

## Weapons are placed every drawn frame (the animation advances per frame, not per physics tick), so the glide
## between rest spot and hand stays smooth at any frame rate.
func _process(_delta: float) -> void:
	if creature != null and not pieces.is_empty():
		_update_weapon_sockets()

func set_weapon_visible(on: bool) -> void:
	_weapon_visible = on
	for piece in pieces:
		piece.model.visible = on

## Outside draw / sheathe each weapon sits in the socket of the stance; during them it glides from one to the other.
func _update_weapon_sockets() -> void:
	var playing := creature.action_playing
	if playing != DRAW and playing != SHEATHE:
		_place_weapons(1.0 if in_combat else 0.0)
		return
	var glide: Array = creature.action_config(playing).get("weaponGlide", [0.0, 0.0])
	var start := float(glide[0])
	var end := float(glide[1])
	var progress := 1.0 if end <= start else clampf(inverse_lerp(start, end, creature.clip_position()), 0.0, 1.0)
	progress = smoothstep(0.0, 1.0, progress)
	_place_weapons(progress if playing == DRAW else 1.0 - progress)

## in_hand: 0 = at rest, 1 = in the hand, in between = on its way (blended between both socket poses).
func _place_weapons(in_hand: float) -> void:
	for piece in pieces:
		var socket := piece.hand if in_hand >= 1.0 else piece.stow
		if piece.model.get_parent() != socket:
			piece.model.reparent(socket, false)
		if in_hand >= 1.0:
			piece.model.transform = piece.grip
		elif in_hand <= 0.0:
			piece.model.transform = piece.holster
		else:
			var at_rest := piece.stow.global_transform * piece.holster
			var in_palm := piece.hand.global_transform * piece.grip
			piece.model.global_transform = at_rest.interpolate_with(in_palm, in_hand)

func _socket(skeleton: Skeleton3D, bone: String) -> BoneAttachment3D:
	if not sockets.has(bone):
		var socket := BoneAttachment3D.new()
		socket.name = "Socket_" + bone
		socket.bone_name = bone
		skeleton.add_child(socket)
		sockets[bone] = socket
	return sockets[bone]

## A rest pose given in character space at rest (offset of the grip from the bone, direction the weapon points, its
## flat side facing out of the back, -Z, or the given way), expressed in the bone's own space.
static func _holster_in_bone(skeleton: Skeleton3D, bone: int, offset: Vector3, direction: Vector3, facing: Vector3 = Vector3.FORWARD) -> Transform3D:
	var bone_rest := skeleton.get_bone_global_rest(bone)
	var along := direction.normalized()
	var flat := (facing - along * along.dot(facing)).normalized() # square to the weapon
	var across := along.cross(flat).normalized()
	return bone_rest.affine_inverse() * Transform3D(Basis(across, along, flat), bone_rest.origin + offset)
