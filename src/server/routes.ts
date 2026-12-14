import type http from 'node:http';
import {
  generateSalt,
  hashPassword,
  isValidUsername,
  normalizeUsername,
  verifyPassword,
  type WsTicketStore,
} from './crypto';
import { describeBan } from './account-authority';
import type { GameStore } from './db';
import type { SlidingWindowRateLimiter } from './rate-limit';
import type { RealtimeHub } from './ws';

export interface ApiDeps {
  store: GameStore;
  hub: RealtimeHub;
  rateLimiter: SlidingWindowRateLimiter;
  wsTickets: WsTicketStore;
  getVersion: () => string;
}

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'no-referrer',
};

export function sendJson(res: http.ServerResponse, code: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(code, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req: http.IncomingMessage, maxBytes: number): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('grande demais'));
        req.destroy();
      } else {
        chunks.push(chunk);
      }
    });
    req.on('end', () => {
      try {
        if (chunks.length === 0) return resolve({});
        const parsed: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return reject(new Error('corpo deve ser objeto JSON'));
        }
        resolve(parsed as Record<string, unknown>);
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

export async function handleApiRequest(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  url: URL,
  deps: ApiDeps,
): Promise<void> {
  const { store, hub, rateLimiter, wsTickets, getVersion } = deps;
  const authHeader = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const me = store.findUserByToken(authHeader);
  const pathname = url.pathname;
  const { authority } = hub;
  const clientIp = req.socket.remoteAddress || 'unknown';

  try {
    if (pathname === '/api/ping') {
      return sendJson(res, 200, { ok: true, game: 'masmorra', ver: getVersion() });
    }

    if (pathname === '/api/register' && req.method === 'POST') {
      if (rateLimiter.isLimited(clientIp)) {
        return sendJson(res, 429, { erro: 'Muitas tentativas. Espere um minuto.' });
      }
      const body = await readJsonBody(req, 4096);
      const username = normalizeUsername(body.user);
      const pass = String(body.pass ?? '');

      if (!isValidUsername(username)) {
        return sendJson(res, 400, { erro: 'Usuário: 3 a 16 letras ou números, sem espaço.' });
      }
      if (pass.length < 4 || pass.length > 128) {
        return sendJson(res, 400, { erro: 'Senha com pelo menos 4 caracteres.' });
      }
      if (store.getUser(username)) {
        return sendJson(res, 409, { erro: 'Esse usuário já existe.' });
      }

      const salt = generateSalt();
      const user = {
        name: username,
        salt,
        hash: hashPassword(pass, salt),
        created: Date.now(),
        save: null,
        tokens: [] as string[],
      };
      store.createUser(user);
      const token = store.issueSessionToken(user);
      console.log('Nova conta:', username);
      return sendJson(res, 200, { token, user: username, role: authority.roleOf(username), save: null });
    }

    if (pathname === '/api/login' && req.method === 'POST') {
      if (rateLimiter.isLimited(clientIp)) {
        return sendJson(res, 429, { erro: 'Muitas tentativas. Espere um minuto.' });
      }
      const body = await readJsonBody(req, 4096);
      const username = normalizeUsername(body.user);
      const pass = String(body.pass ?? '');
      const user = store.getUser(username);

      const valid = verifyPassword(pass, user?.salt ?? null, user?.hash ?? null);
      if (!user || !valid) {
        return sendJson(res, 401, { erro: 'Usuário ou senha errados.' });
      }

      const ban = authority.activeBan(username);
      if (ban) {
        return sendJson(res, 403, { erro: describeBan(ban) });
      }

      const token = store.issueSessionToken(user);
      return sendJson(res, 200, { token, user: username, role: authority.roleOf(username), save: user.save });
    }

    if (!me) {
      return sendJson(res, 401, { erro: 'Entre na sua conta de novo.' });
    }

    const ban = authority.activeBan(me.name);
    if (ban) {
      return sendJson(res, 403, { erro: describeBan(ban) });
    }

    if (pathname === '/api/me') {
      return sendJson(res, 200, { user: me.name, role: authority.roleOf(me.name), save: me.save });
    }

    if (pathname === '/api/ws-ticket' && req.method === 'POST') {
      return sendJson(res, 200, wsTickets.issue(me.name));
    }

    if (pathname === '/api/save' && req.method === 'PUT') {
      const body = await readJsonBody(req, 3_000_000);
      if (!body.save || typeof body.save !== 'object' || Array.isArray(body.save)) {
        return sendJson(res, 400, { erro: 'save inválido' });
      }
      store.saveProgress(me, body.save as Record<string, unknown>);
      if (typeof body.lv === 'number') {
        hub.updatePlayerLevel(me.name, body.lv);
      }
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/logout' && req.method === 'POST') {
      store.revokeToken(me, authHeader);
      return sendJson(res, 200, { ok: true });
    }

    /* ---------- Clãs ---------- */

    if (pathname === '/api/clan/list') {
      return sendJson(res, 200, {
        clans: store.listClans().map((c) => ({
          name: c.name,
          tag: c.tag,
          owner: c.owner,
          n: c.members.length,
        })),
        mine: store.findClanOfUser(me.name),
      });
    }

    if (pathname === '/api/clan/create' && req.method === 'POST') {
      const body = await readJsonBody(req, 4096);
      const name = String(body.name ?? '').trim().slice(0, 20);
      const tag = String(body.tag ?? '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 4);

      if (store.findClanOfUser(me.name)) {
        return sendJson(res, 400, { erro: 'Você já está num clã.' });
      }
      if (name.length < 3 || tag.length < 2) {
        return sendJson(res, 400, { erro: 'Nome com 3+ letras e sigla com 2 a 4 letras.' });
      }
      if (store.getClanByKey(name.toLowerCase())) {
        return sendJson(res, 409, { erro: 'Já existe um clã com esse nome.' });
      }

      const clan = {
        name,
        tag,
        owner: me.name,
        members: [me.name],
        created: Date.now(),
      };
      store.putClan(clan);
      hub.broadcastSystemMessage(`O clã [${tag}] ${name} foi fundado por ${me.name}!`);
      return sendJson(res, 200, { mine: clan });
    }

    if (pathname === '/api/clan/join' && req.method === 'POST') {
      const body = await readJsonBody(req, 4096);
      const clan = store.getClanByKey(String(body.name ?? '').toLowerCase());
      if (!clan) return sendJson(res, 404, { erro: 'Clã não encontrado.' });
      if (store.findClanOfUser(me.name)) {
        return sendJson(res, 400, { erro: 'Saia do seu clã antes.' });
      }
      if (clan.members.length >= 30) {
        return sendJson(res, 400, { erro: 'Clã cheio (30).' });
      }
      clan.members.push(me.name);
      store.markDirty();
      hub.broadcastClanMessage(clan, `${me.name} entrou no clã!`);
      return sendJson(res, 200, { mine: clan });
    }

    if (pathname === '/api/clan/leave' && req.method === 'POST') {
      const clan = store.findClanOfUser(me.name);
      if (!clan) return sendJson(res, 200, { mine: null });
      clan.members = clan.members.filter((m) => m !== me.name);
      if (clan.members.length === 0) {
        store.deleteClan(clan.name.toLowerCase());
      } else {
        if (clan.owner === me.name) clan.owner = clan.members[0];
        store.markDirty();
      }
      hub.broadcastClanMessage(clan, `${me.name} saiu do clã.`);
      return sendJson(res, 200, { mine: null });
    }

    return sendJson(res, 404, { erro: 'não encontrado' });
  } catch {
    return sendJson(res, 400, { erro: 'pedido inválido' });
  }
}
