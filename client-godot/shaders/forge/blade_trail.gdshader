shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled, depth_draw_never;

uniform vec3 edge_color : source_color = vec3(0.25, 0.65, 1.0);

// UV.x: 0 = oldest, 1 = at the blade. UV.y: 0 = guard side, 1 = tip. COLOR.a = swing speed.
void fragment() {
	float age = UV.x;
	float core = smoothstep(0.72, 0.97, UV.y);
	float body = smoothstep(1.0 - age * 1.05, 1.15, UV.y);
	ALBEDO = mix(edge_color, vec3(0.93, 0.98, 1.0), clamp(core * age * 1.2, 0.0, 1.0));
	ALPHA = clamp((body * 0.75 + core * 0.6) * pow(age, 1.3), 0.0, 0.95) * COLOR.a;
}
