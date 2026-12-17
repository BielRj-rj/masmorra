shader_type spatial;
render_mode cull_disabled; // hair packs mirror half the model with its faces turned inside out

// Recolors a hair wearable: keeps the light and shade of its locks (texture luminance, normalized by the texture's
// average so black and blond hair tint alike) and takes the hue from hair_color. Saturated details that are not
// hair (a red cloth tie, a metal clasp) keep their own color.

uniform sampler2D albedo_texture : source_color, filter_linear_mipmap, repeat_enable;
uniform vec4 hair_color : source_color = vec4(0.55, 0.34, 0.22, 1.0);
uniform float average_luminance = 0.3; // of the hair pixels, measured on load
uniform float detail_saturation = 0.85; // above this a pixel keeps its own color (brown hair sits near 0.6)

float luminance(vec3 c) {
	return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

float saturation(vec3 c) {
	float high = max(c.r, max(c.g, c.b));
	float low = min(c.r, min(c.g, c.b));
	return high > 0.0001 ? (high - low) / high : 0.0;
}

void fragment() {
	vec3 source = texture(albedo_texture, UV).rgb;
	float shade = clamp(luminance(source) / max(average_luminance, 0.02), 0.15, 1.8);
	vec3 tinted = hair_color.rgb * shade;
	float keep = smoothstep(detail_saturation, detail_saturation + 0.15, saturation(source));
	ALBEDO = mix(tinted, source, keep);
	ROUGHNESS = 0.62;
	SPECULAR = 0.35;
}
