import crypto from 'node:crypto';
import type http from 'node:http';
import type net from 'node:net';
import type stream from 'node:stream';
import type { ClientWsMessage, ServerWsMessage } from '@shared/protocol';
import type { ClanRecord, OnlinePlayerSnapshot, PlayerLocation } from '@shared/types';
import type { WsTicketStore } from './crypto';
import type { GameStore } from './db';

export interface ConnectedPlayer {
  sock: stream.Duplex;
  user: string;
  name: string;
  x: number;
  y: number;
  dir: number;
  mv: boolean;
  cls?: string;
  lv: number;
  where: PlayerLocation;
  w: number;
  fem: boolean;
  last: number;
  buf: Buffer;
  dead?: boolean;
}

const WS_MAGIC_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_FRAME_BYTES = 65_536;

export function encodeWsTextFrame(payload: ServerWsMessage): Buffer {
  const data = Buffer.from(JSON.stringify(payload));
  let head: Buffer;
  if (data.length < 126) {
    head = Buffer.from([0x81, data.length]);
  } else if (data.length < 65_536) {
    head = Buffer.alloc(4);
    head[0] = 0x81;
    head[1] = 126;
    head.writeUInt16BE(data.length, 2);
  } else {
    head = Buffer.alloc(10);
    head[0] = 0x81;
    head[1] = 127;
    head.writeBigUInt64BE(BigInt(data.length), 2);
  }
  return Buffer.concat([head, data]);
}

export class RealtimeHub {
  private readonly clients = new Set<ConnectedPlayer>();
  private readonly parties: Record<string, string[]> = {};
  private partySeq = 0;
  private broadcastTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly store: GameStore,
    private readonly wsTickets: WsTicketStore,
    private readonly broadcastIntervalMs: number = 166,
  ) {}

  start(): void {
    if (this.broadcastTimer) return;
    this.broadcastTimer = setInterval(() => this.broadcastPlayers(), this.broadcastIntervalMs);
    this.broadcastTimer.unref?.();
  }

  stop(): void {
    if (this.broadcastTimer) {
      clearInterval(this.broadcastTimer);
      this.broadcastTimer = null;
    }
    for (const client of [...this.clients]) {
      client.dead = true;
      try {
        client.sock.destroy();
      } catch {
        // Ignore socket teardown errors.
      }
      this.clients.delete(client);
    }
  }

  send(client: ConnectedPlayer, payload: ServerWsMessage): void {
    if (client.dead) return;
    try {
      client.sock.write(encodeWsTextFrame(payload));
    } catch {
      // Ignore write errors on closing sockets.
    }
  }

  broadcastSystemMessage(msg: string): void {
    const out: ServerWsMessage = { t: 'chat', ch: 'sys', from: '', msg, ts: Date.now() };
    for (const client of this.clients) this.send(client, out);
  }

  broadcastClanMessage(clan: ClanRecord, msg: string): void {
    const out: ServerWsMessage = { t: 'chat', ch: 'clan', from: '', msg, ts: Date.now() };
    for (const client of this.clients) {
      if (clan.members.includes(client.user)) this.send(client, out);
    }
  }

  broadcastReload(ver: string): void {
    for (const client of this.clients) this.send(client, { t: 'reload', ver });
  }

  updatePlayerLevel(username: string, lv: number): void {
    const client = this.findByUsername(username);
    if (client && Number.isFinite(lv)) client.lv = lv | 0;
  }

  handleUpgrade(req: http.IncomingMessage, sock: stream.Duplex): void {
    const url = new URL(req.url || '/', 'http://localhost');
    if (url.pathname !== '/ws') {
      sock.destroy();
      return;
    }

    const key = req.headers['sec-websocket-key'];
    if (typeof key !== 'string' || !key) {
      sock.destroy();
      return;
    }

    // Prefer single-use ticket (avoids leaking long-lived bearer tokens in URLs/logs),
    // while keeping `?token=` fallback for compatibility with older clients.
    const ticketParam = url.searchParams.get('ticket');
    const tokenParam = url.searchParams.get('token');
    let username: string | null = null;

    if (ticketParam) {
      username = this.wsTickets.consume(ticketParam);
    } else if (tokenParam) {
      const user = this.store.findUserByToken(tokenParam);
      username = user ? user.name : null;
    }

    if (!username) {
      sock.destroy();
      return;
    }

    const accept = crypto.createHash('sha1').update(key + WS_MAGIC_GUID).digest('base64');
    sock.write(
      'HTTP/1.1 101 Switching Protocols\r\n' +
        'Upgrade: websocket\r\n' +
        'Connection: Upgrade\r\n' +
        `Sec-WebSocket-Accept: ${accept}\r\n\r\n`,
    );
    if ('setNoDelay' in sock && typeof (sock as net.Socket).setNoDelay === 'function') {
      (sock as net.Socket).setNoDelay(true);
    }

    // Kick previous session for the same user so there are no duplicate avatars.
    for (const other of [...this.clients]) {
      if (other.user === username) {
        other.dead = true;
        try {
          other.sock.destroy();
        } catch {
          // Ignore close errors.
        }
        this.clients.delete(other);
      }
    }

    const client: ConnectedPlayer = {
      sock,
      user: username,
      name: username,
      x: 0,
      y: 0,
      dir: 2,
      mv: false,
      lv: 1,
      where: 'town',
      w: 1,
      fem: false,
      last: Date.now(),
      buf: Buffer.alloc(0),
    };

    this.clients.add(client);
    console.log('Entrou:', username, `(${this.clients.size} online)`);
    this.broadcastSystemMessage(`${username} entrou no jogo.`);

    const partyId = this.partyOf(username);
    if (partyId) this.pushPartyState(partyId);

    sock.on('data', (chunk) => this.onSocketData(client, chunk));

    const onDisconnect = () => {
      if (!this.clients.has(client)) return;
      this.clients.delete(client);
      client.dead = true;
      console.log('Saiu:', username, `(${this.clients.size} online)`);
    };
    sock.on('close', onDisconnect);
    sock.on('error', onDisconnect);
  }

  private findByUsername(username: string): ConnectedPlayer | undefined {
    for (const c of this.clients) {
      if (c.user === username) return c;
    }
    return undefined;
  }

  private partyOf(username: string): string | null {
    for (const [id, members] of Object.entries(this.parties)) {
      if (members.includes(username)) return id;
    }
    return null;
  }

  private pushPartyState(partyId: string): void {
    const members = this.parties[partyId] ?? [];
    for (const member of members) {
      const client = this.findByUsername(member);
      if (client) this.send(client, { t: 'party', members, leader: members[0] ?? null });
    }
  }

  private leaveParty(username: string): void {
    const partyId = this.partyOf(username);
    if (!partyId) return;

    this.parties[partyId] = this.parties[partyId].filter((member) => member !== username);
    const leaver = this.findByUsername(username);
    if (leaver) this.send(leaver, { t: 'party', members: [], leader: null });

    if (this.parties[partyId].length < 2) {
      const remaining = this.parties[partyId];
      delete this.parties[partyId];
      for (const member of remaining) {
        const client = this.findByUsername(member);
        if (client) this.send(client, { t: 'party', members: [], leader: null });
      }
    } else {
      this.pushPartyState(partyId);
    }
  }

  private onMessage(client: ConnectedPlayer, msg: ClientWsMessage): void {
    if (!msg || typeof msg !== 'object') return;

    switch (msg.t) {
      case 'pos': {
        if (typeof msg.x === 'number' && Number.isFinite(msg.x)) client.x = msg.x;
        if (typeof msg.y === 'number' && Number.isFinite(msg.y)) client.y = msg.y;
        if (typeof msg.dir === 'number' && Number.isFinite(msg.dir)) client.dir = msg.dir | 0;
        if (typeof msg.cls === 'string') client.cls = msg.cls.slice(0, 24);
        if (typeof msg.name === 'string') client.name = msg.name.slice(0, 24);
        if (typeof msg.lv === 'number' && Number.isFinite(msg.lv)) client.lv = msg.lv | 0;
        if (typeof msg.where === 'string') client.where = msg.where.slice(0, 24);
        if (msg.mv !== undefined) client.mv = Boolean(msg.mv);
        if (typeof msg.w === 'number' && Number.isFinite(msg.w)) client.w = msg.w | 0;
        if (msg.fem !== undefined) client.fem = Boolean(msg.fem);
        client.last = Date.now();
        return;
      }

      case 'chat': {
        const text = String(msg.msg ?? '').slice(0, 160).trim();
        if (!text) return;
        const out: ServerWsMessage = {
          t: 'chat',
          ch: msg.ch ?? 'all',
          from: client.name || client.user,
          user: client.user,
          msg: text,
          ts: Date.now(),
        };

        if (msg.ch === 'clan') {
          const clan = this.store.findClanOfUser(client.user);
          if (!clan) {
            this.send(client, { t: 'chat', ch: 'sys', msg: 'Você não está num clã.' });
            return;
          }
          for (const target of this.clients) {
            if (clan.members.includes(target.user)) this.send(target, out);
          }
        } else if (msg.ch === 'party') {
          const partyId = this.partyOf(client.user);
          if (!partyId) {
            this.send(client, { t: 'chat', ch: 'sys', msg: 'Você não está num grupo.' });
            return;
          }
          for (const member of this.parties[partyId]) {
            const target = this.findByUsername(member);
            if (target) this.send(target, out);
          }
        } else {
          out.ch = 'all';
          for (const target of this.clients) this.send(target, out);
        }
        return;
      }

      case 'pinv': {
        const target = this.findByUsername(msg.to);
        if (!target || target === client) return;
        this.send(target, { t: 'pinv', from: client.user, name: client.name || client.user });
        this.send(client, { t: 'chat', ch: 'sys', msg: `Convite enviado pra ${msg.to}.` });
        return;
      }

      case 'pacc': {
        const host = this.findByUsername(msg.from);
        if (!host) return;
        this.leaveParty(client.user);
        let partyId = this.partyOf(host.user);
        if (!partyId) {
          partyId = 'p' + ++this.partySeq;
          this.parties[partyId] = [host.user];
        }
        if (this.parties[partyId].length >= 4) {
          this.send(client, { t: 'chat', ch: 'sys', msg: 'Grupo cheio (4).' });
          return;
        }
        this.parties[partyId].push(client.user);
        this.pushPartyState(partyId);
        return;
      }

      case 'pleave': {
        this.leaveParty(client.user);
        return;
      }
    }
  }

  private onSocketData(client: ConnectedPlayer, chunk: Buffer): void {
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
          client.sock.write(Buffer.concat([Buffer.from([0x8a, payload.length]), payload]));
        } catch {
          // Ignore pong write error.
        }
        continue;
      }
      if (op === 1) {
        try {
          this.onMessage(client, JSON.parse(payload.toString('utf8')) as ClientWsMessage);
        } catch {
          // Ignore malformed JSON frames.
        }
      }
    }
  }

  private broadcastPlayers(): void {
    const list: OnlinePlayerSnapshot[] = [...this.clients].map((c) => {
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
        tag: clan ? clan.tag : '',
        pt: this.partyOf(c.user) || '',
      };
    });
    for (const client of this.clients) {
      this.send(client, { t: 'players', list });
    }
  }
}
