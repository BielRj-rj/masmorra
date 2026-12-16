extends Node

## Estado global de sessão, preferências locais e conversão de coordenadas Web <-> Godot.

const SETTINGS_PATH := "user://settings.cfg"
## Bumped when a default changes for everyone: 2 = the semi-realistic modular body ("base_3d") is the playable hero;
## 3 = it starts dressed in the Guardian kimono (BodyWardrobe.STARTER_OUTFIT).
const SETTINGS_VERSION := 3
const PIXEL_SCALE := 0.05 # 1 px do mapa 2D = 0.05m no mundo 3D
const TOWN_CENTER_2D := Vector2(480.0, 660.0) # Fonte central da Praça de Valdoria

var server_url: String = "http://localhost:8085"
var token: String = ""
var username: String = ""
var role: String = "player"
var hero_name: String = "Herói"
var hero_class: String = "guerreiro"
var hero_level: int = 1
var save_data: Dictionary = {}
var offline_mode: bool = false

# Preferências de visualização (padrão aprovado: Perspectiva 26° HD-2D + Hades Modular)
var camera_mode: String = "persp26" # persp26 | persp34 | ortho
var time_mode: String = "day"       # day | sunset | night
var art_style: String = "base_3d" # base_3d | valdoria_forged | valdoria_3d | valdoria_pieces | hero_valdoria | hades_modular | lpc | style1_hd2d | style2_drakantos | style3_chibi | style4_fantasy
var fps_visible: bool = true
var worn_pieces: Array = HeroWardrobe.default_worn() # clothing and armor on the 3D hero built from pieces
var piece_tints: Dictionary = {} # piece -> "#rrggbb", from a Model Studio outfit
var worn_wearables: Dictionary = BodyWardrobe.STARTER_OUTFIT.duplicate() # playable base body: slot -> wearable slug
var current_location: String = "town" # town | limbo

# Customização modular do personagem + afinidade do Hexágono de Aura
var avatar_config: Dictionary = {
	"model_pack": "realistic",
	"body": "male",
	"head": "hair_spiky",
	"hair_color": "brown",
	"chest": "chest_plate",
	"cape": "cape_crimson",
	"weapon": "wpn_sword",
	"aura_index": 0,
	"aura_color": "#4fc3ff", # the player's own aura color (the aura type never sets it)
}

func _ready() -> void:
	load_settings()

func load_settings() -> void:
	var cfg := ConfigFile.new()
	if cfg.load(SETTINGS_PATH) != OK:
		return
	server_url = str(cfg.get_value("net", "server_url", server_url))
	username = str(cfg.get_value("net", "last_user", username))
	hero_class = str(cfg.get_value("hero", "class", hero_class))
	camera_mode = str(cfg.get_value("view", "camera_mode", camera_mode))
	time_mode = str(cfg.get_value("view", "time_mode", time_mode))
	art_style = str(cfg.get_value("view", "art_style", art_style))
	fps_visible = bool(cfg.get_value("view", "fps_visible", fps_visible))
	worn_pieces = cfg.get_value("hero", "worn_pieces", worn_pieces)
	piece_tints = cfg.get_value("hero", "piece_tints", piece_tints)
	worn_wearables = cfg.get_value("hero", "worn_wearables", worn_wearables)
	for k in avatar_config.keys():
		avatar_config[k] = cfg.get_value("avatar", k, avatar_config[k])
	if int(cfg.get_value("meta", "version", 1)) < 3:
		worn_wearables = BodyWardrobe.STARTER_OUTFIT.duplicate() # every hero starts in the Guardian kimono
	if int(cfg.get_value("meta", "version", 1)) < SETTINGS_VERSION:
		# Saves from before the modular bodies: switch once to the new playable hero; the style can be changed after.
		art_style = "base_3d"
		avatar_config["model_pack"] = "realistic"
		save_settings()

func save_settings() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("meta", "version", SETTINGS_VERSION)
	cfg.set_value("net", "server_url", server_url)
	cfg.set_value("net", "last_user", username)
	cfg.set_value("hero", "class", hero_class)
	cfg.set_value("hero", "name", hero_name)
	cfg.set_value("view", "camera_mode", camera_mode)
	cfg.set_value("view", "time_mode", time_mode)
	cfg.set_value("view", "art_style", art_style)
	cfg.set_value("view", "fps_visible", fps_visible)
	cfg.set_value("hero", "worn_pieces", worn_pieces)
	cfg.set_value("hero", "piece_tints", piece_tints)
	cfg.set_value("hero", "worn_wearables", worn_wearables)
	for k in avatar_config.keys():
		cfg.set_value("avatar", k, avatar_config[k])
	cfg.save(SETTINGS_PATH)

func set_authenticated(user: String, auth_token: String, account_role: String, raw_save: Variant) -> void:
	offline_mode = false
	username = user
	token = auth_token
	role = account_role if account_role != "" else "player"
	if raw_save is Dictionary:
		save_data = raw_save
		_extract_hero_from_save(save_data)
	else:
		save_data = {}
		hero_name = user
		hero_level = 1
	save_settings()

func set_offline(chosen_class: String) -> void:
	offline_mode = true
	token = ""
	username = "offline"
	role = "admin"
	hero_name = "Tester"
	hero_class = chosen_class
	hero_level = 1
	save_settings()

func clear_session() -> void:
	token = ""
	offline_mode = false
	save_data = {}

func _extract_hero_from_save(sv: Dictionary) -> void:
	var chars: Variant = sv.get("chars", [])
	if chars is Array and not chars.is_empty():
		var first: Variant = chars[0]
		if first is Dictionary:
			var cls := str(first.get("c", hero_class))
			if cls in ["guerreiro", "mago", "arqueiro", "assassino", "curandeiro"]:
				hero_class = cls
			var n := str(first.get("n", username))
			if n != "":
				hero_name = n
			hero_level = maxi(1, int(first.get("lv", 1)))
			return
	hero_name = username

func godot_to_town2d(pos: Vector3) -> Vector2:
	return Vector2(
		TOWN_CENTER_2D.x + pos.x / PIXEL_SCALE,
		TOWN_CENTER_2D.y + pos.z / PIXEL_SCALE
	)

func town2d_to_godot(x2d: float, y2d: float) -> Vector3:
	return Vector3(
		(x2d - TOWN_CENTER_2D.x) * PIXEL_SCALE,
		0.0,
		(y2d - TOWN_CENTER_2D.y) * PIXEL_SCALE
	)
