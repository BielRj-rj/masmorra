// AUTO-GENERATED from src/server/ via `npm run build:server`. Do not edit directly.

"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/server/index.ts
var import_node_os = __toESM(require("node:os"));

// src/server/config.ts
var import_node_path = __toESM(require("node:path"));
function loadConfig(baseDir = process.cwd()) {
  const dataDir = import_node_path.default.join(baseDir, "dados");
  return {
    port: Number(process.env.PORT) || 8080,
    rootDir: baseDir,
    gameDir: import_node_path.default.join(baseDir, "jogo"),
    dataDir,
    dbFile: import_node_path.default.join(dataDir, "banco.json"),
    githubRepo: process.env.GITHUB_REPO || "BielRj-rj/masmorra",
    githubBranch: process.env.GITHUB_BRANCH || "main",
    enableAutoUpdate: process.env.DISABLE_AUTO_UPDATE !== "1",
    enableTunnelWatcher: process.env.DISABLE_TUNNEL_WATCHER !== "1",
    broadcastIntervalMs: 166
    // 6 Hz snapshot broadcast (Phase 3 upgrades this to 20-30 Hz)
  };
}

// src/server/db.ts
var import_node_fs = __toESM(require("node:fs"));
var import_node_path2 = __toESM(require("node:path"));

// src/server/crypto.ts
var import_node_crypto = __toESM(require("node:crypto"));
var DUMMY_SALT = "00000000000000000000000000000000";
var DUMMY_HASH = hashPassword("__masmorra_dummy_password__", DUMMY_SALT);
function normalizeUsername(value) {
  return String(value ?? "").trim().toLowerCase();
}
function isValidUsername(username) {
  return /^[a-z0-9_.-]{3,16}$/.test(username);
}
function generateSalt() {
  return import_node_crypto.default.randomBytes(16).toString("hex");
}
function hashPassword(password, salt) {
  return import_node_crypto.default.scryptSync(String(password), salt, 32).toString("hex");
}
function verifyPassword(password, salt, expectedHex) {
  if (!salt || !expectedHex) {
    const dummyActual = hashPassword(password, DUMMY_SALT);
    timingSafeHexEqual(dummyActual, DUMMY_HASH);
    return false;
  }
  const actual = hashPassword(password, salt);
  return timingSafeHexEqual(actual, expectedHex);
}
function timingSafeHexEqual(aHex, bHex) {
  try {
    const a = Buffer.from(aHex, "hex");
    const b = Buffer.from(bHex, "hex");
    if (a.length !== b.length || a.length === 0) return false;
    return import_node_crypto.default.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
function generateOpaqueToken() {
  return import_node_crypto.default.randomBytes(24).toString("hex");
}
function digestToken(rawToken) {
  return "sha256:" + import_node_crypto.default.createHash("sha256").update(rawToken).digest("hex");
}
var WsTicketStore = class {
  constructor(ttlMs = 3e4, now = () => Date.now()) {
    this.ttlMs = ttlMs;
    this.now = now;
  }
  tickets = /* @__PURE__ */ new Map();
  issue(user) {
    this.prune();
    const ticket = import_node_crypto.default.randomBytes(20).toString("hex");
    this.tickets.set(ticket, { user, expiresAt: this.now() + this.ttlMs });
    return { ticket, expiresInMs: this.ttlMs };
  }
  consume(ticket) {
    const entry = this.tickets.get(ticket);
    if (!entry) return null;
    this.tickets.delete(ticket);
    if (entry.expiresAt < this.now()) return null;
    return entry.user;
  }
  prune() {
    const t = this.now();
    for (const [key, entry] of this.tickets) {
      if (entry.expiresAt < t) this.tickets.delete(key);
    }
  }
};

// src/server/db.ts
var MAX_ACTIVE_TOKENS_PER_USER = 5;
var MAX_AUDIT_ENTRIES = 2e3;
function migratePlaintextTokens(db) {
  let migrated = false;
  for (const user of Object.values(db.users)) {
    if (!Array.isArray(user.tokens)) {
      user.tokens = [];
      continue;
    }
    user.tokens = user.tokens.map((tok) => {
      if (tok.startsWith("sha256:")) return tok;
      migrated = true;
      return digestToken(tok);
    });
  }
  return migrated;
}
var InMemoryGameStore = class {
  db;
  dirty = false;
  constructor(initial) {
    this.db = {
      users: initial?.users ?? {},
      clans: initial?.clans ?? {},
      audit: initial?.audit ?? []
    };
    if (migratePlaintextTokens(this.db)) {
      this.dirty = true;
    }
  }
  getUser(username) {
    return this.db.users[username] ?? null;
  }
  createUser(user) {
    this.db.users[user.name] = user;
    this.markDirty();
  }
  issueSessionToken(user) {
    const raw = generateOpaqueToken();
    const hashed = digestToken(raw);
    user.tokens = (user.tokens ?? []).slice(-(MAX_ACTIVE_TOKENS_PER_USER - 1));
    user.tokens.push(hashed);
    this.markDirty();
    return raw;
  }
  findUserByToken(rawToken) {
    if (!rawToken) return null;
    const expectedHex = digestToken(rawToken).slice("sha256:".length);
    for (const user of Object.values(this.db.users)) {
      for (const stored of user.tokens ?? []) {
        if (!stored.startsWith("sha256:")) continue;
        if (timingSafeHexEqual(stored.slice("sha256:".length), expectedHex)) {
          return user;
        }
      }
    }
    return null;
  }
  revokeToken(user, rawToken) {
    const expectedHex = digestToken(rawToken).slice("sha256:".length);
    user.tokens = (user.tokens ?? []).filter((stored) => {
      if (!stored.startsWith("sha256:")) return true;
      return !timingSafeHexEqual(stored.slice("sha256:".length), expectedHex);
    });
    this.markDirty();
  }
  saveProgress(user, save) {
    user.save = save;
    user.saved = Date.now();
    this.markDirty();
  }
  listClans() {
    return Object.values(this.db.clans);
  }
  getClanByKey(lowerName) {
    return this.db.clans[lowerName] ?? null;
  }
  findClanOfUser(username) {
    for (const clan of Object.values(this.db.clans)) {
      if (clan.members.includes(username)) return clan;
    }
    return null;
  }
  putClan(clan) {
    this.db.clans[clan.name.toLowerCase()] = clan;
    this.markDirty();
  }
  deleteClan(lowerName) {
    delete this.db.clans[lowerName];
    this.markDirty();
  }
  appendAudit(entry) {
    const audit = this.db.audit ??= [];
    audit.push(entry);
    if (audit.length > MAX_AUDIT_ENTRIES) audit.splice(0, audit.length - MAX_AUDIT_ENTRIES);
    this.markDirty();
  }
  listAudit(limit) {
    return limit > 0 ? (this.db.audit ?? []).slice(-limit) : [];
  }
  markDirty() {
    this.dirty = true;
  }
  flush() {
    this.dirty = false;
  }
  dispose() {
    this.flush();
  }
};
var FileGameStore = class extends InMemoryGameStore {
  constructor(filePath, flushIntervalMs = 1500) {
    import_node_fs.default.mkdirSync(import_node_path2.default.dirname(filePath), { recursive: true });
    let loaded = {};
    try {
      loaded = JSON.parse(import_node_fs.default.readFileSync(filePath, "utf8"));
    } catch {
    }
    super(loaded);
    this.filePath = filePath;
    this.timer = setInterval(() => this.flush(), flushIntervalMs);
    this.timer.unref?.();
  }
  timer;
  flush() {
    if (!this.dirty) return;
    this.dirty = false;
    const tmp = this.filePath + ".tmp";
    try {
      import_node_fs.default.writeFileSync(tmp, JSON.stringify(this.db));
      try {
        import_node_fs.default.copyFileSync(this.filePath, this.filePath + ".bak");
      } catch {
      }
      import_node_fs.default.renameSync(tmp, this.filePath);
    } catch (err) {
      console.error("Erro ao salvar o banco:", err.message);
      this.dirty = true;
    }
  }
  dispose() {
    clearInterval(this.timer);
    this.flush();
  }
};

// src/server/http.ts
var import_node_fs3 = __toESM(require("node:fs"));
var import_node_http = __toESM(require("node:http"));
var import_node_path4 = __toESM(require("node:path"));

// src/server/rate-limit.ts
var PRUNE_EVERY_N_CALLS = 256;
var SlidingWindowRateLimiter = class {
  constructor(maxRequests = 20, windowMs = 6e4, now = () => Date.now()) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.now = now;
  }
  buckets = /* @__PURE__ */ new Map();
  callsSincePrune = 0;
  isLimited(key) {
    const current = this.now();
    this.pruneIdleBucketsPeriodically(current);
    const existing = this.buckets.get(key) ?? [];
    const recent = existing.filter((ts) => current - ts < this.windowMs);
    recent.push(current);
    this.buckets.set(key, recent);
    return recent.length > this.maxRequests;
  }
  get trackedKeys() {
    return this.buckets.size;
  }
  // Without pruning, every IP that ever hit the server would stay in memory forever.
  pruneIdleBucketsPeriodically(current) {
    if (++this.callsSincePrune < PRUNE_EVERY_N_CALLS) return;
    this.callsSincePrune = 0;
    for (const [key, timestamps] of this.buckets) {
      const newest = timestamps[timestamps.length - 1] ?? 0;
      if (current - newest >= this.windowMs) this.buckets.delete(key);
    }
  }
};

// src/shared/types.ts
var ACCOUNT_ROLES = ["player", "mod", "admin"];

// src/server/permissions.ts
var MODERATOR_PERMISSIONS = ["chat.mute", "player.kick", "account.ban"];
var ROLE_PERMISSIONS = {
  player: /* @__PURE__ */ new Set(),
  mod: new Set(MODERATOR_PERMISSIONS),
  admin: /* @__PURE__ */ new Set([
    ...MODERATOR_PERMISSIONS,
    "account.role.set",
    "server.announce",
    "audit.read",
    "debug.tools"
  ])
};
function roleHasPermission(role, permission) {
  return ROLE_PERMISSIONS[role].has(permission);
}
function isAccountRole(value) {
  return typeof value === "string" && ACCOUNT_ROLES.includes(value);
}
function outranks(actor, target) {
  return ACCOUNT_ROLES.indexOf(actor) > ACCOUNT_ROLES.indexOf(target);
}

// src/server/account-authority.ts
var StoreAccountAuthority = class {
  constructor(store2, now = Date.now) {
    this.store = store2;
    this.now = now;
  }
  roleOf(username) {
    return this.store.getUser(username)?.role ?? "player";
  }
  can(username, permission) {
    return roleHasPermission(this.roleOf(username), permission);
  }
  setRole(username, role) {
    this.update(username, (user) => {
      user.role = role;
    });
  }
  activeBan(username) {
    return this.activeSanction(this.store.getUser(username)?.ban);
  }
  activeMute(username) {
    return this.activeSanction(this.store.getUser(username)?.mute);
  }
  ban(username, sanction) {
    this.update(username, (user) => {
      user.ban = sanction;
      user.tokens = [];
    });
  }
  unban(username) {
    this.update(username, (user) => {
      delete user.ban;
    });
  }
  mute(username, sanction) {
    this.update(username, (user) => {
      user.mute = sanction;
    });
  }
  unmute(username) {
    this.update(username, (user) => {
      delete user.mute;
    });
  }
  record(entry) {
    this.store.appendAudit({ at: this.now(), ...entry });
  }
  recentAudit(limit) {
    return this.store.listAudit(limit);
  }
  activeSanction(sanction) {
    if (!sanction) return null;
    if (sanction.until !== null && sanction.until <= this.now()) return null;
    return sanction;
  }
  update(username, change) {
    const user = this.store.getUser(username);
    if (!user) return;
    change(user);
    this.store.markDirty();
  }
};
function describeSanctionEnd(sanction) {
  if (sanction.until === null) return "permanentemente";
  const when = new Date(sanction.until).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
  return `at\xE9 ${when}`;
}
function describeBan(ban) {
  return `Conta banida ${describeSanctionEnd(ban)}. Motivo: ${ban.reason}`;
}

// src/server/routes.ts
var SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "no-referrer"
};
function sendJson(res, code, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(code, {
    ...SECURITY_HEADERS,
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(body);
}
function readJsonBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error("grande demais"));
        req.destroy();
      } else {
        chunks.push(chunk);
      }
    });
    req.on("end", () => {
      try {
        if (chunks.length === 0) return resolve({});
        const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          return reject(new Error("corpo deve ser objeto JSON"));
        }
        resolve(parsed);
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}
async function handleApiRequest(req, res, url, deps) {
  const { store: store2, hub, rateLimiter, wsTickets, getVersion } = deps;
  const authHeader = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  const me = store2.findUserByToken(authHeader);
  const pathname = url.pathname;
  const { authority } = hub;
  const clientIp = req.socket.remoteAddress || "unknown";
  try {
    if (pathname === "/api/ping") {
      return sendJson(res, 200, { ok: true, game: "masmorra", ver: getVersion() });
    }
    if (pathname === "/api/register" && req.method === "POST") {
      if (rateLimiter.isLimited(clientIp)) {
        return sendJson(res, 429, { erro: "Muitas tentativas. Espere um minuto." });
      }
      const body = await readJsonBody(req, 4096);
      const username = normalizeUsername(body.user);
      const pass = String(body.pass ?? "");
      if (!isValidUsername(username)) {
        return sendJson(res, 400, { erro: "Usu\xE1rio: 3 a 16 letras ou n\xFAmeros, sem espa\xE7o." });
      }
      if (pass.length < 4 || pass.length > 128) {
        return sendJson(res, 400, { erro: "Senha com pelo menos 4 caracteres." });
      }
      if (store2.getUser(username)) {
        return sendJson(res, 409, { erro: "Esse usu\xE1rio j\xE1 existe." });
      }
      const salt = generateSalt();
      const user = {
        name: username,
        salt,
        hash: hashPassword(pass, salt),
        created: Date.now(),
        save: null,
        tokens: []
      };
      store2.createUser(user);
      const token = store2.issueSessionToken(user);
      console.log("Nova conta:", username);
      return sendJson(res, 200, { token, user: username, role: authority.roleOf(username), save: null });
    }
    if (pathname === "/api/login" && req.method === "POST") {
      if (rateLimiter.isLimited(clientIp)) {
        return sendJson(res, 429, { erro: "Muitas tentativas. Espere um minuto." });
      }
      const body = await readJsonBody(req, 4096);
      const username = normalizeUsername(body.user);
      const pass = String(body.pass ?? "");
      const user = store2.getUser(username);
      const valid = verifyPassword(pass, user?.salt ?? null, user?.hash ?? null);
      if (!user || !valid) {
        return sendJson(res, 401, { erro: "Usu\xE1rio ou senha errados." });
      }
      const ban2 = authority.activeBan(username);
      if (ban2) {
        return sendJson(res, 403, { erro: describeBan(ban2) });
      }
      const token = store2.issueSessionToken(user);
      return sendJson(res, 200, { token, user: username, role: authority.roleOf(username), save: user.save });
    }
    if (!me) {
      return sendJson(res, 401, { erro: "Entre na sua conta de novo." });
    }
    const ban = authority.activeBan(me.name);
    if (ban) {
      return sendJson(res, 403, { erro: describeBan(ban) });
    }
    if (pathname === "/api/me") {
      return sendJson(res, 200, { user: me.name, role: authority.roleOf(me.name), save: me.save });
    }
    if (pathname === "/api/ws-ticket" && req.method === "POST") {
      return sendJson(res, 200, wsTickets.issue(me.name));
    }
    if (pathname === "/api/save" && req.method === "PUT") {
      const body = await readJsonBody(req, 3e6);
      if (!body.save || typeof body.save !== "object" || Array.isArray(body.save)) {
        return sendJson(res, 400, { erro: "save inv\xE1lido" });
      }
      store2.saveProgress(me, body.save);
      if (typeof body.lv === "number") {
        hub.updatePlayerLevel(me.name, body.lv);
      }
      return sendJson(res, 200, { ok: true });
    }
    if (pathname === "/api/logout" && req.method === "POST") {
      store2.revokeToken(me, authHeader);
      return sendJson(res, 200, { ok: true });
    }
    if (pathname === "/api/clan/list") {
      return sendJson(res, 200, {
        clans: store2.listClans().map((c) => ({
          name: c.name,
          tag: c.tag,
          owner: c.owner,
          n: c.members.length
        })),
        mine: store2.findClanOfUser(me.name)
      });
    }
    if (pathname === "/api/clan/create" && req.method === "POST") {
      const body = await readJsonBody(req, 4096);
      const name = String(body.name ?? "").trim().slice(0, 20);
      const tag = String(body.tag ?? "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
      if (store2.findClanOfUser(me.name)) {
        return sendJson(res, 400, { erro: "Voc\xEA j\xE1 est\xE1 num cl\xE3." });
      }
      if (name.length < 3 || tag.length < 2) {
        return sendJson(res, 400, { erro: "Nome com 3+ letras e sigla com 2 a 4 letras." });
      }
      if (store2.getClanByKey(name.toLowerCase())) {
        return sendJson(res, 409, { erro: "J\xE1 existe um cl\xE3 com esse nome." });
      }
      const clan = {
        name,
        tag,
        owner: me.name,
        members: [me.name],
        created: Date.now()
      };
      store2.putClan(clan);
      hub.broadcastSystemMessage(`O cl\xE3 [${tag}] ${name} foi fundado por ${me.name}!`);
      return sendJson(res, 200, { mine: clan });
    }
    if (pathname === "/api/clan/join" && req.method === "POST") {
      const body = await readJsonBody(req, 4096);
      const clan = store2.getClanByKey(String(body.name ?? "").toLowerCase());
      if (!clan) return sendJson(res, 404, { erro: "Cl\xE3 n\xE3o encontrado." });
      if (store2.findClanOfUser(me.name)) {
        return sendJson(res, 400, { erro: "Saia do seu cl\xE3 antes." });
      }
      if (clan.members.length >= 30) {
        return sendJson(res, 400, { erro: "Cl\xE3 cheio (30)." });
      }
      clan.members.push(me.name);
      store2.markDirty();
      hub.broadcastClanMessage(clan, `${me.name} entrou no cl\xE3!`);
      return sendJson(res, 200, { mine: clan });
    }
    if (pathname === "/api/clan/leave" && req.method === "POST") {
      const clan = store2.findClanOfUser(me.name);
      if (!clan) return sendJson(res, 200, { mine: null });
      clan.members = clan.members.filter((m) => m !== me.name);
      if (clan.members.length === 0) {
        store2.deleteClan(clan.name.toLowerCase());
      } else {
        if (clan.owner === me.name) clan.owner = clan.members[0];
        store2.markDirty();
      }
      hub.broadcastClanMessage(clan, `${me.name} saiu do cl\xE3.`);
      return sendJson(res, 200, { mine: null });
    }
    return sendJson(res, 404, { erro: "n\xE3o encontrado" });
  } catch {
    return sendJson(res, 400, { erro: "pedido inv\xE1lido" });
  }
}

// src/server/updater.ts
var import_node_crypto2 = __toESM(require("node:crypto"));
var import_node_fs2 = __toESM(require("node:fs"));
var import_node_https = __toESM(require("node:https"));
var import_node_path3 = __toESM(require("node:path"));
function calculateClientVersion(gameDir) {
  try {
    const content = import_node_fs2.default.readFileSync(import_node_path3.default.join(gameDir, "index.html"));
    return import_node_crypto2.default.createHash("sha1").update(content).digest("hex").slice(0, 12);
  } catch {
    return "";
  }
}
function readGithubToken(rootDir) {
  const tokenFile = import_node_path3.default.join(rootDir, "token-github.txt");
  for (const candidate of [tokenFile, tokenFile + ".txt"]) {
    try {
      const value = import_node_fs2.default.readFileSync(candidate, "utf8").replace(/^\uFEFF/, "").trim();
      if (value) return value;
    } catch {
    }
  }
  return "";
}
function githubGet(url, token, raw) {
  return new Promise((resolve, reject) => {
    const headers = {
      "User-Agent": "masmorra-servidor",
      Accept: raw ? "application/vnd.github.raw" : "application/vnd.github+json"
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    import_node_https.default.get(url, { headers }, (res) => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        githubGet(res.headers.location, token, raw).then(resolve, reject);
        return;
      }
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        const buf = Buffer.concat(chunks);
        if (res.statusCode !== 200) {
          return reject(new Error(`GitHub ${res.statusCode}`));
        }
        resolve(raw ? buf : JSON.parse(buf.toString("utf8")));
      });
    }).on("error", reject);
  });
}
function gitBlobSha(buf) {
  return import_node_crypto2.default.createHash("sha1").update(Buffer.concat([Buffer.from(`blob ${buf.length}\0`), buf])).digest("hex");
}
function startAutoUpdater(config2, onClientUpdated) {
  let lastTree = "";
  let updating = false;
  let warned = false;
  async function checkUpdate(first) {
    if (updating) return;
    updating = true;
    const token = readGithubToken(config2.rootDir);
    try {
      const commit = await githubGet(
        `https://api.github.com/repos/${config2.githubRepo}/commits/${config2.githubBranch}`,
        token,
        false
      );
      const treeSha = commit.commit.tree.sha;
      if (treeSha === lastTree) return;
      const treeResp = await githubGet(
        `https://api.github.com/repos/${config2.githubRepo}/git/trees/${treeSha}?recursive=1`,
        token,
        false
      );
      let updatedCount = 0;
      let serverChanged = false;
      for (const entry of treeResp.tree) {
        if (entry.type !== "blob") continue;
        const isManagedFile = entry.path.startsWith("jogo/") || entry.path === "server.js" || entry.path === "iniciar.bat" || entry.path === "LEIA-ME.txt";
        if (!isManagedFile) continue;
        const localPath = import_node_path3.default.join(config2.rootDir, entry.path);
        let current = null;
        try {
          current = import_node_fs2.default.readFileSync(localPath);
        } catch {
        }
        if (current && gitBlobSha(current) === entry.sha) continue;
        const data = await githubGet(
          `https://api.github.com/repos/${config2.githubRepo}/git/blobs/${entry.sha}`,
          token,
          true
        );
        import_node_fs2.default.mkdirSync(import_node_path3.default.dirname(localPath), { recursive: true });
        import_node_fs2.default.writeFileSync(localPath + ".novo", data);
        import_node_fs2.default.renameSync(localPath + ".novo", localPath);
        updatedCount++;
        if (entry.path === "server.js") serverChanged = true;
      }
      lastTree = treeSha;
      if (updatedCount > 0) {
        const newVer = calculateClientVersion(config2.gameDir);
        onClientUpdated(newVer);
        console.log(
          `
>>> Jogo atualizado pelo GitHub (${updatedCount} arquivo${updatedCount > 1 ? "s" : ""}). Pe\xE7a pra recarregar a p\xE1gina.`
        );
      } else if (first) {
        console.log("Jogo j\xE1 est\xE1 na vers\xE3o mais nova.");
      }
      if (serverChanged) {
        console.log(">>> O servidor foi atualizado. Reiniciando...");
        setTimeout(() => process.exit(42), 800);
      }
    } catch (err) {
      if (!warned) {
        warned = true;
        console.log(
          `
(N\xE3o consegui checar atualiza\xE7\xF5es no GitHub: ${err.message}${token ? "" : ". Falta o arquivo token-github.txt \u2014 veja o LEIA-ME."})
`
        );
      }
    } finally {
      updating = false;
    }
  }
  const initialTimer = setTimeout(() => {
    void checkUpdate(true);
  }, 1500);
  const pollTimer = setInterval(() => {
    void checkUpdate(false);
  }, 3 * 60 * 1e3);
  initialTimer.unref?.();
  pollTimer.unref?.();
  return () => {
    clearTimeout(initialTimer);
    clearInterval(pollTimer);
  };
}
function pickTunnelUrl(text, logMtimeMs, serverStartedMs) {
  if (logMtimeMs < serverStartedMs) return null;
  const matches = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/g);
  return matches ? matches[matches.length - 1] : null;
}
function startTunnelWatcher(config2) {
  const tunnelLog = import_node_path3.default.join(config2.dataDir, "tunel.log");
  const startedAt = Date.now() - 6e4;
  let shownUrl = "";
  const timer = setInterval(() => {
    import_node_fs2.default.stat(tunnelLog, (statErr, st) => {
      if (statErr) return;
      import_node_fs2.default.readFile(tunnelLog, "utf8", (err, text) => {
        if (err) return;
        const latest = pickTunnelUrl(text, st.mtimeMs, startedAt);
        if (!latest) return;
        if (latest === shownUrl) return;
        shownUrl = latest;
        import_node_fs2.default.writeFileSync(import_node_path3.default.join(config2.rootDir, "LINK-DO-JOGO.txt"), latest + "\r\n");
        console.log("\n#############################################");
        console.log("  LINK PRA MANDAR PRA QUEM VAI JOGAR:");
        console.log("  " + latest);
        console.log("  (tamb\xE9m salvo em LINK-DO-JOGO.txt)");
        console.log("#############################################\n");
      });
    });
  }, 2e3);
  timer.unref?.();
  return () => clearInterval(timer);
}

// src/server/ws.ts
var import_node_crypto3 = __toESM(require("node:crypto"));

// src/server/chat-commands.ts
var MAX_MUTE_MINUTES = 7 * 24 * 60;
var MAX_BAN_HOURS = 365 * 24;
var MAX_AUDIT_LINES = 30;
var MAX_GIVE_AMOUNT = 1e6;
var MAX_GIVE_ITEMS = 10;
var GIVE_KINDS = { moedas: "coins", xp: "xp", item: "item" };
var MINUTE_MS = 6e4;
var HOUR_MS = 60 * MINUTE_MS;
function parseBoundedInteger(raw, min, max) {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return value >= min && value <= max ? value : null;
}
function restOf(args, from) {
  return args.slice(from).join(" ").trim();
}
function resolveTarget(ctx, rawName) {
  const { host, actor } = ctx;
  const target = normalizeUsername(rawName);
  if (!target) return null;
  if (!host.accountExists(target)) {
    host.reply(`A conta ${target} n\xE3o existe.`);
    return null;
  }
  if (target === actor) {
    host.reply("Voc\xEA n\xE3o pode usar isso em voc\xEA mesmo.");
    return null;
  }
  if (!outranks(host.authority.roleOf(actor), host.authority.roleOf(target))) {
    host.reply(`Sem permiss\xE3o para agir sobre ${target}.`);
    return null;
  }
  return target;
}
function replyUsage(ctx, command) {
  ctx.host.reply(`Uso: ${command.usage}`);
}
var COMMANDS = [
  {
    name: "ajuda",
    usage: "/ajuda",
    description: "mostra os comandos que voc\xEA pode usar",
    run({ actor, host }) {
      const lines = ["/w <nome> <mensagem> \u2014 sussurro privado"];
      for (const command of COMMANDS) {
        if (!command.permission || host.authority.can(actor, command.permission)) {
          lines.push(`${command.usage} \u2014 ${command.description}`);
        }
      }
      host.reply(`Comandos (${host.authority.roleOf(actor)}):`);
      for (const line of lines) host.reply(line);
    }
  },
  {
    name: "mute",
    usage: "/mute <nome> <minutos> [motivo]",
    description: "silencia o jogador no chat",
    permission: "chat.mute",
    run(ctx) {
      const minutes = parseBoundedInteger(ctx.args[1], 1, MAX_MUTE_MINUTES);
      if (!ctx.args[0] || minutes === null) return replyUsage(ctx, this);
      const target = resolveTarget(ctx, ctx.args[0]);
      if (!target) return;
      const reason = restOf(ctx.args, 2) || "sem motivo";
      const sanction = { until: ctx.host.now() + minutes * MINUTE_MS, reason, by: ctx.actor, at: ctx.host.now() };
      ctx.host.authority.mute(target, sanction);
      ctx.host.authority.record({ actor: ctx.actor, action: "mute", target, detail: `${minutes} min: ${reason}` });
      ctx.host.reply(`${target} silenciado ${describeSanctionEnd(sanction)}.`);
    }
  },
  {
    name: "unmute",
    usage: "/unmute <nome>",
    description: "tira o sil\xEAncio",
    permission: "chat.mute",
    run(ctx) {
      if (!ctx.args[0]) return replyUsage(ctx, this);
      const target = resolveTarget(ctx, ctx.args[0]);
      if (!target) return;
      ctx.host.authority.unmute(target);
      ctx.host.authority.record({ actor: ctx.actor, action: "unmute", target });
      ctx.host.reply(`${target} pode falar de novo.`);
    }
  },
  {
    name: "kick",
    usage: "/kick <nome> [motivo]",
    description: "derruba a conex\xE3o do jogador",
    permission: "player.kick",
    run(ctx) {
      if (!ctx.args[0]) return replyUsage(ctx, this);
      const target = resolveTarget(ctx, ctx.args[0]);
      if (!target) return;
      const reason = restOf(ctx.args, 1) || "sem motivo";
      if (!ctx.host.kick(target, `Voc\xEA foi desconectado por ${ctx.actor}. Motivo: ${reason}`)) {
        ctx.host.reply(`${target} n\xE3o est\xE1 online.`);
        return;
      }
      ctx.host.authority.record({ actor: ctx.actor, action: "kick", target, detail: reason });
      ctx.host.reply(`${target} foi desconectado.`);
    }
  },
  {
    name: "ban",
    usage: "/ban <nome> <horas|perm> <motivo>",
    description: "bloqueia o login do jogador",
    permission: "account.ban",
    run(ctx) {
      const permanent = ctx.args[1] === "perm";
      const hours = permanent ? null : parseBoundedInteger(ctx.args[1], 1, MAX_BAN_HOURS);
      const reason = restOf(ctx.args, 2);
      if (!ctx.args[0] || !permanent && hours === null || !reason) return replyUsage(ctx, this);
      const target = resolveTarget(ctx, ctx.args[0]);
      if (!target) return;
      const now = ctx.host.now();
      const ban = { until: hours === null ? null : now + hours * HOUR_MS, reason, by: ctx.actor, at: now };
      ctx.host.authority.ban(target, ban);
      ctx.host.kick(target, describeBan(ban));
      ctx.host.authority.record({ actor: ctx.actor, action: "ban", target, detail: `${permanent ? "perm" : `${hours} h`}: ${reason}` });
      ctx.host.reply(`${target} banido ${describeSanctionEnd(ban)}.`);
    }
  },
  {
    name: "unban",
    usage: "/unban <nome>",
    description: "libera o login de novo",
    permission: "account.ban",
    run(ctx) {
      if (!ctx.args[0]) return replyUsage(ctx, this);
      const target = resolveTarget(ctx, ctx.args[0]);
      if (!target) return;
      ctx.host.authority.unban(target);
      ctx.host.authority.record({ actor: ctx.actor, action: "unban", target });
      ctx.host.reply(`${target} pode entrar de novo.`);
    }
  },
  {
    name: "role",
    usage: "/role <nome> <player|mod|admin>",
    description: "muda o cargo da conta",
    permission: "account.role.set",
    run(ctx) {
      const role = ctx.args[1];
      if (!ctx.args[0] || !isAccountRole(role)) return replyUsage(ctx, this);
      const target = resolveTarget(ctx, ctx.args[0]);
      if (!target) return;
      const previous = ctx.host.authority.roleOf(target);
      ctx.host.authority.setRole(target, role);
      ctx.host.authority.record({ actor: ctx.actor, action: "role", target, detail: `${previous} \u2192 ${role}` });
      ctx.host.reply(`${target} agora \xE9 ${role}.`);
    }
  },
  {
    name: "announce",
    usage: "/announce <texto>",
    description: "aviso para todos online",
    permission: "server.announce",
    run(ctx) {
      const text = restOf(ctx.args, 0);
      if (!text) return replyUsage(ctx, this);
      ctx.host.announce(`\u{1F4E2} ${text}`);
      ctx.host.authority.record({ actor: ctx.actor, action: "announce", detail: text });
    }
  },
  {
    name: "audit",
    usage: `/audit [quantidade at\xE9 ${MAX_AUDIT_LINES}]`,
    description: "\xFAltimas a\xE7\xF5es da modera\xE7\xE3o",
    permission: "audit.read",
    run(ctx) {
      const limit = parseBoundedInteger(ctx.args[0], 1, MAX_AUDIT_LINES) ?? 10;
      const entries = ctx.host.authority.recentAudit(limit);
      if (!entries.length) return ctx.host.reply("Nenhuma a\xE7\xE3o registrada ainda.");
      for (const entry of entries) {
        const when = new Date(entry.at).toLocaleString("pt-BR", {
          timeZone: "America/Sao_Paulo",
          day: "2-digit",
          month: "2-digit",
          hour: "2-digit",
          minute: "2-digit"
        });
        const target = entry.target ? ` ${entry.target}` : "";
        const detail = entry.detail ? ` (${entry.detail})` : "";
        ctx.host.reply(`${when} \xB7 ${entry.actor} ${entry.action}${target}${detail}`);
      }
    }
  },
  {
    name: "tp",
    usage: "/tp <x> <y>",
    description: "teleporta voc\xEA (teste)",
    permission: "debug.tools",
    run(ctx) {
      const x = Number(ctx.args[0]);
      const y = Number(ctx.args[1]);
      if (ctx.args.length < 2 || !Number.isFinite(x) || !Number.isFinite(y)) return replyUsage(ctx, this);
      ctx.host.sendDebugAction({ action: "tp", x, y });
      ctx.host.authority.record({ actor: ctx.actor, action: "tp", detail: `${x}, ${y}` });
    }
  },
  {
    name: "god",
    usage: "/god",
    description: "liga ou desliga a invencibilidade (teste)",
    permission: "debug.tools",
    run(ctx) {
      ctx.host.sendDebugAction({ action: "god" });
      ctx.host.authority.record({ actor: ctx.actor, action: "god" });
    }
  },
  {
    name: "give",
    usage: "/give <moedas|xp|item> <quantidade>",
    description: "d\xE1 recursos para voc\xEA (teste)",
    permission: "debug.tools",
    run(ctx) {
      const kind = GIVE_KINDS[ctx.args[0] ?? ""];
      const max = kind === "item" ? MAX_GIVE_ITEMS : MAX_GIVE_AMOUNT;
      const amount = parseBoundedInteger(ctx.args[1] ?? "1", 1, max);
      if (!kind || amount === null) return replyUsage(ctx, this);
      ctx.host.sendDebugAction({ action: "give", kind, amount });
      ctx.host.authority.record({ actor: ctx.actor, action: "give", detail: `${amount} ${ctx.args[0]}` });
    }
  },
  {
    name: "limbo",
    usage: "/limbo",
    description: "entra no Mundo 0 \xB7 Limbo dos Portais (teste)",
    permission: "debug.tools",
    run(ctx) {
      ctx.host.sendDebugAction({ action: "limbo" });
      ctx.host.authority.record({ actor: ctx.actor, action: "limbo" });
    }
  }
];
var COMMANDS_BY_NAME = new Map(COMMANDS.map((command) => [command.name, command]));
COMMANDS_BY_NAME.set("help", COMMANDS_BY_NAME.get("ajuda"));
function isChatCommand(text) {
  return text.startsWith("/");
}
function runChatCommand(text, actor, host) {
  const [rawName = "", ...args] = text.slice(1).trim().split(/\s+/);
  const command = COMMANDS_BY_NAME.get(rawName.toLowerCase());
  if (!command) {
    host.reply(`Comando desconhecido: /${rawName}. Digite /ajuda.`);
    return;
  }
  if (command.permission && !host.authority.can(actor, command.permission)) {
    host.reply(`Sem permiss\xE3o para usar /${command.name}.`);
    return;
  }
  command.run({ actor, args, host });
}

// src/server/ws.ts
var WS_MAGIC_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
var MAX_FRAME_BYTES = 65536;
var MAX_PARTY_SIZE = 4;
var CHAT_BURST = 5;
var CHAT_REFILL_MS = 2e3;
var MAINTENANCE_INTERVAL_MS = 1e3;
var EXPIRED_INVITE_MESSAGE = "Esse convite expirou.";
var CHAT_FLOOD_MESSAGE = "Calma! Voc\xEA est\xE1 mandando mensagens r\xE1pido demais.";
var UNSAFE_TEXT = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;
function cleanPlayerText(value, maxLength) {
  return String(value ?? "").replace(UNSAFE_TEXT, "").replace(/\s+/g, " ").trim().slice(0, maxLength);
}
var inviteKey = (invitee, host) => `${invitee}\0${host}`;
function encodeWsTextFrame(payload) {
  const data = Buffer.from(JSON.stringify(payload));
  let head;
  if (data.length < 126) {
    head = Buffer.from([129, data.length]);
  } else if (data.length < 65536) {
    head = Buffer.alloc(4);
    head[0] = 129;
    head[1] = 126;
    head.writeUInt16BE(data.length, 2);
  } else {
    head = Buffer.alloc(10);
    head[0] = 129;
    head[1] = 127;
    head.writeBigUInt64BE(BigInt(data.length), 2);
  }
  return Buffer.concat([head, data]);
}
var RealtimeHub = class {
  constructor(store2, wsTickets, options = {}) {
    this.store = store2;
    this.wsTickets = wsTickets;
    this.broadcastIntervalMs = options.broadcastIntervalMs ?? 166;
    this.now = options.now ?? Date.now;
    this.partyGraceMs = options.partyGraceMs ?? 6e4;
    this.inviteTtlMs = options.inviteTtlMs ?? 3e4;
    this.authority = options.authority ?? new StoreAccountAuthority(store2, this.now);
  }
  clients = /* @__PURE__ */ new Set();
  parties = {};
  /** inviteKey(invitee, host) -> expiry timestamp. */
  pendingInvites = /* @__PURE__ */ new Map();
  /** username -> timestamp when their party slot is released. */
  pendingPartyLeaves = /* @__PURE__ */ new Map();
  partySeq = 0;
  broadcastTimer = null;
  maintenanceTimer = null;
  broadcastIntervalMs;
  now;
  partyGraceMs;
  inviteTtlMs;
  authority;
  start() {
    if (this.broadcastTimer) return;
    this.broadcastTimer = setInterval(() => this.broadcastPlayers(), this.broadcastIntervalMs);
    this.broadcastTimer.unref?.();
    this.maintenanceTimer = setInterval(() => this.tick(), MAINTENANCE_INTERVAL_MS);
    this.maintenanceTimer.unref?.();
  }
  stop() {
    if (this.broadcastTimer) {
      clearInterval(this.broadcastTimer);
      this.broadcastTimer = null;
    }
    if (this.maintenanceTimer) {
      clearInterval(this.maintenanceTimer);
      this.maintenanceTimer = null;
    }
    for (const client of [...this.clients]) {
      client.dead = true;
      try {
        client.sock.destroy();
      } catch {
      }
      this.clients.delete(client);
    }
  }
  send(client, payload) {
    if (client.dead) return;
    try {
      client.sock.write(encodeWsTextFrame(payload));
    } catch {
    }
  }
  broadcastSystemMessage(msg) {
    const out = { t: "chat", ch: "sys", from: "", msg, ts: Date.now() };
    for (const client of this.clients) this.send(client, out);
  }
  broadcastClanMessage(clan, msg) {
    const out = { t: "chat", ch: "clan", from: "", msg, ts: Date.now() };
    for (const client of this.clients) {
      if (clan.members.includes(client.user)) this.send(client, out);
    }
  }
  broadcastReload(ver) {
    for (const client of this.clients) this.send(client, { t: "reload", ver });
  }
  updatePlayerLevel(username, lv) {
    const client = this.findByUsername(username);
    if (client && Number.isFinite(lv)) client.lv = lv | 0;
  }
  /** Tells the player why, then closes their connection. Returns false if they were offline. */
  kick(username, reason) {
    const client = this.findByUsername(username);
    if (!client) return false;
    this.send(client, { t: "kicked", reason });
    this.disconnect(client);
    try {
      client.sock.destroy();
    } catch {
    }
    return true;
  }
  handleUpgrade(req, sock) {
    const url = new URL(req.url || "/", "http://localhost");
    if (url.pathname !== "/ws") {
      sock.destroy();
      return;
    }
    const key = req.headers["sec-websocket-key"];
    if (typeof key !== "string" || !key) {
      sock.destroy();
      return;
    }
    const ticketParam = url.searchParams.get("ticket");
    const tokenParam = url.searchParams.get("token");
    let username = null;
    if (ticketParam) {
      username = this.wsTickets.consume(ticketParam);
    } else if (tokenParam) {
      const user = this.store.findUserByToken(tokenParam);
      username = user ? user.name : null;
    }
    if (!username || this.authority.activeBan(username)) {
      sock.destroy();
      return;
    }
    const accept = import_node_crypto3.default.createHash("sha1").update(key + WS_MAGIC_GUID).digest("base64");
    sock.write(
      `HTTP/1.1 101 Switching Protocols\r
Upgrade: websocket\r
Connection: Upgrade\r
Sec-WebSocket-Accept: ${accept}\r
\r
`
    );
    if ("setNoDelay" in sock && typeof sock.setNoDelay === "function") {
      sock.setNoDelay(true);
    }
    this.connect(username, sock);
  }
  /** Registers an authenticated socket. Public so tests can drive the hub without HTTP. */
  connect(username, sock) {
    for (const other of [...this.clients]) {
      if (other.user === username) {
        other.dead = true;
        this.clients.delete(other);
        try {
          other.sock.destroy();
        } catch {
        }
      }
    }
    const now = this.now();
    const client = {
      sock,
      user: username,
      name: username,
      x: 0,
      y: 0,
      dir: 2,
      mv: false,
      lv: 1,
      where: "town",
      w: 1,
      fem: false,
      last: now,
      buf: Buffer.alloc(0),
      chatAllowance: CHAT_BURST,
      chatRefilledAt: now,
      chatWarned: false
    };
    this.clients.add(client);
    this.pendingPartyLeaves.delete(username);
    console.log("Entrou:", username, `(${this.clients.size} online)`);
    this.broadcastSystemMessage(`${username} entrou no jogo.`);
    const partyId = this.partyOf(username);
    if (partyId) this.pushPartyState(partyId);
    sock.on("data", (chunk) => this.onSocketData(client, chunk));
    const onDisconnect = () => this.disconnect(client);
    sock.on("close", onDisconnect);
    sock.on("error", onDisconnect);
    return client;
  }
  disconnect(client) {
    if (!this.clients.has(client)) return;
    this.clients.delete(client);
    client.dead = true;
    if (this.partyOf(client.user)) {
      this.pendingPartyLeaves.set(client.user, this.now() + this.partyGraceMs);
    }
    console.log("Saiu:", client.user, `(${this.clients.size} online)`);
  }
  /** Housekeeping: drops expired invites and releases party slots of players who never came back. */
  tick() {
    const now = this.now();
    for (const [key, expiresAt] of this.pendingInvites) {
      if (expiresAt <= now) this.pendingInvites.delete(key);
    }
    for (const [username, releaseAt] of this.pendingPartyLeaves) {
      if (releaseAt > now) continue;
      this.pendingPartyLeaves.delete(username);
      if (!this.findByUsername(username)) this.leaveParty(username);
    }
  }
  /** Consumes one chat/invite token; refills over time so normal conversation never hits it. */
  allowChatAction(client) {
    const now = this.now();
    const refill = Math.floor((now - client.chatRefilledAt) / CHAT_REFILL_MS);
    if (refill > 0) {
      client.chatAllowance = Math.min(CHAT_BURST, client.chatAllowance + refill);
      client.chatRefilledAt += refill * CHAT_REFILL_MS;
    }
    if (client.chatAllowance > 0) {
      client.chatAllowance--;
      client.chatWarned = false;
      return true;
    }
    if (!client.chatWarned) {
      client.chatWarned = true;
      this.send(client, { t: "chat", ch: "sys", msg: CHAT_FLOOD_MESSAGE });
    }
    return false;
  }
  rejectIfMuted(client) {
    const mute = this.authority.activeMute(client.user);
    if (!mute) return false;
    this.send(client, { t: "chat", ch: "sys", msg: `Voc\xEA est\xE1 silenciado ${describeSanctionEnd(mute)}. Motivo: ${mute.reason}` });
    return true;
  }
  commandHostFor(client) {
    return {
      authority: this.authority,
      now: this.now,
      accountExists: (username) => this.store.getUser(username) !== null,
      reply: (text) => this.send(client, { t: "chat", ch: "sys", msg: text }),
      kick: (username, reason) => this.kick(username, reason),
      announce: (text) => this.broadcastSystemMessage(text),
      sendDebugAction: (action) => this.send(client, { t: "admin", ...action })
    };
  }
  findByUsername(username) {
    for (const c of this.clients) {
      if (c.user === username) return c;
    }
    return void 0;
  }
  partyOf(username) {
    for (const [id, members] of Object.entries(this.parties)) {
      if (members.includes(username)) return id;
    }
    return null;
  }
  pushPartyState(partyId) {
    const members = this.parties[partyId] ?? [];
    for (const member of members) {
      const client = this.findByUsername(member);
      if (client) this.send(client, { t: "party", members, leader: members[0] ?? null });
    }
  }
  leaveParty(username) {
    const partyId = this.partyOf(username);
    if (!partyId) return;
    this.parties[partyId] = this.parties[partyId].filter((member) => member !== username);
    const leaver = this.findByUsername(username);
    if (leaver) this.send(leaver, { t: "party", members: [], leader: null });
    if (this.parties[partyId].length < 2) {
      const remaining = this.parties[partyId];
      delete this.parties[partyId];
      for (const member of remaining) {
        const client = this.findByUsername(member);
        if (client) this.send(client, { t: "party", members: [], leader: null });
      }
    } else {
      this.pushPartyState(partyId);
    }
  }
  receive(client, msg) {
    if (!msg || typeof msg !== "object") return;
    switch (msg.t) {
      case "pos": {
        if (typeof msg.x === "number" && Number.isFinite(msg.x)) client.x = msg.x;
        if (typeof msg.y === "number" && Number.isFinite(msg.y)) client.y = msg.y;
        if (typeof msg.dir === "number" && Number.isFinite(msg.dir)) client.dir = msg.dir | 0;
        if (typeof msg.cls === "string") client.cls = cleanPlayerText(msg.cls, 24);
        if (typeof msg.name === "string") client.name = cleanPlayerText(msg.name, 24) || client.user;
        if (typeof msg.lv === "number" && Number.isFinite(msg.lv)) client.lv = msg.lv | 0;
        if (typeof msg.where === "string") client.where = msg.where.slice(0, 24);
        if (msg.mv !== void 0) client.mv = Boolean(msg.mv);
        if (typeof msg.w === "number" && Number.isFinite(msg.w)) client.w = msg.w | 0;
        if (msg.fem !== void 0) client.fem = Boolean(msg.fem);
        client.last = this.now();
        return;
      }
      case "chat": {
        const text = cleanPlayerText(msg.msg, 160);
        if (!text) return;
        if (!this.allowChatAction(client)) return;
        if (isChatCommand(text)) {
          runChatCommand(text, client.user, this.commandHostFor(client));
          return;
        }
        if (this.rejectIfMuted(client)) return;
        const out = {
          t: "chat",
          ch: msg.ch ?? "all",
          from: client.name || client.user,
          user: client.user,
          msg: text,
          ts: Date.now()
        };
        if (msg.ch === "clan") {
          const clan = this.store.findClanOfUser(client.user);
          if (!clan) {
            this.send(client, { t: "chat", ch: "sys", msg: "Voc\xEA n\xE3o est\xE1 num cl\xE3." });
            return;
          }
          for (const target of this.clients) {
            if (clan.members.includes(target.user)) this.send(target, out);
          }
        } else if (msg.ch === "party") {
          const partyId = this.partyOf(client.user);
          if (!partyId) {
            this.send(client, { t: "chat", ch: "sys", msg: "Voc\xEA n\xE3o est\xE1 num grupo." });
            return;
          }
          for (const member of this.parties[partyId]) {
            const target = this.findByUsername(member);
            if (target) this.send(target, out);
          }
        } else {
          out.ch = "all";
          for (const target of this.clients) this.send(target, out);
        }
        return;
      }
      case "whisper": {
        if (typeof msg.to !== "string") return;
        const targetName = cleanPlayerText(msg.to, 24);
        const text = cleanPlayerText(msg.msg, 160);
        if (!targetName || !text) return;
        if (!this.allowChatAction(client)) return;
        if (this.rejectIfMuted(client)) return;
        const target = this.findByUsername(targetName) || [...this.clients].find((c) => c.user.toLowerCase() === targetName.toLowerCase());
        if (!target) {
          this.send(client, { t: "chat", ch: "sys", msg: `${targetName} n\xE3o est\xE1 online.` });
          return;
        }
        if (target === client) {
          this.send(client, { t: "chat", ch: "sys", msg: "Voc\xEA n\xE3o pode sussurrar pra si mesmo." });
          return;
        }
        const out = {
          t: "chat",
          ch: "whisper",
          from: client.name || client.user,
          user: client.user,
          to: target.user,
          toName: target.name || target.user,
          msg: text,
          ts: Date.now()
        };
        this.send(client, out);
        this.send(target, out);
        return;
      }
      case "pinv": {
        if (typeof msg.to !== "string") return;
        const target = this.findByUsername(msg.to);
        if (!target || target === client) return;
        if (!this.allowChatAction(client)) return;
        this.pendingInvites.set(inviteKey(target.user, client.user), this.now() + this.inviteTtlMs);
        this.send(target, { t: "pinv", from: client.user, name: client.name || client.user });
        this.send(client, { t: "chat", ch: "sys", msg: `Convite enviado pra ${msg.to}.` });
        return;
      }
      case "pacc": {
        if (typeof msg.from !== "string") return;
        const key = inviteKey(client.user, msg.from);
        const expiresAt = this.pendingInvites.get(key);
        this.pendingInvites.delete(key);
        const host = this.findByUsername(msg.from);
        if (expiresAt === void 0 || expiresAt <= this.now() || !host) {
          this.send(client, { t: "chat", ch: "sys", msg: EXPIRED_INVITE_MESSAGE });
          return;
        }
        this.leaveParty(client.user);
        let partyId = this.partyOf(host.user);
        if (!partyId) {
          partyId = "p" + ++this.partySeq;
          this.parties[partyId] = [host.user];
        }
        if (this.parties[partyId].length >= MAX_PARTY_SIZE) {
          this.send(client, { t: "chat", ch: "sys", msg: `Grupo cheio (${MAX_PARTY_SIZE}).` });
          return;
        }
        this.parties[partyId].push(client.user);
        this.pushPartyState(partyId);
        return;
      }
      case "pleave": {
        this.leaveParty(client.user);
        return;
      }
    }
  }
  onSocketData(client, chunk) {
    client.buf = Buffer.concat([client.buf, chunk]);
    while (client.buf.length >= 2) {
      const b0 = client.buf[0];
      const b1 = client.buf[1];
      const op = b0 & 15;
      const masked = (b1 & 128) !== 0;
      let len = b1 & 127;
      let offset = 2;
      if (len === 126) {
        if (client.buf.length < 4) return;
        len = client.buf.readUInt16BE(2);
        offset = 4;
      } else if (len === 127) {
        if (client.buf.length < 10) return;
        len = Number(client.buf.readBigUInt64BE(2));
        offset = 10;
      }
      if (len > MAX_FRAME_BYTES) {
        client.sock.destroy();
        return;
      }
      const need = offset + (masked ? 4 : 0) + len;
      if (client.buf.length < need) return;
      let payload = client.buf.subarray(offset + (masked ? 4 : 0), need);
      if (masked) {
        const maskKey = client.buf.subarray(offset, offset + 4);
        payload = Buffer.from(payload);
        for (let i = 0; i < payload.length; i++) {
          payload[i] ^= maskKey[i & 3];
        }
      }
      client.buf = client.buf.subarray(need);
      if (op === 8) {
        client.sock.end();
        return;
      }
      if (op === 9) {
        try {
          client.sock.write(Buffer.concat([Buffer.from([138, payload.length]), payload]));
        } catch {
        }
        continue;
      }
      if (op === 1) {
        try {
          this.receive(client, JSON.parse(payload.toString("utf8")));
        } catch {
        }
      }
    }
  }
  broadcastPlayers() {
    const list = [...this.clients].map((c) => {
      const clan = this.store.findClanOfUser(c.user);
      return {
        u: c.user,
        n: c.name,
        x: Math.round(c.x),
        y: Math.round(c.y),
        d: c.dir | 0,
        m: c.mv ? 1 : 0,
        c: c.cls,
        l: c.lv | 0,
        wh: c.where,
        w: c.w | 0,
        f: c.fem ? 1 : 0,
        tag: clan ? clan.tag : "",
        pt: this.partyOf(c.user) || ""
      };
    });
    for (const client of this.clients) {
      this.send(client, { t: "players", list });
    }
  }
};

// src/server/http.ts
var MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".png": "image/png",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2"
};
function createApp(config2, store2) {
  let version = calculateClientVersion(config2.gameDir);
  const rateLimiter = new SlidingWindowRateLimiter(20, 6e4);
  const wsTickets = new WsTicketStore(3e4);
  const hub = new RealtimeHub(store2, wsTickets, { broadcastIntervalMs: config2.broadcastIntervalMs });
  const server = import_node_http.default.createServer((req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    if (url.pathname.startsWith("/api/")) {
      void handleApiRequest(req, res, url, {
        store: store2,
        hub,
        rateLimiter,
        wsTickets,
        getVersion: () => version
      });
      return;
    }
    let reqPath = "/";
    try {
      reqPath = decodeURIComponent(url.pathname);
    } catch {
      res.writeHead(400);
      res.end("caminho inv\xE1lido");
      return;
    }
    if (reqPath === "/") reqPath = "/index.html";
    const safeRelative = import_node_path4.default.normalize(reqPath).replace(/^(\.\.[/\\])+/, "");
    const fullPath = import_node_path4.default.join(config2.gameDir, safeRelative);
    if (!fullPath.startsWith(config2.gameDir)) {
      res.writeHead(403);
      res.end();
      return;
    }
    import_node_fs3.default.readFile(fullPath, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end("n\xE3o encontrado");
        return;
      }
      const ext = import_node_path4.default.extname(fullPath).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
        "Cache-Control": reqPath.endsWith(".html") ? "no-cache" : "max-age=3600",
        "X-Content-Type-Options": "nosniff"
      });
      res.end(data);
    });
  });
  server.on("upgrade", (req, sock) => {
    hub.handleUpgrade(req, sock);
  });
  hub.start();
  return {
    server,
    hub,
    getVersion: () => version,
    setVersion: (ver) => {
      version = ver;
    },
    close: () => new Promise((resolve) => {
      hub.stop();
      store2.dispose();
      server.close(() => resolve());
    })
  };
}

// src/server/index.ts
var config = loadConfig(process.cwd());
var store = new FileGameStore(config.dbFile);
var app = createApp(config, store);
app.server.listen(config.port, () => {
  const ips = [];
  for (const list of Object.values(import_node_os.default.networkInterfaces())) {
    for (const addr of list || []) {
      if (addr.family === "IPv4" && !addr.internal) ips.push(addr.address);
    }
  }
  console.log("\n=============================================");
  console.log("  Servidor do jogo ligado!");
  console.log("  Neste PC:        http://localhost:" + config.port);
  for (const ip of ips) {
    console.log("  Mesma rede Wi-Fi: http://" + ip + ":" + config.port);
  }
  console.log("  Banco de dados:  " + config.dbFile);
  console.log("=============================================\n");
});
var stopUpdater = config.enableAutoUpdate ? startAutoUpdater(config, (newVer) => {
  const oldVer = app.getVersion();
  app.setVersion(newVer);
  if (newVer && newVer !== oldVer) {
    app.hub.broadcastReload(newVer);
  }
}) : () => {
};
var stopTunnel = config.enableTunnelWatcher ? startTunnelWatcher(config) : () => {
};
function shutdown() {
  stopUpdater();
  stopTunnel();
  void app.close().finally(() => process.exit(0));
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
