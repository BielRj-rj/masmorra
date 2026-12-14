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
  [otherStat: string]: unknown;
}

export type StatModifier = (stats: HeroCombatStats) => void;
