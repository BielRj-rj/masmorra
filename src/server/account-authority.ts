/**
 * The one place the game server asks who an account is allowed to be: its role,
 * permissions, bans and mutes. Today it reads `dados/banco.json` through the
 * GameStore; in Phase 5 another implementation reads the claims of the token
 * issued by `gvi_auth`, and nothing that calls this port has to change.
 */

import type { AccountRole } from '@shared/types';
import type { AccountSanction, AuditEntry, GameStore, UserRecord } from './db';
import { roleHasPermission, type Permission } from './permissions';

export interface AccountAuthority {
  roleOf(username: string): AccountRole;
  can(username: string, permission: Permission): boolean;
  setRole(username: string, role: AccountRole): void;
  /** The ban in force right now, or null (expired bans count as none). */
  activeBan(username: string): AccountSanction | null;
  activeMute(username: string): AccountSanction | null;
  ban(username: string, sanction: AccountSanction): void;
  unban(username: string): void;
  mute(username: string, sanction: AccountSanction): void;
  unmute(username: string): void;
  record(entry: Omit<AuditEntry, 'at'>): void;
  recentAudit(limit: number): AuditEntry[];
}

export class StoreAccountAuthority implements AccountAuthority {
  constructor(
    private readonly store: GameStore,
    private readonly now: () => number = Date.now,
  ) {}

  roleOf(username: string): AccountRole {
    return this.store.getUser(username)?.role ?? 'player';
  }

  can(username: string, permission: Permission): boolean {
    return roleHasPermission(this.roleOf(username), permission);
  }

  setRole(username: string, role: AccountRole): void {
    this.update(username, (user) => {
      user.role = role;
    });
  }

  activeBan(username: string): AccountSanction | null {
    return this.activeSanction(this.store.getUser(username)?.ban);
  }

  activeMute(username: string): AccountSanction | null {
    return this.activeSanction(this.store.getUser(username)?.mute);
  }

  ban(username: string, sanction: AccountSanction): void {
    this.update(username, (user) => {
      user.ban = sanction;
      // Existing sessions must not outlive the ban.
      user.tokens = [];
    });
  }

  unban(username: string): void {
    this.update(username, (user) => {
      delete user.ban;
    });
  }

  mute(username: string, sanction: AccountSanction): void {
    this.update(username, (user) => {
      user.mute = sanction;
    });
  }

  unmute(username: string): void {
    this.update(username, (user) => {
      delete user.mute;
    });
  }

  record(entry: Omit<AuditEntry, 'at'>): void {
    this.store.appendAudit({ at: this.now(), ...entry });
  }

  recentAudit(limit: number): AuditEntry[] {
    return this.store.listAudit(limit);
  }

  private activeSanction(sanction: AccountSanction | undefined): AccountSanction | null {
    if (!sanction) return null;
    if (sanction.until !== null && sanction.until <= this.now()) return null;
    return sanction;
  }

  private update(username: string, change: (user: UserRecord) => void): void {
    const user = this.store.getUser(username);
    if (!user) return;
    change(user);
    this.store.markDirty();
  }
}

/** Player-facing text for a sanction's end, in Brasília time. */
export function describeSanctionEnd(sanction: AccountSanction): string {
  if (sanction.until === null) return 'permanentemente';
  const when = new Date(sanction.until).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  return `até ${when}`;
}

export function describeBan(ban: AccountSanction): string {
  return `Conta banida ${describeSanctionEnd(ban)}. Motivo: ${ban.reason}`;
}
