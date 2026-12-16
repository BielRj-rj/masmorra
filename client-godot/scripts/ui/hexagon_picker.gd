extends Control

## Controle vetorial interativo do Hexágono de 6 Auras (100% / 80% / 60% / 40%).
## The types share one neutral look (a type is not a color); the efficiency shape is drawn in the player's own aura
## color (GameState.avatar_config "aura_color").

const AuraHex := preload("res://scripts/data/aura_hexagon.gd")

signal aura_selected(index: int)

const NEUTRAL_NODE := Color(0.78, 0.82, 0.9)

var selected_index: int = 0
var vertex_positions: Array[Vector2] = []

func _ready() -> void:
	custom_minimum_size = Vector2(280, 270)
	mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND

func set_selected(idx: int) -> void:
	selected_index = posmod(idx, 6)
	queue_redraw()

func _compute_vertices() -> void:
	vertex_positions.clear()
	var c := size * 0.5
	var r := minf(size.x, size.y) * 0.34
	for i in range(6):
		var a := -PI * 0.5 + float(i) * (TAU / 6.0)
		vertex_positions.append(c + Vector2(cos(a), sin(a)) * r)

func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		_compute_vertices()
		var best_i := -1
		var best_d := 44.0
		for i in range(vertex_positions.size()):
			var d: float = (event as InputEventMouseButton).position.distance_to(vertex_positions[i])
			if d < best_d:
				best_d = d
				best_i = i
		if best_i >= 0:
			selected_index = best_i
			queue_redraw()
			aura_selected.emit(selected_index)

func _draw() -> void:
	_compute_vertices()
	if vertex_positions.size() < 6:
		return
	var c := size * 0.5
	var sel_col := AuraHex.aura_color(GameState.avatar_config)

	# Fundo poligonal sutil
	draw_colored_polygon(PackedVector2Array(vertex_positions), Color(sel_col.r, sel_col.g, sel_col.b, 0.08))

	# Polígono de eficiência (100/80/60/40%) preenchido
	var eff_pts := PackedVector2Array()
	for i in range(6):
		var eff := AuraHex.efficiency(selected_index, i)
		eff_pts.append(c.lerp(vertex_positions[i], eff))
	draw_colored_polygon(eff_pts, Color(sel_col.r, sel_col.g, sel_col.b, 0.24))

	# Arestas externas e raios
	for i in range(6):
		var p1 := vertex_positions[i]
		var p2 := vertex_positions[(i + 1) % 6]
		draw_line(p1, p2, Color(0.55, 0.65, 0.82, 0.45), 2.0, true)
		draw_line(c, p1, Color(0.45, 0.55, 0.72, 0.22), 1.0, true)
		draw_line(eff_pts[i], eff_pts[(i + 1) % 6], sel_col, 2.2, true)

	# Nós e textos de eficiência
	var font := ThemeDB.fallback_font
	for i in range(6):
		var a := AuraHex.get_aura(i)
		var col: Color = sel_col if i == selected_index else NEUTRAL_NODE
		var p := vertex_positions[i]
		var is_sel := (i == selected_index)
		var eff_pct := int(round(AuraHex.efficiency(selected_index, i) * 100.0))

		if is_sel:
			draw_circle(p, 19.0, Color(col.r, col.g, col.b, 0.28))
		draw_circle(p, 13.0 if is_sel else 10.0, col)
		draw_arc(p, 13.0 if is_sel else 10.0, 0.0, TAU, 24, Color.WHITE if is_sel else Color(0.1, 0.12, 0.18), 2.0, true)

		var out_dir := (p - c).normalized()
		var lbl_pos := p + out_dir * 30.0
		var name_str := str(a["name"])
		var pct_str := "%d%%" % eff_pct
		var nw := font.get_string_size(name_str, HORIZONTAL_ALIGNMENT_CENTER, -1, 11).x
		var pw := font.get_string_size(pct_str, HORIZONTAL_ALIGNMENT_CENTER, -1, 10).x
		draw_string(font, Vector2(lbl_pos.x - nw * 0.5, lbl_pos.y), name_str, HORIZONTAL_ALIGNMENT_LEFT, -1, 11, col if is_sel else Color(0.88, 0.92, 0.98))
		draw_string(font, Vector2(lbl_pos.x - pw * 0.5, lbl_pos.y + 13.0), pct_str, HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color(1.0, 0.94, 0.65) if is_sel else Color(0.68, 0.74, 0.84))
