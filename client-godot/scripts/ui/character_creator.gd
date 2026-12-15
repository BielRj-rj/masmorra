extends Control

## Tela de Criação & Customização de Personagem (Estilo Hades + Hexágono de 6 Auras).

const AuraHex := preload("res://scripts/data/aura_hexagon.gd")
const ModularAvatarScript := preload("res://scripts/actors/modular_avatar.gd")
const HexagonPickerScript := preload("res://scripts/ui/hexagon_picker.gd")

var avatar_preview: Node2D
var seal_preview: Sprite2D
var hex_picker: Control
var aura_info_label: Label
var name_input: LineEdit

var pose_index: int = 0
var option_buttons: Dictionary = {} # group_key -> { item_id -> Button }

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
	bg.color = Color(0.05, 0.06, 0.11)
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
	title.text = "CRIAÇÃO DE PERSONAGEM · Estilo Hades & Hexágono de Aura"
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_theme_font_size_override("font_size", 22)
	title.add_theme_color_override("font_color", Color(1.0, 0.90, 0.58))
	header.add_child(title)

	var rand_btn := Button.new()
	rand_btn.text = "🎲 Aleatório"
	rand_btn.pressed.connect(_randomize)
	header.add_child(rand_btn)

	# Corpo em 3 colunas: [Prévia] [Customização] [Hexágono de Aura]
	var cols := HBoxContainer.new()
	cols.size_flags_vertical = Control.SIZE_EXPAND_FILL
	cols.add_theme_constant_override("separation", 16)
	root_v.add_child(cols)

	# ---- Coluna 1: Prévia viva do Paper-Doll ----
	var prev_card := PanelContainer.new()
	prev_card.custom_minimum_size = Vector2(330, 0)
	prev_card.add_theme_stylebox_override("panel", _make_card_style())
	cols.add_child(prev_card)

	var prev_v := VBoxContainer.new()
	prev_v.add_theme_constant_override("separation", 10)
	prev_card.add_child(prev_v)

	var stage := SubViewportContainer.new()
	stage.size_flags_vertical = Control.SIZE_EXPAND_FILL
	stage.stretch = true
	prev_v.add_child(stage)

	var vp := SubViewport.new()
	vp.transparent_bg = true
	vp.size = Vector2i(320, 380)
	vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	stage.add_child(vp)

	var stage_root := Node2D.new()
	stage_root.position = Vector2(160, 325)
	vp.add_child(stage_root)

	var add_mat := CanvasItemMaterial.new()
	add_mat.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	seal_preview = Sprite2D.new()
	seal_preview.texture = load("res://assets/hades/vfx/hex_seal.png")
	seal_preview.material = add_mat
	seal_preview.scale = Vector2(0.82, 0.34)
	seal_preview.position = Vector2(0, -4)
	seal_preview.z_index = -5
	stage_root.add_child(seal_preview)

	avatar_preview = Node2D.new()
	avatar_preview.set_script(ModularAvatarScript)
	avatar_preview.scale = Vector2(1.22, 1.22)
	stage_root.add_child(avatar_preview)

	# Botões de giro / pose
	var pose_row := HBoxContainer.new()
	pose_row.alignment = BoxContainer.ALIGNMENT_CENTER
	pose_row.add_theme_constant_override("separation", 6)
	prev_v.add_child(pose_row)
	for pair in [[0, "Frente"], [1, "Correndo"], [2, "Costas"], [3, "Ataque"]]:
		var b := Button.new()
		b.text = pair[1]
		b.pressed.connect(func():
			pose_index = int(pair[0])
			_refresh_preview()
		)
		pose_row.add_child(b)

	# ---- Coluna 2: Opções de Aparência & Equipamentos ----
	var mid_card := PanelContainer.new()
	mid_card.custom_minimum_size = Vector2(460, 0)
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

	_add_option_group(mid_v, "Corpo Base", "body", AuraHex.BODIES)
	_add_option_group(mid_v, "Cabeça / Cabelo / Elmo", "head", AuraHex.HEADS)
	_add_option_group(mid_v, "Cor do Cabelo (cabelos tintáveis)", "hair_color", AuraHex.HAIR_COLORS)
	_add_option_group(mid_v, "Roupa / Armadura", "chest", AuraHex.CHESTS)
	_add_option_group(mid_v, "Capa", "cape", AuraHex.CAPES)
	_add_option_group(mid_v, "Arma Inicial (define estilo de golpe)", "weapon", AuraHex.WEAPONS)

	# ---- Coluna 3: Hexágono Interativo de 6 Auras ----
	var hex_card := PanelContainer.new()
	hex_card.custom_minimum_size = Vector2(335, 0)
	hex_card.add_theme_stylebox_override("panel", _make_card_style())
	cols.add_child(hex_card)

	var hex_v := VBoxContainer.new()
	hex_v.add_theme_constant_override("separation", 8)
	hex_card.add_child(hex_v)

	var hex_title := Label.new()
	hex_title.text = "Afinidade do Hexágono de Aura"
	hex_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hex_title.add_theme_font_size_override("font_size", 15)
	hex_title.add_theme_color_override("font_color", Color(0.85, 0.90, 1.0))
	hex_v.add_child(hex_title)

	var hex_sub := Label.new()
	hex_sub.text = "Clique em qualquer vértice (100% / 80% / 60% / 40%)"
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

	aura_info_label = Label.new()
	aura_info_label.autowrap_mode = TextServer.AUTOWRAP_WORD
	aura_info_label.add_theme_font_size_override("font_size", 12)
	aura_info_label.add_theme_color_override("font_color", Color(0.90, 0.94, 1.0))
	hex_v.add_child(aura_info_label)

	# Rodapé: Entrar no Lobby ou direto no Mundo 0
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
	GameState.avatar_config["head"] = AuraHex.HEADS[randi() % AuraHex.HEADS.size()]["id"]
	GameState.avatar_config["hair_color"] = AuraHex.HAIR_COLORS[randi() % AuraHex.HAIR_COLORS.size()]["id"]
	GameState.avatar_config["chest"] = AuraHex.CHESTS[randi() % AuraHex.CHESTS.size()]["id"]
	GameState.avatar_config["cape"] = AuraHex.CAPES[randi() % AuraHex.CAPES.size()]["id"]
	GameState.avatar_config["weapon"] = AuraHex.WEAPONS[randi() % AuraHex.WEAPONS.size()]["id"]
	GameState.avatar_config["aura_index"] = randi() % AuraHex.AURAS.size()
	_refresh_preview()

func _refresh_preview() -> void:
	avatar_preview.call("apply_config", GameState.avatar_config)
	avatar_preview.call("set_pose", pose_index, false, pose_index == 1, pose_index == 3)

	var aura_idx := int(GameState.avatar_config.get("aura_index", 0))
	var aura := AuraHex.get_aura(aura_idx)
	var acol: Color = aura["color"]
	seal_preview.modulate = Color(acol.r, acol.g, acol.b, 0.85)
	hex_picker.call("set_selected", aura_idx)

	var wpn := AuraHex.find_by_id(AuraHex.WEAPONS, str(GameState.avatar_config.get("weapon", "wpn_sword")))
	var tipo := "Corpo-a-Corpo (Corte)" if bool(wpn["melee"]) else "Distância (Projétil)"
	aura_info_label.text = "%s (%s)\n%s\n\nArma: %s · %s\nBônus: Dano %.0f%% · Vel %.0f%% · Crít +%d%%" % [
		str(aura["name"]),
		str(aura["short"]),
		str(aura["desc"]),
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
			if cfg_key == "hair_color":
				b.flat = (item_id != cur)
			else:
				b.modulate = Color(0.55, 0.92, 1.0) if item_id == cur else Color(0.84, 0.86, 0.90)

func _process(delta: float) -> void:
	if seal_preview:
		seal_preview.rotation += delta * 0.45

func _confirm_and_go(scene_path: String) -> void:
	var n := name_input.text.strip_edges()
	if n != "":
		GameState.hero_name = n
	GameState.art_style = "hades_modular"
	GameState.save_settings()
	get_tree().change_scene_to_file(scene_path)
