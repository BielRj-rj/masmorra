import { HERO_CLASS_NAMES, type HeroClassId } from '@shared/types';

export type AttributeKey = 'dan' | 'vid' | 'def' | 'cri' | 'crd' | 'vat' | 'vmo' | 'reg';

export type AttributeDef = readonly [
  key: AttributeKey,
  label: string,
  icon: string,
  formatBonus: (effective: number) => string,
];

export interface AttributeEffects {
  dmg: number;
  hp: number;
  arm: number;
  crit: number;
  crm: number;
  as: number;
  ms: number;
  reg: number;
}

export const CLASS_NAMES: Record<HeroClassId, string> = HERO_CLASS_NAMES;

export const XP_MULTIPLIER = 1;

export const ATTRIBUTE_DEFS: readonly AttributeDef[] = [
  ['dan', 'Dano', '⚔', (e) => `+${e.toFixed(1)}% de dano`],
  ['vid', 'Vida', '❤', (e) => `+${(e * 1.2).toFixed(1)}% de vida`],
  ['def', 'Defesa', '🛡', (e) => `-${(e * 0.25).toFixed(1)}% de dano recebido`],
  ['cri', 'Chance de crítico', '🎯', (e) => `+${(e * 0.25).toFixed(1)}% de chance`],
  ['crd', 'Dano crítico', '💥', (e) => `+${(e * 1.5).toFixed(0)}% no crítico`],
  ['vat', 'Vel. de ataque', '⚡', (e) => `+${(e * 0.6).toFixed(1)}% mais rápido`],
  ['vmo', 'Vel. de movimento', '👟', (e) => `+${(e * 0.4).toFixed(1)}% mais rápido`],
  ['reg', 'Regeneração', '✚', (e) => `+${(e * 0.05).toFixed(2)} de vida/s`],
];

export const ATTRIBUTE_TOOLTIPS: Record<AttributeKey, string> = {
  dan: '+1% de dano',
  vid: '+1,2% de vida',
  def: '-0,25% de dano recebido',
  cri: '+0,25% de chance',
  crd: '+1,5% no crítico',
  vat: '+0,6% mais rápido',
  vmo: '+0,4% mais rápido',
  reg: '+0,05 de vida/s',
};

/** Hyperbolic diminishing returns curve: 100 points -> 50 effective. */
export function effectiveAttributePoints(points: number): number {
  return (points * 100) / (points + 100);
}

export function computeAttributeEffects(attrs: Partial<Record<AttributeKey, number>>): AttributeEffects {
  const e = (k: AttributeKey) => effectiveAttributePoints(attrs[k] || 0);
  return {
    dmg: e('dan') * 0.01,
    hp: e('vid') * 0.012,
    arm: e('def') * 0.0025,
    crit: e('cri') * 0.0025,
    crm: e('crd') * 0.015,
    as: e('vat') * 0.006,
    ms: e('vmo') * 0.004,
    reg: e('reg') * 0.05,
  };
}

export function xpRequiredForLevel(level: number): number {
  return Math.round(40 * Math.pow(Math.max(0, level - 1), 2.3));
}

export function abilityLevelFromHeroLevel(level: number): number {
  return Math.min(5, 1 + Math.floor((level - 1) / 4));
}
