import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadConfig } from '@server/config';
import { digestToken, WsTicketStore } from '@server/crypto';
import { InMemoryGameStore } from '@server/db';
import { createApp, type AppInstance } from '@server/http';

describe('server API & security invariants', () => {
  let app: AppInstance;
  let store: InMemoryGameStore;
  let baseUrl: string;

  beforeEach(async () => {
    const config = {
      ...loadConfig(process.cwd()),
      port: 0,
      enableAutoUpdate: false,
      enableTunnelWatcher: false,
    };
    store = new InMemoryGameStore();
    app = createApp(config, store);
    await new Promise<void>((resolve) => {
      app.server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = app.server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterEach(async () => {
    await app.close();
  });

  async function jsonFetch<T>(path: string, init: RequestInit = {}): Promise<{ status: number; data: T; headers: Headers }> {
    const res = await fetch(baseUrl + path, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init.headers || {}),
      },
    });
    const data = (await res.json()) as T;
    return { status: res.status, data, headers: res.headers };
  }

  it('stores only SHA-256 token digests in the store, never raw tokens', async () => {
    const reg = await jsonFetch<{ token: string; user: string }>('/api/register', {
      method: 'POST',
      body: JSON.stringify({ user: 'heroi1', pass: 'segredo123' }),
    });
    expect(reg.status).toBe(200);
    expect(reg.data.user).toBe('heroi1');
    expect(reg.headers.get('x-content-type-options')).toBe('nosniff');

    const storedUser = store.getUser('heroi1');
    expect(storedUser).not.toBeNull();
    expect(storedUser?.tokens).toHaveLength(1);
    expect(storedUser?.tokens[0]).toBe(digestToken(reg.data.token));
    expect(storedUser?.tokens[0]).not.toBe(reg.data.token);
  });

  it('migrates legacy plaintext tokens loaded from old banco.json into SHA-256 digests', () => {
    const legacyStore = new InMemoryGameStore({
      users: {
        antigo: {
          name: 'antigo',
          salt: 'abcd',
          hash: 'ef01',
          created: 1,
          save: null,
          tokens: ['raw_legacy_token_123'],
        },
      },
    });

    const user = legacyStore.findUserByToken('raw_legacy_token_123');
    expect(user?.name).toBe('antigo');
    expect(user?.tokens[0]).toBe(digestToken('raw_legacy_token_123'));
  });

  it('supports register -> save -> me -> ws-ticket -> clan lifecycle -> logout', async () => {
    const reg = await jsonFetch<{ token: string }>('/api/register', {
      method: 'POST',
      body: JSON.stringify({ user: 'guerreiro', pass: '123456' }),
    });
    const authHeader = { Authorization: `Bearer ${reg.data.token}` };

    const saved = await jsonFetch<{ ok: boolean }>('/api/save', {
      method: 'PUT',
      headers: authHeader,
      body: JSON.stringify({ save: { coins: 500, mundo: 2 }, lv: 12 }),
    });
    expect(saved.status).toBe(200);

    const me = await jsonFetch<{ user: string; save: { coins: number } }>('/api/me', {
      headers: authHeader,
    });
    expect(me.status).toBe(200);
    expect(me.data.save.coins).toBe(500);

    const ticket = await jsonFetch<{ ticket: string; expiresInMs: number }>('/api/ws-ticket', {
      method: 'POST',
      headers: authHeader,
    });
    expect(ticket.status).toBe(200);
    expect(ticket.data.ticket.length).toBeGreaterThan(10);

    const clan = await jsonFetch<{ mine: { name: string; tag: string } }>('/api/clan/create', {
      method: 'POST',
      headers: authHeader,
      body: JSON.stringify({ name: 'Ordem Real', tag: 'ORD' }),
    });
    expect(clan.status).toBe(200);
    expect(clan.data.mine.tag).toBe('ORD');

    const logout = await jsonFetch<{ ok: boolean }>('/api/logout', {
      method: 'POST',
      headers: authHeader,
    });
    expect(logout.status).toBe(200);

    const afterLogout = await jsonFetch<{ erro: string }>('/api/me', {
      headers: authHeader,
    });
    expect(afterLogout.status).toBe(401);
  });

  it('rejects wrong password and unknown user with identical 401 message', async () => {
    await jsonFetch('/api/register', {
      method: 'POST',
      body: JSON.stringify({ user: 'mago', pass: 'correta' }),
    });

    const wrongPass = await jsonFetch<{ erro: string }>('/api/login', {
      method: 'POST',
      body: JSON.stringify({ user: 'mago', pass: 'errada' }),
    });
    const missingUser = await jsonFetch<{ erro: string }>('/api/login', {
      method: 'POST',
      body: JSON.stringify({ user: 'naoexiste', pass: 'errada' }),
    });

    expect(wrongPass.status).toBe(401);
    expect(missingUser.status).toBe(401);
    expect(wrongPass.data.erro).toBe(missingUser.data.erro);
  });

  it('consumes WsTicket exactly once and expires after TTL', () => {
    let now = 1000;
    const tickets = new WsTicketStore(5000, () => now);
    const { ticket } = tickets.issue('arqueiro');

    expect(tickets.consume(ticket)).toBe('arqueiro');
    expect(tickets.consume(ticket)).toBeNull();

    const { ticket: expired } = tickets.issue('arqueiro');
    now += 6000;
    expect(tickets.consume(expired)).toBeNull();
  });
});
