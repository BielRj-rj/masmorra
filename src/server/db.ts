import fs from 'node:fs';
import path from 'node:path';
import type { AccountRole, ClanRecord } from '@shared/types';
import { digestToken, generateOpaqueToken, timingSafeHexEqual } from './crypto';

/** A ban or mute. `until: null` means permanent. */
export interface AccountSanction {
  until: number | null;
  reason: string;
  by: string;
  at: number;
}

/** One moderation or admin action, kept so both partners can review what staff did. */
export interface AuditEntry {
  at: number;
  actor: string;
  action: string;
  target?: string;
  detail?: string;
}

export interface UserRecord {
  name: string;
  /** Missing on accounts created before roles existed; read as `player`. */
  role?: AccountRole;
  ban?: AccountSanction;
  mute?: AccountSanction;
  salt: string;
  hash: string;
  created: number;
  saved?: number;
  save: Record<string, unknown> | null;
  /**
   * Stores SHA-256 digests (`sha256:<hex>`). Legacy plaintext tokens loaded
   * from older banco.json files are migrated in-place to digests on load.
   */
  tokens: string[];
}

export interface DatabaseSchema {
  users: Record<string, UserRecord>;
  clans: Record<string, ClanRecord>;
  audit?: AuditEntry[];
}

export interface GameStore {
  getUser(username: string): UserRecord | null;
  createUser(user: UserRecord): void;
  issueSessionToken(user: UserRecord): string;
  findUserByToken(rawToken: string): UserRecord | null;
  revokeToken(user: UserRecord, rawToken: string): void;
  saveProgress(user: UserRecord, save: Record<string, unknown>): void;
  listClans(): ClanRecord[];
  getClanByKey(lowerName: string): ClanRecord | null;
  findClanOfUser(username: string): ClanRecord | null;
  putClan(clan: ClanRecord): void;
  deleteClan(lowerName: string): void;
  appendAudit(entry: AuditEntry): void;
  /** Most recent entries, oldest first. */
  listAudit(limit: number): AuditEntry[];
  markDirty(): void;
  flush(): void;
  dispose(): void;
}

const MAX_ACTIVE_TOKENS_PER_USER = 5;
const MAX_AUDIT_ENTRIES = 2_000;

function migratePlaintextTokens(db: DatabaseSchema): boolean {
  let migrated = false;
  for (const user of Object.values(db.users)) {
    if (!Array.isArray(user.tokens)) {
      user.tokens = [];
      continue;
    }
    user.tokens = user.tokens.map((tok) => {
      if (tok.startsWith('sha256:')) return tok;
      migrated = true;
      return digestToken(tok);
    });
  }
  return migrated;
}

export class InMemoryGameStore implements GameStore {
  protected readonly db: DatabaseSchema;
  protected dirty = false;

  constructor(initial?: Partial<DatabaseSchema>) {
    this.db = {
      users: initial?.users ?? {},
      clans: initial?.clans ?? {},
      audit: initial?.audit ?? [],
    };
    if (migratePlaintextTokens(this.db)) {
      this.dirty = true;
    }
  }

  getUser(username: string): UserRecord | null {
    return this.db.users[username] ?? null;
  }

  createUser(user: UserRecord): void {
    this.db.users[user.name] = user;
    this.markDirty();
  }

  issueSessionToken(user: UserRecord): string {
    const raw = generateOpaqueToken();
    const hashed = digestToken(raw);
    user.tokens = (user.tokens ?? []).slice(-(MAX_ACTIVE_TOKENS_PER_USER - 1));
    user.tokens.push(hashed);
    this.markDirty();
    return raw;
  }

  findUserByToken(rawToken: string): UserRecord | null {
    if (!rawToken) return null;
    const expectedHex = digestToken(rawToken).slice('sha256:'.length);
    for (const user of Object.values(this.db.users)) {
      for (const stored of user.tokens ?? []) {
        if (!stored.startsWith('sha256:')) continue;
        if (timingSafeHexEqual(stored.slice('sha256:'.length), expectedHex)) {
          return user;
        }
      }
    }
    return null;
  }

  revokeToken(user: UserRecord, rawToken: string): void {
    const expectedHex = digestToken(rawToken).slice('sha256:'.length);
    user.tokens = (user.tokens ?? []).filter((stored) => {
      if (!stored.startsWith('sha256:')) return true;
      return !timingSafeHexEqual(stored.slice('sha256:'.length), expectedHex);
    });
    this.markDirty();
  }

  saveProgress(user: UserRecord, save: Record<string, unknown>): void {
    user.save = save;
    user.saved = Date.now();
    this.markDirty();
  }

  listClans(): ClanRecord[] {
    return Object.values(this.db.clans);
  }

  getClanByKey(lowerName: string): ClanRecord | null {
    return this.db.clans[lowerName] ?? null;
  }

  findClanOfUser(username: string): ClanRecord | null {
    for (const clan of Object.values(this.db.clans)) {
      if (clan.members.includes(username)) return clan;
    }
    return null;
  }

  putClan(clan: ClanRecord): void {
    this.db.clans[clan.name.toLowerCase()] = clan;
    this.markDirty();
  }

  deleteClan(lowerName: string): void {
    delete this.db.clans[lowerName];
    this.markDirty();
  }

  appendAudit(entry: AuditEntry): void {
    const audit = (this.db.audit ??= []);
    audit.push(entry);
    if (audit.length > MAX_AUDIT_ENTRIES) audit.splice(0, audit.length - MAX_AUDIT_ENTRIES);
    this.markDirty();
  }

  listAudit(limit: number): AuditEntry[] {
    return limit > 0 ? (this.db.audit ?? []).slice(-limit) : [];
  }

  markDirty(): void {
    this.dirty = true;
  }

  flush(): void {
    this.dirty = false;
  }

  dispose(): void {
    this.flush();
  }
}

/**
 * Atomic JSON file persistence with `.bak` safety backup, preserving
 * full backward compatibility with existing `dados/banco.json` files.
 */
export class FileGameStore extends InMemoryGameStore {
  private readonly timer: NodeJS.Timeout;

  constructor(private readonly filePath: string, flushIntervalMs: number = 1500) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    let loaded: Partial<DatabaseSchema> = {};
    try {
      loaded = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Partial<DatabaseSchema>;
    } catch {
      // Fresh install or missing file — start with empty database.
    }
    super(loaded);

    this.timer = setInterval(() => this.flush(), flushIntervalMs);
    this.timer.unref?.();
  }

  override flush(): void {
    if (!this.dirty) return;
    this.dirty = false;
    const tmp = this.filePath + '.tmp';
    try {
      fs.writeFileSync(tmp, JSON.stringify(this.db));
      try {
        fs.copyFileSync(this.filePath, this.filePath + '.bak');
      } catch {
        // First write has no previous file to back up yet.
      }
      fs.renameSync(tmp, this.filePath);
    } catch (err) {
      console.error('Erro ao salvar o banco:', (err as Error).message);
      this.dirty = true;
    }
  }

  override dispose(): void {
    clearInterval(this.timer);
    this.flush();
  }
}
