shader_type spatial;
render_mode cull_disabled;

// Matte, chiselled look ("Estilizado Planar (PBR leve)", for a top-down camera): textures melt into flat blocks of colour while strong
// marks (eyes, brows, trims) stay, and light meets shade at a clean line instead of a long soft gradient.

uniform sampler2D albedo_texture : source_color, hint_default_white, filter_linear_mipmap, repeat_enable;
uniform vec4 albedo_color : source_color = vec4(1.0);
uniform float flatten : hint_range(0.0, 8.0) = 4.0; // how many mipmaps coarser the flat colour is
uniform vec2 kept_marks = vec2(0.16, 0.34); // contrast against the flat colour from which a mark is kept
uniform bool vertex_paint = false;
uniform bool cut_out = false;
uniform float cut_threshold = 0.5;
uniform sampler2D normal_texture : hint_normal, filter_linear_mipmap, repeat_enable;
uniform float relief : hint_range(0.0, 1.0) = 0.0;
uniform float relief_blur : hint_range(0.0, 6.0) = 1.5; // mipmaps coarser: fine weave goes, large folds and seams stay
uniform float matte_roughness : hint_range(0.0, 1.0) = 0.86;
uniform float roughness_patches : hint_range(0.0, 0.3) = 0.0; // scenery: worn and dusty areas, in broad strokes
uniform float specular_level : hint_range(0.0, 1.0) = 0.2;
uniform float sky_reflection : hint_range(0.0, 1.0) = 0.35; // the pale sky greys dark leather and hair at full strength
uniform float metalness : hint_range(0.0, 1.0) = 0.0;
uniform sampler2D metal_map : hint_default_black, filter_linear_mipmap, repeat_enable; // blue channel: buckles, studs
uniform vec4 metal_color : source_color = vec4(0.6, 0.5, 0.32, 1.0);
uniform float metal_roughness : hint_range(0.0, 1.0) = 0.36; // of the parts in metal_map
uniform float map_metalness : hint_range(0.0, 1.0) = 0.82;
uniform sampler2D roughness_map : hint_default_white, filter_linear_mipmap, repeat_enable; // green channel (glTF ORM)
uniform vec4 leather_color : source_color = vec4(1.0, 1.0, 1.0, 0.0); // alpha 0: the piece has no leather parts
uniform vec2 leather_below = vec2(0.84, 0.9); // texture roughness under which it is leather (cloth is rougher)
uniform float leather_value = 0.12; // texture brightness that shows the leather colour as it is
uniform float leather_roughness : hint_range(0.0, 1.0) = 0.47;
uniform float leather_specular : hint_range(0.0, 1.0) = 0.48;
uniform float hair_sheen : hint_range(0.0, 1.0) = 0.0; // a soft band of light across the locks
uniform float skin_scatter : hint_range(0.0, 1.0) = 0.0; // warm glow where the light ends on skin
uniform vec3 scatter_color : source_color = vec3(1.0, 0.42, 0.3);
uniform bool keep_detail = false; // faces: the texture stays sharp (iris, sclera, brows, lips)
uniform float shade_relief : hint_range(0.0, 1.0) = 0.0; // how far the shade is lifted towards the light (eyes)
uniform vec4 block_color : source_color = vec4(1.0, 1.0, 1.0, 0.0); // alpha: how much it replaces the texture's hue
uniform vec4 trim_color : source_color = vec4(1.0, 1.0, 1.0, 0.0); // collar, laces, cuffs: the texture's dark areas
uniform vec4 sash_color : source_color = vec4(1.0, 1.0, 1.0, 0.0); // the parts planar_sculpt.py marked in UV2
uniform vec2 trim_values = vec2(0.06, 0.08); // texture brightness where trim ends and cloth begins
uniform float average_value = 0.18; // brightness of the texture that shows the block colour as it is
uniform bool is_character = false; // darker feet, lighter shoulders and head
uniform float shadow_cut : hint_range(0.0, 0.6) = 0.12; // how far past the light's edge the shade begins
uniform float shadow_softness : hint_range(0.01, 0.35) = 0.11;
uniform vec3 shadow_tint : source_color = vec3(0.5, 0.58, 0.72);
uniform float shadow_fill : hint_range(0.0, 0.6) = 0.2;
uniform vec3 rim_color : source_color = vec3(1.0, 0.96, 0.88);
uniform float rim_strength : hint_range(0.0, 1.0) = 0.3; // characters only

uniform float brush_patches : hint_range(0.0, 0.3) = 0.13; // broad strokes of lighter and darker paint on the scenery

varying float body_height;
varying vec3 place;
varying vec3 strand; // the way hair falls over the surface, in view space

float hash(vec3 p) {
	return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
}

// Smooth value noise, stretched so the patches read as wide brush strokes.
float strokes(vec3 p) {
	vec3 cell = floor(p);
	vec3 f = smoothstep(vec3(0.2), vec3(0.8), fract(p));
	return mix(
		mix(mix(hash(cell), hash(cell + vec3(1, 0, 0)), f.x), mix(hash(cell + vec3(0, 1, 0)), hash(cell + vec3(1, 1, 0)), f.x), f.y),
		mix(mix(hash(cell + vec3(0, 0, 1)), hash(cell + vec3(1, 0, 1)), f.x), mix(hash(cell + vec3(0, 1, 1)), hash(cell + vec3(1, 1, 1)), f.x), f.y), f.z);
}

void vertex() {
	body_height = VERTEX.y;
	place = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec4 sharp = texture(albedo_texture, UV);
	vec3 color = sharp.rgb;
	if (!keep_detail) {
		vec3 calm = texture(albedo_texture, UV, flatten).rgb;
		vec3 mark = sharp.rgb - calm;
		color = calm + mark * smoothstep(kept_marks.x, kept_marks.y, length(mark));
	}
	color *= albedo_color.rgb;
	float value = dot(color, vec3(0.299, 0.587, 0.114));
	float paint_value = vertex_paint ? COLOR.r : 1.0; // occlusion and brush patches, for the blocks
	if (vertex_paint) {
		color *= COLOR.rgb;
	}
	vec4 block = block_color;
	float block_value = average_value;
	if (UV2.x > 0.5 && sash_color.a > 0.0) {
		block = sash_color;
		block_value = 0.03;
	}
	else if (trim_color.a > 0.0) {
		float cloth = smoothstep(trim_values.x, trim_values.y, dot(sharp.rgb, vec3(0.299, 0.587, 0.114)));
		block = mix(trim_color, block_color, cloth);
		block_value = mix(0.03, average_value, cloth);
	}
	color = mix(color, block.rgb * paint_value * (1.0 + (value - block_value) * 1.1), block.a);
	float leather = 0.0;
	if (leather_color.a > 0.0) { // belts, straps, bracers: their own colour and sheen inside one piece
		leather = 1.0 - smoothstep(leather_below.x, leather_below.y, texture(roughness_map, UV).g);
		color = mix(color, leather_color.rgb * paint_value * (1.0 + (value - leather_value) * 1.1), leather);
	}
	float metal = step(0.5, texture(metal_map, UV).b);
	color = mix(color, metal_color.rgb * paint_value, metal);
	float roughness = mix(mix(matte_roughness, leather_roughness, leather), metal_roughness, metal);
	if (is_character) {
		color *= mix(0.94, 1.08, smoothstep(0.15, 1.5, body_height));
	}
	else {
		vec3 slanted = vec3(place.x * 0.45 + place.z * 0.2, place.y * 0.8, place.z * 0.9 - place.x * 0.3);
		float patch = (strokes(slanted) * 0.65 + strokes(slanted * 2.7) * 0.35 - 0.5) * 2.0;
		color *= 1.0 + brush_patches * patch;
		roughness -= roughness_patches * patch;
	}
	if (cut_out) {
		ALPHA = sharp.a * albedo_color.a;
		ALPHA_SCISSOR_THRESHOLD = cut_threshold;
	}
	ALBEDO = color;
	ROUGHNESS = roughness;
	SPECULAR = mix(specular_level, leather_specular, leather) * sky_reflection;
	METALLIC = mix(metalness, map_metalness, metal);
	vec3 up = (VIEW_MATRIX * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
	strand = normalize(up - NORMAL * dot(up, NORMAL) + vec3(0.0001));
	if (relief > 0.0) {
		NORMAL_MAP = texture(normal_texture, UV, relief_blur).rgb;
		NORMAL_MAP_DEPTH = relief;
	}
}

// Standard GGX reflection, so leather, skin and metal answer the sun each in its own way.
vec3 reflection(vec3 normal, vec3 view, vec3 light, float roughness, vec3 facing_color) {
	vec3 middle = normalize(view + light);
	float to_light = max(dot(normal, light), 0.0);
	float to_view = max(dot(normal, view), 0.0001);
	float a = roughness * roughness;
	float peak = max(dot(normal, middle), 0.0);
	float spread = peak * peak * (a * a - 1.0) + 1.0;
	float amount = a * a / (PI * spread * spread);
	float masking = 0.5 / max(mix(2.0 * to_light * to_view, to_light + to_view, a), 0.0001);
	vec3 fresnel = facing_color + (vec3(1.0) - facing_color) * pow(1.0 - max(dot(light, middle), 0.0), 5.0);
	return amount * masking * fresnel * to_light;
}

void light() {
	float facing = dot(NORMAL, LIGHT);
	float lit = smoothstep(shadow_cut - shadow_softness, shadow_cut + shadow_softness, facing);
	lit *= LIGHT_IS_DIRECTIONAL ? smoothstep(0.1, 0.9, ATTENUATION) : ATTENUATION;
	lit = mix(lit, 1.0, shade_relief);
	vec3 plane_light = vec3(0.66 + 0.34 * max(facing, 0.0)) * lit; // planes keep their own value inside the light
	if (LIGHT_IS_DIRECTIONAL) {
		plane_light += shadow_tint * shadow_fill * (1.0 - lit); // shade is cool, never black
	}
	plane_light += scatter_color * skin_scatter * 4.0 * lit * (1.0 - lit); // strongest halfway from light to shade
	DIFFUSE_LIGHT += plane_light * LIGHT_COLOR / PI;
	vec3 facing_color = mix(vec3(0.16 * specular_level * specular_level), ALBEDO, METALLIC);
	SPECULAR_LIGHT += reflection(NORMAL, VIEW, LIGHT, ROUGHNESS, facing_color) * LIGHT_COLOR * lit;
	if (hair_sheen > 0.0) {
		float along = dot(strand, normalize(VIEW + LIGHT));
		float band = pow(max(1.0 - along * along, 0.0), 40.0);
		SPECULAR_LIGHT += band * hair_sheen * lit * (ALBEDO * 2.5 + vec3(0.02)) * LIGHT_COLOR / PI;
	}
	if (is_character) {
		float edge = smoothstep(0.58, 0.82, 1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0));
		SPECULAR_LIGHT += edge * rim_strength * rim_color * smoothstep(-0.15, 0.45, facing) * ATTENUATION * LIGHT_COLOR / PI;
	}
}
