/** Zara's daily item offers. */


import { CLASS_NAMES } from '../data/classes';
import { RARITY_TIERS, itemIconHtml, CLASS_SLOT_NAMES } from '../data/items';
import { FURNITURE_CATALOG, RARITY_PRICES } from '../data/progression';
import { itemSellPrice } from '../game/equipment';
import { hasFurniture } from '../game/furniture';
import { reputationDiscountFactor } from '../game/reputation';
import { session } from '../game/session';
import { zaraDailyOffers } from './npc-services';
import type { ClassSave } from '../game/character-save';

export function zaraShopHtml(tab: string, o: ClassSave){let h='';
 if(tab==='buy'){const Z=zaraDailyOffers();h='<p class="svnote">Mercadoria nova todo dia, feita pro seu '+CLASS_NAMES[session.heroClass]+'.</p>'+Z.L.map((x,i)=>{const it=x.it,pr=Math.round(RARITY_PRICES[it.c]*reputationDiscountFactor('mercador'));return`<div class="svrow ${x.sold?'sold':''}"><span>${itemIconHtml(session.heroClass,it.s,44,it.c)}</span><span class="svt"><b>${CLASS_SLOT_NAMES[session.heroClass][it.s]}</b><small style="color:${RARITY_TIERS[it.c][1]}">${RARITY_TIERS[it.c][0]}</small></span>${x.sold?'<em class="soldt">vendido</em>':`<button data-sv="zbuy" data-i="${i}" ${o.coins>=pr?'':'disabled'}>${pr} 🪙</button>`}</div>`}).join('')}
 if(tab==='sell'){const L=o.inv.filter(i=>!Object.values(o.eq).includes(i.u));h=L.length?'<p class="svnote">Itens equipados não aparecem aqui.</p>'+L.map(it=>`<div class="svrow"><span>${itemIconHtml(session.heroClass,it.s,40,it.c)}</span><span class="svt"><b>${CLASS_SLOT_NAMES[session.heroClass][it.s]}${it.p?' +'+it.p:''}</b><small style="color:${RARITY_TIERS[it.c][1]}">${RARITY_TIERS[it.c][0]}</small></span><button data-sv="zsell" data-u="${it.u}" class="alt">+${itemSellPrice(it)} 🪙</button></div>`).join(''):'<p class="svnote">Nada pra vender. Itens equipados ficam com você.</p>'}
 if(tab==='casa'){h='<p class="svnote">Móveis aparecem na sua casa assim que você compra.</p>'+FURNITURE_CATALOG.map(f=>{const pr=Math.round(f[2]*reputationDiscountFactor('mercador'));return`<div class="svrow ${hasFurniture(f[0])?'sold':''}"><span class="chi" style="--c:#9a6a3e">${f[3]}</span><span class="svt"><b>${f[1]}</b></span>${hasFurniture(f[0])?'<em class="soldt">na sua casa</em>':`<button data-sv="furn" data-k="${f[0]}" ${o.coins>=pr?'':'disabled'}>${pr} 🪙</button>`}</div>`}).join('')}
 return h}
