shader_type spatial;

// Ground of the realistic biome: grass, leafy mud, bare dirt and mossy paving from photo scans. Where two of them meet,
// the higher one wins pixel by pixel (stones stick out of the dirt), so the borders look natural instead of faded.

uniform sampler2D grass_color : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D grass_normal : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D grass_surface : hint_default_white, filter_linear_mipmap_anisotropic, repeat_enable; // R occlusion, G roughness, B height
uniform sampler2D mud_color : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D mud_normal : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D mud_surface : hint_default_white, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D dirt_color : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D dirt_normal : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D dirt_surface : hint_default_white, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D paving_color : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D paving_normal : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D paving_surface : hint_default_white, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D patches : filter_linear_mipmap, repeat_enable; // soft noise

uniform vec2 biome_center;
uniform float biome_radius = 34.0;
uniform float plaza_radius = 7.0;
uniform vec2 path_direction = vec2(-0.7071, 0.7071); // from the biome's center to its entrance
uniform float path_half_width = 2.0;
uniform float tile_metres = 3.2;

varying vec2 ground_point;

void vertex() {
	ground_point = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}

// Distance outside the paved area (plaza and path), negative inside it.
float paving_distance(vec2 local) {
	float plaza = length(local) - plaza_radius;
	float along = dot(local, path_direction);
	float across = abs(dot(local, vec2(-path_direction.y, path_direction.x)));
	float path = max(across - path_half_width, -along);
	return min(plaza, path);
}

void fragment() {
	vec2 local = ground_point - biome_center;
	vec2 uv = ground_point / tile_metres;
	float wide = texture(patches, ground_point / 41.0).r;
	float fine = texture(patches, ground_point / 9.0 + 0.37).r;
	float distance_out = paving_distance(local) + (fine - 0.5) * 4.5 + (wide - 0.5) * 3.0;

	vec4 weight; // grass, mud, dirt, paving
	weight.w = 1.0 - smoothstep(-0.9, 0.5, distance_out);
	weight.z = (1.0 - smoothstep(0.2, 2.0, distance_out)) * (1.0 - weight.w);
	weight.y = smoothstep(0.5, 0.66, wide + (fine - 0.5) * 0.25) * (1.0 - weight.w - weight.z);
	weight.x = max(0.0, 1.0 - weight.y - weight.z - weight.w);

	vec3 surface_grass = texture(grass_surface, uv).rgb;
	vec3 surface_mud = texture(mud_surface, uv).rgb;
	vec3 surface_dirt = texture(dirt_surface, uv).rgb;
	vec3 surface_paving = texture(paving_surface, uv).rgb;
	vec4 level = weight + vec4(surface_grass.b, surface_mud.b, surface_dirt.b, surface_paving.b) * 0.45 * step(vec4(0.001), weight);
	float top = max(max(level.x, level.y), max(level.z, level.w)) - 0.18;
	vec4 blend = max(level - top, 0.0) * step(vec4(0.001), weight);
	blend /= blend.x + blend.y + blend.z + blend.w;

	vec3 color_grass = texture(grass_color, uv).rgb * vec3(0.46, 0.66, 0.36);
	vec3 color = color_grass * blend.x + texture(mud_color, uv).rgb * blend.y
		+ texture(dirt_color, uv).rgb * blend.z + texture(paving_color, uv).rgb * blend.w;
	vec3 surface = surface_grass * blend.x + surface_mud * blend.y + surface_dirt * blend.z + surface_paving * blend.w;
	vec3 relief = texture(grass_normal, uv).rgb * blend.x + texture(mud_normal, uv).rgb * blend.y
		+ texture(dirt_normal, uv).rgb * blend.z + texture(paving_normal, uv).rgb * blend.w;

	ALBEDO = color * mix(0.78, 1.18, wide) * mix(0.9, 1.08, fine); // breaks the repetition of the tiles
	ROUGHNESS = surface.g;
	SPECULAR = 0.35;
	AO = surface.r;
	AO_LIGHT_AFFECT = 0.35;
	NORMAL_MAP = relief;
	NORMAL_MAP_DEPTH = 1.1;
	// The rim dissolves into the world's plain ground.
	float rim = length(local) + (fine - 0.5) * 6.0;
	if (rim > biome_radius) {
		discard;
	}
}
