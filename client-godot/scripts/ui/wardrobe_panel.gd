extends CanvasLayer

## Wardrobe in Mundo 0: puts each clothing and armor piece of the 3D hero on or off. Every piece is its own .glb bound to the
## base body's skeleton, so this is also the live test of the modular armor pipeline.

signal piece_toggled(piece: String, worn: bool)
signal spin_toggled(spinning: bool)
signal closed
signal outfit_chosen(outfit: Dictionary)

const ACCENT := Color(0.95, 0.74, 0.42)

var piece_buttons: Dictionary = {} # piece id -> CheckButton
var panel: PanelContainer

func _ready() -> void:
	layer = 5
	panel = PanelContainer.new()
	panel.anchor_left = 0.0
	panel.anchor_top = 0.5
	panel.anchor_bottom = 0.5
	panel.offset_left = 24.0
	panel.grow_vertical = Control.GROW_DIRECTION_BOTH # sized by its content, centered on the left edge
	panel.custom_minimum_size = Vector2(280, 0)
	panel.add_theme_stylebox_override("panel", _panel_style())
	add_child(panel)

	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation", 6)
	panel.add_child(column)
	var title := Label.new()
	title.text = "Guarda-roupa"
	title.add_theme_font_size_override("font_size", 22)
	title.add_theme_color_override("font_color", ACCENT)
	column.add_child(title)
	var subtitle := Label.new()
	subtitle.text = "Cada peça é um arquivo .glb próprio,\npreso no esqueleto do corpo.\nSem nada, fica a roupa de baixo."
	subtitle.add_theme_font_size_override("font_size", 12)
	subtitle.add_theme_color_override("font_color", Color(0.75, 0.75, 0.82))
	column.add_child(subtitle)
	column.add_child(HSeparator.new())

	var groups := HeroWardrobe.groups()
	for group: String in groups:
		var heading := Label.new()
		heading.text = group.to_upper()
		heading.add_theme_font_size_override("font_size", 11)
		heading.add_theme_color_override("font_color", Color(ACCENT, 0.8))
		column.add_child(heading)
		var labels: Dictionary = groups[group]
		for piece: String in labels:
			var toggle := CheckButton.new()
			toggle.text = labels[piece]
			toggle.focus_mode = Control.FOCUS_NONE
			toggle.add_theme_font_size_override("font_size", 15)
			toggle.toggled.connect(func(on: bool) -> void: piece_toggled.emit(piece, on))
			column.add_child(toggle)
			piece_buttons[piece] = toggle

	var outfits := HeroWardrobe.studio_outfits()
	if not outfits.is_empty():
		var heading := Label.new()
		heading.text = "CONJUNTOS DO MODEL STUDIO"
		heading.add_theme_font_size_override("font_size", 11)
		heading.add_theme_color_override("font_color", Color(ACCENT, 0.8))
		column.add_child(heading)
		for outfit_name: String in outfits:
			var outfit: Dictionary = outfits[outfit_name]
			column.add_child(_button(outfit_name, func() -> void: outfit_chosen.emit(outfit)))

	column.add_child(HSeparator.new())
	var bulk_row := HBoxContainer.new()
	bulk_row.add_theme_constant_override("separation", 6)
	column.add_child(bulk_row)
	bulk_row.add_child(_button("Vestir tudo", func() -> void: _set_all(true)))
	bulk_row.add_child(_button("Tirar tudo", func() -> void: _set_all(false)))
	var spin := CheckButton.new()
	spin.text = "Girar o herói"
	spin.focus_mode = Control.FOCUS_NONE
	spin.toggled.connect(func(on: bool) -> void: spin_toggled.emit(on))
	column.add_child(spin)
	column.add_child(_button("Fechar  [E / Esc]", func() -> void: closed.emit()))

## Shows which pieces are worn without emitting piece_toggled.
func show_worn(worn: Array) -> void:
	for piece: String in piece_buttons:
		piece_buttons[piece].set_pressed_no_signal(worn.has(piece))

func _set_all(on: bool) -> void:
	for piece: String in piece_buttons:
		if piece_buttons[piece].button_pressed != on:
			piece_buttons[piece].button_pressed = on # emits toggled -> piece_toggled

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		closed.emit()

func _button(text: String, action: Callable) -> Button:
	var button := Button.new()
	button.text = text
	button.focus_mode = Control.FOCUS_NONE
	button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	button.pressed.connect(action)
	return button

func _panel_style() -> StyleBoxFlat:
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.07, 0.06, 0.1, 0.92)
	style.border_color = Color(ACCENT, 0.55)
	style.set_border_width_all(1)
	style.set_corner_radius_all(12)
	style.set_content_margin_all(16)
	return style
