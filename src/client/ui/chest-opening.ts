/** Shop chest purchases and animated chest-opening reveal overlay. */


import { playSfx } from '../audio/sound-engine';
import { RARITY_TIERS, itemIconHtml, formatItemStats, EQUIP_SLOTS, type ItemRecord } from '../data/items';
import { CHEST_TIERS, type ChestTier } from '../data/progression';
import { addToInventory, getChestKeys, getClassSave } from '../game/character-save';
import { currentRun } from '../game/current-run';
import { itemDisplayName } from '../game/equipment';
import { bestEpisodeReached } from '../game/experience';
import { createItem, rollItemRarity } from '../game/item-factory';
import { incrementQuestCounter } from '../game/quest-counters';
import { randomUnit } from '../game/random';
import { persistSave } from '../game/save-storage';
import { session } from '../game/session';
import { getElement, requireElement } from './dom';
import { refreshMainMenu } from './menu';

export function buyChest(ci: number, pr?: number){const c=CHEST_TIERS[ci],o=getClassSave(),ck=getChestKeys();pr=pr==null?c[1]:pr;if(o.coins<pr||ck[ci]<1)return false;o.coins-=pr;ck[ci]--;currentRun.dropLevel=Math.max(1,1+(bestEpisodeReached()-1)*3);const it=createItem(EQUIP_SLOTS[randomUnit()*3|0],Math.max(c[2],rollItemRarity(1+c[2])));currentRun.dropLevel=1;addToInventory(it);incrementQuestCounter('buy');incrementQuestCounter('chest');persistSave();playChestOpenAnimation(it,c);refreshMainMenu();return true}

export function playChestOpenAnimation(it: ItemRecord, c: ChestTier){const ov=requireElement('chestov');const strip=[];for(let i=0;i<34;i++){const sl=EQUIP_SLOTS[randomUnit()*3|0],cc=i===30?it.c:Math.min(4,Math.max(c[2],rollItemRarity(1+c[2])));strip.push(`<div class="rc" style="border-color:${RARITY_TIERS[cc][1]};background:radial-gradient(circle,${RARITY_TIERS[cc][1]}55,#0008)">${itemIconHtml(session.heroClass,i===30?it.s:sl,52,cc)}</div>`)}
 ov.innerHTML=`<div class="cbox"><div class="cchest" id="cch"><svg viewBox="0 0 40 32" width="120" height="96"><rect x="4" y="12" width="32" height="18" rx="2" fill="#6b4423"/><g id="clid"><rect x="4" y="5" width="32" height="10" rx="4" fill="#8a5a2e"/><rect x="17" y="11" width="6" height="8" fill="${c[3]}"/></g><rect x="4" y="13" width="32" height="3" fill="${c[3]}"/></svg></div><div class="rwin"><div class="rstrip" id="rstrip">${strip.join('')}</div><i class="rmark"></i></div><div class="cres" id="cres"></div></div>`;ov.classList.add('show');
 const st2=requireElement('rstrip');st2.style.transform='translateX(0)';setTimeout(()=>{requireElement('cch').classList.add('open')},600);
 setTimeout(()=>{const w=ov.querySelector<HTMLElement>('.rwin')!.clientWidth;st2.style.transition='transform 3.2s cubic-bezier(.12,.75,.2,1)';st2.style.transform=`translateX(${-(30*74+37)+w/2}px)`},900);
 setTimeout(()=>{playSfx('chest');const r=requireElement('cres');r.innerHTML=`<div class="rglow" style="--c:${RARITY_TIERS[it.c][1]}">${itemIconHtml(session.heroClass,it.s,84,it.c)}</div><b style="color:${RARITY_TIERS[it.c][1]}">${RARITY_TIERS[it.c][0]}!</b><span>${itemDisplayName(it)} · Nv ${it.lv||1}</span><small>${formatItemStats(it)}</small><div class="row"><button id="ceq">Equipar</button><button id="cok" class="gh">OK</button></div>`;r.classList.add('on');requireElement('ceq').onclick=()=>{getClassSave().eq[it.s]=it.u;persistSave();refreshMainMenu();ov.classList.remove('show')};requireElement('cok').onclick=()=>ov.classList.remove('show')},4300)}
