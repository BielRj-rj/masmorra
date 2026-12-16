shader_type canvas_item;
render_mode blend_disabled, unshaded;

// Downsamples the linear, premultiplied 3D render and turns it into straight-alpha sRGB,
// so sprites have no dark fringe when the game blends them.
uniform sampler2D source : filter_nearest;
uniform int factor = 2;
/** Pixel art: binary alpha and a reduced number of tones per channel. */
uniform bool hard_alpha = false;
uniform int color_levels = 0;

vec3 to_srgb(vec3 linear) {
	return mix(1.055 * pow(linear, vec3(1.0 / 2.4)) - 0.055, linear * 12.92, lessThan(linear, vec3(0.0031308)));
}

void fragment() {
	ivec2 origin = ivec2(FRAGCOORD.xy) * factor;
	vec4 sum = vec4(0.0);
	for (int y = 0; y < factor; y++) {
		for (int x = 0; x < factor; x++) {
			sum += texelFetch(source, origin + ivec2(x, y), 0);
		}
	}
	sum /= float(factor * factor);
	vec3 color = to_srgb(clamp(sum.rgb / max(sum.a, 0.0001), 0.0, 1.0));
	if (color_levels > 1) {
		color = floor(color * float(color_levels - 1) + 0.5) / float(color_levels - 1);
	}
	bool empty = sum.a < (hard_alpha ? 0.5 : 0.004);
	COLOR = empty ? vec4(0.0) : vec4(color, hard_alpha ? 1.0 : min(sum.a, 1.0));
}
