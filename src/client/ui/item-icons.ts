/** Item and chest-key icons as HTML. */


import { ICON_CLASS_ORDER, ITEM_ICON_SVGS } from '../data/heroes';
import { RARITY_TIERS, EQUIP_SLOTS } from '../data/items';
import type { EquipSlot } from '@shared/types';
import { KEY_RARITY_FILTERS, KEY_RARITY_NAMES } from '../data/progression';

export function itemIconSvg(c: string, sl: EquipSlot, col: number, px: number){const cc=RARITY_TIERS[col][1],id='g'+Math.random().toString(36).slice(2,7),b=(ITEM_ICON_SVGS as Record<string, string>)[c+'_'+sl]||'';return`<svg class="isv" width="${px}" height="${px}" viewBox="0 0 64 64"><defs><linearGradient id="${id}G" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="${cc}"/><stop offset="1" stop-color="${cc}" stop-opacity=".75"/></linearGradient><linearGradient id="${id}S" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#c8d2de"/><stop offset="1" stop-color="#6b7888"/></linearGradient></defs><g stroke-linejoin="round" style="filter:drop-shadow(0 2px 0 #0c0a2e)">${b.replace(/url\(#G\)/g,`url(#${id}G)`).replace(/url\(#S\)/g,`url(#${id}S)`)}</g></svg>`}

export function itemIconIndex(c: string, sl: EquipSlot){return ICON_CLASS_ORDER.indexOf(c)*3+EQUIP_SLOTS.indexOf(sl)}

export function chestKeyIconHtml(t: number, px?: number){return`<img class="pxk" src="lpc/ui_key.png" alt="chave ${KEY_RARITY_NAMES[t]}" style="filter:${KEY_RARITY_FILTERS[t]};width:${px||16}px;height:${px||16}px">`}
