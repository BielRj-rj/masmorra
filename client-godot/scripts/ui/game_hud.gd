extends CanvasLayer

## HUD unificado do Lobby (Reino) e do Mundo 0 (Limbo):
## - Contador de FPS + frametime + pico + travadas (>50ms) + draw calls (F2)
## - Identidade + status de rede + botão alternar Lobby <-> Mundo 0 + Sair
## - Câmera (26° HD-2D / 34° / Ortho) e Horário (Dia / Tarde / Noite)
## - Controles sandbox no Mundo 0 (+Slime / +Esqueleto / +Morcego / Limpar / Zerar DPS)
## - Chat real integrado ao WebSocket (Enter foca / Esc desfoca sem roubar WASD)

const AuraHex := preload("res://scripts/data/aura_hexagon.gd")
const BIOME_LABELS := {"lab": "Lab", "village": "Vila", "golden_forest": "Bosque", "dark_forest": "Sombria", "forge_camp": "Forja", "realistic": "Realista"}

signal camera_selected(mode: String)
signal time_selected(mode: String)
signal style_selected(style_id: String)
signal body_variant_selected(variant: String)
signal biome_selected(id: String)
signal lighting_selected(style_id: String)
signal class_selected(class_id: String)
signal switch_world_requested()
signal customize_requested()
signal logout_requested()
signal spawn_enemy_requested(kind: String)
signal clear_enemies_requested()
signal reset_dps_requested()
signal talk_requested()
signal bag_requested()

@export var is_mundo0: bool = false

var fps_panel: PanelContainer
var fps_label: Label
var stutter_badge: Label
var stats_label: Label
var status_label: Label
var prompt_label: Label
## Clickable "Talk" button under the prompt while an NPC is in reach (mouse/touch alternative to E).
var talk_button: Button
var stance_label: Label
var stance_in_combat := false
var chat_log: RichTextLabel
var chat_input: LineEdit

var cam_buttons: Dictionary = {}
var time_buttons: Dictionary = {}
var style_buttons: Dictionary = {}
var body_buttons: Dictionary = {}
var biome_buttons: Dictionary = {}
var lighting_buttons: Dictionary = {}
var class_buttons: Dictionary = {}

var frame_times: PackedFloat32Array = PackedFloat32Array()
var head: int = 0
var count: int = 0
var stutters: int = 0
var last_stutter_ms: float = 0.0
var stutter_flash: float = 0.0
var ui_timer: float = 0.0

func _ready() -> void:
	frame_times.resize(60)
	_build_ui()
	_sync_existing_chat()
	NetClient.ws_state_changed.connect(_on_ws_state)
	NetClient.chat_received.connect(_append_chat)
	NetClient.players_updated.connect(_on_players_updated)
	_refresh_status_label()

func _make_box_style() -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.05, 0.07, 0.12, 0.84)
	sb.border_color = Color(1, 1, 1, 0.16)
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(10)
	sb.set_content_margin_all(8)
	return sb

func _make_btn(text: String) -> Button:
	var btn := Button.new()
	btn.text = text
	btn.focus_mode = Control.FOCUS_NONE
	btn.add_theme_font_size_override("font_size", 12)
	return btn

func _build_ui() -> void:
	# ---- Topo esquerdo: identidade + trocar Lobby/Mundo 0 ----
	var left_panel := PanelContainer.new()
	left_panel.position = Vector2(10, 10)
	left_panel.add_theme_stylebox_override("panel", _make_box_style())
	add_child(left_panel)

	var lbox := VBoxContainer.new()
	lbox.add_theme_constant_override("separation", 5)
	left_panel.add_child(lbox)

	var title_lbl := Label.new()
	title_lbl.text = "MUNDO 0 · Limbo dos Portais" if is_mundo0 else "REINO DE VALDORIA · Lobby"
	title_lbl.add_theme_font_size_override("font_size", 13)
	title_lbl.add_theme_color_override("font_color", Color(0.84, 0.74, 1.0) if is_mundo0 else Color(1.0, 0.90, 0.62))
	lbox.add_child(title_lbl)

	status_label = Label.new()
	status_label.add_theme_font_size_override("font_size", 11)
	status_label.add_theme_color_override("font_color", Color(0.75, 0.85, 0.95))
	lbox.add_child(status_label)

	var action_row := HBoxContainer.new()
	action_row.add_theme_constant_override("separation", 6)
	lbox.add_child(action_row)

	var switch_btn := _make_btn("← Voltar ao Lobby" if is_mundo0 else "⚡ Ir ao Mundo 0")
	switch_btn.pressed.connect(func(): switch_world_requested.emit())
	action_row.add_child(switch_btn)

	var cust_btn := _make_btn("🎨 Personagem & Aura")
	cust_btn.pressed.connect(func(): customize_requested.emit())
	var bag_btn := _make_btn("🎒 Mochila (I)")
	bag_btn.pressed.connect(func(): bag_requested.emit())
	action_row.add_child(cust_btn)
	action_row.add_child(bag_btn)

	var logout_btn := _make_btn("Sair")
	logout_btn.pressed.connect(func(): logout_requested.emit())
	action_row.add_child(logout_btn)

	# ---- Topo centro: Contador de FPS (F2) ----
	fps_panel = PanelContainer.new()
	fps_panel.set_anchors_preset(Control.PRESET_CENTER_TOP)
	fps_panel.offset_top = 8
	fps_panel.offset_left = -215
	fps_panel.offset_right = 215
	fps_panel.visible = GameState.fps_visible
	fps_panel.add_theme_stylebox_override("panel", _make_box_style())
	add_child(fps_panel)

	var fbox := VBoxContainer.new()
	fbox.add_theme_constant_override("separation", 2)
	fps_panel.add_child(fbox)

	var frow1 := HBoxContainer.new()
	frow1.alignment = BoxContainer.ALIGNMENT_CENTER
	frow1.add_theme_constant_override("separation", 10)
	fbox.add_child(frow1)

	fps_label = Label.new()
	fps_label.text = "-- FPS · -- ms"
	fps_label.add_theme_font_size_override("font_size", 14)
	frow1.add_child(fps_label)

	stutter_badge = Label.new()
	stutter_badge.visible = false
	stutter_badge.add_theme_font_size_override("font_size", 12)
	stutter_badge.add_theme_color_override("font_color", Color(1.0, 0.35, 0.35))
	frow1.add_child(stutter_badge)

	stats_label = Label.new()
	stats_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	stats_label.add_theme_font_size_override("font_size", 11)
	stats_label.add_theme_color_override("font_color", Color(0.76, 0.82, 0.92))
	fbox.add_child(stats_label)

	# ---- Topo direito: Câmera, Luz e (no Mundo 0) Invocador ----
	var right_box := VBoxContainer.new()
	right_box.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	right_box.offset_top = 10
	right_box.offset_right = -10
	right_box.offset_left = -390
	right_box.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	right_box.add_theme_constant_override("separation", 6)
	add_child(right_box)

	var cam_row := HBoxContainer.new()
	cam_row.alignment = BoxContainer.ALIGNMENT_END
	cam_row.add_theme_constant_override("separation", 4)
	right_box.add_child(cam_row)
	var cam_lbl := Label.new()
	cam_lbl.text = "Câmera (C):"
	cam_lbl.add_theme_font_size_override("font_size", 12)
	cam_row.add_child(cam_lbl)
	for pair in [["persp26", "26° HD-2D"], ["persp34", "34°"], ["ortho", "Ortho"]]:
		var btn := _make_btn(pair[1])
		btn.pressed.connect(func(): camera_selected.emit(pair[0]))
		cam_row.add_child(btn)
		cam_buttons[pair[0]] = btn

	if is_mundo0:
		var body_row := HBoxContainer.new()
		body_row.alignment = BoxContainer.ALIGNMENT_END
		body_row.add_theme_constant_override("separation", 4)
		right_box.add_child(body_row)
		var body_lbl := Label.new()
		body_lbl.text = "Corpo (B):"
		body_lbl.add_theme_font_size_override("font_size", 12)
		body_row.add_child(body_lbl)
		for variant: String in BodyWardrobe.BODY_VARIANTS:
			var btn := _make_btn(BodyWardrobe.BODY_VARIANTS[variant])
			btn.pressed.connect(func(): body_variant_selected.emit(variant))
			body_row.add_child(btn)
			body_buttons[variant] = btn
		_add_choice_row(right_box, "Bioma (T):", BIOME_LABELS, biome_buttons, biome_selected)
		var lighting_labels := {}
		for style_id: String in LightingStyles.STYLES:
			lighting_labels[style_id] = LightingStyles.STYLES[style_id]["name"]
		_add_choice_row(right_box, "Luz (L):", lighting_labels, lighting_buttons, lighting_selected)

	# Mundo 0 plays only the modular base body; the older hero styles stay switchable in the Lobby.
	if not is_mundo0:
		var style_row := HBoxContainer.new()
		style_row.alignment = BoxContainer.ALIGNMENT_END
		style_row.add_theme_constant_override("separation", 4)
		right_box.add_child(style_row)
		var style_lbl := Label.new()
		style_lbl.text = "Arte (V):"
		style_lbl.add_theme_font_size_override("font_size", 12)
		style_row.add_child(style_lbl)
		for pair in [["base_3d", "Base 3D"], ["valdoria_forged", "Forja"], ["valdoria_3d", "3D"], ["valdoria_pieces", "Peças"], ["hero_valdoria", "Herói"], ["hades_modular", "Modular"], ["lpc", "LPC"], ["style1_hd2d", "HD-2D"], ["style2_drakantos", "Drak"], ["style3_chibi", "Chibi"], ["style4_fantasy", "Hades"]]:
			var btn := _make_btn(pair[1])
			btn.pressed.connect(func(): style_selected.emit(pair[0]))
			style_row.add_child(btn)
			style_buttons[pair[0]] = btn

	if not is_mundo0:
		var time_row := HBoxContainer.new()
		time_row.alignment = BoxContainer.ALIGNMENT_END
		time_row.add_theme_constant_override("separation", 4)
		right_box.add_child(time_row)
		var time_lbl := Label.new()
		time_lbl.text = "Luz (N):"
		time_lbl.add_theme_font_size_override("font_size", 12)
		time_row.add_child(time_lbl)
		for pair in [["day", "Dia"], ["sunset", "Tarde"], ["night", "Noite"]]:
			var btn := _make_btn(pair[1])
			btn.pressed.connect(func(): time_selected.emit(pair[0]))
			time_row.add_child(btn)
			time_buttons[pair[0]] = btn
	else:
		var spawn_panel := PanelContainer.new()
		spawn_panel.add_theme_stylebox_override("panel", _make_box_style())
		right_box.add_child(spawn_panel)
		var sv := VBoxContainer.new()
		sv.add_theme_constant_override("separation", 4)
		spawn_panel.add_child(sv)
		var st := Label.new()
		st.text = "Sandbox · Invocar no Mundo 0"
		st.add_theme_font_size_override("font_size", 11)
		st.add_theme_color_override("font_color", Color(0.85, 0.78, 1.0))
		sv.add_child(st)
		var r1 := HBoxContainer.new()
		r1.add_theme_constant_override("separation", 4)
		sv.add_child(r1)
		for pair in [["slime", "+ Slime"], ["skeleton", "+ Esqueleto"], ["bat", "+ Morcego"]]:
			var b := _make_btn(pair[1])
			b.pressed.connect(func(): spawn_enemy_requested.emit(pair[0]))
			r1.add_child(b)
		var r2 := HBoxContainer.new()
		r2.add_theme_constant_override("separation", 4)
		sv.add_child(r2)
		var clear_btn := _make_btn("Limpar monstros")
		clear_btn.pressed.connect(func(): clear_enemies_requested.emit())
		r2.add_child(clear_btn)
		var dps_btn := _make_btn("Zerar DPS")
		dps_btn.pressed.connect(func(): reset_dps_requested.emit())
		r2.add_child(dps_btn)

	# ---- Prompt central de interação (ex.: perto do Portal 0) ----
	prompt_label = Label.new()
	prompt_label.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	prompt_label.offset_bottom = -92
	prompt_label.offset_top = -124
	prompt_label.offset_left = -220
	prompt_label.offset_right = 220
	prompt_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	prompt_label.visible = false
	prompt_label.add_theme_font_size_override("font_size", 15)
	prompt_label.add_theme_color_override("font_color", Color(1.0, 0.92, 0.55))
	prompt_label.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.95))
	prompt_label.add_theme_constant_override("shadow_offset_x", 1)
	prompt_label.add_theme_constant_override("shadow_offset_y", 1)
	add_child(prompt_label)

	talk_button = Button.new()
	talk_button.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	talk_button.offset_top = -168
	talk_button.offset_bottom = -128
	talk_button.offset_left = -95
	talk_button.offset_right = 95
	talk_button.text = "💬 Falar  (E)"
	talk_button.focus_mode = Control.FOCUS_NONE
	talk_button.add_theme_font_size_override("font_size", 16)
	talk_button.visible = false
	talk_button.pressed.connect(func(): talk_requested.emit())
	add_child(talk_button)

	stance_label = Label.new()
	stance_label.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	stance_label.offset_bottom = -128
	stance_label.offset_top = -156
	stance_label.offset_left = -220
	stance_label.offset_right = 220
	stance_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	stance_label.visible = false
	stance_label.add_theme_font_size_override("font_size", 15)
	stance_label.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.95))
	stance_label.add_theme_constant_override("shadow_offset_x", 1)
	stance_label.add_theme_constant_override("shadow_offset_y", 1)
	add_child(stance_label)

	# ---- Chat online no canto inferior esquerdo ----
	var chat_panel := PanelContainer.new()
	chat_panel.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	chat_panel.offset_left = 10
	chat_panel.offset_right = 315
	chat_panel.offset_top = -190
	chat_panel.offset_bottom = -10
	chat_panel.add_theme_stylebox_override("panel", _make_box_style())
	add_child(chat_panel)

	var cbox := VBoxContainer.new()
	cbox.add_theme_constant_override("separation", 4)
	chat_panel.add_child(cbox)

	chat_log = RichTextLabel.new()
	chat_log.size_flags_vertical = Control.SIZE_EXPAND_FILL
	chat_log.bbcode_enabled = true
	chat_log.scroll_following = true
	chat_log.add_theme_font_size_override("normal_font_size", 11)
	cbox.add_child(chat_log)

	chat_input = LineEdit.new()
	chat_input.placeholder_text = "Enter: chat (ou /help, /limbo)…"
	chat_input.max_length = 160
	chat_input.add_theme_font_size_override("font_size", 12)
	chat_input.text_submitted.connect(_on_chat_submit)
	cbox.add_child(chat_input)

	# ---- Barra inferior central: 5 classes + controles ----
	var bot_box := VBoxContainer.new()
	bot_box.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	bot_box.offset_bottom = -10
	bot_box.offset_top = -78
	bot_box.offset_left = -260
	bot_box.offset_right = 390
	bot_box.add_theme_constant_override("separation", 4)
	add_child(bot_box)

	var cls_row := HBoxContainer.new()
	cls_row.alignment = BoxContainer.ALIGNMENT_CENTER
	cls_row.add_theme_constant_override("separation", 6)
	bot_box.add_child(cls_row)
	for pair in [["guerreiro", "1 Guerreiro"], ["mago", "2 Mago"], ["arqueiro", "3 Arqueiro"], ["assassino", "4 Assassino"], ["curandeiro", "5 Curandeiro"]]:
		var btn := _make_btn(pair[1])
		btn.pressed.connect(func(): class_selected.emit(pair[0]))
		cls_row.add_child(btn)
		class_buttons[pair[0]] = btn

	var hint := Label.new()
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint.text = "WASD/Dir: mover · R: modo ataque · Esq: atacar · Espaço: dash · E: portal · F2: FPS · C: câm · T: bioma · L: luz · Roda: zoom até o rosto (perto: Z/X giram, botão do meio arrasta)" if is_mundo0 else "WASD/Dir: mover · R: sacar/guardar arma · Espaço: dash · E: falar/portal · I: mochila · Enter: chat · F2: FPS · C: câm · N: luz"
	hint.add_theme_font_size_override("font_size", 11)
	hint.add_theme_color_override("font_color", Color(0.92, 0.95, 1.0, 0.9))
	hint.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.9))
	hint.add_theme_constant_override("shadow_offset_x", 1)
	hint.add_theme_constant_override("shadow_offset_y", 1)
	bot_box.add_child(hint)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_F2:
			GameState.fps_visible = not GameState.fps_visible
			fps_panel.visible = GameState.fps_visible
			GameState.save_settings()
		elif event.keycode == KEY_ENTER or event.keycode == KEY_KP_ENTER:
			if get_viewport().gui_get_focus_owner() != chat_input:
				chat_input.grab_focus()
				get_viewport().set_input_as_handled()
		elif event.keycode == KEY_ESCAPE and get_viewport().gui_get_focus_owner() == chat_input:
			chat_input.release_focus()
			get_viewport().set_input_as_handled()

func _on_chat_submit(text: String) -> void:
	chat_input.clear()
	chat_input.release_focus()
	NetClient.send_chat(text)

func _sync_existing_chat() -> void:
	for entry in NetClient.chat_history:
		_append_chat(entry)

func _append_chat(entry: Dictionary) -> void:
	if not chat_log:
		return
	var ch := str(entry.get("ch", "all"))
	var sender := str(entry.get("from", ""))
	var msg := str(entry.get("msg", "")).replace("[", "[lb]")
	if ch == "sys":
		chat_log.append_text("[color=#fde68a]• %s[/color]\n" % msg)
	elif ch == "whisper":
		chat_log.append_text("[color=#e879f9][Sussurro %s]: %s[/color]\n" % [sender, msg])
	else:
		chat_log.append_text("[color=#93c5fd]%s:[/color] %s\n" % [sender, msg])

func _on_ws_state(_connected: bool, _txt: String) -> void:
	_refresh_status_label()

func _on_players_updated(_list: Array) -> void:
	_refresh_status_label()

func _refresh_status_label() -> void:
	if not status_label:
		return
	if GameState.offline_mode:
		status_label.text = "%s · Modo Offline" % GameState.hero_name
	else:
		var online_n := maxi(1, NetClient.online_players.size()) if NetClient.ws_connected else 0
		var st := "Online (%d no servidor)" % online_n if NetClient.ws_connected else "Conectando…"
		status_label.text = "%s [%s] · %s" % [GameState.username, GameState.role, st]

func set_prompt(text: String) -> void:
	if not prompt_label:
		return
	prompt_label.text = text
	prompt_label.visible = text != ""

## Shows the talk button while an NPC is in reach (`npc_name` = "" hides it).
func set_talk_target(npc_name: String) -> void:
	if not talk_button:
		return
	talk_button.visible = npc_name != ""
	talk_button.text = "💬 Falar com %s  (E)" % npc_name if npc_name != "" else ""
	talk_button.offset_left = -130 if npc_name != "" else -95
	talk_button.offset_right = 130 if npc_name != "" else 95

## The hero's weapon stance (only the base 3D body has one; available = false hides the badge).
func set_combat_stance(in_combat: bool, available: bool = true) -> void:
	stance_in_combat = in_combat
	stance_label.visible = available
	stance_label.modulate = Color.WHITE
	var weapon := AuraHex.find_by_id(AuraHex.WEAPONS, str(GameState.avatar_config.get("weapon", "wpn_sword")))
	var weapon_label := str(weapon.get("label", "arma"))
	stance_label.text = ("Modo ataque · %s · R guarda" if in_combat else "Modo calmo · R puxa: %s") % weapon_label
	stance_label.add_theme_color_override("font_color", Color(1.0, 0.5, 0.38) if in_combat else Color(0.72, 0.9, 1.0))

## Clicked to attack with the weapon on the back: the badge blinks with the key to press.
func flash_stance_hint() -> void:
	stance_label.visible = true
	stance_label.text = "Aperte R para puxar a arma e atacar"
	stance_label.add_theme_color_override("font_color", Color(1.0, 0.92, 0.55))
	var tween := stance_label.create_tween()
	stance_label.modulate = Color(1.4, 1.4, 1.4)
	tween.tween_property(stance_label, "modulate", Color.WHITE, 0.35)
	tween.tween_interval(1.2)
	tween.tween_callback(func(): set_combat_stance(stance_in_combat, stance_label.visible))

func set_active_camera(mode: String) -> void:
	for k in cam_buttons:
		(cam_buttons[k] as Button).modulate = Color(0.55, 0.88, 1.0) if k == mode else Color(0.85, 0.85, 0.85)

func set_active_time(mode: String) -> void:
	for k in time_buttons:
		(time_buttons[k] as Button).modulate = Color(1.0, 0.86, 0.45) if k == mode else Color(0.85, 0.85, 0.85)

func set_active_style(style_id: String) -> void:
	for k in style_buttons:
		(style_buttons[k] as Button).modulate = Color(0.95, 0.65, 1.0) if k == style_id else Color(0.85, 0.85, 0.85)

## A labelled line of buttons; pressing one emits its id.
func _add_choice_row(box: VBoxContainer, title: String, labels: Dictionary, buttons: Dictionary, chosen: Signal) -> void:
	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_END
	row.add_theme_constant_override("separation", 4)
	box.add_child(row)
	var label := Label.new()
	label.text = title
	label.add_theme_font_size_override("font_size", 12)
	row.add_child(label)
	for id: String in labels:
		var btn := _make_btn(labels[id])
		btn.pressed.connect(func(): chosen.emit(id))
		row.add_child(btn)
		buttons[id] = btn

func set_active_lighting(style_id: String) -> void:
	for k in lighting_buttons:
		(lighting_buttons[k] as Button).modulate = Color(1.0, 0.86, 0.45) if k == style_id else Color(0.85, 0.85, 0.85)

func set_active_biome(id: String) -> void:
	for k in biome_buttons:
		(biome_buttons[k] as Button).modulate = Color(0.65, 1.0, 0.72) if k == id else Color(0.85, 0.85, 0.85)

func set_active_body_variant(variant: String) -> void:
	for k in body_buttons:
		(body_buttons[k] as Button).modulate = Color(0.95, 0.74, 0.42) if k == variant else Color(0.85, 0.85, 0.85)

func set_active_class(class_id: String) -> void:
	for k in class_buttons:
		(class_buttons[k] as Button).modulate = Color(0.65, 1.0, 0.72) if k == class_id else Color(0.85, 0.85, 0.85)

func _process(delta: float) -> void:
	var dt_ms := delta * 1000.0
	if dt_ms > 0.0 and dt_ms < 2000.0:
		frame_times[head] = dt_ms
		head = (head + 1) % 60
		if count < 60:
			count += 1
		if dt_ms >= 50.0:
			stutters += 1
			last_stutter_ms = dt_ms
			stutter_flash = 3.0

	if stutter_flash > 0.0:
		stutter_flash = maxf(0.0, stutter_flash - delta)

	ui_timer += delta
	if ui_timer < 0.25 and stutter_flash <= 2.9:
		return
	ui_timer = 0.0
	if count == 0 or not fps_panel.visible:
		return

	var sum := 0.0
	var max_ms := 0.0
	for i in range(count):
		var v := frame_times[i]
		sum += v
		if v > max_ms:
			max_ms = v
	var avg_ms := sum / float(count)
	var fps: int = int(round(1000.0 / maxf(0.1, avg_ms)))
	var min_fps: int = maxi(1, int(round(1000.0 / maxf(0.1, max_ms))))

	var col := Color(0.43, 0.91, 0.72) if fps >= 50 else (Color(0.98, 0.75, 0.14) if fps >= 30 else Color(0.97, 0.44, 0.44))
	fps_label.add_theme_color_override("font_color", col)
	fps_label.text = "%d FPS · %.1f ms · %d travadas" % [fps, avg_ms, stutters]

	stutter_badge.visible = stutter_flash > 0.0
	if stutter_badge.visible:
		stutter_badge.text = "TRAVOU %.0fms" % last_stutter_ms

	var calls := int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME))
	var prims := int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME))
	stats_label.text = "min %d FPS · pico %.0f ms · %d calls · %.1fk tris" % [min_fps, max_ms, calls, prims / 1000.0]
