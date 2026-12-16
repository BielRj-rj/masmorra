shader_type spatial;
render_mode cull_disabled, ambient_light_disabled, specular_disabled;

uniform sampler2D albedo_texture : source_color, filter_linear_mipmap, hint_default_white;
uniform vec3 tint : source_color = vec3(1.0);
uniform float saturation = 1.0;
/** Blends the texture towards a flat tint keeping its light/dark detail: how parts get recolored. */
uniform float recolor = 0.0;
uniform float brightness = 1.0;
/** Repaints only the green cloth of the source textures, leaving leather and metal alone. */
uniform vec3 green_to : source_color = vec3(0.0);
uniform float green_swap = 0.0;
uniform vec3 shade_color : source_color = vec3(0.42, 0.40, 0.62);
uniform vec3 rim_color : source_color = vec3(0.75, 0.88, 1.0);
uniform float rim_strength = 0.35;
uniform float metallic_shine = 0.0;
/** 0 = hard cel bands; higher values blend light into shadow like a painting. */
uniform float shade_softness = 0.0;
/** Low poly look: one normal per triangle and a blurred texture that reads as flat colors. */
uniform float flat_shading = 0.0;
uniform float texture_blur = 0.0; // mip level; 0 keeps full texture detail

varying float shine_mask;

void fragment() {
	if (flat_shading > 0.5) {
		NORMAL = normalize(cross(dFdy(VERTEX), dFdx(VERTEX)));
	}
	vec3 base = texture_blur > 0.0 ? textureLod(albedo_texture, UV, texture_blur).rgb : texture(albedo_texture, UV, 0.6).rgb;
	float luma = dot(base, vec3(0.30, 0.59, 0.11));
	float greenness = smoothstep(0.02, 0.22, (base.g - max(base.r, base.b)) / max(base.g, 0.001));
	base = mix(base, green_to * (0.35 + luma * 4.0), greenness * green_swap);
	base = mix(vec3(luma), base, saturation) * tint;
	base = mix(base, tint * smoothstep(-0.05, 0.42, luma) * 1.25, recolor) * brightness;
	ALBEDO = base;
	float fresnel = 1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	vec3 world_normal = (INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz;
	float rim = smoothstep(0.62, 0.78, fresnel) * smoothstep(-0.1, 0.5, world_normal.y);
	EMISSION = base * shade_color + rim_color * rim * rim_strength * (0.25 + luma);
	shine_mask = metallic_shine;
}

void light() {
	float lambert = dot(NORMAL, LIGHT) * 0.5 + 0.5;
	float lit = smoothstep(0.50 - shade_softness, 0.56 + shade_softness, lambert) * smoothstep(0.35, 0.65, ATTENUATION);
	float bright = smoothstep(0.84 - shade_softness, 0.90 + shade_softness * 0.5, lambert) * lit;
	float gloss = smoothstep(0.80, 0.86, pow(max(dot(NORMAL, normalize(LIGHT + VIEW)), 0.0), 14.0)) * lit * shine_mask;
	DIFFUSE_LIGHT += LIGHT_COLOR / PI * ((vec3(1.0) - shade_color) * lit + vec3(0.16) * bright + vec3(0.9) * gloss);
}
