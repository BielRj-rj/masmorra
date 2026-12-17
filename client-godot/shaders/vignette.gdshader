shader_type canvas_item;

// Darkens the edges of the screen, so the eye stays on the hero in the middle.

uniform float strength : hint_range(0.0, 1.0) = 0.0;

void fragment() {
	float from_middle = length((UV - 0.5) * vec2(1.25, 1.1));
	COLOR = vec4(0.0, 0.0, 0.0, smoothstep(0.28, 0.85, from_middle) * strength);
}
