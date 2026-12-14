/** Equipment tab: equipped slots, inventory grid and the selected item's actions. */


import { NAMES } from '../data/classes';
import { SLOT_ICONS, SLOT_NAMES } from '../data/heroes';
import { COLS, icoH, INAME, itxt, SETN, SLOTS } from '../data/items';
import { getCharacterLevel, getClassSave } from '../game/character-save';
import { itemDisplayName } from '../game/equipment';
import { reputationDiscountFactor } from '../game/reputation';
import { session } from '../game/session';
import { dialogueState } from './dialogue-state';
import { getElement, requireElement } from './dom';
import { menuState } from './menu-state';
import type { ItemRecord } from '../data/items';
import type { EquipSlot } from '@shared/types';

export function renderEquipmentPanel(){const o=getClassSave(),c=session.heroClass,inv=[...o.inv].sort((a,b)=>b.c-a.c||b.p-a.p||SLOTS.indexOf(a.s)-SLOTS.indexOf(b.s));requireElement('eqsum').textContent=`Nível ${getCharacterLevel(c)}`;
 const eqi=SLOTS.map(sl=>o.inv.find(i=>i.u===o.eq[sl]));const full=eqi.every(i=>i&&i.set);
 const groups: Record<string, number>={};for(const it of o.inv)if(it.c<4){const k=it.s+'|'+it.c;groups[k]=(groups[k]||0)+1}
 const esc=(t: unknown)=>String(t).replace(/[&<>"']/g,m=>'&#'+m.charCodeAt(0)+';');
 let sel=o.inv.find(i=>i.u===menuState.selectedItemId);
 const det=(it: ItemRecord)=>{const eqd=o.eq[it.s]===it.u,cost=itemUpgradeCost(it),cur=o.inv.find(i=>i.u===o.eq[it.s]);return`<div class="idet" style="border-color:${COLS[it.c][1]}"><b style="color:${COLS[it.c][1]}">${esc(itemDisplayName(it))}</b> <small>${COLS[it.c][0]} · ${SLOT_NAMES[it.s]}</small><p>${itxt(it)}${!eqd&&cur?`<br><span style="opacity:.7">Usando agora: ${itxt(cur)}</span>`:''}${it.set?`<br><span style="color:var(--gold)">Peça do conjunto ${SETN[c]}</span>`:''}</p><div class="row">${eqd?`<button data-a="uneq" data-u="${it.u}" style="background:linear-gradient(#8a8aa8,#5a5a7a);color:#fff">Desequipar</button>`:(it.cl&&it.cl!==c?`<button disabled>Só ${NAMES[it.cl]}</button>`:`<button data-a="eq" data-u="${it.u}">Equipar</button>`)}<button data-a="up" data-u="${it.u}" ${it.p>=5||o.coins<cost?'disabled':''}>${it.p>=5?'Nível máx':'Melhorar · '+cost}</button><button data-a="sell" data-u="${it.u}" ${eqd?'disabled':''} style="flex:.7;background:#6b3a2a;color:#fff">Vender · ${8*(it.c+1)}</button></div></div>`};
 const empties=Math.max(30-inv.length,(Math.ceil((inv.length+1)/6)*6)-inv.length);
 requireElement('eq').innerHTML=`<div class="eqslots">${SLOTS.map((sl,i)=>{const it=eqi[i];return`<button class="eqs" data-a="pick" data-u="${it?it.u:''}" style="border-color:${it?COLS[it.c][1]:'#4a3a2e'};color:${it?COLS[it.c][1]:'#6a5a4a'};background:${it?COLS[it.c][1]+'22':'#0006'}">${it?icoH(c,sl,34,it.c):SLOT_ICONS[sl]}<small>${SLOT_NAMES[sl]}</small>${it?`<b>${esc(itemDisplayName(it))}</b>`:'<small>vazio</small>'}</button>`}).join('')}</div>
 <p style="margin:8px 0 0;font-size:12px;opacity:.8">Conjunto ${SETN[c]}: com as 3 peças, +15% de dano e +10% de vida. ${full?'<b style="color:var(--gold)">Ativo!</b>':''}</p>
 ${sel?det(sel):''}
 <div class="invh"><span>Inventário</span><small class="coins">${o.inv.length}/60</small></div>
 <div class="invg">${inv.map(it=>`<button class="inv${it.u===menuState.selectedItemId?' sel':''}" data-a="pick" data-u="${it.u}" style="border-color:${COLS[it.c][1]};color:${COLS[it.c][1]};background:linear-gradient(${COLS[it.c][1]},${COLS[it.c][1]}77)">${icoH(c,it.s,38,it.c)}${o.eq[it.s]===it.u?'<u>E</u>':''}${it.p?`<i>+${it.p}</i>`:''}</button>`).join('')}${'<div class="inv empty"></div>'.repeat(empties)}</div>
 ${inv.length?'':'<p style="margin:8px 0 0;opacity:.8;font-size:13px">Itens caem de inimigos (principalmente elites e acampamentos), de chefes e de baús.</p>'}
 ${Object.entries(groups).filter(g=>g[1]>=3).map(([k,n])=>{const[sl,cc]=k.split('|');return`<div class="forge"><span><b>Fornalha</b><br>3 × ${INAME[c][sl as EquipSlot]} ${COLS[+cc][0]} → 1 ${COLS[+cc+1][0]}</span><button data-a="forge" data-k="${k}">Fundir</button></div>`}).join('')}
 <button class="eqb" data-a="shop">Abrir baús na loja</button>`}

/** Coins to upgrade an item one "+" level; the blacksmith's reputation discount applies while talking to him. */
export const itemUpgradeCost=(it: ItemRecord)=>Math.round((150+it.c*220)*(1+it.p)*(1+it.p*.6)*(dialogueState.npcId==='ferreiro'?reputationDiscountFactor('ferreiro'):1)/10)*10;
