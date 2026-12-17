shader_type spatial;
render_mode cull_disabled, depth_prepass_alpha;

// Leaves, grass and flowers of the realistic biome: cut-out pictures that let sunlight through and sway in the wind
// (nothing at the ground, most at the top).

uniform sampler2D color_texture : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D normal_texture : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform vec3 tint : source_color = vec3(1.0);
uniform float brightness = 1.35;
uniform float cutoff = 0.32;
uniform float sway_metres = 0.05; // at sway_height
uniform float sway_height = 1.0;
uniform float translucency = 0.35;

varying float shade_variation;

void vertex() {
	vec3 root = MODEL_MATRIX[3].xyz;
	vec3 world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float height = clamp((world.y - root.y) / sway_height, 0.0, 1.5);
	float gust = sin(TIME * 0.9 + root.x * 0.21 + root.z * 0.17) * 0.6 + 0.6;
	float flutter = sin(TIME * 2.7 + world.x * 1.3 + world.z * 1.7 + world.y);
	vec2 push = vec2(0.8, 0.45) * (gust + flutter * 0.35) * sway_metres * height * height;
	VERTEX = (inverse(MODEL_MATRIX) * vec4(world + vec3(push.x, 0.0, push.y), 1.0)).xyz;
	shade_variation = 0.82 + 0.36 * fract(sin(dot(root.xz, vec2(12.9898, 78.233))) * 43758.5453);
	COLOR.a = mix(0.55, 1.0, clamp((world.y - root.y) / sway_height, 0.0, 1.0)); // darker near the ground
}

void fragment() {
	vec4 picture = texture(color_texture, UV);
	ALPHA = picture.a;
	ALPHA_SCISSOR_THRESHOLD = cutoff;
	ALBEDO = picture.rgb * tint * brightness * shade_variation * COLOR.a;
	NORMAL_MAP = texture(normal_texture, UV).rgb;
	NORMAL_MAP_DEPTH = 0.6;
	NORMAL = FRONT_FACING ? NORMAL : -NORMAL; // keeps the crown's soft shading on both sides of a leaf
	ROUGHNESS = 0.75;
	SPECULAR = 0.2;
	BACKLIGHT = picture.rgb * tint * translucency;
}
