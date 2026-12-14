import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadConfig } from '@server/config';
import { InMemoryGameStore } from '@server/db';
import { createApp, type AppInstance } from '@server/http';

describe('banned accounts over HTTP', () => {
  let app: AppInstance;
  let store: InMemoryGameStore;
  let baseUrl: string;

  beforeEach(async () => {
    store = new InMemoryGameStore();
    app = createApp({ ...loadConfig(process.cwd()), port: 0, enableAutoUpdate: false, enableTunnelWatcher: false }, store);
    await new Promise<void>((resolve) => app.server.listen(0, '127.0.0.1', () => resolve()));
    baseUrl = `http://127.0.0.1:${(app.server.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    await app.close();
  });

  async function post<T>(path: string, body: unknown, token?: string) {
    const res = await fetch(baseUrl + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    });
    return { status: res.status, data: (await res.json()) as T };
  }

  it('new accounts are players and the role comes back on login', async () => {
    await post('/api/register', { user: 'heroi1', pass: 'segredo123' });
    const login = await post<{ role: string }>('/api/login', { user: 'heroi1', pass: 'segredo123' });

    expect(login.status).toBe(200);
    expect(login.data.role).toBe('player');
  });

  it('a banned account cannot log in and sees the reason', async () => {
    await post('/api/register', { user: 'heroi1', pass: 'segredo123' });
    store.getUser('heroi1')!.ban = { until: null, reason: 'trapaça', by: 'ana', at: Date.now() };

    const login = await post<{ erro: string }>('/api/login', { user: 'heroi1', pass: 'segredo123' });

    expect(login.status).toBe(403);
    expect(login.data.erro).toMatch(/banida/i);
    expect(login.data.erro).toContain('trapaça');
  });

  it('a banned account cannot get a WebSocket ticket with an old token', async () => {
    const reg = await post<{ token: string }>('/api/register', { user: 'heroi1', pass: 'segredo123' });
    store.getUser('heroi1')!.ban = { until: Date.now() + 60_000, reason: 'spam', by: 'ana', at: Date.now() };

    const ticket = await post('/api/ws-ticket', {}, reg.data.token);

    expect(ticket.status).toBe(403);
  });

  it('an expired ban no longer blocks the login', async () => {
    await post('/api/register', { user: 'heroi1', pass: 'segredo123' });
    store.getUser('heroi1')!.ban = { until: Date.now() - 1, reason: 'spam', by: 'ana', at: Date.now() - 10_000 };

    const login = await post('/api/login', { user: 'heroi1', pass: 'segredo123' });

    expect(login.status).toBe(200);
  });
});
