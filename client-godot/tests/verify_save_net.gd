extends Node

## Real round trip against the local server (PORT=8085): a new account changes class and Lobby position in Godot,
## the save goes out with PUT /api/save, and a fresh login (like reopening the client) brings both back.
## Run with the server up: godot --headless --path client-godot res://tests/verify_save_net.tscn

var failures: int = 0
var user := "gdsave%d" % (Time.get_unix_time_from_system() as int % 1000000)
const PASSWORD := "senhateste123"

func _ready() -> void:
	GameState.server_url = OS.get_environment("SERVER_URL") if OS.get_environment("SERVER_URL") != "" else "http://localhost:8085"
	NetClient.authenticate("/api/register", user, PASSWORD)
	var ok: bool = (await NetClient.auth_finished)[0]
	_expect(ok, "a new account is created")
	if not ok:
		_finish()
		return
	_expect(GameState.hero_class == "guerreiro" and GameState.saved_town_position() == Vector3.INF, "a new account starts fresh")

	GameState.select_hero_class("arqueiro")
	GameState.set_town_position(Vector3(3.0, 0.0, -4.0))
	var saved: Array = [false]
	GameState.flush_account_save(func(done: bool): saved[0] = done)
	await get_tree().create_timer(1.5).timeout
	_expect(saved[0], "PUT /api/save accepted the account save")

	GameState.clear_session()
	_expect(GameState.hero_class == "arqueiro", "(class stays in memory until the next login)")
	NetClient.authenticate("/api/login", user, PASSWORD)
	ok = (await NetClient.auth_finished)[0]
	_expect(ok and GameState.hero_class == "arqueiro", "after logging in again the hero is still the archer")
	_expect(GameState.saved_town_position().distance_to(Vector3(3.0, 0.0, -4.0)) < 0.1, "after logging in again the Lobby position is back")

	var fetched: Array = [false]
	NetClient.fetch_me(func(done: bool): fetched[0] = done)
	await get_tree().create_timer(1.5).timeout
	_expect(fetched[0] and GameState.account.data.get("chars", []).size() == 1, "GET /api/me returns the same save, with the archer on the roster")
	_finish()

func _expect(ok: bool, what: String) -> void:
	if ok:
		print("  ok  ", what)
	else:
		failures += 1
		push_error("FAIL: " + what)

func _finish() -> void:
	print("SAVE NET: ", "OK" if failures == 0 else "%d FAILURE(S)" % failures)
	get_tree().quit(0 if failures == 0 else 1)
