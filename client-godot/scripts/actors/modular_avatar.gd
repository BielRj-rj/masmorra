extends Node2D

## Paper-Doll 2D modular estilo Hades (reutilizado no Criador de Personagem e no SubViewport -> Sprite3D).
## Empilha: Aura Hexagonal -> Capa -> Corpo Base -> Armadura/Roupa -> Cabelo/Elmo -> Arma.

const AuraHex := preload("res://scripts/data/aura_hexagon.gd")

var aura_sprite: Sprite2D
var cape_sprite: Sprite2D
var body_sprite: Sprite2D
var chest_sprite: Sprite2D
var head_sprite: Sprite2D
var weapon_sprite: Sprite2D

var current_pose: int = 0 # 0=frente, 1=lado, 2=costas, 3=ataque
var flipped_x: bool = false
var anim_phase: float = 0.0
var is_moving: bool = false
var is_attacking: bool = false
var current_config: Dictionary = {}
var base_pos: Vector2 = Vector2.ZERO

func _ready() -> void:
	base_pos = position
	var add_mat := CanvasItemMaterial.new()
	add_mat.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD

	aura_sprite = Sprite2D.new()
	aura_sprite.texture = load("res://assets/hades/vfx/aura_flames.png")
	aura_sprite.material = add_mat
	aura_sprite.position = Vector2(0, -112)
	aura_sprite.scale = Vector2(0.88, 0.94)
	aura_sprite.z_index = -2
	add_child(aura_sprite)

	cape_sprite = Sprite2D.new()
	cape_sprite.z_index = -1
	add_child(cape_sprite)

	body_sprite = Sprite2D.new()
	body_sprite.hframes = 4
	body_sprite.vframes = 1
	body_sprite.position = Vector2(0, -122)
	body_sprite.z_index = 0
	add_child(body_sprite)

	chest_sprite = Sprite2D.new()
	chest_sprite.z_index = 1
	add_child(chest_sprite)

	head_sprite = Sprite2D.new()
	head_sprite.z_index = 2
	add_child(head_sprite)

	weapon_sprite = Sprite2D.new()
	weapon_sprite.z_index = 3
	add_child(weapon_sprite)

func apply_config(cfg: Dictionary) -> void:
	current_config = cfg.duplicate()

	# 1. Corpo base (fallback seguro para body_male se body_female ainda não existir)
	var body_item := AuraHex.find_by_id(AuraHex.BODIES, str(cfg.get("body", "male")))
	var body_path := str(body_item["path"])
	if not ResourceLoader.exists(body_path):
		body_path = "res://assets/hades/body_male.png"
	body_sprite.texture = load(body_path)

	# 2. Cabeça / Cabelo (+ tintagem se cabelo neutro)
	var head_item := AuraHex.find_by_id(AuraHex.HEADS, str(cfg.get("head", "none")))
	var head_path := str(head_item["path"])
	if head_path != "" and ResourceLoader.exists(head_path):
		head_sprite.texture = load(head_path)
		head_sprite.visible = true
		if bool(head_item["tintable"]):
			var hc := AuraHex.find_by_id(AuraHex.HAIR_COLORS, str(cfg.get("hair_color", "brown")))
			head_sprite.modulate = hc["color"]
		else:
			head_sprite.modulate = Color.WHITE
	else:
		head_sprite.visible = false

	# 3. Peitoral / Armadura
	var chest_item := AuraHex.find_by_id(AuraHex.CHESTS, str(cfg.get("chest", "none")))
	var chest_path := str(chest_item["path"])
	if chest_path != "" and ResourceLoader.exists(chest_path):
		chest_sprite.texture = load(chest_path)
		chest_sprite.visible = true
	else:
		chest_sprite.visible = false

	# 4. Capa
	var cape_item := AuraHex.find_by_id(AuraHex.CAPES, str(cfg.get("cape", "none")))
	var cape_path := str(cape_item["path"])
	if cape_path != "" and ResourceLoader.exists(cape_path):
		cape_sprite.texture = load(cape_path)
		cape_sprite.visible = true
	else:
		cape_sprite.visible = false

	# 5. Arma
	var wpn_item := AuraHex.find_by_id(AuraHex.WEAPONS, str(cfg.get("weapon", "wpn_sword")))
	var wpn_path := str(wpn_item["path"])
	if wpn_path != "" and ResourceLoader.exists(wpn_path):
		weapon_sprite.texture = load(wpn_path)
		weapon_sprite.visible = true
	else:
		weapon_sprite.visible = false

	# 6. Aura do Hexágono
	var aura := AuraHex.get_aura(int(cfg.get("aura_index", 0)))
	var acol: Color = aura["color"]
	aura_sprite.modulate = Color(acol.r, acol.g, acol.b, 0.72)

	_apply_pose_transforms()

func set_pose(pose: int, flip_x: bool, moving: bool, attacking: bool) -> void:
	current_pose = clampi(pose, 0, 3)
	flipped_x = flip_x
	is_moving = moving
	is_attacking = attacking
	body_sprite.frame = current_pose
	scale.x = -1.0 if flipped_x else 1.0
	_apply_pose_transforms()

func _apply_pose_transforms() -> void:
	var is_back := (current_pose == 2)
	var is_side := (current_pose == 1)
	var is_atk := (current_pose == 3)

	# Capa fica atrás na frente/lado, e passa para FRENTE das costas na vista traseira!
	cape_sprite.z_index = 2 if is_back else -1
	if is_back:
		cape_sprite.position = Vector2(0, -148)
		cape_sprite.scale = Vector2(0.42, 0.44)
	elif is_side:
		cape_sprite.position = Vector2(-18, -138)
		cape_sprite.scale = Vector2(0.36, 0.40)
	elif is_atk:
		cape_sprite.position = Vector2(-14, -130)
		cape_sprite.scale = Vector2(0.38, 0.40)
	else:
		cape_sprite.position = Vector2(0, -148)
		cape_sprite.scale = Vector2(0.42, 0.42)

	# Peitoral acompanha o torso
	if is_side:
		chest_sprite.position = Vector2(8, -150)
		chest_sprite.scale = Vector2(0.27, 0.33)
	elif is_atk:
		chest_sprite.position = Vector2(6, -140)
		chest_sprite.scale = Vector2(0.33, 0.32)
	elif is_back:
		chest_sprite.position = Vector2(0, -158)
		chest_sprite.scale = Vector2(0.34, 0.34)
	else:
		chest_sprite.position = Vector2(0, -160)
		chest_sprite.scale = Vector2(0.35, 0.34)

	# Cabeça / Cabelo / Elmo (alinhado ao topo da cabeça do Mannequin Hades)
	var head_id := str(current_config.get("head", "none"))
	var is_helm := (head_id == "head_helm" or head_id == "head_hood")
	if is_side:
		head_sprite.position = Vector2(24, -206 if not is_helm else -198)
		head_sprite.scale = Vector2(0.25, 0.25) if not is_helm else Vector2(0.24, 0.24)
	elif is_atk:
		head_sprite.position = Vector2(18, -194 if not is_helm else -186)
		head_sprite.scale = Vector2(0.26, 0.26) if not is_helm else Vector2(0.24, 0.24)
	elif is_back:
		head_sprite.position = Vector2(0, -222 if not is_helm else -214)
		head_sprite.scale = Vector2(0.26, 0.26) if not is_helm else Vector2(0.24, 0.24)
	else:
		head_sprite.position = Vector2(0, -224 if not is_helm else -216)
		head_sprite.scale = Vector2(0.26, 0.26) if not is_helm else Vector2(0.24, 0.24)

	# Arma na mão conforme pose
	var wpn_id := str(current_config.get("weapon", "wpn_sword"))
	var w_scale := 0.36 if wpn_id != "wpn_staff" else 0.42
	if is_atk:
		weapon_sprite.position = Vector2(54, -138)
		weapon_sprite.rotation_degrees = 58.0
		weapon_sprite.scale = Vector2(w_scale * 1.15, w_scale * 1.15)
		weapon_sprite.z_index = 4
	elif is_side:
		weapon_sprite.position = Vector2(34, -124)
		weapon_sprite.rotation_degrees = 26.0
		weapon_sprite.scale = Vector2(w_scale, w_scale)
		weapon_sprite.z_index = 3
	elif is_back:
		weapon_sprite.position = Vector2(32, -126)
		weapon_sprite.rotation_degrees = 18.0
		weapon_sprite.scale = Vector2(w_scale, w_scale)
		weapon_sprite.z_index = 1
	else:
		weapon_sprite.position = Vector2(-38, -118)
		weapon_sprite.rotation_degrees = -28.0
		weapon_sprite.scale = Vector2(w_scale, w_scale)
		weapon_sprite.z_index = 3

func _process(delta: float) -> void:
	anim_phase += delta * (11.0 if is_moving else 2.8)
	# Respiração sutil / pulinho de caminhada (sempre relativo a base_pos)
	if is_moving and not is_attacking:
		position.y = base_pos.y - absf(sin(anim_phase)) * 10.0
		rotation_degrees = sin(anim_phase) * 3.8
	elif is_attacking:
		position.y = base_pos.y - 4.0
		rotation_degrees = 0.0
	else:
		var breath := base_pos.y + sin(anim_phase) * 2.0
		position.y = lerpf(position.y, breath, minf(1.0, delta * 10.0))
		rotation_degrees = lerpf(rotation_degrees, 0.0, minf(1.0, delta * 10.0))

	# Aura pulsante viva
	if aura_sprite:
		var pulse := 1.0 + sin(anim_phase * 1.4) * 0.06
		aura_sprite.scale = Vector2(0.88 * pulse, 0.94 * pulse)
