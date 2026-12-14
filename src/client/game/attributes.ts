/** Attribute points the hero spends on level-up. */


import { ATTRIBUTE_DEFS } from '../data/classes';
import { getCharacterLevel, getClassSave } from './character-save';

export function getAttributeAllocation(c?: string): Record<string, number>{const o=getClassSave(c);o.at2=o.at2||{};for(const r of ATTRIBUTE_DEFS)o.at2[r[0]]=o.at2[r[0]]||0;return o.at2}

export function unspentAttributePoints(c: string): number{const a=getAttributeAllocation(c);let u=0;for(const r of ATTRIBUTE_DEFS)u+=a[r[0]];return Math.max(0,(getCharacterLevel(c)-1)*2-u)}
