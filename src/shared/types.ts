/**
 * Core domain types shared between client and server.
 * Keep this module framework-free so both browser and Node.js can import it.
 */

export type HeroClassId =
  | 'mago'
  | 'guerreiro'
  | 'assassino'
  | 'arqueiro'
  | 'curandeiro'
  | 'necromante';

export type EquipSlot = 'arma' | 'armadura' | 'amuleto';

export type Direction = 0 | 1 | 2 | 3; // 0=up, 1=left, 2=down, 3=right

export type PlayerLocation = 'town' | 'open' | 'dungeon' | 'explore' | 'menu' | string;

export interface Vec2 {
  x: number;
  y: number;
}

export interface CircleBody {
  x: number;
  y: number;
  r: number;
}

export interface RectCollider {
  kind: 'aabb';
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CircleCollider {
  kind: 'circle';
  x: number;
  y: number;
  r: number;
}

export type MapCollider = RectCollider | CircleCollider;

export interface ClanRecord {
  name: string;
  tag: string;
  owner: string;
  members: string[];
  created: number;
}

export interface ClanSummary {
  name: string;
  tag: string;
  owner: string;
  n: number;
}

export interface OnlinePlayerSnapshot {
  u: string;
  n: string;
  x: number;
  y: number;
  d: number;
  m: 0 | 1;
  c?: string;
  l: number;
  wh: PlayerLocation;
  w: number;
  f: 0 | 1;
  tag: string;
  pt: string;
}

export type ChatChannel = 'all' | 'clan' | 'party' | 'whisper' | 'sys';

/** Account roles, lowest to highest. The server is the only authority on them. */
export const ACCOUNT_ROLES = ['player', 'mod', 'admin'] as const;
export type AccountRole = (typeof ACCOUNT_ROLES)[number];

/** Debug actions an admin's own client applies to their local game state. */
export type AdminDebugAction =
  | { action: 'god' }
  | { action: 'tp'; x: number; y: number }
  | { action: 'give'; kind: 'coins' | 'xp' | 'item'; amount: number }
  | { action: 'limbo' };

export const HERO_CLASS_NAMES: Record<HeroClassId, string> = {
  mago: 'Mago',
  guerreiro: 'Guerreiro',
  assassino: 'Assassino',
  arqueiro: 'Arqueiro',
  curandeiro: 'Curandeiro',
  necromante: 'Necromante',
};
