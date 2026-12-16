extends Node

## Cliente HTTP + WebSocket compatível com src/shared/protocol.ts e src/server/.
## Mantém as invariantes de segurança: autenticação via Bearer + ticket efêmero /api/ws-ticket.

signal ping_finished(ok: bool, version: String, error_msg: String)
signal auth_finished(ok: bool, error_msg: String)
signal ws_state_changed(connected: bool, status_text: String)
signal players_updated(players: Array)
signal chat_received(entry: Dictionary)
signal kicked(reason: String)
signal admin_limbo_requested()

var ws: WebSocketPeer = WebSocketPeer.new()
var ws_connected: bool = false
var ws_connecting: bool = false
var ws_fetching_ticket: bool = false
var online_players: Array = []
var chat_history: Array[Dictionary] = []

var _pos_timer: float = 0.0
var _last_pos_sent: Vector3 = Vector3.INF
var _last_dir_sent: int = -1
var _last_where_sent: String = ""
var _last_cls_sent: String = ""

func _base_url() -> String:
	return GameState.server_url.strip_edges().trim_suffix("/")

func _make_ws_url(ticket: String) -> String:
	var base := _base_url()
	if base.begins_with("https://"):
		base = "wss://" + base.substr(8)
	elif base.begins_with("http://"):
		base = "ws://" + base.substr(7)
	return "%s/ws?ticket=%s" % [base, ticket.uri_encode()]

func ping_server() -> void:
	var http := HTTPRequest.new()
	add_child(http)
	http.timeout = 4.0
	http.request_completed.connect(func(result: int, code: int, _headers: PackedStringArray, body: PackedByteArray):
		http.queue_free()
		if result != HTTPRequest.RESULT_SUCCESS or code != 200:
			ping_finished.emit(false, "", "Servidor offline (%d)" % code)
			return
		var parsed: Variant = JSON.parse_string(body.get_string_from_utf8())
		if parsed is Dictionary and bool(parsed.get("ok", false)):
			ping_finished.emit(true, str(parsed.get("ver", "?")), "")
		else:
			ping_finished.emit(false, "", "Resposta inválida")
	)
	var err := http.request(_base_url() + "/api/ping")
	if err != OK:
		http.queue_free()
		ping_finished.emit(false, "", "URL inválida")

func authenticate(endpoint: String, user: String, password: String) -> void:
	var http := HTTPRequest.new()
	add_child(http)
	http.timeout = 6.0
	var payload := JSON.stringify({"user": user.strip_edges(), "pass": password})
	var headers := PackedStringArray(["Content-Type: application/json"])
	http.request_completed.connect(func(result: int, code: int, _headers: PackedStringArray, body: PackedByteArray):
		http.queue_free()
		if result != HTTPRequest.RESULT_SUCCESS:
			auth_finished.emit(false, "Não foi possível conectar ao servidor.")
			return
		var parsed: Variant = JSON.parse_string(body.get_string_from_utf8())
		if code != 200 or not (parsed is Dictionary):
			var err_txt := str(parsed.get("erro", "Falha no login (%d)" % code)) if parsed is Dictionary else ("Erro HTTP %d" % code)
			auth_finished.emit(false, err_txt)
			return
		var auth_token := str(parsed.get("token", ""))
		var auth_user := str(parsed.get("user", user))
		var account_role := str(parsed.get("role", "player"))
		if auth_token == "":
			auth_finished.emit(false, "Token ausente na resposta.")
			return
		GameState.set_authenticated(auth_user, auth_token, account_role, parsed.get("save", null))
		auth_finished.emit(true, "")
	)
	var err := http.request(_base_url() + endpoint, headers, HTTPClient.METHOD_POST, payload)
	if err != OK:
		http.queue_free()
		auth_finished.emit(false, "Falha ao enviar requisição.")

## PUT /api/save with the whole account save (same body as the Web client); `done(ok)` runs when answered.
func push_save(save: Dictionary, level: int, done: Callable = Callable()) -> void:
	var http := HTTPRequest.new()
	add_child(http)
	http.timeout = 8.0
	var headers := PackedStringArray(["Content-Type: application/json", "Authorization: Bearer " + GameState.token])
	http.request_completed.connect(func(result: int, code: int, _headers: PackedStringArray, _body: PackedByteArray):
		http.queue_free()
		var ok := result == HTTPRequest.RESULT_SUCCESS and code == 200
		if not ok:
			push_warning("PUT /api/save failed (%d / %d)" % [result, code])
		if done.is_valid():
			done.call(ok)
	)
	var err := http.request(_base_url() + "/api/save", headers, HTTPClient.METHOD_PUT, JSON.stringify({"save": save, "lv": level}))
	if err != OK:
		http.queue_free()
		if done.is_valid():
			done.call(false)

## GET /api/me: the account save as the server has it now; `done(ok)` runs after GameState took it.
func fetch_me(done: Callable = Callable()) -> void:
	var http := HTTPRequest.new()
	add_child(http)
	http.timeout = 6.0
	var headers := PackedStringArray(["Authorization: Bearer " + GameState.token])
	http.request_completed.connect(func(result: int, code: int, _headers: PackedStringArray, body: PackedByteArray):
		http.queue_free()
		var parsed: Variant = JSON.parse_string(body.get_string_from_utf8()) if result == HTTPRequest.RESULT_SUCCESS else null
		var ok := code == 200 and parsed is Dictionary
		if ok:
			GameState.apply_account_save(parsed.get("save", null))
		if done.is_valid():
			done.call(ok)
	)
	var err := http.request(_base_url() + "/api/me", headers)
	if err != OK:
		http.queue_free()
		if done.is_valid():
			done.call(false)

func connect_realtime() -> void:
	if GameState.offline_mode or GameState.token == "":
		return
	if ws_connected or ws_connecting or ws_fetching_ticket:
		return
	ws_fetching_ticket = true
	ws_state_changed.emit(false, "Conectando…")

	var http := HTTPRequest.new()
	add_child(http)
	http.timeout = 5.0
	var headers := PackedStringArray(["Authorization: Bearer " + GameState.token])
	http.request_completed.connect(func(result: int, code: int, _headers: PackedStringArray, body: PackedByteArray):
		http.queue_free()
		ws_fetching_ticket = false
		if result != HTTPRequest.RESULT_SUCCESS or code != 200:
			ws_state_changed.emit(false, "Ticket WS recusado (%d)" % code)
			return
		var parsed: Variant = JSON.parse_string(body.get_string_from_utf8())
		var ticket := str(parsed.get("ticket", "")) if parsed is Dictionary else ""
		if ticket == "":
			ws_state_changed.emit(false, "Ticket WS inválido")
			return
		ws = WebSocketPeer.new()
		var err := ws.connect_to_url(_make_ws_url(ticket))
		if err != OK:
			ws_state_changed.emit(false, "Erro ao abrir WebSocket")
			return
		ws_connecting = true
	)
	var err := http.request(_base_url() + "/api/ws-ticket", headers, HTTPClient.METHOD_POST, "")
	if err != OK:
		http.queue_free()
		ws_fetching_ticket = false
		ws_state_changed.emit(false, "Erro de rede")

func disconnect_realtime() -> void:
	if ws.get_ready_state() != WebSocketPeer.STATE_CLOSED:
		ws.close()
	ws_connected = false
	ws_connecting = false
	ws_fetching_ticket = false
	online_players.clear()
	_last_pos_sent = Vector3.INF
	ws_state_changed.emit(false, "Desconectado")

func send_json(data: Dictionary) -> void:
	if not ws_connected or ws.get_ready_state() != WebSocketPeer.STATE_OPEN:
		return
	ws.send_text(JSON.stringify(data))

func send_position(world_pos: Vector3, dir: int, moving: bool, where: String, delta: float) -> void:
	if not ws_connected:
		return
	_pos_timer += delta
	var moved := _last_pos_sent == Vector3.INF or world_pos.distance_to(_last_pos_sent) > 0.08
	var changed := dir != _last_dir_sent or where != _last_where_sent or GameState.hero_class != _last_cls_sent
	if _pos_timer < 0.12:
		return
	if not moved and not changed and _pos_timer < 1.2:
		return
	_pos_timer = 0.0
	_last_pos_sent = world_pos
	_last_dir_sent = dir
	_last_where_sent = where
	_last_cls_sent = GameState.hero_class

	var p2d := GameState.godot_to_town2d(world_pos)
	send_json({
		"t": "pos",
		"x": round(p2d.x),
		"y": round(p2d.y),
		"dir": dir,
		"cls": GameState.hero_class,
		"name": GameState.hero_name,
		"lv": GameState.hero_level,
		"where": where,
		"mv": moving,
	})

func send_chat(msg: String, ch: String = "all") -> void:
	var clean := msg.strip_edges()
	if clean == "":
		return
	if GameState.offline_mode:
		var entry := {"ch": "sys", "from": "Local", "msg": clean}
		_record_chat(entry)
		if clean == "/limbo":
			admin_limbo_requested.emit()
		return
	send_json({"t": "chat", "ch": ch, "msg": clean})

func _record_chat(entry: Dictionary) -> void:
	chat_history.append(entry)
	if chat_history.size() > 80:
		chat_history.pop_front()
	chat_received.emit(entry)

func _process(_delta: float) -> void:
	if not ws_connected and not ws_connecting:
		return
	ws.poll()
	var state := ws.get_ready_state()
	if state == WebSocketPeer.STATE_OPEN:
		if not ws_connected:
			ws_connected = true
			ws_connecting = false
			ws_state_changed.emit(true, "Online")
		while ws.get_available_packet_count() > 0:
			var raw := ws.get_packet().get_string_from_utf8()
			var parsed: Variant = JSON.parse_string(raw)
			if parsed is Dictionary:
				_handle_server_message(parsed)
	elif state == WebSocketPeer.STATE_CLOSED:
		if ws_connected or ws_connecting:
			ws_connected = false
			ws_connecting = false
			online_players.clear()
			ws_state_changed.emit(false, "Desconectado")

func _handle_server_message(msg: Dictionary) -> void:
	var kind := str(msg.get("t", ""))
	match kind:
		"players":
			var list: Variant = msg.get("list", [])
			if list is Array:
				online_players = list
				players_updated.emit(online_players)
		"chat":
			_record_chat({
				"ch": str(msg.get("ch", "all")),
				"from": str(msg.get("from", "")),
				"user": str(msg.get("user", "")),
				"msg": str(msg.get("msg", "")),
			})
		"kicked":
			var reason := str(msg.get("reason", "Conexão encerrada pelo servidor."))
			disconnect_realtime()
			kicked.emit(reason)
		"admin":
			if str(msg.get("action", "")) == "limbo":
				admin_limbo_requested.emit()
