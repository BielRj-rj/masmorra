/** Swapping equipment in the middle of a run: the run hero's stats follow the new gear (Mochila in the pause menu). */

import type { ItemRecord } from '../data/items';
import type { EquipSlot } from '@shared/types';
import { getClassSave } from './character-save';
import { currentRun } from './current-run';
import { createRunHero } from './run-hero-factory';
import { session } from './session';

/**
 * Equips `uid` (or empties the slot when null) and rescales the live run hero by the ratio between the
 * hero built with the new gear and with the old one, so card bonuses earned during the run are kept.
 */
export function equipDuringRun(slot: EquipSlot, uid: string | null): void {
  const o = getClassSave();
  const c = session.heroClass;
  const before = createRunHero(c);
  o.eq[slot] = uid;
  const after = createRunHero(c);
  const p = currentRun.player;
  if (!p) return;
  const ratio = (a: number, b: number) => (b > 0 ? a / b : 1);
  const hpFrac = p.maxHp > 0 ? p.hp / p.maxHp : 1;
  p.dmg *= ratio(after.dmg, before.dmg);
  p.maxHp *= ratio(after.maxHp, before.maxHp);
  p.spd *= ratio(after.spd, before.spd);
  p.cd *= ratio(after.cd, before.cd);
  p.area *= ratio(after.area, before.area);
  p.crit += after.crit - before.crit;
  p.hp = Math.min(p.maxHp, Math.max(1, p.maxHp * hpFrac));
}

/** Items of this hero for one slot, best first. */
export function itemsForSlot(slot: EquipSlot): ItemRecord[] {
  return getClassSave().inv.filter((i) => i.s === slot).sort((a, b) => b.c - a.c || b.p - a.p);
}
