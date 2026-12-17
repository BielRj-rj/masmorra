extends Node

## Estado global de sessão, preferências locais e conversão de coordenadas Web <-> Godot.

const RETIRED_OUTFIT := "kimono_do_guardiao" # no longer in the game: saves that wear it get the starter clothes
const SETTINGS_PATH := "user://settings.cfg"
const TEST_SETTINGS_PATH := "user://settings_test.cfg" # the checks in res://tests/ must not change the player's choices
## Bumped when a default changes for everyone: 2 = the semi-realistic modular body ("base_3d") is the playable hero;
## 3 = it starts dressed in the starter clothes (BodyWardrobe.STARTER_OUTFIT); 4 = the only body is the planar
## Quaternius one, with its neutral cut.
const SETTINGS_VERSION := 4
const PIXEL_SCALE := 0.05 # 1 px do mapa 2D = 0.05m no mundo 3D
const TOWN_CENTER_2D := Vector2(480.0, 660.0) # Fonte central da Praça de Valdoria
const OFFLINE_SAVE_PATH := "user://offline_save.json"
## Changes are sent together a moment after the last one, so walking around does not flood PUT /api/save.
const SAVE_DEBOUNCE_SEC := 1.5
const QUIT_SAVE_TIMEOUT_SEC := 3.0

signal account_changed()

var server_url: String = "http://localhost:8085"
var token: String = ""
var username: String = ""
var role: String = "player"
var hero_name: String = "Herói"
var hero_class: String = "guerreiro"
var hero_level: int = 1
var save_data: Dictionary = {}
var offline_mode: bool = false
## The account save shared with the Web client (GET /api/me, PUT /api/save); offline it lives in OFFLINE_SAVE_PATH.
var account: AccountSave = AccountSave.from_dict(null, "")
var _save_dirty: bool = false
var _save_timer: float = 0.0
var _quitting: bool = false

# Preferências de visualização (padrão aprovado: Perspectiva 26° HD-2D + Hades Modular)
var camera_mode: String = "persp26" # persp26 | persp34 | ortho
var time_mode: String = "day"       # day | sunset | night
var art_style: String = "base_3d" # base_3d | valdoria_forged | valdoria_3d | valdoria_pieces | hero_valdoria | hades_modular | lpc | style1_hd2d | style2_drakantos | style3_chibi | style4_fantasy
var lighting_style: String = "biome" # how Mundo 0 is lit (LightingStyles.STYLES)
var planar_outfit: String = "peasant" # what the planar body wears (PlayerBody.PLANAR_OUTFITS)
var fps_visible: bool = true
var worn_pieces: Array = HeroWardrobe.default_worn() # clothing and armor on the 3D hero built from pieces
var piece_tints: Dictionary = {} # piece -> "#rrggbb", from a Model Studio outfit
var weapon_skins: Dictionary = {} # weapon kind -> WeaponSkins slug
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
	get_tree().set_auto_accept_quit(false)

func _process(delta: float) -> void:
	if not _save_dirty:
		return
	_save_timer -= delta
	if _save_timer <= 0.0:
		flush_account_save()

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST:
		_quit_after_saving()

## Marks the account save as changed; it is written (server or offline file) shortly after.
func request_account_save() -> void:
	_save_dirty = true
	_save_timer = SAVE_DEBOUNCE_SEC

## Writes the account save now; `done` runs when the server answered (or right away offline / nothing to send).
func flush_account_save(done: Callable = Callable()) -> void:
	_save_dirty = false
	save_data = account.data
	if offline_mode:
		_write_offline_save()
		if done.is_valid():
			done.call(true)
		return
	if token == "":
		if done.is_valid():
			done.call(false)
		return
	NetClient.push_save(account.to_dict(), account.level(), done)

## Sends the account save now if something changed (leaving a scene, logging out).
func flush_pending_account_save() -> void:
	if _save_dirty:
		flush_account_save()

func _quit_after_saving() -> void:
	if _quitting:
		return
	_quitting = true
	if not _save_dirty:
		get_tree().quit()
		return
	get_tree().create_timer(QUIT_SAVE_TIMEOUT_SEC).timeout.connect(func(): get_tree().quit())
	flush_account_save(func(_ok: bool): get_tree().quit())

## The hero the account plays now (class buttons, login choice); saved with the account.
func select_hero_class(class_id: String) -> void:
	if not (class_id in AccountSave.CLASS_IDS):
		return
	account.set_active_class(class_id)
	_apply_account_hero()
	request_account_save()

func set_town_position(world_pos: Vector3) -> void:
	var pos := godot_to_town2d(world_pos)
	if pos.distance_to(account.town_position()) < 4.0:
		return
	account.set_town_position(pos)
	request_account_save()

## Where the hero was left in the Lobby, or Vector3.INF for a first visit.
func saved_town_position() -> Vector3:
	var pos := account.town_position()
	if pos == Vector2.INF:
		return Vector3.INF
	return town2d_to_godot(pos.x, pos.y)

func equip_item(slot: String, uid: String) -> bool:
	if not account.equip(hero_class, slot, uid):
		return false
	request_account_save()
	account_changed.emit()
	return true

func unequip_item(slot: String) -> void:
	account.unequip(hero_class, slot)
	request_account_save()
	account_changed.emit()

## Replaces the account save (login, GET /api/me) and the hero shown from it.
func apply_account_save(raw_save: Variant) -> void:
	account = AccountSave.from_dict(raw_save, username)
	save_data = account.data
	_apply_account_hero()
	account_changed.emit()

func _apply_account_hero() -> void:
	hero_class = account.active_class()
	hero_name = account.hero_name()
	hero_level = account.level()

func _read_offline_save() -> Variant:
	if not FileAccess.file_exists(OFFLINE_SAVE_PATH):
		return null
	return JSON.parse_string(FileAccess.get_file_as_string(OFFLINE_SAVE_PATH))

func _write_offline_save() -> void:
	var file := FileAccess.open(OFFLINE_SAVE_PATH, FileAccess.WRITE)
	if file:
		file.store_string(JSON.stringify(account.to_dict()))

func load_settings() -> void:
	var cfg := ConfigFile.new()
	if cfg.load(_settings_path()) != OK:
		return
	server_url = str(cfg.get_value("net", "server_url", server_url))
	username = str(cfg.get_value("net", "last_user", username))
	hero_class = str(cfg.get_value("hero", "class", hero_class))
	camera_mode = str(cfg.get_value("view", "camera_mode", camera_mode))
	time_mode = str(cfg.get_value("view", "time_mode", time_mode))
	art_style = str(cfg.get_value("view", "art_style", art_style))
	planar_outfit = str(cfg.get_value("view", "planar_outfit", planar_outfit))
	lighting_style = str(cfg.get_value("view", "lighting_style", lighting_style))
	if not LightingStyles.STYLES.has(lighting_style):
		lighting_style = LightingStyles.DEFAULT_STYLE
	fps_visible = bool(cfg.get_value("view", "fps_visible", fps_visible))
	worn_pieces = cfg.get_value("hero", "worn_pieces", worn_pieces)
	piece_tints = cfg.get_value("hero", "piece_tints", piece_tints)
	weapon_skins = cfg.get_value("hero", "weapon_skins", weapon_skins)
	worn_wearables = cfg.get_value("hero", "worn_wearables", worn_wearables)
	for k in avatar_config.keys():
		avatar_config[k] = cfg.get_value("avatar", k, avatar_config[k])
	if int(cfg.get_value("meta", "version", 1)) < 3:
		worn_wearables = BodyWardrobe.STARTER_OUTFIT.duplicate() # every hero starts dressed
	for slot: String in worn_wearables:
		if str(worn_wearables[slot]).begins_with(RETIRED_OUTFIT):
			worn_wearables = BodyWardrobe.STARTER_OUTFIT.duplicate()
			break
	if int(cfg.get_value("meta", "version", 1)) < SETTINGS_VERSION:
		# Saves from before the current playable body: switch once to it; the style can be changed after.
		art_style = "base_3d"
		worn_wearables["Hair"] = PlayerBody.PLANAR_HAIR
		avatar_config["model_pack"] = "realistic"
		save_settings()

func _settings_path() -> String:
	for argument in OS.get_cmdline_args():
		if argument.begins_with("res://tests/"):
			return TEST_SETTINGS_PATH
	return SETTINGS_PATH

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
	cfg.set_value("view", "planar_outfit", planar_outfit)
	cfg.set_value("view", "lighting_style", lighting_style)
	cfg.set_value("view", "fps_visible", fps_visible)
	cfg.set_value("hero", "worn_pieces", worn_pieces)
	cfg.set_value("hero", "piece_tints", piece_tints)
	cfg.set_value("hero", "weapon_skins", weapon_skins)
	cfg.set_value("hero", "worn_wearables", worn_wearables)
	for k in avatar_config.keys():
		cfg.set_value("avatar", k, avatar_config[k])
	cfg.save(_settings_path())

func set_authenticated(user: String, auth_token: String, account_role: String, raw_save: Variant) -> void:
	offline_mode = false
	username = user
	token = auth_token
	role = account_role if account_role != "" else "player"
	apply_account_save(raw_save)
	save_settings()

func set_offline(chosen_class: String) -> void:
	offline_mode = true
	token = ""
	username = "offline"
	role = "admin"
	apply_account_save(_read_offline_save())
	if not account.data.has("lastCls"):
		account.set_active_class(chosen_class, "Tester")
		_apply_account_hero()
	save_settings()

func clear_session() -> void:
	token = ""
	offline_mode = false
	save_data = {}
	_save_dirty = false
	account = AccountSave.from_dict(null, "")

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
