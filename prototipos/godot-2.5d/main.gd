extends Node3D
# Exemplo Masmorra 2.5D feito no Godot 4 — tudo montado por código.

const HERO_M := preload("res://assets/heroi/Male_Ranger.gltf")
const NPC_KIRO := preload("res://assets/heroi/Female_Ranger.gltf")
const NPC_ORC := preload("res://assets/racas/Orc_Male.glb")
const NPC_ELF := preload("res://assets/racas/Elf_Female.glb")
const MON := [preload("res://assets/monstros/Imp.glb"), preload("res://assets/monstros/Puglin.glb")]
const VD := "res://assets/vila/"
const W1 := Vector3(120, 0, 0)
const PORT := Vector3(12, 0, 8)
const BACK := Vector3(100, 0, 0)
const CS := 1.6 # escala dos personagens
const CAM_OFF := Vector3(30, 30, 30)

var rng := RandomNumberGenerator.new()
var cam: Camera3D
var sun: DirectionalLight3D
var env: Environment
var hero: Node3D
var hero_pose: Poser
var hero_speed := 0.0
var cur_anim := ""
var hero_hp := 100
var kills := 0
var quest := 0
var atk_t := 0.0
var target := Vector3.ZERO
var has_target := false
var zone := "town"
var trees: Array = []
var houses := [[-11, -6, Color("e8d4b0"), Color("c0473a")], [-16, 3, Color("f0e2c8"), Color("3a6ab8")], [-4, -12, Color("e0c8a0"), Color("5a8a3a")], [5, -10, Color("efe0c8"), Color("8a3aa8")]]
var foes: Array = []
var npcs: Array = []
var pops: Array = []
var vort: MeshInstance3D
var water: MeshInstance3D
var msg_t := 0.0
var joy := Vector2.ZERO
var joy_id := -1
# interface
var ui_hp: ProgressBar
var ui_lv: Label
var ui_kills: Label
var ui_zone: Label
var ui_msg: Label
var ui_joy: Control
var ui_knob: Control
var ui_atk: Button
var ui_tag: Control

func _ready() -> void:
	rng.seed = 7
	build_world()
	build_hero()
	build_npcs()
	for i in 9: spawn()
	build_ui()
	if OS.has_feature("web"):
		var hsh = JavaScriptBridge.eval("location.hash", true)
		if hsh == "#casa": hero.position = Vector3(-11, 0, 0)
		if hsh == "#mundo": set_zone("w1"); hero.position = W1 + Vector3(-10, 0, 0)

# ---------- materiais com cara de desenho (toon + contorno) ----------
var outline_mat: StandardMaterial3D
func mat(c: Color, outline := true) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.diffuse_mode = BaseMaterial3D.DIFFUSE_TOON
	m.specular_mode = BaseMaterial3D.SPECULAR_DISABLED
	m.roughness = 1.0
	if outline:
		if outline_mat == null:
			outline_mat = StandardMaterial3D.new()
			outline_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			outline_mat.albedo_color = Color("1b1420")
			outline_mat.cull_mode = BaseMaterial3D.CULL_FRONT
			outline_mat.grow = true
			outline_mat.grow_amount = 0.06
		m.next_pass = outline_mat
	return m

func add(mesh: Mesh, c: Color, p: Vector3, ry := 0.0, outline := true, parent: Node = self) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat(c, outline)
	mi.position = p
	mi.rotation.y = ry
	parent.add_child(mi)
	return mi

func cyl(top: float, bot: float, h: float, seg := 8) -> CylinderMesh:
	var m := CylinderMesh.new(); m.top_radius = top; m.bottom_radius = bot; m.height = h; m.radial_segments = seg; m.rings = 1
	return m
func box(x: float, y: float, z: float) -> BoxMesh:
	var m := BoxMesh.new(); m.size = Vector3(x, y, z); return m
func ball(r: float, seg := 10) -> SphereMesh:
	var m := SphereMesh.new(); m.radius = r; m.height = r * 2; m.radial_segments = seg; m.rings = seg / 2; return m

# ---------- cenário ----------
func build_world() -> void:
	env = Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("8fd6ec")
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("fff4e0")
	env.ambient_light_energy = 0.4
	env.fog_enabled = false
	env.fog_light_color = Color("8fd6ec")
	env.fog_density = 0.004
	var we := WorldEnvironment.new(); we.environment = env; add_child(we)
	sun = DirectionalLight3D.new()
	sun.light_color = Color("fff1d0"); sun.light_energy = 0.7
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 80
	sun.rotation_degrees = Vector3(-55, 35, 0)
	add_child(sun)
	cam = Camera3D.new()
	cam.projection = Camera3D.PROJECTION_ORTHOGONAL
	cam.size = 19
	cam.near = 1; cam.far = 200
	add_child(cam)
	cam.position = CAM_OFF
	cam.look_at(Vector3.ZERO)
	# ilha, areia e mar
	add(cyl(26, 28, 2, 40), Color("4e9a40"), Vector3(0, -1, 0), 0, false)
	add(cyl(29, 31, 1.6, 40), Color("f2d79a"), Vector3(0, -1.3, 0), 0, false)
	var pm := PlaneMesh.new(); pm.size = Vector2(400, 220); pm.subdivide_width = 80; pm.subdivide_depth = 50
	water = MeshInstance3D.new(); water.mesh = pm; water.position = Vector3(60, -1.6, 0)
	var wsh := Shader.new()
	wsh.code = "shader_type spatial; render_mode diffuse_toon, specular_disabled; uniform vec3 col = vec3(0.08,0.42,0.62);\nvoid vertex(){ vec3 w = (MODEL_MATRIX*vec4(VERTEX,1.0)).xyz; VERTEX.y += sin(w.x*0.25+TIME*1.2)*0.18 + cos(w.z*0.3+TIME)*0.15; }\nvoid fragment(){ ALBEDO = col; ROUGHNESS = 1.0; }"
	var wm := ShaderMaterial.new(); wm.shader = wsh; water.material_override = wm
	add_child(water)
	# caminho de pedra
	for i in 16:
		add(cyl(0.9, 0.9, 0.12, 7), Color("c9b89a"), Vector3(-2 + i * 0.85, 0.06, 4 + sin(i * 0.6) * 1.2 + i * 0.25), 0, false)
	# casas
	for i in houses.size():
		var h = houses[i]
		house(Vector3(h[0], 0, h[1]), i % 2 == 0)
	piece("Prop_Wagon", Vector3(5, 0, -4), 0.6)
	for c in [Vector3(-7, 0, 3), Vector3(-7.9, 0, 3.4), Vector3(-7.4, 1.06, 3.2), Vector3(4, 0, -8)]: piece("Prop_Crate", c, rng.randf() * 3)
	for k in 5: piece("Prop_WoodenFence_Single", Vector3(-18 + k * 2.1, 0, 8), 0)
	# castelo do rei
	var cz := -20.0
	add(box(14, 7, 5), Color("cfc6d8"), Vector3(0, 3.5, cz))
	for x in [-7, 7]:
		add(cyl(1.8, 2, 10, 8), Color("bdb3c8"), Vector3(x, 5, cz))
		add(cyl(0, 2.3, 3.4, 8), Color("3a4ab8"), Vector3(x, 11.7, cz))
		add(box(0.08, 1, 1.6), Color("d0303a"), Vector3(x, 14.5, cz + 0.8), 0, false)
	add(cyl(2.4, 2.6, 13, 8), Color("c8bed4"), Vector3(0, 6.5, cz - 1))
	add(cyl(0, 3, 4.4, 8), Color("3a4ab8"), Vector3(0, 15.2, cz - 1))
	add(box(3, 4.2, 0.3), Color("5a3a20"), Vector3(0, 2.1, cz + 2.55), 0, false)
	for k in range(-6, 7, 2): add(box(1, 1, 1), Color("cfc6d8"), Vector3(k, 7.5, cz + 2))
	# árvores
	for i in 34:
		var a := rng.randf() * TAU; var d := 8 + rng.randf() * 16
		var x := cos(a) * d; var z := sin(a) * d
		if Vector2(x - PORT.x, z - PORT.z).length() < 7 or (abs(x) < 9 and z < -15): continue
		var bad := false
		for h in houses: if Vector2(h[0] - x, h[1] - z).length() < 4.5: bad = true
		if bad: continue
		var s := 0.8 + rng.randf() * 0.6
		tree(Vector3(x, 0, z), s, rng.randf() < 0.5, Color("2f8a4a"), Color("56b04a"))
		trees.append([x, z, 1.1 * s])
	for i in 14:
		var a := rng.randf() * TAU; var d := 6 + rng.randf() * 19
		var r := SphereMesh.new(); r.radius = 0.4 + rng.randf() * 0.5; r.height = r.radius * 1.4; r.radial_segments = 6; r.rings = 3
		add(r, Color("9a9aa2"), Vector3(cos(a) * d, 0.2, sin(a) * d))
	var flowers := [Color("ff7aa8"), Color("ffe35a"), Color("ffffff"), Color("7ab8ff")]
	for i in 60:
		var a := rng.randf() * TAU; var d := 3 + rng.randf() * 22
		add(ball(0.14, 6), flowers[i % 4], Vector3(cos(a) * d, 0.12, sin(a) * d), 0, false)
	# postes de luz
	for p in [Vector2(0, 7), Vector2(8, 2), Vector2(-8, -2)]:
		add(cyl(0.1, 0.14, 3, 6), Color("3a3040"), Vector3(p.x, 1.5, p.y))
		var lm := add(box(0.6, 0.6, 0.6), Color("ffd77a"), Vector3(p.x, 3.1, p.y))
		(lm.material_override as StandardMaterial3D).emission_enabled = true
		(lm.material_override as StandardMaterial3D).emission = Color("ffb86a")
		var L := OmniLight3D.new(); L.light_color = Color("ffb86a"); L.light_energy = 1.2; L.omni_range = 6
		L.position = Vector3(p.x, 3.1, p.y); add_child(L)
	# portal roxo do Mundo 1
	add(cyl(5, 5.2, 0.25, 24), Color("b8b0c0"), PORT + Vector3(0, 0.12, 0), 0, false)
	vort = portal(PORT, Color("b06aff"), PI / 4)
	# MUNDO 1 (longe do reino)
	add(cyl(30, 32, 2, 40), Color("4a5a3a"), W1 + Vector3(0, -1, 0), 0, false)
	for i in 26:
		var a := rng.randf() * TAU; var d := 6 + rng.randf() * 20
		var p := W1 + Vector3(cos(a) * d, 0, sin(a) * d)
		if i % 3: add(box(0.9, 1.4, 0.25), Color("8a8a96"), p + Vector3(0, 0.7, 0), rng.randf())
		else: tree(p, 1.0, false, Color("3a4a2a"), Color("3a4a2a"))
	portal(BACK, Color("6ac8ff"), PI / 2)

func tree(p: Vector3, s: float, pine: bool, c1: Color, c2: Color) -> void:
	add(cyl(0.25 * s, 0.35 * s, 1.6 * s, 6), Color("7a4a26"), p + Vector3(0, 0.8 * s, 0))
	if pine:
		add(cyl(0, 1.5 * s, 2.4 * s, 7), c1, p + Vector3(0, 2.4 * s, 0))
		add(cyl(0, 1.1 * s, 1.9 * s, 7), Color("3fa65a"), p + Vector3(0, 3.5 * s, 0))
	else:
		var m := SphereMesh.new(); m.radius = 1.5 * s; m.height = 3 * s; m.radial_segments = 6; m.rings = 3
		add(m, c2, p + Vector3(0, 2.6 * s, 0))

func portal(p: Vector3, c: Color, ry: float) -> MeshInstance3D:
	var t := TorusMesh.new(); t.inner_radius = 1.8; t.outer_radius = 2.7
	var ring := add(t, Color("5a4a7a"), p + Vector3(0, 2.6, 0), 0)
	ring.rotation = Vector3(PI / 2, 0, 0); ring.rotate_y(ry)
	var disc := MeshInstance3D.new(); disc.mesh = cyl(1.9, 1.9, 0.05, 28)
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = c
	disc.material_override = m; disc.position = p + Vector3(0, 2.6, 0); disc.rotation = ring.rotation
	add_child(disc)
	var L := OmniLight3D.new(); L.light_color = c; L.light_energy = 1.5; L.omni_range = 7; L.position = p + Vector3(0, 2.6, 1)
	add_child(L)
	return disc

func piece(n: String, p: Vector3, ry := 0.0, parent: Node = self) -> Node3D:
	var sc: PackedScene = load(VD + n + ".gltf")
	var o: Node3D = sc.instantiate()
	o.position = p; o.rotation.y = ry
	if parent == self: o.scale = Vector3.ONE * 1.5
	parent.add_child(o)
	return o

func house(p: Vector3, plaster: bool) -> void:
	var g := Node3D.new(); g.position = p; g.rotation.y = rng.randf_range(-0.3, 0.3); g.scale = Vector3.ONE * 1.5; add_child(g)
	var w := "Wall_Plaster_" if plaster else "Wall_UnevenBrick_"
	var walls := [[Vector3(-1, 0, 2), 0.0, w + "Door_Round"], [Vector3(1, 0, 2), 0.0, w + "Window_Wide_Round"],
		[Vector3(-1, 0, -2), PI, w + "Straight"], [Vector3(1, 0, -2), PI, w + "Window_Wide_Round"],
		[Vector3(-2, 0, -1), -PI / 2, w + "Straight"], [Vector3(-2, 0, 1), -PI / 2, w + "Window_Wide_Round"],
		[Vector3(2, 0, -1), PI / 2, w + "Window_Wide_Round"], [Vector3(2, 0, 1), PI / 2, w + "Straight"]]
	for e in walls: piece(e[2], e[0], e[1], g)
	var cn := "Corner_Exterior_Wood" if plaster else "Corner_Exterior_Brick"
	for c in [Vector3(-2, 0, -2), Vector3(2, 0, -2), Vector3(-2, 0, 2), Vector3(2, 0, 2)]: piece(cn, c, 0, g)
	piece("Roof_RoundTiles_4x4", Vector3(0, 3, 0), 0, g)
	piece("Roof_Front_Brick4", Vector3(0, 3, 2), 0, g)
	piece("Roof_Front_Brick4", Vector3(0, 3, -2), PI, g)
	if not plaster: piece("Prop_Chimney", Vector3(1.2, 3.5, -1), 0, g)

# ---------- pose/animação feita por código (até chegar o pacote de animações) ----------
class Poser:
	var sk: Skeleton3D
	var ids := {}
	var walk := 0.0
	var speed := 0.0
	var atk := 0.0
	var ph := 0.0
	func _init(root: Node) -> void:
		sk = root.find_children("*", "Skeleton3D", true, false)[0]
		for b in ["upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r", "thigh_l", "thigh_r", "calf_l", "calf_r", "spine_01", "spine_03", "pelvis"]:
			ids[b] = sk.find_bone(b)
	func rot(b: String, world: Basis) -> void:
		var i: int = ids[b]
		if i < 0: return
		var par := sk.get_bone_parent(i)
		var pg := sk.get_bone_global_rest(par).basis if par >= 0 else Basis()
		var gr := sk.get_bone_global_rest(i).basis
		# a rotação pedida é no espaço do esqueleto, mantendo a pose dos pais
		var pcur := sk.get_bone_global_pose(par).basis if par >= 0 else Basis()
		var target := world * pcur * pg.inverse() * gr
		sk.set_bone_pose_rotation(i, (pcur.inverse() * target).get_rotation_quaternion())
	func update(dt: float) -> void:
		ph += dt * (2.0 + speed * 1.6)
		walk = lerp(walk, clamp(speed / 5.0, 0.0, 1.0), min(1.0, dt * 8))
		atk = max(0.0, atk - dt)
		sk.reset_bone_poses()
		var s := sin(ph * 4.0) * walk
		var breathe := sin(ph * 1.5) * 0.03 * (1.0 - walk)
		rot("spine_03", Basis(Vector3.RIGHT, breathe + walk * 0.12))
		rot("thigh_l", Basis(Vector3.RIGHT, -s * 0.7))
		rot("thigh_r", Basis(Vector3.RIGHT, s * 0.7))
		rot("calf_l", Basis(Vector3.RIGHT, max(0.0, s) * 0.9))
		rot("calf_r", Basis(Vector3.RIGHT, max(0.0, -s) * 0.9))
		rot("upperarm_l", Basis(Vector3.RIGHT, s * 0.6) * Basis(Vector3.FORWARD, 1.25))
		var swing := s * -0.6
		if atk > 0:
			var k := atk / 0.5
			swing = -2.4 * sin(k * PI) if k < 1 else 0.0
		rot("upperarm_r", Basis(Vector3.RIGHT, swing) * Basis(Vector3.FORWARD, -1.25))
		rot("lowerarm_l", Basis(Vector3.UP, 0.25))
		rot("lowerarm_r", Basis(Vector3.UP, -0.25))

func fit(n: Node3D, h: float) -> void:
	var ab := AABB(); var first := true
	for mi in n.find_children("*", "MeshInstance3D", true, false):
		var a: AABB = (mi as MeshInstance3D).get_aabb()
		if first: ab = a; first = false
		else: ab = ab.merge(a)
	if ab.size.y > 0.01: n.scale = Vector3.ONE * (h / ab.size.y)

# ---------- herói e NPCs (modelos Quaternius) ----------
func find_anim(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer: return n
	for c in n.get_children():
		var r := find_anim(c)
		if r: return r
	return null

func build_hero() -> void:
	hero = HERO_M.instantiate()
	hero.position = Vector3(0, 0, 6); hero.scale = Vector3.ONE * CS
	add_child(hero)
	hero_pose = Poser.new(hero)

func play(n: String) -> void:
	cur_anim = n

func build_npcs() -> void:
	var data := [["Batedor Kiro", Color("3a9a4a"), Vector3(8, 0, 11), "Kiro: O portal roxo leva ao Mundo 1. Derrote 5 monstros e volte aqui!"],
		["Borin, o Ferreiro", Color("c0582a"), Vector3(-6, 0, 6), "Borin: Cada arma nova apareceria de verdade na mão do herói."],
		["Zara, a Mercadora", Color("a04ac8"), Vector3(-2, 0, -10), "Zara: Poções, capas e anéis… tudo com modelo 3D!"]]
	var models := [NPC_KIRO, NPC_ORC, NPC_ELF]
	for idx in data.size():
		var d = data[idx]
		var m: Node3D = models[idx].instantiate()
		m.position = d[2]; m.rotation.y = PI / 4; m.scale = Vector3.ONE * CS
		add_child(m)
		var po := Poser.new(m); po.ph = idx * 2.0
		var tag := Label3D.new(); tag.text = "!\n" + d[0]; tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		tag.no_depth_test = true; tag.font_size = 48; tag.outline_size = 12; tag.pixel_size = 0.006
		tag.modulate = Color("fff4dc"); tag.position = Vector3(0, 2.3, 0); m.add_child(tag)
		npcs.append({"m": m, "name": d[0], "text": d[3], "pose": po})

# ---------- inimigos ----------
func spawn() -> void:
	var a := rng.randf() * TAU; var d := 6 + rng.randf() * 18
	var crab := d > 16
	var g: Node3D = MON[1 if crab else 0].instantiate(); g.position = W1 + Vector3(cos(a) * d, 0, sin(a) * d); add_child(g)
	fit(g, (1.9 if crab else 1.7) * CS)
	var body: Node3D = g
	var pose := Poser.new(g); pose.ph = rng.randf() * 6
	var bar := Label3D.new(); bar.billboard = BaseMaterial3D.BILLBOARD_ENABLED; bar.no_depth_test = true
	bar.font_size = 40; bar.outline_size = 10; bar.pixel_size = 0.015; bar.position = Vector3(0, 2.0 * CS, 0) / g.scale.y; bar.pixel_size = 0.015 / g.scale.x; bar.modulate = Color("7aff7a")
	g.add_child(bar)
	var hp := 60 if crab else 40
	foes.append({"g": g, "body": body, "hp": hp, "max": hp, "crab": crab, "ph": rng.randf() * 6, "bar": bar, "hit": 0.0, "cd": 1.0, "pose": pose, "sp": 0.0})

func pop(p: Vector3, txt: String, c: Color) -> void:
	var l := Label3D.new(); l.text = txt; l.billboard = BaseMaterial3D.BILLBOARD_ENABLED; l.no_depth_test = true
	l.font_size = 64; l.outline_size = 14; l.pixel_size = 0.02; l.modulate = c; l.position = p + Vector3(0, 2.4, 0)
	add_child(l); pops.append({"l": l, "t": 0.0})

func attack() -> void:
	if atk_t > 0: return
	atk_t = 0.6
	hero_pose.atk = 0.5
	await get_tree().create_timer(0.22).timeout
	for f in foes.duplicate():
		if f.hp <= 0: continue
		var to: Vector3 = f.g.position - hero.position; to.y = 0
		var fwd := Vector3(sin(hero.rotation.y), 0, cos(hero.rotation.y))
		if to.length() < 2.4 and fwd.dot(to.normalized()) > 0.2:
			var dmg := 12 + rng.randi() % 11
			f.hp -= dmg; f.hit = 0.25
			pop(f.g.position + Vector3(0, -0.6, 0), str(dmg), Color.WHITE)
			f.g.position += to.normalized() * 1.2
			if f.hp <= 0:
				kills += 1
				ui_kills.text = "%d abates" % kills
				ui_lv.text = "Nv %d" % (1 + kills / 3)
				if zone == "w1" and quest < 5:
					quest += 1
					say("Missão do Kiro: %d/5 monstros" % quest if quest < 5 else "Missão completa! Volte pelo portal azul e fale com o Kiro.")
				var dead = f
				get_tree().create_timer(0.4).timeout.connect(func(): dead.g.queue_free(); foes.erase(dead); spawn())

# ---------- regras de movimento ----------
func blocked(x: float, z: float) -> bool:
	if zone == "w1": return Vector2(x - W1.x, z - W1.z).length() > 29
	if Vector2(x, z).length() > 29.5: return true
	if abs(x) < 8 and z < -17.5 and z > -23: return true
	for t in trees: if Vector2(x - t[0], z - t[1]).length() < t[2]: return true
	for h in houses: if abs(x - h[0]) < 3.6 and abs(z - h[1]) < 3.6: return true
	return false

func say(t: String) -> void:
	ui_msg.text = t; var mp: Control = ui_msg.get_parent(); mp.visible = true; msg_t = 4.0
	mp.reset_size(); mp.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM, Control.PRESET_MODE_MINSIZE, 150)

func set_zone(z: String) -> void:
	zone = z
	var c := Color("4a3a6a") if z == "w1" else Color("8fd6ec")
	env.background_color = c; env.fog_light_color = c
	ui_zone.text = "Mundo 1 · Castelo do Rei Lich" if z == "w1" else "Reino de Valdoria"
	var zp: Control = ui_zone.get_parent(); zp.reset_size(); zp.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP, Control.PRESET_MODE_MINSIZE, 12)
	has_target = false

# ---------- entrada ----------
func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and not e.echo and e.keycode == KEY_SPACE: attack()
	if e is InputEventMouseButton and e.pressed:
		if e.button_index == MOUSE_BUTTON_RIGHT: attack()
		elif e.button_index == MOUSE_BUTTON_LEFT: click_move(e.position)
	if e is InputEventScreenTouch:
		var jr := ui_joy.get_global_rect().grow(40)
		if e.pressed and jr.has_point(e.position): joy_id = e.index; joy_move(e.position)
		elif not e.pressed and e.index == joy_id: joy_id = -1; joy = Vector2.ZERO; ui_knob.position = Vector2(35, 35)
		elif e.pressed: click_move(e.position)
	if e is InputEventScreenDrag and e.index == joy_id: joy_move(e.position)

func click_move(sp: Vector2) -> void:
	var o := cam.project_ray_origin(sp); var n := cam.project_ray_normal(sp)
	var hit = Plane(Vector3.UP, 0).intersects_ray(o, n)
	if hit != null: target = hit; has_target = true

func joy_move(p: Vector2) -> void:
	var c := ui_joy.get_global_rect().get_center()
	var d := (p - c).limit_length(40)
	joy = d / 40.0
	ui_knob.position = Vector2(35, 35) + d

# ---------- loop do jogo ----------
func _process(dt: float) -> void:
	dt = min(dt, 0.05)
	var t := Time.get_ticks_msec() / 1000.0
	vort.rotation.y += dt
	atk_t = max(0.0, atk_t - dt)
	var mv := Vector2(Input.get_axis("ui_left", "ui_right"), Input.get_axis("ui_up", "ui_down"))
	if Input.is_physical_key_pressed(KEY_A): mv.x -= 1
	if Input.is_physical_key_pressed(KEY_D): mv.x += 1
	if Input.is_physical_key_pressed(KEY_W): mv.y -= 1
	if Input.is_physical_key_pressed(KEY_S): mv.y += 1
	mv += joy
	var fw := Vector3(-1, 0, -1).normalized(); var rt := Vector3(1, 0, -1).normalized()
	var dir := Vector3.ZERO
	if mv.length() > 0.15:
		has_target = false; dir = rt * mv.x - fw * mv.y
	elif has_target:
		dir = target - hero.position; dir.y = 0
		if dir.length() < 0.3: has_target = false; dir = Vector3.ZERO
	if dir.length() > 0 and atk_t <= 0.15:
		dir = dir.normalized()
		var sp := 5.0 * dt; hero_speed = 5.0
		var nx := hero.position.x + dir.x * sp; var nz := hero.position.z + dir.z * sp
		if not blocked(nx, hero.position.z): hero.position.x = nx
		if not blocked(hero.position.x, nz): hero.position.z = nz
		hero.rotation.y = lerp_angle(hero.rotation.y, atan2(dir.x, dir.z), min(1.0, dt * 12))
		play("Running")
	else: hero_speed = 0.0
	hero_pose.speed = hero_speed; hero_pose.update(dt)
	# portais
	if zone == "town" and hero.position.distance_to(PORT) < 2.2:
		set_zone("w1"); hero.position = W1 + Vector3(-16, 0, 0); say("Você entrou no Mundo 1! Os monstros estão por aqui.")
	if zone == "w1" and hero.position.distance_to(BACK) < 2.2:
		set_zone("town"); hero.position = PORT + Vector3(-4, 0, 2)
	# NPCs
	for q in npcs:
		q.m.visible = zone == "town"
		if q.m.visible: q.pose.update(dt)
		if zone == "town" and q.m.position.distance_to(hero.position) < 2.6 and msg_t <= 0:
			say("Kiro: Muito bem, herói! Missão concluída. (+100 moedas)" if q.name == "Batedor Kiro" and quest >= 5 else q.text)
	if msg_t > 0:
		msg_t -= dt
		if msg_t <= 0: ui_msg.get_parent().visible = false
	var vp := get_viewport().get_visible_rect().size
	ui_tag.position = Vector2(vp.x - ui_tag.size.x - 12, 64)
	ui_tag.visible = vp.x > 700
	ui_atk.position = vp - ui_atk.size - Vector2(22, 22)
	ui_joy.position = Vector2(26, vp.y - 146)
	# câmera segue o herói
	cam.position = hero.position + CAM_OFF
	cam.look_at(hero.position)
	# inimigos
	for f in foes:
		if f.hp <= 0: f.g.scale *= 0.9; continue
		f.ph += dt
		f.g.visible = zone == "w1"
		if zone == "w1":
			var to: Vector3 = hero.position - f.g.position; to.y = 0
			var d := to.length(); f.cd -= dt
			f.pose.speed = 0.0
			if d < 12 and d > 1.2:
				var v := to.normalized() * (2.4 if f.crab else 1.8) * dt
				f.g.position += v; f.g.rotation.y = atan2(v.x, v.z); f.pose.speed = 2.6
			if d < 1.5 and f.cd <= 0:
				f.cd = 1.3; f.pose.atk = 0.5; hero_hp = max(0, hero_hp - 7); pop(hero.position + Vector3(0, -0.4, 0), "-7", Color("ff6a5a"))
				if hero_hp <= 0:
					hero_hp = 100; set_zone("town"); hero.position = Vector3(0, 0, 6)
				ui_hp.value = hero_hp
		if f.g.visible: f.pose.update(dt)
		f.g.scale.y = f.g.scale.x * (0.85 if f.hit > 0 else 1.0)
		f.hit -= dt
		f.bar.text = "%d/%d" % [max(f.hp, 0), f.max]
	for i in range(pops.size() - 1, -1, -1):
		var p = pops[i]; p.t += dt; p.l.position.y += dt * 1.5; p.l.modulate.a = 1.0 - p.t
		if p.t > 1: p.l.queue_free(); pops.remove_at(i)

# ---------- interface (HUD) ----------
func panel(pos: Vector2, size: Vector2, anchor := 0) -> PanelContainer:
	var p := PanelContainer.new()
	var sb := StyleBoxFlat.new(); sb.bg_color = Color(0.06, 0.16, 0.23, 0.82); sb.set_corner_radius_all(14)
	sb.border_color = Color("0a1a24"); sb.set_border_width_all(2); sb.set_content_margin_all(10)
	p.add_theme_stylebox_override("panel", sb)
	p.position = pos; p.custom_minimum_size = size
	return p

func build_ui() -> void:
	var cl := CanvasLayer.new(); add_child(cl)
	var top := panel(Vector2(12, 12), Vector2(0, 0)); cl.add_child(top)
	var hb := HBoxContainer.new(); hb.add_theme_constant_override("separation", 10); top.add_child(hb)
	ui_lv = Label.new(); ui_lv.text = "Nv 1"; hb.add_child(ui_lv)
	ui_hp = ProgressBar.new(); ui_hp.custom_minimum_size = Vector2(150, 14); ui_hp.value = 100; ui_hp.show_percentage = false
	var fill := StyleBoxFlat.new(); fill.bg_color = Color("d63a2e"); fill.set_corner_radius_all(7); ui_hp.add_theme_stylebox_override("fill", fill)
	var bg := StyleBoxFlat.new(); bg.bg_color = Color("2a1010"); bg.set_corner_radius_all(7); ui_hp.add_theme_stylebox_override("background", bg)
	ui_hp.size_flags_vertical = Control.SIZE_SHRINK_CENTER; hb.add_child(ui_hp)
	ui_kills = Label.new(); ui_kills.text = "0 abates"; hb.add_child(ui_kills)
	var zp := panel(Vector2(0, 12), Vector2(0, 0)); cl.add_child(zp)
	zp.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP, Control.PRESET_MODE_MINSIZE, 12)
	ui_zone = Label.new(); ui_zone.text = "Reino de Valdoria"; ui_zone.add_theme_color_override("font_color", Color("ffc94a")); zp.add_child(ui_zone)
	var tag := panel(Vector2(0, 0), Vector2(300, 0)); cl.add_child(tag)
	ui_tag = tag
	var tl := Label.new(); tl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; tl.custom_minimum_size = Vector2(280, 0)
	tl.add_theme_font_size_override("font_size", 13)
	tl.text = "GODOT 4 + modelos grátis do Quaternius (vila, herói, raças e monstros). A animação ainda é provisória, feita por código, até chegar o pacote de animações. Ande com WASD/setas ou clicando no chão; ataque com espaço ou clique direito. Fale com os NPCs e entre no portal roxo."
	tag.add_child(tl)
	var mp := panel(Vector2(0, 0), Vector2(0, 0)); cl.add_child(mp)
	mp.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM, Control.PRESET_MODE_MINSIZE, 150)
	ui_msg = Label.new(); mp.add_child(ui_msg); mp.visible = false
	ui_atk = Button.new(); ui_atk.text = "ATACAR"; ui_atk.custom_minimum_size = Vector2(96, 96)
	var ab := StyleBoxFlat.new(); ab.bg_color = Color("d8432e"); ab.set_corner_radius_all(48); ab.border_color = Color("2a0a06"); ab.set_border_width_all(3)
	for s in ["normal", "hover", "pressed", "focus"]: ui_atk.add_theme_stylebox_override(s, ab)
	cl.add_child(ui_atk)
	ui_atk.button_down.connect(attack)
	ui_joy = Control.new(); ui_joy.custom_minimum_size = Vector2(120, 120); ui_joy.size = Vector2(120, 120)
	ui_joy.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cl.add_child(ui_joy)
	var jb := Panel.new(); jb.size = Vector2(120, 120); jb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var js := StyleBoxFlat.new(); js.bg_color = Color(0.06, 0.16, 0.23, 0.35); js.set_corner_radius_all(60); js.border_color = Color(1, 1, 1, 0.35); js.set_border_width_all(2)
	jb.add_theme_stylebox_override("panel", js); ui_joy.add_child(jb)
	ui_knob = Panel.new(); ui_knob.size = Vector2(50, 50); ui_knob.position = Vector2(35, 35); ui_knob.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var ks := StyleBoxFlat.new(); ks.bg_color = Color(1, 0.96, 0.86, 0.85); ks.set_corner_radius_all(25)
	ui_knob.add_theme_stylebox_override("panel", ks); ui_joy.add_child(ui_knob)
	ui_joy.visible = DisplayServer.is_touchscreen_available()
