import { Duplex } from 'node:stream';
import { describe, expect, it } from 'vitest';
import type { AccountRole } from '@shared/types';
import type { ServerWsMessage } from '@shared/protocol';
import { WsTicketStore } from '@server/crypto';
import { InMemoryGameStore } from '@server/db';
import { RealtimeHub, type ConnectedPlayer } from '@server/ws';

interface FakeConnection {
  client: ConnectedPlayer;
  received: ServerWsMessage[];
  destroyed: () => boolean;
}

function decodeServerFrames(chunks: Buffer[]): ServerWsMessage[] {
  return chunks.map((frame) => {
    const shortLength = frame[1] & 127;
    const headerSize = shortLength === 126 ? 4 : shortLength === 127 ? 10 : 2;
    return JSON.parse(frame.subarray(headerSize).toString('utf8')) as ServerWsMessage;
  });
}

function createWorld(accounts: Record<string, AccountRole>) {
  let now = 1_000_000;
  const store = new InMemoryGameStore();
  for (const [name, role] of Object.entries(accounts)) {
    store.createUser({ name, salt: '', hash: '', created: 0, save: null, tokens: [], role });
  }
  const hub = new RealtimeHub(store, new WsTicketStore(30_000), { now: () => now });

  function connect(username: string): FakeConnection {
    const written: Buffer[] = [];
    const sock = new Duplex({
      read() {},
      write(chunk: Buffer, _encoding, callback) {
        written.push(Buffer.from(chunk));
        callback();
      },
    });
    return {
      client: hub.connect(username, sock),
      get received() {
        return decodeServerFrames(written);
      },
      destroyed: () => sock.destroyed,
    };
  }

  const say = (conn: FakeConnection, msg: string) => hub.receive(conn.client, { t: 'chat', ch: 'all', msg });

  return {
    store,
    hub,
    connect,
    say,
    advance(ms: number) {
      now += ms;
    },
  };
}

const systemLines = (conn: FakeConnection) =>
  conn.received.filter((m) => m.t === 'chat' && m.ch === 'sys').map((m) => (m as { msg: string }).msg);
const publicLines = (conn: FakeConnection) =>
  conn.received.filter((m) => m.t === 'chat' && m.ch === 'all').map((m) => (m as { msg: string }).msg);

describe('chat commands and permissions', () => {
  it('refuses moderation commands to a regular player', () => {
    const world = createWorld({ joao: 'player', bia: 'player' });
    const joao = world.connect('joao');
    world.connect('bia');

    world.say(joao, '/ban bia 2 spam');

    expect(systemLines(joao).at(-1)).toMatch(/sem permissão/i);
    expect(world.store.getUser('bia')?.ban).toBeUndefined();
  });

  it('never broadcasts a slash command as a public chat line', () => {
    const world = createWorld({ joao: 'player', bia: 'player' });
    const joao = world.connect('joao');
    const bia = world.connect('bia');

    world.say(joao, '/comandoinexistente teste');

    expect(publicLines(bia)).toHaveLength(0);
    expect(systemLines(joao).at(-1)).toMatch(/comando desconhecido/i);
  });

  it('lists only the commands the role can use', () => {
    const world = createWorld({ joao: 'player', mia: 'mod', ana: 'admin' });
    const joao = world.connect('joao');
    const mia = world.connect('mia');
    const ana = world.connect('ana');

    for (const conn of [joao, mia, ana]) world.say(conn, '/ajuda');

    const help = (conn: FakeConnection) => systemLines(conn).join('\n');
    expect(help(joao)).not.toContain('/mute');
    expect(help(mia)).toContain('/mute');
    expect(help(mia)).not.toContain('/role');
    expect(help(ana)).toContain('/role');
    expect(help(ana)).toContain('/god');
  });
});

describe('mute', () => {
  it('silences a player until the mute expires', () => {
    const world = createWorld({ mia: 'mod', joao: 'player', bia: 'player' });
    const mia = world.connect('mia');
    const joao = world.connect('joao');
    const bia = world.connect('bia');

    world.say(mia, '/mute joao 10 flood');
    world.say(joao, 'oi gente');

    expect(publicLines(bia)).not.toContain('oi gente');
    expect(systemLines(joao).at(-1)).toMatch(/silenciado/i);

    world.advance(10 * 60_000 + 1);
    world.say(joao, 'voltei');
    expect(publicLines(bia)).toContain('voltei');
  });

  it('also blocks whispers while muted', () => {
    const world = createWorld({ mia: 'mod', joao: 'player', bia: 'player' });
    const mia = world.connect('mia');
    const joao = world.connect('joao');
    const bia = world.connect('bia');

    world.say(mia, '/mute joao 5 flood');
    world.hub.receive(joao.client, { t: 'whisper', to: 'bia', msg: 'psiu' });

    expect(bia.received.some((m) => m.t === 'chat' && m.ch === 'whisper')).toBe(false);
  });

  it('does not let a moderator act on an admin', () => {
    const world = createWorld({ mia: 'mod', ana: 'admin' });
    const mia = world.connect('mia');
    world.connect('ana');

    world.say(mia, '/mute ana 10 teste');

    expect(systemLines(mia).at(-1)).toMatch(/sem permissão/i);
    expect(world.store.getUser('ana')?.mute).toBeUndefined();
  });
});

describe('kick and ban', () => {
  it('kick tells the player why and closes the connection', () => {
    const world = createWorld({ mia: 'mod', joao: 'player' });
    const mia = world.connect('mia');
    const joao = world.connect('joao');

    world.say(mia, '/kick joao xingando');

    expect(joao.received).toContainEqual(expect.objectContaining({ t: 'kicked', reason: expect.stringContaining('xingando') }));
    expect(joao.destroyed()).toBe(true);
  });

  it('ban stores the sanction, revokes sessions and kicks the player', () => {
    const world = createWorld({ mia: 'mod', joao: 'player' });
    world.store.issueSessionToken(world.store.getUser('joao')!);
    const mia = world.connect('mia');
    const joao = world.connect('joao');

    world.say(mia, '/ban joao 24 trapaça');

    const user = world.store.getUser('joao')!;
    expect(user.ban).toMatchObject({ by: 'mia', reason: 'trapaça' });
    expect(user.tokens).toHaveLength(0);
    expect(joao.destroyed()).toBe(true);
  });

  it('records every moderation action in the audit log', () => {
    const world = createWorld({ mia: 'mod', joao: 'player' });
    const mia = world.connect('mia');
    world.connect('joao');

    world.say(mia, '/mute joao 5 flood');
    world.say(mia, '/unmute joao');

    expect(world.store.listAudit(10).map((e) => [e.actor, e.action, e.target])).toEqual([
      ['mia', 'mute', 'joao'],
      ['mia', 'unmute', 'joao'],
    ]);
  });
});

describe('admin commands', () => {
  it('admin can promote a player, who then gains the new permissions', () => {
    const world = createWorld({ ana: 'admin', joao: 'player', bia: 'player' });
    const ana = world.connect('ana');
    const joao = world.connect('joao');
    world.connect('bia');

    world.say(ana, '/role joao mod');
    world.say(joao, '/mute bia 5 teste');

    expect(world.store.getUser('joao')?.role).toBe('mod');
    expect(world.store.getUser('bia')?.mute).toBeDefined();
  });

  it('admin cannot change their own role (no accidental lockout)', () => {
    const world = createWorld({ ana: 'admin' });
    const ana = world.connect('ana');

    world.say(ana, '/role ana player');

    expect(world.store.getUser('ana')?.role).toBe('admin');
  });

  it('debug tools reach only the admin who asked for them', () => {
    const world = createWorld({ ana: 'admin', joao: 'player' });
    const ana = world.connect('ana');
    const joao = world.connect('joao');

    world.say(ana, '/god');
    world.say(joao, '/god');

    expect(ana.received).toContainEqual({ t: 'admin', action: 'god' });
    expect(joao.received.some((m) => m.t === 'admin')).toBe(false);
  });

  it('allows only admins (debug.tools) to enter World 0 with /limbo', () => {
    const world = createWorld({ ana: 'admin', mia: 'mod', joao: 'player' });
    const ana = world.connect('ana');
    const mia = world.connect('mia');
    const joao = world.connect('joao');

    world.say(ana, '/limbo');
    world.say(mia, '/limbo');
    world.say(joao, '/limbo');

    expect(ana.received).toContainEqual({ t: 'admin', action: 'limbo' });
    expect(mia.received.some((m) => m.t === 'admin')).toBe(false);
    expect(joao.received.some((m) => m.t === 'admin')).toBe(false);
    expect(systemLines(mia).some((line) => line.includes('Sem permissão'))).toBe(true);
    expect(world.store.listAudit(5).some((entry) => entry.actor === 'ana' && entry.action === 'limbo')).toBe(true);
  });

  it('announce reaches everyone online', () => {
    const world = createWorld({ ana: 'admin', joao: 'player' });
    const ana = world.connect('ana');
    const joao = world.connect('joao');

    world.say(ana, '/announce servidor reinicia em 5 minutos');

    expect(systemLines(joao).some((line) => line.includes('servidor reinicia em 5 minutos'))).toBe(true);
  });
});
