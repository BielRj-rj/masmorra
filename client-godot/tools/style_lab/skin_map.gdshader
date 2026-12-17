shader_type spatial;
render_mode unshaded, fog_disabled, cull_disabled;

// Flat colours for the skin check (skin_map.gd), at half brightness in the triangle's marked cells.

const int GRID = 4;
uniform vec3 open_color : source_color = vec3(1.0);
varying flat vec2 marks; // one bit per cell

void vertex() {
	marks = UV2;
}

void fragment() {
	vec2 place = clamp(COLOR.rg, 0.0, 0.9999) * float(GRID);
	ivec2 cell = ivec2(place);
	vec2 inside = fract(place);
	float row = inside.x + inside.y < 1.0 ? marks.x : marks.y;
	bool is_marked = ((int(row + 0.5) >> (cell.x * GRID + cell.y)) & 1) == 1;
	ALBEDO = is_marked ? vec3(0.21586) * step(0.5, open_color) : open_color; // 0.21586: 128 of 255 on screen
}
