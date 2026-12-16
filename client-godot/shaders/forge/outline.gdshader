shader_type spatial;
render_mode unshaded, cull_front, shadows_disabled;

uniform float width = 0.008;
uniform vec3 color : source_color = vec3(0.07, 0.05, 0.10);

void vertex() {
	VERTEX += NORMAL * width;
}

void fragment() {
	ALBEDO = color;
}
