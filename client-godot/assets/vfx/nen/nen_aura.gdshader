shader_type spatial;
render_mode blend_add, depth_draw_never, cull_back, unshaded;

// Aura de Nen (Bíblia de Estilo 3D — Seção 4 & 6):
// Aplicada via material_overlay sobre o corpo base 3D limpo.
// Cores saturadas + Fresnel nítido + energia em scroll vertical legível mesmo em cenários claros.

uniform vec4 aura_color : source_color = vec4(1.0, 0.78, 0.22, 1.0);
uniform float intensity : hint_range(0.0, 3.0) = 1.15;
uniform float rim_power : hint_range(1.0, 6.0) = 2.6;
uniform float scroll_speed : hint_range(0.2, 5.0) = 1.65;
uniform float pulse_speed : hint_range(0.0, 8.0) = 2.8;
uniform float shell_inflate : hint_range(0.0, 0.03) = 0.008;

varying vec3 v_world_pos;

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float vnoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	float a = hash21(i);
	float b = hash21(i + vec2(1.0, 0.0));
	float c = hash21(i + vec2(0.0, 1.0));
	float d = hash21(i + vec2(1.0, 1.0));
	return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

void vertex() {
	VERTEX += NORMAL * shell_inflate;
	v_world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	float fresnel = pow(1.0 - clamp(dot(normalize(NORMAL), normalize(VIEW)), 0.0, 1.0), rim_power);
	vec2 flow_uv = vec2(v_world_pos.x * 3.8 + v_world_pos.z * 3.8, v_world_pos.y * 2.8 - TIME * scroll_speed);
	float n1 = vnoise(flow_uv);
	float n2 = vnoise(flow_uv * 2.2 + vec2(1.7, -TIME * 0.9));
	float flame = smoothstep(0.22, 0.88, n1 * 0.65 + n2 * 0.35);
	float pulse = 0.85 + 0.15 * sin(TIME * pulse_speed);
	float alpha = clamp(fresnel * (0.45 + 0.85 * flame) * pulse * intensity, 0.0, 0.92);
	ALBEDO = aura_color.rgb * (1.25 + 0.65 * flame);
	ALPHA = alpha;
}
