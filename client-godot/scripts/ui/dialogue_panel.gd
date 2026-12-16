class_name DialoguePanel
extends PanelContainer

## Dialogue balloon of the Lobby NPCs: speaker, line, and Next / Close buttons. Works with the mouse, with the
## keyboard (E, Enter or Space go on; Esc closes) and with touch (big buttons).

signal closed()

const FONT_SIZE := 17

var speaker_label: Label
var text_label: Label
var next_button: Button
var close_button: Button
var _lines: PackedStringArray = []
var _index: int = 0

func _ready() -> void:
	visible = false
	set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	offset_left = -330
	offset_right = 330
	offset_top = -250
	offset_bottom = -100
	mouse_filter = Control.MOUSE_FILTER_STOP
	var box := StyleBoxFlat.new()
	box.bg_color = Color(0.07, 0.06, 0.12, 0.94)
	box.border_color = Color(1.0, 0.84, 0.45, 0.85)
	box.set_border_width_all(2)
	box.set_corner_radius_all(14)
	box.set_content_margin_all(14)
	add_theme_stylebox_override("panel", box)

	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation", 8)
	add_child(column)

	speaker_label = Label.new()
	speaker_label.add_theme_font_size_override("font_size", FONT_SIZE)
	speaker_label.add_theme_color_override("font_color", Color(1.0, 0.86, 0.5))
	column.add_child(speaker_label)

	text_label = Label.new()
	text_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	text_label.custom_minimum_size = Vector2(620, 48)
	text_label.add_theme_font_size_override("font_size", FONT_SIZE)
	text_label.add_theme_color_override("font_color", Color(0.96, 0.96, 1.0))
	column.add_child(text_label)

	var buttons := HBoxContainer.new()
	buttons.alignment = BoxContainer.ALIGNMENT_END
	buttons.add_theme_constant_override("separation", 8)
	column.add_child(buttons)
	next_button = _make_button("Próximo ▸  (E)")
	next_button.pressed.connect(advance)
	buttons.add_child(next_button)
	close_button = _make_button("Fechar ✕  (Esc)")
	close_button.pressed.connect(close)
	buttons.add_child(close_button)

func _make_button(text: String) -> Button:
	var btn := Button.new()
	btn.text = text
	btn.custom_minimum_size = Vector2(150, 40)
	btn.add_theme_font_size_override("font_size", 15)
	return btn

func open(npc: TownNpc) -> void:
	_lines = npc.lines
	_index = 0
	speaker_label.text = "%s · %s" % [npc.display_name, npc.role_label]
	visible = true
	_show_line()

## Next line, or close after the last one.
func advance() -> void:
	if not visible:
		return
	_index += 1
	if _index >= _lines.size():
		close()
	else:
		_show_line()

func close() -> void:
	if not visible:
		return
	visible = false
	closed.emit()

func _show_line() -> void:
	text_label.text = _lines[_index] if _index < _lines.size() else ""
	var last := _index >= _lines.size() - 1
	next_button.text = "Tchau ▸  (E)" if last else "Próximo ▸  (E)"
	next_button.grab_focus()

func _input(event: InputEvent) -> void:
	if not visible or not (event is InputEventKey) or not event.pressed or event.echo:
		return
	match event.keycode:
		KEY_ESCAPE:
			close()
		KEY_E, KEY_ENTER, KEY_KP_ENTER, KEY_SPACE:
			advance()
		_:
			return
	get_viewport().set_input_as_handled()
