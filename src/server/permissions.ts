/**
 * Role → permission map. Code asks "can this account do X?" and never compares
 * roles directly, so the map can later mirror the `gvi_auth` RBAC without
 * touching the commands that use it.
 */

import { ACCOUNT_ROLES, type AccountRole } from '@shared/types';

export type Permission =
  | 'chat.mute'
  | 'player.kick'
  | 'account.ban'
  | 'account.role.set'
  | 'server.announce'
  | 'audit.read'
  | 'debug.tools';

const MODERATOR_PERMISSIONS: readonly Permission[] = ['chat.mute', 'player.kick', 'account.ban'];

const ROLE_PERMISSIONS: Record<AccountRole, ReadonlySet<Permission>> = {
  player: new Set(),
  mod: new Set(MODERATOR_PERMISSIONS),
  admin: new Set([
    ...MODERATOR_PERMISSIONS,
    'account.role.set',
    'server.announce',
    'audit.read',
    'debug.tools',
  ]),
};

export function roleHasPermission(role: AccountRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].has(permission);
}

export function isAccountRole(value: unknown): value is AccountRole {
  return typeof value === 'string' && (ACCOUNT_ROLES as readonly string[]).includes(value);
}

/** Moderators may only act on accounts strictly below them. */
export function outranks(actor: AccountRole, target: AccountRole): boolean {
  return ACCOUNT_ROLES.indexOf(actor) > ACCOUNT_ROLES.indexOf(target);
}
