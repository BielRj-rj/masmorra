/** Builds the hero for a new run from class base stats, upgrades, equipment, attributes and subclass. */

import type { ItemRecord, ItemStatKey } from '../data/items';
import type { RunHero } from './legacy-types';

import { abilityLevelFromHeroLevel, computeAttributeEffects } from '../data/classes';
import { itemStatValue, EQUIP_SLOTS } from '../data/items';
import { CLASS_BASE_STATS } from '../data/progression';
import { DUNGEON_SIZE } from '../world/open-world-layout';
import { getAttributeAllocation } from './attributes';
import { getCharacterLevel, getClassSave } from './character-save';
import { getSubclassAbility, getUnlockedSubclass } from './subclasses';
import { applyTalents } from './talents';

export function createRunHero(c: string): RunHero{const u=getClassSave(c).up;const B=CLASS_BASE_STATS[c];
 const q: RunHero={x:DUNGEON_SIZE/2,y:DUNGEON_SIZE/2,r:13,cls:c,maxHp:B[0]+u.vida*15,hp:0,spd:B[1]*(1+u.vel*.05),dmg:1+u.dano*.08,cd:1,area:1,proj:0,pierce:0,magnet:75*(1+u.ima*.2),regen:B[5],armor:B[2],crit:B[3],critMul:2,dashMul:1,shield:0,xpMul:1,ls:0,lvl:1,xp:0,ab:{},t:{},taken:{},face:1,fa:0,moving:false,spin:0,spinTick:0,hurt:0,evo:{},dashCd:0,dashT:0};
 const o=getClassSave(c),eqi=EQUIP_SLOTS.map(sl=>o.inv.find(i=>i.u===o.eq[sl])).filter((it): it is ItemRecord=>!!it);for(const it of eqi)for(const k of Object.keys(it.st) as ItemStatKey[]){const v=itemStatValue(it,k);if(k==='dmg')q.dmg+=v;else if(k==='hp')q.maxHp+=v;else if(k==='spd')q.spd*=1+v;else if(k==='crit')q.crit+=v;else if(k==='cd')q.cd*=1-Math.min(.5,v);else if(k==='area')q.area*=1+v}
 if(eqi.length===3&&eqi.every(i=>i.set)){q.dmg+=.15;q.maxHp*=1.1}q.dmg+=.05*(getCharacterLevel(c)-1);q.maxHp*=1+.06*(getCharacterLevel(c)-1);q.lvl=getCharacterLevel(c);{const F=computeAttributeEffects(getAttributeAllocation(c));q.dmg*=1+F.dmg;q.maxHp*=1+F.hp;q.armor=Math.min(.75,(q.armor||0)+F.arm);q.crit+=F.crit;q.critMul=(q.critMul||2)+F.crm;q.cd/=1+F.as;q.spd*=1+F.ms;q.regen=(q.regen||0)+F.reg}applyTalents(q,c);
 {const sd=getUnlockedSubclass(c);if(sd)sd.mod(q)}q.hp=q.maxHp;q.ab[getSubclassAbility(c)||B[4]]=abilityLevelFromHeroLevel(q.lvl);return q}
