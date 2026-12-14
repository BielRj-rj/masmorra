/** Equipped items: display names, tiers, forge merges and sell prices. */

import type { EquipSlot, HeroClassId } from '@shared/types';
import type { ItemRecord } from '../data/items';

import { CLASS_SLOT_NAMES, CLASS_ITEM_NAMES, CLASS_SET_NAMES } from '../data/items';
import { getClassSave } from './character-save';
import { createItem } from './item-factory';
import { incrementQuestCounter } from './quest-counters';
import { reputationHearts } from './reputation';
import { session } from './session';

export function equippedRarityTiers(c: string): [armor: number, weapon: number, amulet: number]{try{const o=getClassSave(c),t=(sl: EquipSlot)=>{const it=o.inv.find(i=>i.u===o.eq[sl]);return it?it.c:0};return[t('armadura'),t('arma'),t('amuleto')]}catch(e){return[0,0,0]}}

export const itemDisplayName=(it: ItemRecord,c?: string): string=>{const cls=(c||session.heroClass) as HeroClassId;const T=(CLASS_ITEM_NAMES[cls]||CLASS_ITEM_NAMES.mago)[it.s]||[],base=T[Math.min(4,it.c|0)]||CLASS_SLOT_NAMES[cls][it.s];return base+(it.set&&!base.endsWith(CLASS_SET_NAMES[cls].replace(/^d[aoe]s? /,''))?' '+CLASS_SET_NAMES[cls]:'')+(it.p?' +'+it.p:'')};

export function forgeItems(k: string): ItemRecord | null{const o=getClassSave();const[sl,cc]=k.split('|') as [EquipSlot, string];const cands=o.inv.filter(i=>i.s===sl&&i.c===+cc).sort((x,y)=>Number(o.eq[sl]===x.u)-Number(o.eq[sl]===y.u)||x.p-y.p).slice(0,3);if(cands.length!==3)return null;incrementQuestCounter('forge');const set=cands.some(i=>i.set);o.inv=o.inv.filter(i=>!cands.includes(i));if(cands.some(i=>i.u===o.eq[sl]))o.eq[sl]=null;const ni=createItem(sl,+cc+1,set);o.inv.push(ni);if(!o.eq[sl])o.eq[sl]=ni.u;return ni}

export const highestEquippedRarity=()=>{const o=getClassSave();let m=-1;for(const sl of Object.keys(o.eq) as EquipSlot[]){const it=o.inv.find(i=>i.u===o.eq[sl]);if(it)m=Math.max(m,it.c)}return m};

export const equippedItemCount=()=>{const o=getClassSave();let n=0;for(const sl of Object.keys(o.eq) as EquipSlot[])if(o.inv.some(i=>i.u===o.eq[sl]))n++;return n};

export const itemSellPrice=(it: ItemRecord): number=>Math.round(14*(it.c+1)*(it.c+1)*(1+.06*reputationHearts('mercador'))*(1+(it.p||0)*.2));
