/** Creates loot: random items and their rarity rolls. */

import type { EquipSlot, HeroClassId } from '@shared/types';
import type { ItemRecord } from '../data/items';

import { ITEM_STAT_DEFS, SLOT_PRIMARY_STAT } from '../data/items';
import { getCharacterLevel } from './character-save';
import { currentRun } from './current-run';
import { randomUnit } from './random';
import { session } from './session';

export function createItem(slot: EquipSlot, col: number, set?: boolean): ItemRecord{const st: Record<string, number>={[SLOT_PRIMARY_STAT[slot]]:1.5},sec=Object.keys(ITEM_STAT_DEFS).filter(k=>k!==SLOT_PRIMARY_STAT[slot]),n=1+(randomUnit()<.4?1:0);for(let i=0;i<n;i++){const k=sec[randomUnit()*sec.length|0];st[k]=(st[k]||0)+.5+randomUnit()*.7}return{lv:currentRun.dropLevel||1,u:(Date.now()%1e8).toString(36)+randomUnit().toString(36).slice(2,7),s:slot,c:col,p:0,st,set:set!=null?set:randomUnit()<.25,cl:typeof session.heroClass!=='undefined'?session.heroClass as HeroClassId:undefined}}

export function rollItemRarity(b?: number, c?: string): number{b=(b||1)*(1+.12*(currentRun.dropLevel-1)/3);const r=randomUnit()*(1-Math.min(.3,.01*getCharacterLevel(c||session.heroClass)));return r<.002+.005*b?4:r<.03*b?3:r<.1*b?2:r<.35?1:0}
