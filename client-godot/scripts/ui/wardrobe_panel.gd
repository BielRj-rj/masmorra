extends CanvasLayer

## Wardrobe in Mundo 0: dresses the playable base body. Each slot (Tronco, Pernas, Pés...) shows the pieces fitted
## to the body's base (BodyWardrobe) and "Nenhum"; one piece per slot. Every piece is its own .glb bound to the
## body's skeleton, so this is also the live test of the modular wearable pipeline.

signal wearable_chosen(slot: String, slug: String)
signal outfit_chosen(outfit: Dictionary)
signal spin_toggled(spinning: bool)
signal closed

const ACCENT := Color(0.95, 0.74, 0.42)
const NONE_LABEL := "Nenhum"

var gender: String = "m"
var choice_buttons: Dictionary = {} # slot -> {slug ("" = none) -> Button}
var panel: PanelContainer

func _ready() -> void:
	layer = 5
	panel = PanelContainer.new()
	panel.anchor_left = 0.0
	panel.anchor_top = 0.5
	panel.anchor_bottom = 0.5
	panel.offset_left = 24.0
	panel.grow_vertical = Control.GROW_DIRECTION_BOTH # sized by its content, centered on the left edge
	panel.custom_minimum_size = Vector2(300, 0)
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
	subtitle.text = "Roupas feitas para o seu corpo base.\nUma peça por parte do corpo."
	subtitle.add_theme_font_size_override("font_size", 12)
	subtitle.add_theme_color_override("font_color", Color(0.75, 0.75, 0.82))
	column.add_child(subtitle)
	column.add_child(HSeparator.new())

	var pieces := BodyWardrobe.pieces_for(gender)
	if pieces.is_empty():
		var empty := Label.new()
		empty.text = "Ainda não há roupas para este corpo.\nCrie no Model Studio (aba Roupas)."
		empty.add_theme_font_size_override("font_size", 13)
		column.add_child(empty)
	for slot: String in BodyWardrobe.SLOT_LABELS:
		if not pieces.has(slot):
			continue
		var heading := Label.new()
		heading.text = str(BodyWardrobe.SLOT_LABELS[slot]).to_upper()
		heading.add_theme_font_size_override("font_size", 11)
		heading.add_theme_color_override("font_color", Color(ACCENT, 0.8))
		column.add_child(heading)
		var group := ButtonGroup.new()
		var buttons := {}
		for piece: Dictionary in pieces[slot]:
			buttons[str(piece["slug"])] = _choice(column, group, str(piece["name"]), slot, str(piece["slug"]))
		buttons[""] = _choice(column, group, NONE_LABEL, slot, "")
		choice_buttons[slot] = buttons

	column.add_child(HSeparator.new())
	var bulk_row := HBoxContainer.new()
	bulk_row.add_theme_constant_override("separation", 6)
	column.add_child(bulk_row)
	bulk_row.add_child(_button("Roupa inicial", func() -> void: outfit_chosen.emit(BodyWardrobe.starter_outfit(gender))))
	bulk_row.add_child(_button("Tirar tudo", func() -> void: outfit_chosen.emit({})))
	var spin := CheckButton.new()
	spin.text = "Girar o herói"
	spin.focus_mode = Control.FOCUS_NONE
	spin.toggled.connect(func(on: bool) -> void: spin_toggled.emit(on))
	column.add_child(spin)
	column.add_child(_button("Fechar  [E / Esc]", func() -> void: closed.emit()))

## Marks what is worn (slot -> slug) without emitting wearable_chosen.
func show_worn(outfit: Dictionary) -> void:
	for slot: String in choice_buttons:
		var buttons: Dictionary = choice_buttons[slot]
		var slug := str(outfit.get(slot, ""))
		(buttons.get(slug, buttons[""]) as Button).set_pressed_no_signal(true)

func _choice(column: VBoxContainer, group: ButtonGroup, text: String, slot: String, slug: String) -> Button:
	var toggle := CheckBox.new()
	toggle.text = text
	toggle.button_group = group
	toggle.focus_mode = Control.FOCUS_NONE
	toggle.add_theme_font_size_override("font_size", 15)
	toggle.toggled.connect(func(on: bool) -> void:
		if on:
			wearable_chosen.emit(slot, slug))
	column.add_child(toggle)
	return toggle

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
