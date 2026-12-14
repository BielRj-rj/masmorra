/** Per-class save data: inventory, level, chest keys and crafting materials. */

import type { ClassSave, Item } from './legacy-types';

/** Crafting materials mined in the open world. */
export interface CraftingMaterials {
  ore: number;
  gem: number;
}

import { xpFor } from '../data/classes';
import { persistSave } from './save-storage';
import { session } from './session';

export function getClassSave(c?: string): ClassSave{c=c||session.heroClass;if(!session.save.cl[c])session.save.cl[c]={coins:0,up:{vida:0,dano:0,vel:0,ima:0}};const o=session.save.cl[c];o.inv=o.inv||[];o.eq=o.eq||{arma:null,armadura:null,amuleto:null};o.xp=o.xp||0;return o}

export const getCharacterLevel=(c?: string): number=>{const x=getClassSave(c).xp||0;let L=1;while(L<99&&xpFor(L+1)<=x)L++;return L};

export function addToInventory(it: Item, c?: string): boolean{const o=getClassSave(c);if(o.inv.length>=60){o.coins+=10*(it.c+1);return false}o.inv.push(it);return true}

export function getCraftingMaterials(): CraftingMaterials{return session.save.mat||(session.save.mat={ore:0,gem:0})}

export function getChestKeys(): number[]{if(!session.save.ck)session.save.ck=[3,1,0];return session.save.ck}

export function addChestKeys(t: number, n: number){getChestKeys();session.save.ck[t]=Math.min(99,session.save.ck[t]+n);persistSave()}
