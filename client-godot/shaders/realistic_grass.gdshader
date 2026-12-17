shader_type spatial;
render_mode cull_disabled;

// Grass blades of the realistic biome, modelled because pictures of grass turn into dark blobs at the game camera's
// distance. They take the ground's normal and a color close to it, so the lawn reads as one surface with depth.
// UV.y: 0 at the root, 1 at the tip. COLOR.r: random per blade.

uniform vec3 root_color : source_color = vec3(0.14, 0.19, 0.07);
uniform vec3 tip_color : source_color = vec3(0.36, 0.47, 0.19);
uniform vec3 dry_color : source_color = vec3(0.58, 0.5, 0.27);
uniform float dry_share = 0.12;
uniform float sway_metres = 0.07;

varying vec3 blade_color;

void vertex() {
	vec3 root = MODEL_MATRIX[3].xyz;
	float tuft = fract(sin(dot(root.xz, vec2(12.9898, 78.233))) * 43758.5453);
	float meadow = 0.5 + 0.5 * sin(root.x * 0.23 + sin(root.z * 0.19) * 2.0);
	float dry = step(1.0 - dry_share * (0.4 + meadow * 1.3), fract(COLOR.r * 7.31 + tuft));
	blade_color = mix(tip_color * mix(0.78, 1.16, COLOR.r) * mix(0.86, 1.1, tuft), dry_color, dry);

	vec3 world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float gust = 0.6 + 0.6 * sin(TIME * 1.1 + root.x * 0.25 + root.z * 0.18);
	float flutter = sin(TIME * 3.1 + world.x * 2.3 + world.z * 1.9 + COLOR.r * 6.0);
	vec2 push = vec2(0.85, 0.4) * (gust + flutter * 0.3) * sway_metres * UV.y * UV.y;
	VERTEX = (inverse(MODEL_MATRIX) * vec4(world + vec3(push.x, 0.0, push.y), 1.0)).xyz;
	NORMAL = normalize(inverse(mat3(MODEL_MATRIX)) * vec3(0.0, 1.0, 0.0));
}

void fragment() {
	NORMAL = normalize((VIEW_MATRIX * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
	ALBEDO = mix(root_color, blade_color, smoothstep(0.0, 0.75, UV.y));
	AO = mix(0.45, 1.0, UV.y);
	AO_LIGHT_AFFECT = 0.5;
	ROUGHNESS = 0.8;
	SPECULAR = 0.15;
	BACKLIGHT = blade_color * 0.3;
}
