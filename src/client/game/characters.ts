/** The account's character roster and the one-time tester gift. */


import type { HeroClassId } from '@shared/types';
import { CLASS_NAMES } from '../data/classes';
import { CLASS_ORDER } from '../data/heroes';
import { EQUIP_SLOTS } from '../data/items';
import { getClassSave } from './character-save';
import { currentRun } from './current-run';
import { createItem } from './item-factory';
import { persistSave } from './save-storage';
import { session } from './session';

export function initCharacterRoster(){if(!session.save.chars){session.save.chars=[];for(const c of CLASS_ORDER){const o=session.save.cl[c];if(o&&((o.xp||0)>0||(o.inv&&o.inv.length)))session.save.chars.push({id:c,name:CLASS_NAMES[c],cls:c})}if(session.save.chars.length)persistSave()}}

/** A character on the account roster. */
export interface CharacterSlot {
  id: string;
  name: string;
  cls: HeroClassId;
}

export const currentCharacter=(): CharacterSlot | undefined=>(session.save.chars as CharacterSlot[] | undefined||[]).find(h=>h.cls===session.heroClass);

export const heroDisplayName=()=>{const character=currentCharacter();return character?character.name:CLASS_NAMES[session.heroClass]};

export function grantTesterGiftOnce(){if(session.save.gift1||!(session.save.chars||[]).length)return;for(const h of session.save.chars||[]){const o=getClassSave(h.cls);const c0=session.heroClass;session.heroClass=h.cls;for(let col=0;col<5;col++)for(const sl of EQUIP_SLOTS){if(o.inv.length>=60)break;currentRun.dropLevel=1+col*2;o.inv.push(createItem(sl,col,col===4))}currentRun.dropLevel=1;session.heroClass=c0}session.save.gift1=1;persistSave()}
