/** Enemy stats, names, ranged behaviour, spawn tables per phase and accent colours. */

export interface EnemyBaseStats {
  r: number;
  hp: number;
  spd: number;
  dmg: number;
  xp: number;
}

export const ENEMY_STATS: Record<string, EnemyBaseStats> = {
  esq: { r: 12, hp: 12, spd: 78, dmg: 8, xp: 1 },
  bat: { r: 9, hp: 8, spd: 105, dmg: 3, xp: 1 },
  ogro: { r: 20, hp: 75, spd: 50, dmg: 15, xp: 4 },
  arq: { r: 12, hp: 16, spd: 68, dmg: 6, xp: 2 },
  slime: { r: 11, hp: 16, spd: 55, dmg: 6, xp: 2 },
  snake: { r: 9, hp: 10, spd: 118, dmg: 4, xp: 1 },
  garq: { r: 12, hp: 18, spd: 66, dmg: 6, xp: 2 },
  eye: { r: 11, hp: 22, spd: 50, dmg: 8, xp: 3 },
  bee: { r: 8, hp: 7, spd: 138, dmg: 3, xp: 1 },
  ghost: { r: 12, hp: 30, spd: 85, dmg: 9, xp: 3 },
  skmago: { r: 12, hp: 30, spd: 55, dmg: 9, xp: 4 },
  flor: { r: 16, hp: 60, spd: 0, dmg: 10, xp: 5 },
  golem: { r: 40, hp: 2500, spd: 62, dmg: 20, xp: 60 },
  lich: { r: 38, hp: 7000, spd: 52, dmg: 22, xp: 150 },
};

export const ENEMY_NAMES: Record<string, string> = {
  esq: 'Esqueleto',
  bat: 'Morcego',
  ogro: 'Ogro',
  arq: 'Esqueleto Arqueiro',
  slime: 'Gosma',
  snake: 'Serpente',
  garq: 'Goblin',
  eye: 'Olho Maldito',
  bee: 'Vespa',
  ghost: 'Fantasma',
  skmago: 'Esqueleto Mago',
  flor: 'Planta Carnívora',
  golem: 'Golem',
  lich: 'Rei Lich',
};

/** How a ranged enemy shoots: keeps between `near` and `far`, fires `n` projectiles of kind `k` every `cd` s. */
export interface RangedEnemyAttack {
  near?: number;
  far: number;
  cd: number;
  k: string;
  sp: number;
  n?: number;
  /** Never moves. */
  turret?: number;
}

export const RANGED_ENEMY_ATTACKS: Record<string, RangedEnemyAttack> = {
  arq: { near: 200, far: 270, cd: 2.4, k: 'arrow', sp: 230 },
  garq: { near: 170, far: 250, cd: 2.2, k: 'arrow', sp: 220 },
  eye: { near: 220, far: 300, cd: 2.6, k: 'orb', sp: 180 },
  skmago: { near: 230, far: 320, cd: 3.2, k: 'fire', sp: 165, n: 3 },
  flor: { cd: 3, k: 'seed', sp: 150, n: 5, turret: 1, far: 330 },
};

/** Weighted enemy picks per difficulty tier (1-10): [enemy type, weight]. */
export const PHASE_SPAWN_TABLES: Record<number, readonly (readonly [type: string, weight: number])[]> = {
  1: [
    ['esq', 5],
    ['slime', 4],
    ['bat', 2],
  ],
  2: [
    ['slime', 3],
    ['bat', 3],
    ['snake', 3],
    ['esq', 2],
  ],
  3: [
    ['snake', 3],
    ['garq', 3],
    ['eye', 2],
    ['esq', 2],
  ],
  4: [
    ['garq', 3],
    ['ogro', 2],
    ['arq', 3],
    ['eye', 2],
  ],
  5: [
    ['esq', 3],
    ['garq', 3],
    ['ogro', 2],
  ],
  6: [
    ['ghost', 3],
    ['skmago', 2],
    ['bee', 3],
    ['arq', 2],
  ],
  7: [
    ['bee', 3],
    ['flor', 1],
    ['ghost', 3],
    ['ogro', 2],
    ['garq', 2],
  ],
  8: [
    ['skmago', 3],
    ['eye', 3],
    ['flor', 2],
    ['ghost', 2],
    ['arq', 2],
  ],
  9: [
    ['ogro', 3],
    ['skmago', 3],
    ['arq', 2],
    ['flor', 2],
    ['bee', 2],
    ['ghost', 2],
  ],
  10: [
    ['esq', 2],
    ['skmago', 3],
    ['ghost', 3],
  ],
};

export const ENEMY_PARTICLE_COLORS: Record<string, string> = {
  slime: '#5fbf6a',
  snake: '#7fb04a',
  garq: '#7fa34a',
  eye: '#f0d0c0',
  bee: '#ffd23f',
  ghost: '#e8f5c8',
  skmago: '#e9e3cf',
  flor: '#c84a6a',
  esq: '#e9e3cf',
  bat: '#7a5aa8',
  ogro: '#7fa34a',
  arq: '#c2364a',
  golem: '#ff8a2a',
  lich: '#7dff6a',
};
