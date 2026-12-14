import { Duplex } from 'node:stream';
import { describe, expect, it } from 'vitest';
import type { ServerWsMessage } from '@shared/protocol';
import { WsTicketStore } from '@server/crypto';
import { InMemoryGameStore } from '@server/db';
import { RealtimeHub, type ConnectedPlayer } from '@server/ws';

interface FakeConnection {
  client: ConnectedPlayer;
  received: ServerWsMessage[];
}

function decodeServerFrames(chunks: Buffer[]): ServerWsMessage[] {
  const messages: ServerWsMessage[] = [];
  for (const frame of chunks) {
    const shortLength = frame[1] & 127;
    const headerSize = shortLength === 126 ? 4 : shortLength === 127 ? 10 : 2;
    messages.push(JSON.parse(frame.subarray(headerSize).toString('utf8')) as ServerWsMessage);
  }
  return messages;
}

function createHarness(options: { partyGraceMs?: number } = {}) {
  let now = 1_000_000;
  const hub = new RealtimeHub(new InMemoryGameStore(), new WsTicketStore(30_000), {
    now: () => now,
    partyGraceMs: options.partyGraceMs ?? 60_000,
  });

  function connect(username: string): FakeConnection {
    const written: Buffer[] = [];
    const sock = new Duplex({
      read() {},
      write(chunk: Buffer, _encoding, callback) {
        written.push(Buffer.from(chunk));
        callback();
      },
    });
    const client = hub.connect(username, sock);
    return {
      client,
      get received() {
        return decodeServerFrames(written);
      },
    };
  }

  return {
    hub,
    connect,
    advance(ms: number) {
      now += ms;
      hub.tick();
    },
  };
}

const partyMessages = (conn: FakeConnection) =>
  conn.received.filter((m): m is Extract<ServerWsMessage, { t: 'party' }> => m.t === 'party');
const systemMessages = (conn: FakeConnection) =>
  conn.received.filter((m) => m.t === 'chat' && m.ch === 'sys').map((m) => (m as { msg: string }).msg);

describe('RealtimeHub parties', () => {
  it('rejects joining a party without a pending invite', () => {
    const { hub, connect } = createHarness();
    const host = connect('host');
    const intruder = connect('intruder');

    hub.receive(intruder.client, { t: 'pacc', from: 'host' });

    expect(partyMessages(host)).toHaveLength(0);
    expect(partyMessages(intruder)).toHaveLength(0);
  });

  it('forms a party when the invitee accepts a pending invite', () => {
    const { hub, connect } = createHarness();
    const host = connect('host');
    const guest = connect('guest');

    hub.receive(host.client, { t: 'pinv', to: 'guest' });
    hub.receive(guest.client, { t: 'pacc', from: 'host' });

    expect(partyMessages(guest).at(-1)).toEqual({ t: 'party', members: ['host', 'guest'], leader: 'host' });
    expect(partyMessages(host).at(-1)).toEqual({ t: 'party', members: ['host', 'guest'], leader: 'host' });
  });

  it('consumes the invite so it cannot be replayed', () => {
    const { hub, connect } = createHarness();
    const host = connect('host');
    const guest = connect('guest');

    hub.receive(host.client, { t: 'pinv', to: 'guest' });
    hub.receive(guest.client, { t: 'pacc', from: 'host' });
    hub.receive(guest.client, { t: 'pleave' });
    hub.receive(guest.client, { t: 'pacc', from: 'host' });

    expect(partyMessages(guest).at(-1)).toEqual({ t: 'party', members: [], leader: null });
  });

  it('ignores invites that expired', () => {
    const { hub, connect, advance } = createHarness();
    const host = connect('host');
    const guest = connect('guest');

    hub.receive(host.client, { t: 'pinv', to: 'guest' });
    advance(31_000);
    hub.receive(guest.client, { t: 'pacc', from: 'host' });

    expect(partyMessages(host)).toHaveLength(0);
    expect(systemMessages(guest)).toContain('Esse convite expirou.');
  });

  it('removes a disconnected member after the grace period', () => {
    const { hub, connect, advance } = createHarness({ partyGraceMs: 5_000 });
    const host = connect('host');
    const guest = connect('guest');
    const third = connect('third');
    hub.receive(host.client, { t: 'pinv', to: 'guest' });
    hub.receive(guest.client, { t: 'pacc', from: 'host' });
    hub.receive(host.client, { t: 'pinv', to: 'third' });
    hub.receive(third.client, { t: 'pacc', from: 'host' });

    hub.disconnect(guest.client);
    advance(4_000);
    expect(partyMessages(host).at(-1)?.members).toEqual(['host', 'guest', 'third']);

    advance(2_000);
    expect(partyMessages(host).at(-1)?.members).toEqual(['host', 'third']);
  });

  it('keeps the party when the member reconnects within the grace period', () => {
    const { hub, connect, advance } = createHarness({ partyGraceMs: 5_000 });
    const host = connect('host');
    const guest = connect('guest');
    hub.receive(host.client, { t: 'pinv', to: 'guest' });
    hub.receive(guest.client, { t: 'pacc', from: 'host' });

    hub.disconnect(guest.client);
    advance(2_000);
    const guestAgain = connect('guest');
    advance(10_000);

    expect(partyMessages(guestAgain).at(-1)?.members).toEqual(['host', 'guest']);
    expect(partyMessages(host).at(-1)?.members).toEqual(['host', 'guest']);
  });
});

describe('RealtimeHub chat', () => {
  it('throttles chat floods and recovers after a pause', () => {
    const { hub, connect, advance } = createHarness();
    const talker = connect('talker');
    const listener = connect('listener');

    for (let i = 0; i < 8; i++) hub.receive(talker.client, { t: 'chat', ch: 'all', msg: `oi ${i}` });

    const heard = () => listener.received.filter((m) => m.t === 'chat' && m.ch === 'all');
    expect(heard()).toHaveLength(5);
    expect(systemMessages(talker)).toContain('Calma! Você está mandando mensagens rápido demais.');

    advance(10_000);
    hub.receive(talker.client, { t: 'chat', ch: 'all', msg: 'voltei' });
    expect(heard()).toHaveLength(6);
  });

  it('strips control and bidi-override characters from chat and display names', () => {
    const { hub, connect } = createHarness();
    const talker = connect('talker');
    const listener = connect('listener');

    hub.receive(talker.client, { t: 'pos', name: '‮Admin\u0000​' });
    hub.receive(talker.client, { t: 'chat', ch: 'all', msg: 'ola\u0007 ‮mundo' });

    const chat = listener.received.find((m) => m.t === 'chat' && m.ch === 'all') as { from: string; msg: string };
    expect(chat.from).toBe('Admin');
    expect(chat.msg).toBe('ola mundo');
  });

  it('falls back to the account name when the display name is blank', () => {
    const { hub, connect } = createHarness();
    const talker = connect('talker');
    const listener = connect('listener');

    hub.receive(talker.client, { t: 'pos', name: '   ​ ' });
    hub.receive(talker.client, { t: 'chat', ch: 'all', msg: 'oi' });

    const chat = listener.received.find((m) => m.t === 'chat' && m.ch === 'all') as { from: string };
    expect(chat.from).toBe('talker');
  });

  it('delivers private whispers only to sender and recipient and warns on offline targets', () => {
    const { hub, connect } = createHarness();
    const alice = connect('alice');
    const bob = connect('bob');
    const eve = connect('eve');

    hub.receive(alice.client, { t: 'pos', name: 'Alicia' });
    hub.receive(bob.client, { t: 'pos', name: 'Roberto' });
    hub.receive(alice.client, { t: 'whisper', to: 'bob', msg: 'segredo\u0007 aqui' });

    const aliceWhispers = alice.received.filter((m) => m.t === 'chat' && m.ch === 'whisper');
    const bobWhispers = bob.received.filter((m) => m.t === 'chat' && m.ch === 'whisper');
    const eveWhispers = eve.received.filter((m) => m.t === 'chat' && m.ch === 'whisper');

    expect(aliceWhispers).toHaveLength(1);
    expect(bobWhispers).toHaveLength(1);
    expect(eveWhispers).toHaveLength(0);
    expect(bobWhispers[0]).toMatchObject({
      t: 'chat',
      ch: 'whisper',
      from: 'Alicia',
      user: 'alice',
      to: 'bob',
      toName: 'Roberto',
      msg: 'segredo aqui',
    });

    hub.receive(alice.client, { t: 'whisper', to: 'ghost', msg: 'alo' });
    expect(systemMessages(alice)).toContain('ghost não está online.');
  });
});

describe('SlidingWindowRateLimiter', () => {
  it('forgets idle clients so memory does not grow forever', async () => {
    const { SlidingWindowRateLimiter } = await import('@server/rate-limit');
    let now = 0;
    const limiter = new SlidingWindowRateLimiter(20, 60_000, () => now);
    for (let i = 0; i < 300; i++) limiter.isLimited(`10.0.0.${i}`);
    expect(limiter.trackedKeys).toBe(300);

    now = 61_000;
    for (let i = 0; i < 256; i++) limiter.isLimited('10.0.1.1');
    expect(limiter.trackedKeys).toBe(1);
  });
});
