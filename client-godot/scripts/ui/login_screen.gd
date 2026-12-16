extends Control

## Tela de Login conectada ao servidor Node.js (POST /api/login, /api/register, /api/ping)
## com fallback instantâneo para Modo Offline (Lobby + Mundo 0).

var url_input: LineEdit
var user_input: LineEdit
var pass_input: LineEdit
var class_opt: OptionButton
var ping_label: Label
var err_label: Label
var login_btn: Button
var reg_btn: Button

const CLASS_LIST := [
	["guerreiro", "Guerreiro"],
	["mago", "Mago"],
	["arqueiro", "Arqueiro"],
	["assassino", "Assassino"],
	["curandeiro", "Curandeiro"],
]

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	_build_ui()
	NetClient.ping_finished.connect(_on_ping)
	NetClient.auth_finished.connect(_on_auth)
	NetClient.ping_server()

func _build_ui() -> void:
	var bg := ColorRect.new()
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.color = Color(0.06, 0.08, 0.14)
	add_child(bg)

	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(center)

	var card := PanelContainer.new()
	card.custom_minimum_size = Vector2(400, 0)
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.10, 0.13, 0.21, 0.96)
	sb.border_color = Color(0.45, 0.60, 0.95, 0.35)
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(14)
	sb.set_content_margin_all(24)
	card.add_theme_stylebox_override("panel", sb)
	center.add_child(card)

	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 10)
	card.add_child(v)

	var title := Label.new()
	title.text = "MASMORRA"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 32)
	title.add_theme_color_override("font_color", Color(1.0, 0.89, 0.56))
	v.add_child(title)

	var sub := Label.new()
	sub.text = "Reinos de Valdoria · Cliente Godot 4.8 (v3-godot)"
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sub.add_theme_font_size_override("font_size", 12)
	sub.add_theme_color_override("font_color", Color(0.72, 0.80, 0.94))
	v.add_child(sub)

	ping_label = Label.new()
	ping_label.text = "Verificando servidor…"
	ping_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	ping_label.add_theme_font_size_override("font_size", 12)
	ping_label.add_theme_color_override("font_color", Color(0.95, 0.82, 0.38))
	v.add_child(ping_label)

	var url_row := HBoxContainer.new()
	url_row.add_theme_constant_override("separation", 6)
	v.add_child(url_row)
	url_input = LineEdit.new()
	url_input.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	url_input.text = GameState.server_url
	url_input.placeholder_text = "http://localhost:8085"
	url_row.add_child(url_input)
	var test_btn := Button.new()
	test_btn.text = "Testar"
	test_btn.pressed.connect(func():
		GameState.server_url = url_input.text.strip_edges()
		GameState.save_settings()
		ping_label.text = "Testando…"
		NetClient.ping_server()
	)
	url_row.add_child(test_btn)

	user_input = LineEdit.new()
	user_input.placeholder_text = "Usuário (ex: vitor)"
	user_input.text = GameState.username if GameState.username != "offline" else ""
	user_input.max_length = 16
	v.add_child(user_input)

	pass_input = LineEdit.new()
	pass_input.placeholder_text = "Senha"
	pass_input.secret = true
	pass_input.max_length = 64
	pass_input.text_submitted.connect(func(_t: String): _submit("/api/login"))
	v.add_child(pass_input)

	var cls_row := HBoxContainer.new()
	cls_row.add_theme_constant_override("separation", 8)
	v.add_child(cls_row)
	var cls_lbl := Label.new()
	cls_lbl.text = "Classe:"
	cls_row.add_child(cls_lbl)
	class_opt = OptionButton.new()
	class_opt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var sel_idx := 0
	for i in range(CLASS_LIST.size()):
		class_opt.add_item(CLASS_LIST[i][1])
		if CLASS_LIST[i][0] == GameState.hero_class:
			sel_idx = i
	class_opt.select(sel_idx)
	cls_row.add_child(class_opt)

	err_label = Label.new()
	err_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	err_label.autowrap_mode = TextServer.AUTOWRAP_WORD
	err_label.add_theme_font_size_override("font_size", 12)
	err_label.add_theme_color_override("font_color", Color(1.0, 0.45, 0.45))
	v.add_child(err_label)

	login_btn = Button.new()
	login_btn.text = "Entrar no Reino (Online)"
	login_btn.custom_minimum_size = Vector2(0, 38)
	login_btn.pressed.connect(func(): _submit("/api/login"))
	v.add_child(login_btn)

	reg_btn = Button.new()
	reg_btn.text = "Criar Conta Nova"
	reg_btn.pressed.connect(func(): _submit("/api/register"))
	v.add_child(reg_btn)

	var sep := HSeparator.new()
	v.add_child(sep)

	var off_btn := Button.new()
	off_btn.text = "Entrar Offline (Lobby + Mundo 0)"
	off_btn.pressed.connect(_enter_offline)
	v.add_child(off_btn)

func _selected_class() -> String:
	var idx := clampi(class_opt.selected, 0, CLASS_LIST.size() - 1)
	return CLASS_LIST[idx][0]

func _submit(endpoint: String) -> void:
	GameState.server_url = url_input.text.strip_edges()
	GameState.hero_class = _selected_class()
	GameState.save_settings()
	var u := user_input.text.strip_edges()
	var p := pass_input.text
	if u.length() < 3 or p.length() < 4:
		err_label.text = "Informe usuário (3+ letras) e senha (4+ caracteres)."
		return
	err_label.text = ""
	login_btn.disabled = true
	reg_btn.disabled = true
	NetClient.authenticate(endpoint, u, p)

func _enter_offline() -> void:
	GameState.set_offline(_selected_class())
	get_tree().change_scene_to_file("res://scenes/character_creator.tscn")

## The server started by iniciar.bat listens on 8080; the dev server on 8085. Try the other one once before giving up.
const LOCAL_SERVER_URLS := ["http://localhost:8085", "http://localhost:8080"]
var _tried_other_local_port := false

func _on_ping(ok: bool, version: String, err: String) -> void:
	var url := GameState.server_url.strip_edges().trim_suffix("/")
	if not ok and not _tried_other_local_port and url in LOCAL_SERVER_URLS:
		_tried_other_local_port = true
		GameState.server_url = LOCAL_SERVER_URLS[1 - LOCAL_SERVER_URLS.find(url)]
		url_input.text = GameState.server_url
		NetClient.ping_server()
		return
	if ok:
		ping_label.text = "● Servidor online (%s)" % version
		ping_label.add_theme_color_override("font_color", Color(0.43, 0.91, 0.72))
	else:
		ping_label.text = "● %s (use Modo Offline ou confira a URL)" % err
		ping_label.add_theme_color_override("font_color", Color(0.98, 0.65, 0.35))

func _on_auth(ok: bool, err_msg: String) -> void:
	login_btn.disabled = false
	reg_btn.disabled = false
	if not ok:
		err_label.text = err_msg
		return
	if not GameState.account.data.has("lastCls"):
		GameState.select_hero_class(_selected_class()) # new account: start with the class picked here
	NetClient.connect_realtime()
	get_tree().change_scene_to_file("res://scenes/character_creator.tscn")
