// Servidor do jogo — roda no seu PC. Sem dependências: só precisa do Node.js.
// Serve o jogo, guarda contas e progresso num banco de dados (dados/banco.json)
// e liga os jogadores em tempo real (ver no reino, chat, clã e grupo).
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), os = require('os');
const PORT = +process.env.PORT || 8080;
const ROOT = path.join(__dirname, 'jogo');
const DDIR = path.join(__dirname, 'dados');
const DBF = path.join(DDIR, 'banco.json');
fs.mkdirSync(DDIR, { recursive: true });

/* ---------- banco de dados (arquivo JSON com gravação segura) ---------- */
let DB = { users: {}, clans: {} };
try { DB = Object.assign(DB, JSON.parse(fs.readFileSync(DBF, 'utf8'))); } catch (e) { }
let dirty = false;
function persist() { dirty = true; }
setInterval(() => {
  if (!dirty) return; dirty = false;
  const tmp = DBF + '.tmp';
  try {
    fs.writeFileSync(tmp, JSON.stringify(DB));
    try { fs.copyFileSync(DBF, DBF + '.bak'); } catch (e) { }
    fs.renameSync(tmp, DBF);
  } catch (e) { console.error('Erro ao salvar o banco:', e.message); dirty = true; }
}, 1500);

const norm = u => String(u || '').trim().toLowerCase();
const okName = u => /^[a-z0-9_.-]{3,16}$/.test(u);
function hashPass(pass, salt) { return crypto.scryptSync(String(pass), salt, 32).toString('hex'); }
function newToken(u) { const t = crypto.randomBytes(24).toString('hex'); u.tokens = (u.tokens || []).slice(-4); u.tokens.push(t); return t; }
function userByToken(t) { if (!t) return null; for (const k in DB.users) { const u = DB.users[k]; if ((u.tokens || []).includes(t)) return u; } return null; }
function clanOf(name) { for (const k in DB.clans) if (DB.clans[k].members.includes(name)) return DB.clans[k]; return null; }

/* ---------- http ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
function send(res, code, obj) { const b = JSON.stringify(obj); res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(b); }
function body(req, max) {
  return new Promise((ok, no) => {
    let n = 0, chunks = [];
    req.on('data', c => { n += c.length; if (n > max) { no(new Error('grande demais')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { ok(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch (e) { no(e); } });
  });
}
const tries = {};
function limited(ip) { const now = Date.now(), t = tries[ip] = (tries[ip] || []).filter(x => now - x < 60000); t.push(now); return t.length > 20; }

async function api(req, res, url) {
  const auth = (req.headers.authorization || '').replace(/^Bearer /, '');
  const me = userByToken(auth);
  const p = url.pathname;
  try {
    if (p === '/api/ping') return send(res, 200, { ok: true, game: 'masmorra', ver: VER });
    if (p === '/api/register' && req.method === 'POST') {
      if (limited(req.socket.remoteAddress)) return send(res, 429, { erro: 'Muitas tentativas. Espere um minuto.' });
      const b = await body(req, 4096), u = norm(b.user);
      if (!okName(u)) return send(res, 400, { erro: 'Usuário: 3 a 16 letras ou números, sem espaço.' });
      if (String(b.pass || '').length < 4) return send(res, 400, { erro: 'Senha com pelo menos 4 caracteres.' });
      if (DB.users[u]) return send(res, 409, { erro: 'Esse usuário já existe.' });
      const salt = crypto.randomBytes(16).toString('hex');
      const U = DB.users[u] = { name: u, salt, hash: hashPass(b.pass, salt), created: Date.now(), save: null, tokens: [] };
      const token = newToken(U); persist();
      console.log('Nova conta:', u);
      return send(res, 200, { token, user: u, save: null });
    }
    if (p === '/api/login' && req.method === 'POST') {
      if (limited(req.socket.remoteAddress)) return send(res, 429, { erro: 'Muitas tentativas. Espere um minuto.' });
      const b = await body(req, 4096), u = norm(b.user), U = DB.users[u];
      if (!U || hashPass(b.pass, U.salt) !== U.hash) return send(res, 401, { erro: 'Usuário ou senha errados.' });
      const token = newToken(U); persist();
      return send(res, 200, { token, user: u, save: U.save });
    }
    if (!me) return send(res, 401, { erro: 'Entre na sua conta de novo.' });
    if (p === '/api/me') return send(res, 200, { user: me.name, save: me.save });
    if (p === '/api/save' && req.method === 'PUT') {
      const b = await body(req, 3e6);
      if (!b || typeof b.save !== 'object') return send(res, 400, { erro: 'save inválido' });
      me.save = b.save; me.saved = Date.now(); persist();
      const pl = [...SOCK].find(s => s.user === me.name); if (pl) pl.lv = b.lv || pl.lv;
      return send(res, 200, { ok: true });
    }
    if (p === '/api/logout' && req.method === 'POST') { me.tokens = (me.tokens || []).filter(t => t !== auth); persist(); return send(res, 200, { ok: true }); }
    // ---- clãs ----
    if (p === '/api/clan/list') return send(res, 200, { clans: Object.values(DB.clans).map(c => ({ name: c.name, tag: c.tag, owner: c.owner, n: c.members.length })), mine: clanOf(me.name) });
    if (p === '/api/clan/create' && req.method === 'POST') {
      const b = await body(req, 4096), name = String(b.name || '').trim().slice(0, 20), tag = String(b.tag || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
      if (clanOf(me.name)) return send(res, 400, { erro: 'Você já está num clã.' });
      if (name.length < 3 || tag.length < 2) return send(res, 400, { erro: 'Nome com 3+ letras e sigla com 2 a 4 letras.' });
      const k = name.toLowerCase();
      if (DB.clans[k]) return send(res, 409, { erro: 'Já existe um clã com esse nome.' });
      DB.clans[k] = { name, tag, owner: me.name, members: [me.name], created: Date.now() }; persist();
      sys(`O clã [${tag}] ${name} foi fundado por ${me.name}!`);
      return send(res, 200, { mine: DB.clans[k] });
    }
    if (p === '/api/clan/join' && req.method === 'POST') {
      const b = await body(req, 4096), C = DB.clans[String(b.name || '').toLowerCase()];
      if (!C) return send(res, 404, { erro: 'Clã não encontrado.' });
      if (clanOf(me.name)) return send(res, 400, { erro: 'Saia do seu clã antes.' });
      if (C.members.length >= 30) return send(res, 400, { erro: 'Clã cheio (30).' });
      C.members.push(me.name); persist(); clanMsg(C, `${me.name} entrou no clã!`);
      return send(res, 200, { mine: C });
    }
    if (p === '/api/clan/leave' && req.method === 'POST') {
      const C = clanOf(me.name); if (!C) return send(res, 200, { mine: null });
      C.members = C.members.filter(m => m !== me.name);
      if (!C.members.length) delete DB.clans[C.name.toLowerCase()];
      else if (C.owner === me.name) C.owner = C.members[0];
      persist(); clanMsg(C, `${me.name} saiu do clã.`);
      return send(res, 200, { mine: null });
    }
    return send(res, 404, { erro: 'não encontrado' });
  } catch (e) { return send(res, 400, { erro: 'pedido inválido' }); }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname.startsWith('/api/')) return api(req, res, url);
  let f = decodeURIComponent(url.pathname); if (f === '/') f = '/index.html';
  const full = path.join(ROOT, path.normalize(f).replace(/^(\.\.[\/\\])+/, ''));
  if (!full.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(full, (err, data) => {
    if (err) { res.writeHead(404); return res.end('não encontrado'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream', 'Cache-Control': f.endsWith('.html') ? 'no-cache' : 'max-age=3600' });
    res.end(data);
  });
});

/* ---------- WebSocket (tempo real) ---------- */
const SOCK = new Set();
let VER = '';
function calcVer() { try { VER = crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'index.html'))).digest('hex').slice(0, 12); } catch (e) { VER = ''; } }
calcVer();
let PARTY = {}, partyN = 0; // id -> [nomes]
function wsSend(s, obj) {
  if (s.dead) return;
  const data = Buffer.from(JSON.stringify(obj)); let head;
  if (data.length < 126) head = Buffer.from([0x81, data.length]);
  else if (data.length < 65536) { head = Buffer.alloc(4); head[0] = 0x81; head[1] = 126; head.writeUInt16BE(data.length, 2); }
  else { head = Buffer.alloc(10); head[0] = 0x81; head[1] = 127; head.writeBigUInt64BE(BigInt(data.length), 2); }
  try { s.sock.write(Buffer.concat([head, data])); } catch (e) { }
}
const byName = n => [...SOCK].find(s => s.user === n);
function sys(msg) { for (const s of SOCK) wsSend(s, { t: 'chat', ch: 'sys', from: '', msg, ts: Date.now() }); }
function clanMsg(C, msg) { for (const s of SOCK) if (C.members.includes(s.user)) wsSend(s, { t: 'chat', ch: 'clan', from: '', msg, ts: Date.now() }); }
function partyOf(n) { for (const k in PARTY) if (PARTY[k].includes(n)) return k; return null; }
function partyPush(k) { const L = PARTY[k] || []; for (const n of L) { const s = byName(n); if (s) wsSend(s, { t: 'party', members: L, leader: L[0] }); } }
function partyLeave(n) { const k = partyOf(n); if (!k) return; PARTY[k] = PARTY[k].filter(x => x !== n); const s = byName(n); if (s) wsSend(s, { t: 'party', members: [], leader: null }); if (PARTY[k].length < 2) { const r = PARTY[k]; delete PARTY[k]; for (const x of r) { const q = byName(x); if (q) wsSend(q, { t: 'party', members: [], leader: null }); } } else partyPush(k); }

function onMsg(s, m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'pos') { for (const k of ['x', 'y', 'dir', 'cls', 'name', 'lv', 'where', 'mv', 'w', 'fem']) if (m[k] !== undefined) s[k] = m[k]; s.last = Date.now(); return; }
  if (m.t === 'chat') {
    const msg = String(m.msg || '').slice(0, 160).trim(); if (!msg) return;
    const out = { t: 'chat', ch: m.ch, from: s.name || s.user, user: s.user, msg, ts: Date.now() };
    if (m.ch === 'clan') { const C = clanOf(s.user); if (!C) return wsSend(s, { t: 'chat', ch: 'sys', msg: 'Você não está num clã.' }); for (const q of SOCK) if (C.members.includes(q.user)) wsSend(q, out); }
    else if (m.ch === 'party') { const k = partyOf(s.user); if (!k) return wsSend(s, { t: 'chat', ch: 'sys', msg: 'Você não está num grupo.' }); for (const n of PARTY[k]) { const q = byName(n); if (q) wsSend(q, out); } }
    else { out.ch = 'all'; for (const q of SOCK) wsSend(q, out); }
    return;
  }
  if (m.t === 'pinv') { const q = byName(m.to); if (!q || q === s) return; wsSend(q, { t: 'pinv', from: s.user, name: s.name || s.user }); wsSend(s, { t: 'chat', ch: 'sys', msg: `Convite enviado pra ${m.to}.` }); return; }
  if (m.t === 'pacc') {
    const host = byName(m.from); if (!host) return;
    partyLeave(s.user); let k = partyOf(host.user);
    if (!k) { k = 'p' + (++partyN); PARTY[k] = [host.user]; }
    if (PARTY[k].length >= 4) return wsSend(s, { t: 'chat', ch: 'sys', msg: 'Grupo cheio (4).' });
    PARTY[k].push(s.user); partyPush(k); return;
  }
  if (m.t === 'pleave') { partyLeave(s.user); return; }
}

server.on('upgrade', (req, sock) => {
  const url = new URL(req.url, 'http://x');
  const U = url.pathname === '/ws' ? userByToken(url.searchParams.get('token')) : null;
  const key = req.headers['sec-websocket-key'];
  if (!U || !key) { sock.destroy(); return; }
  const acc = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + acc + '\r\n\r\n');
  sock.setNoDelay(true);
  for (const o of [...SOCK]) if (o.user === U.name) { o.dead = true; try { o.sock.destroy(); } catch (e) { } SOCK.delete(o); }
  const s = { sock, user: U.name, name: U.name, x: 0, y: 0, where: 'town', last: Date.now(), buf: Buffer.alloc(0) };
  SOCK.add(s); console.log('Entrou:', U.name, `(${SOCK.size} online)`);
  sys(`${U.name} entrou no jogo.`);
  const k = partyOf(U.name); if (k) partyPush(k);
  sock.on('data', d => {
    s.buf = Buffer.concat([s.buf, d]);
    while (s.buf.length >= 2) {
      const b0 = s.buf[0], b1 = s.buf[1], op = b0 & 15, masked = b1 & 128; let len = b1 & 127, off = 2;
      if (len === 126) { if (s.buf.length < 4) return; len = s.buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (s.buf.length < 10) return; len = Number(s.buf.readBigUInt64BE(2)); off = 10; }
      if (len > 65536) { sock.destroy(); return; }
      const need = off + (masked ? 4 : 0) + len; if (s.buf.length < need) return;
      let pl = s.buf.slice(off + (masked ? 4 : 0), need);
      if (masked) { const mk = s.buf.slice(off, off + 4); pl = Buffer.from(pl); for (let i = 0; i < pl.length; i++) pl[i] ^= mk[i & 3]; }
      s.buf = s.buf.slice(need);
      if (op === 8) { sock.end(); return; }
      if (op === 9) { try { sock.write(Buffer.concat([Buffer.from([0x8A, pl.length]), pl])); } catch (e) { } continue; }
      if (op === 1) { try { onMsg(s, JSON.parse(pl.toString('utf8'))); } catch (e) { } }
    }
  });
  const bye = () => { if (!SOCK.has(s)) return; SOCK.delete(s); s.dead = true; console.log('Saiu:', U.name, `(${SOCK.size} online)`); };
  sock.on('close', bye); sock.on('error', bye);
});

// manda a lista de quem está online 6x por segundo
setInterval(() => {
  const list = [...SOCK].map(s => { const C = clanOf(s.user); return { u: s.user, n: s.name, x: Math.round(s.x), y: Math.round(s.y), d: s.dir | 0, m: s.mv ? 1 : 0, c: s.cls, l: s.lv | 0, wh: s.where, w: s.w | 0, f: s.fem ? 1 : 0, tag: C ? C.tag : '', pt: partyOf(s.user) || '' }; });
  for (const s of SOCK) wsSend(s, { t: 'players', list });
}, 166);

server.listen(PORT, () => {
  const ips = []; for (const L of Object.values(os.networkInterfaces())) for (const a of L || []) if (a.family === 'IPv4' && !a.internal) ips.push(a.address);
  console.log('\n=============================================');
  console.log('  Servidor do jogo ligado!');
  console.log('  Neste PC:        http://localhost:' + PORT);
  for (const ip of ips) console.log('  Mesma rede Wi-Fi: http://' + ip + ':' + PORT);
  console.log('  Banco de dados:  ' + DBF);
  console.log('=============================================\n');
});


/* ---------- atualização automática pelo GitHub ---------- */
const https = require('https');
const REPO = 'BielRj-rj/masmorra', BRANCH = 'main';
const TOKF = path.join(__dirname, 'token-github.txt');
function ghToken() { for (const f of [TOKF, TOKF + '.txt']) { try { const t = fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '').trim(); if (t) return t; } catch (e) { } } return ''; }
function ghGet(url, raw) {
  return new Promise((ok, no) => {
    const h = { 'User-Agent': 'masmorra-servidor', Accept: raw ? 'application/vnd.github.raw' : 'application/vnd.github+json' };
    const t = ghToken(); if (t) h.Authorization = 'Bearer ' + t;
    https.get(url, { headers: h }, r => {
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) { r.resume(); return ghGet(r.headers.location, raw).then(ok, no); }
      const ch = []; r.on('data', c => ch.push(c)); r.on('end', () => { const b = Buffer.concat(ch); if (r.statusCode !== 200) return no(new Error('GitHub ' + r.statusCode)); ok(raw ? b : JSON.parse(b.toString('utf8'))); });
    }).on('error', no);
  });
}
const blobSha = b => crypto.createHash('sha1').update(Buffer.concat([Buffer.from('blob ' + b.length + '\0'), b])).digest('hex');
let lastTree = '', updating = false, warned = false;
async function checkUpdate(first) {
  if (updating) return; updating = true;
  try {
    const c = await ghGet(`https://api.github.com/repos/${REPO}/commits/${BRANCH}`);
    const tree = c.commit.tree.sha; if (tree === lastTree) return;
    const t = await ghGet(`https://api.github.com/repos/${REPO}/git/trees/${tree}?recursive=1`);
    let n = 0, selfChanged = false;
    for (const f of t.tree) {
      if (f.type !== 'blob') continue;
      if (!(f.path.startsWith('jogo/') || f.path === 'server.js' || f.path === 'iniciar.bat' || f.path === 'LEIA-ME.txt')) continue;
      const local = path.join(__dirname, f.path);
      let cur = null; try { cur = fs.readFileSync(local); } catch (e) { }
      if (cur && blobSha(cur) === f.sha) continue;
      const data = await ghGet(`https://api.github.com/repos/${REPO}/git/blobs/${f.sha}`, true);
      fs.mkdirSync(path.dirname(local), { recursive: true });
      fs.writeFileSync(local + '.novo', data); fs.renameSync(local + '.novo', local); n++;
      if (f.path === 'server.js') selfChanged = true;
    }
    lastTree = tree;
    if (n) { const old = VER; calcVer(); if (VER !== old) for (const so of SOCK) wsSend(so, { t: 'reload', ver: VER }); }
    if (n) console.log(`\n>>> Jogo atualizado pelo GitHub (${n} arquivo${n > 1 ? 's' : ''}). Peça pra recarregar a página.`);
    else if (first) console.log('Jogo já está na versão mais nova.');
    if (selfChanged) { console.log('>>> O servidor foi atualizado. Reiniciando...'); setTimeout(() => process.exit(42), 800); }
  } catch (e) {
    if (!warned) { warned = true; console.log('\n(Não consegui checar atualizações no GitHub: ' + e.message + (ghToken() ? '' : '. Falta o arquivo token-github.txt — veja o LEIA-ME.') + ')\n'); }
  } finally { updating = false; }
}
setTimeout(() => checkUpdate(true), 1500);
setInterval(() => checkUpdate(false), 3 * 60 * 1000);

// mostra o link público do Cloudflare quando ele aparecer no log
const TLOG = path.join(__dirname, 'dados', 'tunel.log'); let shown = '';
setInterval(() => {
  fs.readFile(TLOG, 'utf8', (e, t) => {
    if (e) return; const m = t.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/g); if (!m) return; const u = m[m.length - 1];
    if (u === shown) return; shown = u;
    fs.writeFileSync(path.join(__dirname, 'LINK-DO-JOGO.txt'), u + '\r\n');
    console.log('\n#############################################');
    console.log('  LINK PRA MANDAR PRA QUEM VAI JOGAR:');
    console.log('  ' + u);
    console.log('  (também salvo em LINK-DO-JOGO.txt)');
    console.log('#############################################\n');
  });
}, 2000);
