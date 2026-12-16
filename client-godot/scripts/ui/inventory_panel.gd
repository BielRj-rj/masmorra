class_name InventoryPanel
extends PanelContainer

## Hero / Bag panel (I): the three equipment slots of the account save and every item of the hero's class, best
## first, with the same names, rarities and stats as the Web client. Equipping is saved to the account at once.
## Rarity is written next to the color, never shown by color alone.

signal closed()

const FONT_SIZE := 15

## uid -> row (HBoxContainer), for every item listed.
var item_rows: Dictionary = {}
## slot -> name of the equipped item ("" when the slot is empty).
var equipped_names: Dictionary = {}

var _title: Label
var _slots_box: VBoxContainer
var _items_box: VBoxContainer

func _ready() -> void:
	visible = false
	set_anchors_preset(Control.PRESET_CENTER)
	offset_left = -320
	offset_right = 320
	offset_top = -270
	offset_bottom = 270
	mouse_filter = Control.MOUSE_FILTER_STOP
	var box := StyleBoxFlat.new()
	box.bg_color = Color(0.06, 0.07, 0.13, 0.96)
	box.border_color = Color(0.55, 0.8, 1.0, 0.7)
	box.set_border_width_all(2)
	box.set_corner_radius_all(14)
	box.set_content_margin_all(14)
	add_theme_stylebox_override("panel", box)

	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation", 8)
	add_child(column)

	var header := HBoxContainer.new()
	column.add_child(header)
	_title = Label.new()
	_title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_title.add_theme_font_size_override("font_size", 19)
	_title.add_theme_color_override("font_color", Color(1.0, 0.88, 0.55))
	header.add_child(_title)
	var close_btn := Button.new()
	close_btn.text = "Fechar ✕  (I)"
	close_btn.custom_minimum_size = Vector2(130, 36)
	close_btn.pressed.connect(close)
	header.add_child(close_btn)

	column.add_child(_section_label("Equipado"))
	_slots_box = VBoxContainer.new()
	column.add_child(_slots_box)
	column.add_child(_section_label("Mochila"))
	var scroll := ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(0, 250)
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	column.add_child(scroll)
	_items_box = VBoxContainer.new()
	_items_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(_items_box)

	GameState.account_changed.connect(func(): if visible: refresh())

func _section_label(text: String) -> Label:
	var lbl := Label.new()
	lbl.text = text
	lbl.add_theme_font_size_override("font_size", 13)
	lbl.add_theme_color_override("font_color", Color(0.65, 0.78, 1.0))
	return lbl

func toggle() -> void:
	if visible:
		close()
	else:
		open()

func open() -> void:
	visible = true
	refresh()

func close() -> void:
	if not visible:
		return
	visible = false
	closed.emit()

## Equips the listed item `uid` (same as pressing its button). False when it is not in the bag.
func equip_from_row(uid: String) -> bool:
	for slot in ItemCatalog.EQUIP_SLOTS:
		for item: Dictionary in GameState.account.items_for_slot(slot):
			if str(item.get("u", "")) == uid:
				var ok := GameState.equip_item(slot, uid)
				refresh()
				return ok
	return false

func refresh() -> void:
	var account := GameState.account
	var cls := GameState.hero_class
	_title.text = "🎒 %s · %s Nv %d" % [GameState.hero_name, AccountSave.CLASS_NAMES.get(cls, cls), account.level()]
	for child in _slots_box.get_children():
		child.queue_free()
	for child in _items_box.get_children():
		child.queue_free()
	item_rows.clear()
	equipped_names.clear()

	for slot: String in ItemCatalog.EQUIP_SLOTS:
		var item := account.equipped_item(slot)
		equipped_names[slot] = ItemCatalog.display_name(item, cls) if not item.is_empty() else ""
		var line := Label.new()
		line.add_theme_font_size_override("font_size", FONT_SIZE)
		if item.is_empty():
			line.text = "%s %s: (vazio)" % [ItemCatalog.SLOT_ICONS[slot], ItemCatalog.SLOT_LABELS[slot]]
			line.add_theme_color_override("font_color", Color(0.6, 0.6, 0.66))
		else:
			line.text = "%s %s: %s  [%s]" % [ItemCatalog.SLOT_ICONS[slot], ItemCatalog.SLOT_LABELS[slot], equipped_names[slot], ItemCatalog.rarity_label(item)]
			line.add_theme_color_override("font_color", ItemCatalog.rarity_color(item))
		_slots_box.add_child(line)

	var any := false
	for slot: String in ItemCatalog.EQUIP_SLOTS:
		var equipped_uid := str(account.equipped_item(slot).get("u", ""))
		for item: Dictionary in account.items_for_slot(slot):
			any = true
			_items_box.add_child(_item_row(item, slot, cls, str(item.get("u", "")) == equipped_uid))
	if not any:
		var empty := Label.new()
		empty.text = "Mochila vazia. Os itens que você ganhar nos mundos aparecem aqui (Web e Godot usam a mesma conta)."
		empty.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		empty.custom_minimum_size = Vector2(580, 0)
		empty.add_theme_color_override("font_color", Color(0.75, 0.78, 0.86))
		_items_box.add_child(empty)

func _item_row(item: Dictionary, slot: String, cls: String, is_equipped: bool) -> HBoxContainer:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	var info := VBoxContainer.new()
	info.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var name_lbl := Label.new()
	name_lbl.text = "%s %s  [%s]" % [ItemCatalog.SLOT_ICONS[slot], ItemCatalog.display_name(item, cls), ItemCatalog.rarity_label(item)]
	name_lbl.add_theme_font_size_override("font_size", FONT_SIZE)
	name_lbl.add_theme_color_override("font_color", ItemCatalog.rarity_color(item))
	info.add_child(name_lbl)
	var stats := Label.new()
	stats.text = ItemCatalog.stat_summary(item)
	stats.add_theme_font_size_override("font_size", 12)
	stats.add_theme_color_override("font_color", Color(0.8, 0.84, 0.95))
	info.add_child(stats)
	row.add_child(info)
	var btn := Button.new()
	btn.custom_minimum_size = Vector2(120, 36)
	var uid := str(item.get("u", ""))
	if is_equipped:
		btn.text = "✓ Equipado"
		btn.disabled = true
	else:
		btn.text = "Equipar"
		btn.pressed.connect(func(): equip_from_row(uid))
	row.add_child(btn)
	item_rows[uid] = row
	return row

func _input(event: InputEvent) -> void:
	if not visible or not (event is InputEventKey) or not event.pressed or event.echo:
		return
	if event.keycode == KEY_ESCAPE or event.keycode == KEY_I:
		close()
		get_viewport().set_input_as_handled()
