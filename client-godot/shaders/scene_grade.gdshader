shader_type canvas_item;

// Pulls the whole picture toward one family of colours (dark, middle and light tone), as each place in a stylized game has its
// own. Strong reds stay out of it, so the accent on the characters keeps standing out. The picture stays sharp.

uniform sampler2D screen : hint_screen_texture, filter_nearest, repeat_disable;
uniform vec3 dark_tone : source_color = vec3(0.07, 0.11, 0.17);
uniform vec3 middle_tone : source_color = vec3(0.5, 0.5, 0.47);
uniform vec3 light_tone : source_color = vec3(1.0, 0.95, 0.86);
uniform float strength : hint_range(0.0, 1.0) = 0.3;

void fragment() {
	vec3 color = textureLod(screen, SCREEN_UV, 0.0).rgb;
	float value = dot(color, vec3(0.299, 0.587, 0.114));
	vec3 tone = value < 0.5 ? mix(dark_tone, middle_tone, value * 2.0) : mix(middle_tone, light_tone, value * 2.0 - 1.0);
	float red_accent = smoothstep(0.14, 0.34, color.r - max(color.g, color.b) * 1.25);
	COLOR = vec4(mix(color, tone, strength * (1.0 - red_accent * 0.85)), 1.0);
}
