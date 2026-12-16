shader_type canvas_item;

/** Screen look applied on top of the 3D render: 0 none, 1 painted (Kuwahara), 2 noir (ink + red accent), 3 pixel palette. */
uniform int mode = 0;
uniform float color_levels = 10.0;
uniform float paint_radius = 4.0;
uniform float vignette = 0.25;

vec3 painted(sampler2D source, vec2 uv, vec2 texel) {
	// Kuwahara: every pixel takes the mean of its calmest quadrant, which flattens detail into brush strokes.
	vec3 best = vec3(0.0);
	float best_variance = 1e9;
	int radius = int(paint_radius);
	for (int quadrant = 0; quadrant < 4; quadrant++) {
		vec2 direction = vec2(quadrant % 2 == 0 ? -1.0 : 1.0, quadrant < 2 ? -1.0 : 1.0);
		vec3 sum = vec3(0.0);
		vec3 squares = vec3(0.0);
		float count = 0.0;
		for (int x = 0; x <= radius; x++) {
			for (int y = 0; y <= radius; y++) {
				vec3 color = texture(source, uv + vec2(float(x), float(y)) * direction * texel).rgb;
				sum += color;
				squares += color * color;
				count += 1.0;
			}
		}
		vec3 mean = sum / count;
		vec3 spread = squares / count - mean * mean;
		float variance = spread.r + spread.g + spread.b;
		if (variance < best_variance) {
			best_variance = variance;
			best = mean;
		}
	}
	return best;
}

vec3 noir(vec3 color) {
	float luma = dot(color, vec3(0.299, 0.587, 0.114));
	float ink = smoothstep(0.1, 0.62, luma);
	ink = floor(ink * 4.0 + 0.5) / 4.0;
	float redness = smoothstep(0.18, 0.4, color.r - max(color.g, color.b)) * step(0.12, color.r);
	return mix(vec3(ink) * vec3(1.0, 0.98, 0.94), vec3(0.86, 0.08, 0.12) * (0.55 + luma), redness);
}

void fragment() {
	vec3 color = texture(TEXTURE, UV).rgb;
	if (mode == 1) {
		color = painted(TEXTURE, UV, TEXTURE_PIXEL_SIZE);
		color = mix(vec3(dot(color, vec3(0.3, 0.59, 0.11))), color, 1.12);
	} else if (mode == 2) {
		color = noir(color);
	} else if (mode == 3) {
		// Quantize in a perceptual curve so dark gradients (night, fog) do not band into rings.
		color = pow(floor(sqrt(color) * color_levels + 0.5) / color_levels, vec3(2.0));
	}
	vec2 centered = UV - 0.5;
	color *= 1.0 - vignette * smoothstep(0.35, 0.85, length(centered * vec2(1.0, 0.75)) * 1.4);
	COLOR = vec4(color, 1.0);
}
