import crypto from 'node:crypto';

const DUMMY_SALT = '00000000000000000000000000000000';
const DUMMY_HASH = hashPassword('__masmorra_dummy_password__', DUMMY_SALT);

export function normalizeUsername(value: unknown): string {
  return String(value ?? '').trim().toLowerCase();
}

export function isValidUsername(username: string): boolean {
  return /^[a-z0-9_.-]{3,16}$/.test(username);
}

export function generateSalt(): string {
  return crypto.randomBytes(16).toString('hex');
}

export function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(String(password), salt, 32).toString('hex');
}

/**
 * Constant-time password verification. When the user does not exist, runs a
 * dummy scrypt comparison so response timing does not leak account existence
 * (invariant ported from gvi_auth).
 */
export function verifyPassword(password: string, salt: string | null, expectedHex: string | null): boolean {
  if (!salt || !expectedHex) {
    const dummyActual = hashPassword(password, DUMMY_SALT);
    timingSafeHexEqual(dummyActual, DUMMY_HASH);
    return false;
  }
  const actual = hashPassword(password, salt);
  return timingSafeHexEqual(actual, expectedHex);
}

export function timingSafeHexEqual(aHex: string, bHex: string): boolean {
  try {
    const a = Buffer.from(aHex, 'hex');
    const b = Buffer.from(bHex, 'hex');
    if (a.length !== b.length || a.length === 0) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function generateOpaqueToken(): string {
  return crypto.randomBytes(24).toString('hex');
}

/**
 * Only the SHA-256 digest of a session token is stored in the database
 * (invariant ported from gvi_auth).
 */
export function digestToken(rawToken: string): string {
  return 'sha256:' + crypto.createHash('sha256').update(rawToken).digest('hex');
}

export interface WsTicket {
  user: string;
  expiresAt: number;
}

/**
 * Single-use, short-lived WebSocket handshake ticket so long-lived bearer
 * tokens do not need to appear in WebSocket query strings / proxy logs.
 */
export class WsTicketStore {
  private readonly tickets = new Map<string, WsTicket>();

  constructor(
    private readonly ttlMs: number = 30_000,
    private readonly now: () => number = () => Date.now(),
  ) {}

  issue(user: string): { ticket: string; expiresInMs: number } {
    this.prune();
    const ticket = crypto.randomBytes(20).toString('hex');
    this.tickets.set(ticket, { user, expiresAt: this.now() + this.ttlMs });
    return { ticket, expiresInMs: this.ttlMs };
  }

  consume(ticket: string): string | null {
    const entry = this.tickets.get(ticket);
    if (!entry) return null;
    this.tickets.delete(ticket);
    if (entry.expiresAt < this.now()) return null;
    return entry.user;
  }

  private prune(): void {
    const t = this.now();
    for (const [key, entry] of this.tickets) {
      if (entry.expiresAt < t) this.tickets.delete(key);
    }
  }
}
