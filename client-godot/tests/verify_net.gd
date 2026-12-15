extends Node

## Teste de integração real (headless) do cliente Godot 4.8 contra http://localhost:8085:
## ping -> login -> ws-ticket -> WebSocket -> pos -> players.

var elapsed: float = 0.0
var got_ping: bool = false
var got_auth: bool = false
var got_ws: bool = false
var got_players: bool = false

func _ready() -> void:
	GameState.server_url = "http://localhost:8085"
	NetClient.ping_finished.connect(_on_ping)
	NetClient.auth_finished.connect(_on_auth)
	NetClient.ws_state_changed.connect(_on_ws)
	NetClient.players_updated.connect(_on_players)
	NetClient.ping_server()

func _on_ping(ok: bool, ver: String, err: String) -> void:
	if not ok:
		push_error("PING FAILED: " + err)
		get_tree().quit(1)
		return
	got_ping = true
	print("OK ping: ", ver)
	NetClient.authenticate("/api/login", "vitor", "admin123")

func _on_auth(ok: bool, err: String) -> void:
	if not ok:
		push_error("AUTH FAILED: " + err)
		get_tree().quit(1)
		return
	got_auth = true
	print("OK auth: user=", GameState.username, " role=", GameState.role)
	NetClient.connect_realtime()

func _on_ws(connected: bool, st: String) -> void:
	if connected:
		got_ws = true
		print("OK ws connected: ", st)
		NetClient.send_position(Vector3(1.0, 0.0, 2.0), 2, false, "town", 1.0)
	elif got_auth and not got_ws and st != "Conectando…":
		push_error("WS FAILED: " + st)
		get_tree().quit(1)

func _on_players(list: Array) -> void:
	if not got_players and not list.is_empty():
		got_players = true
		print("OK players snapshot received: count=", list.size())
		NetClient.disconnect_realtime()
		get_tree().quit(0)

func _process(delta: float) -> void:
	elapsed += delta
	if elapsed > 6.0:
		push_error("TIMEOUT verify_net: ping=%s auth=%s ws=%s players=%s" % [got_ping, got_auth, got_ws, got_players])
		get_tree().quit(1)
