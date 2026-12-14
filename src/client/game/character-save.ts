/** Per-class save data: inventory, level, chest keys and crafting materials. */

import type { EquipSlot } from '@shared/types';
import type { SkillLoadout } from '../combat/active-skills';
import type { ItemRecord } from '../data/items';
import type { SubclassProgress } from './subclasses';

import { xpFor } from '../data/classes';
import { persistSave } from './save-storage';
import { session } from './session';

/** Permanent upgrades bought with coins: levels of HP, damage, speed and magnet. */
export interface PermanentUpgrades {
  vida: number;
  dano: number;
  vel: number;
  ima: number;
}

/** Per-class progress inside the save. */
export interface ClassSave {
  coins: number;
  up: PermanentUpgrades;
  inv: ItemRecord[];
  /** Equipped item id (`ItemRecord.u`) per slot. */
  eq: Record<EquipSlot, string | null>;
  xp: number;
  /** Attribute points spent, by attribute id. */
  at2?: Record<string, number>;
  /** Talent ranks, by talent id. */
  tal?: Record<string, number>;
  /** Bonus talent points from quests. */
  btal?: number;
  sk?: SkillLoadout;
  sub?: SubclassProgress;
  [otherField: string]: unknown;
}

/** Crafting materials mined in the open world. */
export interface CraftingMaterials {
  ore: number;
  gem: number;
}

export function getClassSave(c?: string): ClassSave{c=c||session.heroClass;if(!session.save.cl[c])session.save.cl[c]={coins:0,up:{vida:0,dano:0,vel:0,ima:0}};const o=session.save.cl[c];o.inv=o.inv||[];o.eq=o.eq||{arma:null,armadura:null,amuleto:null};o.xp=o.xp||0;return o}

export const getCharacterLevel=(c?: string): number=>{const x=getClassSave(c).xp||0;let L=1;while(L<99&&xpFor(L+1)<=x)L++;return L};

export function addToInventory(it: ItemRecord, c?: string): boolean{const o=getClassSave(c);if(o.inv.length>=60){o.coins+=10*(it.c+1);return false}o.inv.push(it);return true}

export function getCraftingMaterials(): CraftingMaterials{return session.save.mat||(session.save.mat={ore:0,gem:0})}

export function getChestKeys(): number[]{if(!session.save.ck)session.save.ck=[3,1,0];return session.save.ck}

export function addChestKeys(t: number, n: number){getChestKeys();session.save.ck[t]=Math.min(99,session.save.ck[t]+n);persistSave()}
