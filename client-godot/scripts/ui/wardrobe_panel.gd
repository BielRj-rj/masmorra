extends CanvasLayer

## Wardrobe in Mundo 0: dresses the playable base body. Each slot (Tronco, Pernas, Pés...) shows the pieces fitted
## to the body's base (BodyWardrobe) and "Nenhum"; one piece per slot. Every piece is its own .glb bound to the
## body's skeleton, so this is also the live test of the modular wearable pipeline.
## The planar body wears whole outfits (PlayerBody.PLANAR_OUTFITS): given their names, the panel offers those instead.

signal wearable_chosen(slot: String, slug: String)
signal weapon_skin_chosen(kind: String, slug: String)
signal outfit_chosen(outfit: Dictionary)
signal planar_outfit_chosen(id: String)
signal spin_toggled(spinning: bool)
signal closed

const ACCENT := Color(0.95, 0.74, 0.42)
const NONE_LABEL := "Nenhum"

var gender: String = "m"
var outfit_names: Dictionary = {} # PlayerBody.PLANAR_OUTFITS id -> name; empty: pieces slot by slot
var outfit_buttons: Dictionary = {} # PlayerBody.PLANAR_OUTFITS id -> Button
var choice_buttons: Dictionary = {} # slot -> {slug ("" = none) -> Button}
var skin_buttons: Dictionary = {} # weapon kind -> {slug ("" = built-in model) -> Button}
var panel: PanelContainer

func _ready() -> void:
	layer = 5
	panel = PanelContainer.new()
	panel.anchor_left = 0.0
	panel.anchor_bottom = 1.0 # as tall as the window: the slots scroll between the title and the buttons
	panel.offset_left = 24.0
	panel.offset_top = 24.0
	panel.offset_bottom = -24.0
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
	subtitle.text = "Roupas feitas para o seu corpo base." + ("\nUma peça por parte do corpo." if outfit_names.is_empty() else "")
	subtitle.add_theme_font_size_override("font_size", 12)
	subtitle.add_theme_color_override("font_color", Color(0.75, 0.75, 0.82))
	column.add_child(subtitle)
	column.add_child(HSeparator.new())

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	column.add_child(scroll)
	var slots := VBoxContainer.new()
	slots.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	slots.add_theme_constant_override("separation", 6)
	scroll.add_child(slots)

	var pieces := BodyWardrobe.pieces_for(gender) if outfit_names.is_empty() else {}
	if not outfit_names.is_empty():
		_heading(slots, "Traje")
		var group := ButtonGroup.new()
		for id: String in outfit_names:
			outfit_buttons[id] = _choice(slots, group, outfit_names[id], planar_outfit_chosen.emit.bind(id))
	elif pieces.is_empty():
		var empty := Label.new()
		empty.text = "Ainda não há roupas para este corpo.\nCrie no Model Studio (aba Roupas)."
		empty.add_theme_font_size_override("font_size", 13)
		slots.add_child(empty)
	for slot: String in BodyWardrobe.SLOT_LABELS:
		if not pieces.has(slot):
			continue
		_heading(slots, str(BodyWardrobe.SLOT_LABELS[slot]))
		var group := ButtonGroup.new()
		var buttons := {}
		for piece: Dictionary in pieces[slot]:
			buttons[str(piece["slug"])] = _choice(slots, group, str(piece["name"]), wearable_chosen.emit.bind(slot, str(piece["slug"])))
		buttons[""] = _choice(slots, group, NONE_LABEL, wearable_chosen.emit.bind(slot, ""))
		choice_buttons[slot] = buttons
	for kind: String in WeaponSkins.KIND_LABELS:
		_heading(slots, str(WeaponSkins.KIND_LABELS[kind]))
		var group := ButtonGroup.new()
		var buttons := {"": _choice(slots, group, WeaponSkins.BUILT_IN_LABEL, weapon_skin_chosen.emit.bind(kind, ""))}
		for skin: Dictionary in WeaponSkins.skins_for(kind):
			buttons[skin["slug"]] = _choice(slots, group, skin["name"], weapon_skin_chosen.emit.bind(kind, skin["slug"]))
		skin_buttons[kind] = buttons

	column.add_child(HSeparator.new())
	var bulk_row := HBoxContainer.new()
	bulk_row.visible = outfit_names.is_empty()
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

## Marks the outfit worn without emitting planar_outfit_chosen.
func show_outfit(id: String) -> void:
	if outfit_buttons.has(id):
		(outfit_buttons[id] as Button).set_pressed_no_signal(true)

## Marks the chosen weapon models (kind -> slug) without emitting weapon_skin_chosen.
func show_weapon_skins(skins: Dictionary) -> void:
	for kind: String in skin_buttons:
		var buttons: Dictionary = skin_buttons[kind]
		(buttons.get(str(skins.get(kind, "")), buttons[""]) as Button).set_pressed_no_signal(true)

func _heading(column: VBoxContainer, text: String) -> void:
	var heading := Label.new()
	heading.text = text.to_upper()
	heading.add_theme_font_size_override("font_size", 11)
	heading.add_theme_color_override("font_color", Color(ACCENT, 0.8))
	column.add_child(heading)

func _choice(column: VBoxContainer, group: ButtonGroup, text: String, on_chosen: Callable) -> Button:
	var toggle := CheckBox.new()
	toggle.text = text
	toggle.button_group = group
	toggle.focus_mode = Control.FOCUS_NONE
	toggle.add_theme_font_size_override("font_size", 15)
	toggle.toggled.connect(func(on: bool) -> void:
		if on:
			on_chosen.call())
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
