/**
 * Contract between progression tables and the run builder: cards, talents and
 * subclasses receive the hero's mutable combat stats and adjust them in place.
 */
export interface HeroCombatStats {
  dmg: number;
  crit: number;
  cd: number;
  area: number;
  maxHp: number;
  armor: number;
  regen: number;
  revive: number;
  spd: number;
  xpMul: number;
  coinMul?: number;
  hp: number;
  critMul: number;
  dashMul: number;
  magnet: number;
  /** Life steal: fraction of damage dealt healed back. */
  ls: number;
  /** Extra projectiles per cast. */
  proj: number;
  /** Extra enemies a projectile passes through. */
  pierce: number;
  /** Card stacks, absent until the first pick. */
  burn?: number;
  chill?: number;
  exe?: number;
  giant?: number;
  combo?: number;
  echo?: number;
  minExtra?: number;
  minDur?: number;
  minMul?: number;
  [otherStat: string]: unknown;
}

export type StatModifier = (stats: HeroCombatStats) => void;
