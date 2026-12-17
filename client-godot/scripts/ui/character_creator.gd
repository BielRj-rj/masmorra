extends Control

## Tela de Criação & Customização de Personagem 3D: o mesmo PlayerBody do jogo, com cabelo e traje. O herói é o corpo
## planar (PlayerBody.PLANAR_OUTFITS); a heroína ainda usa a base antiga, com as peças do Model Studio (BodyWardrobe).
## O caminho antigo Quaternius CC0 continua no código para saves antigos, mas não é mais oferecido.

const AuraHex := preload("res://scripts/data/aura_hexagon.gd")
const HexagonPickerScript := preload("res://scripts/ui/hexagon_picker.gd")
const FORGED_HERO_FOLDER := "res://assets/forge/valdoria_warrior"
const FORGED_HERO_RECIPE := "valdoria_warrior"
const QUATERNIUS_FEMALE_BASE := "res://assets/hero3d/valdoria_warrior/base_female.glb"

var stage_vp: SubViewport
var stage_pivot: Node3D
var stage_camera: Camera3D
var preview_node: Node3D = null
var preview_creature: StudioCreature = null
var preview_live_hero: LiveHeroModel = null
var preview_body: PlayerBody = null # the same body the game plays, dressed
var hair_color_box: VBoxContainer # hidden for the planar body: its neutral hair has one colour for now
var hair_box: VBoxContainer # hair choices: the Model Studio Hair wearables fitted to the chosen body
var outfit_box: VBoxContainer # starting outfit choices: the wearable sets fitted to the chosen body
var wearable_gender: String = ""
var wearable_buttons: Dictionary = {"hair": {}, "outfit": {}} # choice id -> Button
var loaded_key: String = ""

var preview_aura: NenAuraVfx = null # the aura on the preview body (shape from the type, color from the player)
var aura_color_picker: ColorPickerButton
var nen_enabled: bool = true
var show_wardrobe: bool = false
var auto_spin: bool = false
var iso_qa_view: bool = false
var target_yaw: float = 0.0
var current_action: String = "idle"

var hex_picker: Control
var aura_info_label: Label
var model_meta_label: Label
var wardrobe_toggle_btn: Button
var name_input: LineEdit
var option_buttons: Dictionary = {}

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	_build_ui()
	_refresh_preview()

func _make_card_style() -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.09, 0.11, 0.18, 0.94)
	sb.border_color = Color(0.45, 0.56, 0.85, 0.30)
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(12)
	sb.set_content_margin_all(16)
	return sb

func _build_ui() -> void:
	var bg := ColorRect.new()
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.color = Color(0.06, 0.08, 0.13)
	add_child(bg)

	var margin := MarginContainer.new()
	margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 24)
	margin.add_theme_constant_override("margin_right", 24)
	margin.add_theme_constant_override("margin_top", 18)
	margin.add_theme_constant_override("margin_bottom", 18)
	add_child(margin)

	var root_v := VBoxContainer.new()
	root_v.add_theme_constant_override("separation", 14)
	margin.add_child(root_v)

	# Cabeçalho
	var header := HBoxContainer.new()
	root_v.add_child(header)
	var title := Label.new()
	title.text = "CRIAÇÃO DE PERSONAGEM"
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_theme_font_size_override("font_size", 20)
	title.add_theme_color_override("font_color", Color(1.0, 0.90, 0.58))
	header.add_child(title)

	var rand_btn := Button.new()
	rand_btn.text = "🎲 Aleatório"
	rand_btn.pressed.connect(_randomize)
	header.add_child(rand_btn)

	# Corpo em 3 colunas: [Prévia 3D] [Escolha de Base & Opções] [Hexágono Nen]
	var cols := HBoxContainer.new()
	cols.size_flags_vertical = Control.SIZE_EXPAND_FILL
	cols.add_theme_constant_override("separation", 16)
	root_v.add_child(cols)

	# ---- Coluna 1: Prévia 3D ao vivo ----
	var prev_card := PanelContainer.new()
	prev_card.custom_minimum_size = Vector2(400, 0)
	prev_card.add_theme_stylebox_override("panel", _make_card_style())
	cols.add_child(prev_card)

	var prev_v := VBoxContainer.new()
	prev_v.add_theme_constant_override("separation", 8)
	prev_card.add_child(prev_v)

	var stage := SubViewportContainer.new()
	stage.size_flags_vertical = Control.SIZE_EXPAND_FILL
	stage.stretch = true
	prev_v.add_child(stage)

	stage_vp = SubViewport.new()
	stage_vp.own_world_3d = true
	stage_vp.msaa_3d = Viewport.MSAA_4X
	stage_vp.size = Vector2i(390, 460)
	stage_vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	stage.add_child(stage_vp)
	_build_3d_stage()

	model_meta_label = Label.new()
	model_meta_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	model_meta_label.autowrap_mode = TextServer.AUTOWRAP_WORD
	model_meta_label.add_theme_font_size_override("font_size", 11)
	model_meta_label.add_theme_color_override("font_color", Color(0.75, 0.84, 0.96))
	prev_v.add_child(model_meta_label)

	# Ângulos
	var view_row := HBoxContainer.new()
	view_row.alignment = BoxContainer.ALIGNMENT_CENTER
	view_row.add_theme_constant_override("separation", 6)
	prev_v.add_child(view_row)
	for pair in [[0.0, "Frente"], [PI * 0.22, "3/4"], [PI * 0.5, "Lado"], [PI, "Costas"]]:
		var b := Button.new()
		b.text = pair[1]
		var ang: float = pair[0]
		b.pressed.connect(func():
			auto_spin = false
			iso_qa_view = false
			target_yaw = ang
			_update_camera_transform()
		)
		view_row.add_child(b)

	var spin_btn := Button.new()
	spin_btn.text = "↻ Girar"
	spin_btn.pressed.connect(func(): auto_spin = not auto_spin)
	view_row.add_child(spin_btn)

	# Ações
	var pose_row := HBoxContainer.new()
	pose_row.alignment = BoxContainer.ALIGNMENT_CENTER
	pose_row.add_theme_constant_override("separation", 6)
	prev_v.add_child(pose_row)
	for pair in [["idle", "Parado"], ["walk", "Andar"], ["run", "Correr"], ["attack", "Atacar"]]:
		var b := Button.new()
		b.text = pair[1]
		var act: String = pair[0]
		b.pressed.connect(func():
			current_action = act
			if preview_creature:
				preview_creature.play(act)
			elif preview_live_hero and act == "attack":
				preview_live_hero.attack()
		)
		pose_row.add_child(b)

	# QA + Nen + Armadura Quaternius
	var qa_row := HBoxContainer.new()
	qa_row.alignment = BoxContainer.ALIGNMENT_CENTER
	qa_row.add_theme_constant_override("separation", 6)
	prev_v.add_child(qa_row)

	var iso_btn := Button.new()
	iso_btn.text = "📐 Iso 50° QA"
	iso_btn.pressed.connect(func():
		iso_qa_view = not iso_qa_view
		_update_camera_transform()
	)
	qa_row.add_child(iso_btn)

	var nen_btn := Button.new()
	nen_btn.text = "✨ Nen: ON"
	nen_btn.pressed.connect(func():
		nen_enabled = not nen_enabled
		nen_btn.text = "✨ Nen: ON" if nen_enabled else "✨ Nen: OFF"
		_refresh_nen_material()
	)
	qa_row.add_child(nen_btn)

	wardrobe_toggle_btn = Button.new()
	wardrobe_toggle_btn.text = "🛡 Roupas: OFF"
	wardrobe_toggle_btn.pressed.connect(func():
		show_wardrobe = not show_wardrobe
		wardrobe_toggle_btn.text = "🛡 Roupas: ON" if show_wardrobe else "🛡 Roupas: OFF"
		loaded_key = ""
		_refresh_preview()
	)
	qa_row.add_child(wardrobe_toggle_btn)

	# ---- Coluna 2: Escolha das 2 Opções + Customização ----
	var mid_card := PanelContainer.new()
	mid_card.custom_minimum_size = Vector2(410, 0)
	mid_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	mid_card.add_theme_stylebox_override("panel", _make_card_style())
	cols.add_child(mid_card)

	var scroll := ScrollContainer.new()
	scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	mid_card.add_child(scroll)

	var mid_v := VBoxContainer.new()
	mid_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	mid_v.add_theme_constant_override("separation", 12)
	scroll.add_child(mid_v)

	var name_row := HBoxContainer.new()
	name_row.add_theme_constant_override("separation", 8)
	mid_v.add_child(name_row)
	var name_lbl := Label.new()
	name_lbl.text = "Nome:"
	name_row.add_child(name_lbl)
	name_input = LineEdit.new()
	name_input.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	name_input.max_length = 16
	name_input.text = GameState.hero_name
	name_input.placeholder_text = "Nome do seu herói"
	name_row.add_child(name_input)

	# The playable hero is PlayerBody; the older "quaternius" pieces model is no longer offered (its code stays for the
	# old saves and the Lobby's art-style switch).
	GameState.avatar_config["model_pack"] = "realistic"
	_add_option_group(mid_v, "Gênero do Personagem", "body", AuraHex.BODIES)
	_add_option_group(mid_v, "Estilo de Arma Inicial", "weapon", AuraHex.WEAPONS)
	hair_box = VBoxContainer.new()
	mid_v.add_child(hair_box)
	hair_color_box = VBoxContainer.new()
	mid_v.add_child(hair_color_box)
	_add_option_group(hair_color_box, "Cor do Cabelo", "hair_color", AuraHex.HAIR_COLORS)
	outfit_box = VBoxContainer.new()
	mid_v.add_child(outfit_box)

	# ---- Coluna 3: Hexágono de 6 Auras Nen ----
	var hex_card := PanelContainer.new()
	hex_card.custom_minimum_size = Vector2(330, 0)
	hex_card.add_theme_stylebox_override("panel", _make_card_style())
	cols.add_child(hex_card)

	# Scrolls like the middle column, so a taller aura section never pushes the confirm buttons off screen
	var hex_scroll := ScrollContainer.new()
	hex_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	hex_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	hex_card.add_child(hex_scroll)

	var hex_v := VBoxContainer.new()
	hex_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hex_v.add_theme_constant_override("separation", 8)
	hex_scroll.add_child(hex_v)

	var hex_title := Label.new()
	hex_title.text = "Afinidade do Hexágono de Aura (Nen)"
	hex_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hex_title.add_theme_font_size_override("font_size", 15)
	hex_title.add_theme_color_override("font_color", Color(0.85, 0.90, 1.0))
	hex_v.add_child(hex_title)

	var hex_sub := Label.new()
	hex_sub.text = "Modelo base limpo · Aura aplicada via shader na Godot"
	hex_sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hex_sub.add_theme_font_size_override("font_size", 11)
	hex_sub.add_theme_color_override("font_color", Color(0.68, 0.76, 0.88))
	hex_v.add_child(hex_sub)

	hex_picker = Control.new()
	hex_picker.set_script(HexagonPickerScript)
	hex_picker.size_flags_vertical = Control.SIZE_EXPAND_FILL
	hex_picker.connect("aura_selected", func(idx: int):
		GameState.avatar_config["aura_index"] = idx
		_refresh_preview()
	)
	hex_v.add_child(hex_picker)

	# The aura type is its shape (the hexagon); its color is the player's own choice.
	var color_items: Array[Dictionary] = []
	for swatch: Dictionary in AuraHex.AURA_COLORS:
		color_items.append({"id": swatch["id"], "label": "● " + str(swatch["label"]), "color": Color.html(str(swatch["id"]))})
	_add_option_group(hex_v, "Cor da Aura (sua escolha)", "aura_color", color_items)
	aura_color_picker = ColorPickerButton.new()
	aura_color_picker.text = "Outra cor…"
	aura_color_picker.custom_minimum_size = Vector2(0, 30)
	aura_color_picker.edit_alpha = false
	aura_color_picker.color = AuraHex.aura_color(GameState.avatar_config)
	aura_color_picker.color_changed.connect(func(picked: Color) -> void:
		GameState.avatar_config["aura_color"] = "#" + picked.to_html(false)
		_refresh_nen_material()
		hex_picker.queue_redraw()
	)
	aura_color_picker.popup_closed.connect(_refresh_preview)
	hex_v.add_child(aura_color_picker)

	aura_info_label = Label.new()
	aura_info_label.autowrap_mode = TextServer.AUTOWRAP_WORD
	aura_info_label.add_theme_font_size_override("font_size", 12)
	aura_info_label.add_theme_color_override("font_color", Color(0.90, 0.94, 1.0))
	hex_v.add_child(aura_info_label)

	# Rodapé
	var foot := HBoxContainer.new()
	foot.alignment = BoxContainer.ALIGNMENT_END
	foot.add_theme_constant_override("separation", 10)
	root_v.add_child(foot)

	var btn_m0 := Button.new()
	btn_m0.text = "⚡ Testar direto no Mundo 0 (Combate)"
	btn_m0.custom_minimum_size = Vector2(240, 42)
	btn_m0.pressed.connect(func(): _confirm_and_go("res://scenes/mundo0.tscn"))
	foot.add_child(btn_m0)

	var btn_play := Button.new()
	btn_play.text = "▶ Entrar no Reino de Valdoria (Lobby)"
	btn_play.custom_minimum_size = Vector2(260, 42)
	btn_play.pressed.connect(func(): _confirm_and_go("res://scenes/reino.tscn"))
	foot.add_child(btn_play)

func _build_3d_stage() -> void:
	var world_env := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.14, 0.17, 0.24)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.86, 0.90, 0.98)
	env.ambient_light_energy = 0.72
	env.tonemap_mode = Environment.TONE_MAPPER_AGX
	world_env.environment = env
	stage_vp.add_child(world_env)

	var key := DirectionalLight3D.new()
	key.light_energy = 1.45
	key.light_color = Color(1.0, 0.96, 0.91)
	key.rotation_degrees = Vector3(-38, 32, 0)
	key.shadow_enabled = true
	stage_vp.add_child(key)

	var fill := DirectionalLight3D.new()
	fill.light_energy = 0.55
	fill.light_color = Color(0.78, 0.88, 1.0)
	fill.rotation_degrees = Vector3(-18, -125, 0)
	stage_vp.add_child(fill)

	var floor_mesh := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 1.35
	cyl.bottom_radius = 1.45
	cyl.height = 0.08
	floor_mesh.mesh = cyl
	floor_mesh.position.y = -0.04
	var fmat := StandardMaterial3D.new()
	fmat.albedo_color = Color(0.24, 0.28, 0.36)
	fmat.roughness = 0.85
	floor_mesh.material_override = fmat
	stage_vp.add_child(floor_mesh)

	stage_pivot = Node3D.new()
	stage_vp.add_child(stage_pivot)
	stage_vp.add_child(PlanarMatte.over(stage_vp))

	stage_camera = Camera3D.new()
	stage_camera.fov = 34.0
	stage_vp.add_child(stage_camera)
	_update_camera_transform()

func _update_camera_transform() -> void:
	if not stage_camera:
		return
	var target := Vector3(0.0, 0.95, 0.0)
	if iso_qa_view:
		stage_camera.position = Vector3(0.0, 3.65, 3.05)
	else:
		stage_camera.position = Vector3(0.0, 1.12, 3.35)
	stage_camera.look_at(target, Vector3.UP)

func _ensure_preview_model() -> void:
	var pack := str(GameState.avatar_config.get("model_pack", "realistic"))
	var body_id := str(GameState.avatar_config.get("body", "male"))
	wardrobe_toggle_btn.visible = (pack == "quaternius")

	var key := "%s:%s:%s" % [pack, body_id, str(show_wardrobe)]
	if loaded_key == key and preview_node != null:
		return
	if preview_node != null:
		preview_node.queue_free()
		preview_node = null
		preview_creature = null
		preview_live_hero = null
		preview_body = null

	if pack == "quaternius":
		if body_id == "female" and ResourceLoader.exists(QUATERNIUS_FEMALE_BASE):
			var live_f := LiveHeroModel.new()
			stage_pivot.add_child(live_f)
			live_f.setup_from_pieces(FORGED_HERO_RECIPE, FORGED_HERO_FOLDER, GameState.worn_pieces if show_wardrobe else [], GameState.piece_tints)
			live_f.scale = Vector3.ONE * 0.94
			if live_f.cape: live_f.cape.visible = show_wardrobe
			if live_f.sword: live_f.sword.visible = show_wardrobe
			preview_node = live_f
			preview_live_hero = live_f
			model_meta_label.text = "Quaternius CC0 Feminino · rig UAL nativo 65 ossos"
		else:
			var live_m := LiveHeroModel.new()
			stage_pivot.add_child(live_m)
			live_m.setup_from_pieces(FORGED_HERO_RECIPE, FORGED_HERO_FOLDER, GameState.worn_pieces if show_wardrobe else [], GameState.piece_tints)
			live_m.scale = Vector3.ONE * (0.93 if body_id == "female" else 1.0)
			if live_m.cape: live_m.cape.visible = show_wardrobe
			if live_m.sword: live_m.sword.visible = show_wardrobe
			preview_node = live_m
			preview_live_hero = live_m
			if body_id == "female":
				model_meta_label.text = "Quaternius CC0 (base fem. aguardando Universal Base Characters · mostrando base UAL limpa)"
			else:
				model_meta_label.text = "Quaternius CC0 Masculino · base.glb (Guarda-Roupas) · rig UAL nativo 65 ossos"
	else:
		var gender := BodyWardrobe.gender_of(body_id)
		var slug := PlayerBody.model_slug(gender, PlayerBody.variant_for(gender))
		var body := PlayerBody.new()
		stage_pivot.add_child(body)
		if body.setup(slug):
			preview_node = body
			preview_body = body
			preview_creature = body.creature
			preview_creature.play(current_action)
			var tris := int(body.creature.report.get("triangles_after", 0))
			var h := float(body.creature.meta.get("height", 1.78))
			model_meta_label.text = "%s · %.2f m · %d triângulos sem roupa" % [str(body.creature.meta.get("name", slug)), h, tris]
		else:
			body.queue_free()
			model_meta_label.text = "Importe um .glb do Tripo P2.0 / Meshy no Model Studio e clique em 'Base Masc./Fem. (Godot)'"
	loaded_key = key

## Shows the chosen aura on the preview body, flared (Ren) so its shape and color read well; the Nen button hides it.
func _refresh_nen_material() -> void:
	if preview_body == null or preview_body.creature == null:
		return
	if preview_aura == null or not is_instance_valid(preview_aura) or preview_aura.get_parent() != preview_body:
		preview_aura = NenAuraVfx.new()
		preview_body.add_child(preview_aura)
		preview_aura.follow_bone(preview_body.creature.rig.skeleton, "pelvis")
		preview_body.outfit_changed.connect(func() -> void: preview_aura.apply_overlay(preview_body))
	var aura := AuraHex.get_aura(int(GameState.avatar_config.get("aura_index", 0)))
	var color := AuraHex.aura_color(GameState.avatar_config)
	preview_aura.level = NenAuraVfx.COMBAT_LEVEL if nen_enabled else 0.0
	if preview_aura.aura_id != str(aura["id"]) or preview_aura.layers.is_empty():
		preview_aura.setup(str(aura["id"]), color, float(preview_body.creature.meta.get("height", 1.78)))
	else:
		preview_aura.set_color(color)
		preview_aura.set_level(preview_aura.level)
	preview_aura.apply_overlay(preview_body)

func _add_option_group(parent: Control, title_text: String, cfg_key: String, items: Array[Dictionary]) -> void:
	var lbl := Label.new()
	lbl.text = title_text
	lbl.add_theme_font_size_override("font_size", 12)
	lbl.add_theme_color_override("font_color", Color(0.74, 0.82, 0.95))
	parent.add_child(lbl)

	var flow := HFlowContainer.new()
	flow.add_theme_constant_override("h_separation", 6)
	flow.add_theme_constant_override("v_separation", 6)
	parent.add_child(flow)

	option_buttons[cfg_key] = {}
	for item in items:
		var item_id := str(item["id"])
		var btn := Button.new()
		btn.text = str(item["label"])
		btn.focus_mode = Control.FOCUS_NONE
		if item.has("color"):
			btn.modulate = item["color"]
		btn.pressed.connect(func():
			GameState.avatar_config[cfg_key] = item_id
			_refresh_preview()
		)
		flow.add_child(btn)
		option_buttons[cfg_key][item_id] = btn

func _randomize() -> void:
	GameState.avatar_config["body"] = AuraHex.BODIES[randi() % AuraHex.BODIES.size()]["id"]
	GameState.avatar_config["weapon"] = AuraHex.WEAPONS[randi() % AuraHex.WEAPONS.size()]["id"]
	GameState.avatar_config["aura_index"] = randi() % AuraHex.AURAS.size()
	GameState.avatar_config["aura_color"] = AuraHex.AURA_COLORS[randi() % AuraHex.AURA_COLORS.size()]["id"]
	GameState.avatar_config["hair_color"] = AuraHex.HAIR_COLORS[randi() % AuraHex.HAIR_COLORS.size()]["id"]
	GameState.planar_outfit = PlayerBody.PLANAR_OUTFITS.keys().pick_random()
	var gender := BodyWardrobe.gender_of(str(GameState.avatar_config["body"]))
	var hairs: Array = BodyWardrobe.pieces_for(gender, PlayerBody.variant_for(gender)).get("Hair", [])
	var outfit := BodyWardrobe.starter_outfit(gender)
	if not hairs.is_empty() and randi() % (hairs.size() + 1) > 0:
		outfit["Hair"] = hairs[randi() % hairs.size()]["slug"]
	GameState.worn_wearables = outfit
	_refresh_preview()

## Hair and starting-outfit choices come from the wearables fitted to the chosen body; rebuilt when it changes.
func _rebuild_wearable_options(gender: String) -> void:
	if wearable_gender == gender:
		return
	if wearable_gender != "":
		# The pieces of the other body do not fit this one: start this body in its own starter outfit.
		GameState.worn_wearables = BodyWardrobe.starter_outfit(gender)
	wearable_gender = gender
	wearable_buttons = {"hair": {}, "outfit": {}}
	for box: VBoxContainer in [hair_box, outfit_box]:
		for child in box.get_children():
			child.queue_free()
	var variant := PlayerBody.variant_for(gender)
	var is_planar := variant == PlayerBody.PLANAR_VARIANT
	hair_color_box.visible = not is_planar
	var hair_flow := _wearable_group(hair_box, "Cabelo" if is_planar else "Cabelo (troque a cor abaixo)")
	_wearable_button(hair_flow, "hair", "", "Careca", func() -> void: GameState.worn_wearables.erase("Hair"))
	for piece: Dictionary in BodyWardrobe.pieces_for(gender, variant).get("Hair", []):
		var slug := str(piece["slug"])
		_wearable_button(hair_flow, "hair", slug, str(piece["name"]), func() -> void: GameState.worn_wearables["Hair"] = slug)
	var outfit_flow := _wearable_group(outfit_box, "Roupa Inicial")
	if is_planar:
		var names := PlayerBody.outfit_names()
		for id: String in names:
			_wearable_button(outfit_flow, "outfit", id, names[id], func() -> void: GameState.planar_outfit = id)
		return
	var sets := BodyWardrobe.outfit_sets(gender)
	for set_name: String in sets:
		var outfit: Dictionary = sets[set_name]
		_wearable_button(outfit_flow, "outfit", set_name, set_name, func() -> void: _wear_outfit_keeping_hair(outfit))
	_wearable_button(outfit_flow, "outfit", "", "Roupa de baixo", func() -> void: _wear_outfit_keeping_hair({}))

func _wear_outfit_keeping_hair(outfit: Dictionary) -> void:
	var worn := outfit.duplicate()
	if GameState.worn_wearables.has("Hair"):
		worn["Hair"] = GameState.worn_wearables["Hair"]
	GameState.worn_wearables = worn

func _wearable_group(box: VBoxContainer, title_text: String) -> HFlowContainer:
	var lbl := Label.new()
	lbl.text = title_text
	lbl.add_theme_font_size_override("font_size", 12)
	lbl.add_theme_color_override("font_color", Color(0.74, 0.82, 0.95))
	box.add_child(lbl)
	var flow := HFlowContainer.new()
	flow.add_theme_constant_override("h_separation", 6)
	flow.add_theme_constant_override("v_separation", 6)
	box.add_child(flow)
	return flow

func _wearable_button(flow: HFlowContainer, group: String, choice: String, label: String, choose: Callable) -> void:
	var btn := Button.new()
	btn.text = label
	btn.focus_mode = Control.FOCUS_NONE
	btn.pressed.connect(func() -> void:
		choose.call()
		_refresh_preview())
	flow.add_child(btn)
	wearable_buttons[group][choice] = btn

## The outfit set now worn (without the hair), or "" for underwear only / a mix.
func _worn_outfit_set() -> String:
	if PlayerBody.variant_for(wearable_gender) == PlayerBody.PLANAR_VARIANT:
		return GameState.planar_outfit
	var worn := GameState.worn_wearables.duplicate()
	worn.erase("Hair")
	var sets := BodyWardrobe.outfit_sets(wearable_gender)
	for set_name: String in sets:
		if sets[set_name] == worn:
			return set_name
	return ""

func _refresh_preview() -> void:
	_rebuild_wearable_options(BodyWardrobe.gender_of(str(GameState.avatar_config.get("body", "male"))))
	_ensure_preview_model()
	if preview_body != null:
		preview_body.set_weapon(str(GameState.avatar_config.get("weapon", WeaponKits.DEFAULT_WEAPON)), GameState.weapon_skins)
		preview_body.set_hair_color(AuraHex.find_by_id(AuraHex.HAIR_COLORS, str(GameState.avatar_config.get("hair_color", "brown")))["color"])
		preview_body.planar_outfit = GameState.planar_outfit
		preview_body.dress(GameState.worn_wearables)
	_refresh_nen_material()

	var aura_idx := int(GameState.avatar_config.get("aura_index", 0))
	var aura := AuraHex.get_aura(aura_idx)
	hex_picker.call("set_selected", aura_idx)

	var wpn := AuraHex.find_by_id(AuraHex.WEAPONS, str(GameState.avatar_config.get("weapon", "wpn_sword")))
	var tipo := "Corpo-a-Corpo (Corte)" if bool(wpn["melee"]) else "Distância (Projétil)"
	var corpo := "Feminino" if str(GameState.avatar_config.get("body", "male")) == "female" else "Masculino"
	aura_info_label.text = "%s (%s)\n%s\n\nCorpo: %s\nArma: %s · %s\nBônus: Dano %.0f%% · Vel %.0f%% · Crít +%d%%" % [
		str(aura["name"]),
		str(aura["short"]),
		str(aura["desc"]),
		corpo,
		str(wpn["label"]),
		tipo,
		float(aura["dmg_mult"]) * 100.0,
		float(aura["speed_mult"]) * 100.0,
		int(round(float(aura["crit_bonus"]) * 100.0)),
	]

	for cfg_key in option_buttons:
		var cur := str(GameState.avatar_config.get(cfg_key, ""))
		var map: Dictionary = option_buttons[cfg_key]
		for item_id in map:
			var b: Button = map[item_id]
			if cfg_key == "hair_color" or cfg_key == "aura_color":
				b.flat = (item_id != cur)
			else:
				b.modulate = Color(0.55, 0.92, 1.0) if item_id == cur else Color(0.84, 0.86, 0.90)

	var chosen := {"hair": str(GameState.worn_wearables.get("Hair", "")), "outfit": _worn_outfit_set()}
	for group: String in wearable_buttons:
		for choice: String in wearable_buttons[group]:
			var wb: Button = wearable_buttons[group][choice]
			wb.modulate = Color(0.55, 0.92, 1.0) if choice == chosen[group] else Color(0.84, 0.86, 0.90)

func _process(delta: float) -> void:
	if preview_live_hero != null:
		preview_live_hero.advance(delta, current_action == "walk" or current_action == "run", Vector3.ZERO)
	if not stage_pivot:
		return
	if auto_spin:
		target_yaw += delta * 0.85
	stage_pivot.rotation.y = lerp_angle(stage_pivot.rotation.y, target_yaw, 1.0 - exp(-10.0 * delta))

func _confirm_and_go(scene_path: String) -> void:
	var n := name_input.text.strip_edges()
	if n != "":
		GameState.hero_name = n
	var pack := str(GameState.avatar_config.get("model_pack", "realistic"))
	GameState.art_style = "valdoria_pieces" if pack == "quaternius" else "base_3d"
	GameState.save_settings()
	get_tree().change_scene_to_file(scene_path)
