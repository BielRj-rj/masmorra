import crypto from 'node:crypto';
import type http from 'node:http';
import type net from 'node:net';
import type stream from 'node:stream';
import type { ClientWsMessage, ServerWsMessage } from '@shared/protocol';
import type { AdminDebugAction, ClanRecord, OnlinePlayerSnapshot, PlayerLocation } from '@shared/types';
import { describeSanctionEnd, StoreAccountAuthority, type AccountAuthority } from './account-authority';
import { isChatCommand, runChatCommand, type CommandHost } from './chat-commands';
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
  chatAllowance: number;
  chatRefilledAt: number;
  chatWarned: boolean;
}

export interface RealtimeHubOptions {
  broadcastIntervalMs?: number;
  now?: () => number;
  /** How long a disconnected member keeps their party slot (covers page reloads). */
  partyGraceMs?: number;
  inviteTtlMs?: number;
  /** Roles, bans and mutes. Defaults to the accounts in `store`. */
  authority?: AccountAuthority;
}

const WS_MAGIC_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_FRAME_BYTES = 65_536;
const MAX_PARTY_SIZE = 4;
const CHAT_BURST = 5;
const CHAT_REFILL_MS = 2_000;
const MAINTENANCE_INTERVAL_MS = 1_000;
const EXPIRED_INVITE_MESSAGE = 'Esse convite expirou.';
const CHAT_FLOOD_MESSAGE = 'Calma! Você está mandando mensagens rápido demais.';

// Control chars, zero-width and bidi overrides let players fake names or hide text.
const UNSAFE_TEXT = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;

export function cleanPlayerText(value: unknown, maxLength: number): string {
  return String(value ?? '')
    .replace(UNSAFE_TEXT, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

const inviteKey = (invitee: string, host: string) => `${invitee}\u0000${host}`;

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
  /** inviteKey(invitee, host) -> expiry timestamp. */
  private readonly pendingInvites = new Map<string, number>();
  /** username -> timestamp when their party slot is released. */
  private readonly pendingPartyLeaves = new Map<string, number>();
  private partySeq = 0;
  private broadcastTimer: NodeJS.Timeout | null = null;
  private maintenanceTimer: NodeJS.Timeout | null = null;
  private readonly broadcastIntervalMs: number;
  private readonly now: () => number;
  private readonly partyGraceMs: number;
  private readonly inviteTtlMs: number;
  readonly authority: AccountAuthority;

  constructor(
    private readonly store: GameStore,
    private readonly wsTickets: WsTicketStore,
    options: RealtimeHubOptions = {},
  ) {
    this.broadcastIntervalMs = options.broadcastIntervalMs ?? 166;
    this.now = options.now ?? Date.now;
    this.partyGraceMs = options.partyGraceMs ?? 60_000;
    this.inviteTtlMs = options.inviteTtlMs ?? 30_000;
    this.authority = options.authority ?? new StoreAccountAuthority(store, this.now);
  }

  start(): void {
    if (this.broadcastTimer) return;
    this.broadcastTimer = setInterval(() => this.broadcastPlayers(), this.broadcastIntervalMs);
    this.broadcastTimer.unref?.();
    this.maintenanceTimer = setInterval(() => this.tick(), MAINTENANCE_INTERVAL_MS);
    this.maintenanceTimer.unref?.();
  }

  stop(): void {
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

  /** Tells the player why, then closes their connection. Returns false if they were offline. */
  kick(username: string, reason: string): boolean {
    const client = this.findByUsername(username);
    if (!client) return false;
    this.send(client, { t: 'kicked', reason });
    this.disconnect(client);
    try {
      client.sock.destroy();
    } catch {
      // Ignore close errors.
    }
    return true;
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

    if (!username || this.authority.activeBan(username)) {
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

    this.connect(username, sock);
  }

  /** Registers an authenticated socket. Public so tests can drive the hub without HTTP. */
  connect(username: string, sock: stream.Duplex): ConnectedPlayer {
    // Kick previous session for the same user so there are no duplicate avatars.
    for (const other of [...this.clients]) {
      if (other.user === username) {
        other.dead = true;
        this.clients.delete(other);
        try {
          other.sock.destroy();
        } catch {
          // Ignore close errors.
        }
      }
    }

    const now = this.now();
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
      last: now,
      buf: Buffer.alloc(0),
      chatAllowance: CHAT_BURST,
      chatRefilledAt: now,
      chatWarned: false,
    };

    this.clients.add(client);
    this.pendingPartyLeaves.delete(username);
    console.log('Entrou:', username, `(${this.clients.size} online)`);
    this.broadcastSystemMessage(`${username} entrou no jogo.`);

    const partyId = this.partyOf(username);
    if (partyId) this.pushPartyState(partyId);

    sock.on('data', (chunk: Buffer) => this.onSocketData(client, chunk));
    const onDisconnect = () => this.disconnect(client);
    sock.on('close', onDisconnect);
    sock.on('error', onDisconnect);
    return client;
  }

  disconnect(client: ConnectedPlayer): void {
    if (!this.clients.has(client)) return;
    this.clients.delete(client);
    client.dead = true;
    if (this.partyOf(client.user)) {
      this.pendingPartyLeaves.set(client.user, this.now() + this.partyGraceMs);
    }
    console.log('Saiu:', client.user, `(${this.clients.size} online)`);
  }

  /** Housekeeping: drops expired invites and releases party slots of players who never came back. */
  tick(): void {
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
  private allowChatAction(client: ConnectedPlayer): boolean {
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
      this.send(client, { t: 'chat', ch: 'sys', msg: CHAT_FLOOD_MESSAGE });
    }
    return false;
  }

  private rejectIfMuted(client: ConnectedPlayer): boolean {
    const mute = this.authority.activeMute(client.user);
    if (!mute) return false;
    this.send(client, { t: 'chat', ch: 'sys', msg: `Você está silenciado ${describeSanctionEnd(mute)}. Motivo: ${mute.reason}` });
    return true;
  }

  private commandHostFor(client: ConnectedPlayer): CommandHost {
    return {
      authority: this.authority,
      now: this.now,
      accountExists: (username) => this.store.getUser(username) !== null,
      reply: (text) => this.send(client, { t: 'chat', ch: 'sys', msg: text }),
      kick: (username, reason) => this.kick(username, reason),
      announce: (text) => this.broadcastSystemMessage(text),
      sendDebugAction: (action: AdminDebugAction) => this.send(client, { t: 'admin', ...action }),
    };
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

  receive(client: ConnectedPlayer, msg: ClientWsMessage): void {
    if (!msg || typeof msg !== 'object') return;

    switch (msg.t) {
      case 'pos': {
        if (typeof msg.x === 'number' && Number.isFinite(msg.x)) client.x = msg.x;
        if (typeof msg.y === 'number' && Number.isFinite(msg.y)) client.y = msg.y;
        if (typeof msg.dir === 'number' && Number.isFinite(msg.dir)) client.dir = msg.dir | 0;
        if (typeof msg.cls === 'string') client.cls = cleanPlayerText(msg.cls, 24);
        if (typeof msg.name === 'string') client.name = cleanPlayerText(msg.name, 24) || client.user;
        if (typeof msg.lv === 'number' && Number.isFinite(msg.lv)) client.lv = msg.lv | 0;
        if (typeof msg.where === 'string') client.where = msg.where.slice(0, 24);
        if (msg.mv !== undefined) client.mv = Boolean(msg.mv);
        if (typeof msg.w === 'number' && Number.isFinite(msg.w)) client.w = msg.w | 0;
        if (msg.fem !== undefined) client.fem = Boolean(msg.fem);
        client.last = this.now();
        return;
      }

      case 'chat': {
        const text = cleanPlayerText(msg.msg, 160);
        if (!text) return;
        if (!this.allowChatAction(client)) return;
        if (isChatCommand(text)) {
          runChatCommand(text, client.user, this.commandHostFor(client));
          return;
        }
        if (this.rejectIfMuted(client)) return;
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

      case 'whisper': {
        if (typeof msg.to !== 'string') return;
        const targetName = cleanPlayerText(msg.to, 24);
        const text = cleanPlayerText(msg.msg, 160);
        if (!targetName || !text) return;
        if (!this.allowChatAction(client)) return;
        if (this.rejectIfMuted(client)) return;
        const target =
          this.findByUsername(targetName) ||
          [...this.clients].find((c) => c.user.toLowerCase() === targetName.toLowerCase());
        if (!target) {
          this.send(client, { t: 'chat', ch: 'sys', msg: `${targetName} não está online.` });
          return;
        }
        if (target === client) {
          this.send(client, { t: 'chat', ch: 'sys', msg: 'Você não pode sussurrar pra si mesmo.' });
          return;
        }
        const out: ServerWsMessage = {
          t: 'chat',
          ch: 'whisper',
          from: client.name || client.user,
          user: client.user,
          to: target.user,
          toName: target.name || target.user,
          msg: text,
          ts: Date.now(),
        };
        this.send(client, out);
        this.send(target, out);
        return;
      }

      case 'pinv': {
        if (typeof msg.to !== 'string') return;
        const target = this.findByUsername(msg.to);
        if (!target || target === client) return;
        if (!this.allowChatAction(client)) return;
        this.pendingInvites.set(inviteKey(target.user, client.user), this.now() + this.inviteTtlMs);
        this.send(target, { t: 'pinv', from: client.user, name: client.name || client.user });
        this.send(client, { t: 'chat', ch: 'sys', msg: `Convite enviado pra ${msg.to}.` });
        return;
      }

      case 'pacc': {
        if (typeof msg.from !== 'string') return;
        const key = inviteKey(client.user, msg.from);
        const expiresAt = this.pendingInvites.get(key);
        this.pendingInvites.delete(key);
        const host = this.findByUsername(msg.from);
        if (expiresAt === undefined || expiresAt <= this.now() || !host) {
          this.send(client, { t: 'chat', ch: 'sys', msg: EXPIRED_INVITE_MESSAGE });
          return;
        }
        this.leaveParty(client.user);
        let partyId = this.partyOf(host.user);
        if (!partyId) {
          partyId = 'p' + ++this.partySeq;
          this.parties[partyId] = [host.user];
        }
        if (this.parties[partyId].length >= MAX_PARTY_SIZE) {
          this.send(client, { t: 'chat', ch: 'sys', msg: `Grupo cheio (${MAX_PARTY_SIZE}).` });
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
          this.receive(client, JSON.parse(payload.toString('utf8')) as ClientWsMessage);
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
