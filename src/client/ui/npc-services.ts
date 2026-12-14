/** Panels of NPC services: skill trainer, dungeon master, Zara's daily offers and the mount toggle. */


import { getSkillLoadout } from '../combat/active-skills';
import { ACTIVE_SKILLS_BY_CLASS } from '../data/abilities';
import { CLASS_NAMES } from '../data/classes';
import { EQUIP_SLOTS } from '../data/items';
import { getCharacterLevel, getClassSave } from '../game/character-save';
import { currentRun } from '../game/current-run';
import { refreshDungeonKeys } from '../game/dungeon-keys';
import { bestEpisodeReached } from '../game/experience';
import { createItem, rollItemRarity } from '../game/item-factory';
import { randomUnit } from '../game/random';
import { persistSave } from '../game/save-storage';
import { session } from '../game/session';
import { requireElement } from './dom';
import type { ItemRecord } from '../data/items';
import type { HeroClassId } from '@shared/types';

export function skillTrainerHtml(){const so=getSkillLoadout(),L=ACTIVE_SKILLS_BY_CLASS[session.heroClass],cl=getCharacterLevel(session.heroClass),o=getClassSave();return`<p class="svnote">Escolha 3 habilidades pros botões Q, E e R (no celular ficam do lado do Dash). Nível do ${CLASS_NAMES[session.heroClass]}: <b style="color:#ffd76b">${cl}</b></p>`+L.map(s=>{const own=so.own.includes(s[0]),slot=so.eq.indexOf(s[0]);let btn;if(own)btn=slot>=0?`<button data-sv="skun" data-k="${s[0]}" class="alt">Tecla ${"QER"[slot]} ✓</button>`:`<button data-sv="skeq" data-k="${s[0]}">Equipar</button>`;else if(cl<s[6])btn=`<button disabled>Nível ${s[6]}</button>`;else btn=`<button data-sv="skbuy" data-k="${s[0]}" ${o.coins>=s[5]?'':'disabled'}>${s[5]} 🪙</button>`;return`<div class="svrow ${own?'':'sold'}" style="opacity:1"><span class="chi" style="--c:#7d6ff0">${s[2]}</span><span class="svt"><b>${s[1]}</b><small>${s[3]} · recarga ${s[4]}s</small></span>${btn}</div>`}).join('')}

export function renderMountButton(){const b=requireElement('tmount');b.hidden=!session.save.mount;b.classList.toggle('on',!!session.save.mountOn);persistSave()}

/** One of Zara's items of the day. */
export interface ZaraOffer {
  it: ItemRecord;
  sold: number;
}

/** Zara's stock: regenerated once per day and per class. */
export interface ZaraDailyStock {
  d: string;
  c: HeroClassId;
  L: ZaraOffer[];
}

export function zaraDailyOffers(): ZaraDailyStock{const d=new Date().toDateString();if(!session.save.zo||session.save.zo.d!==d||session.save.zo.c!==session.heroClass){const L: ZaraOffer[]=[];const b=Math.max(1,1+(bestEpisodeReached()-1)*3);currentRun.dropLevel=b;for(let i=0;i<4;i++){const col=i===3?Math.min(3,1+(randomUnit()*2|0)):rollItemRarity(1);L.push({it:createItem(EQUIP_SLOTS[i%3],col),sold:0})}currentRun.dropLevel=1;session.save.zo={d,c:session.heroClass,L};persistSave()}return session.save.zo}

export function dungeonMasterHtml(){refreshDungeonKeys();const k=session.save.keys.n,bi=((session.save.inf||{})[session.heroClass]||0);const M=[['gold','💰','Masmorra do ouro','Monstros soltam muito mais moedas.',1],['boss5','🗿','Desafio: Golem','Chefe reforçado. Prêmio: item épico+.',1],['boss10','💀','Desafio: Rei Lich','O chefão final, mais forte.',1],['inf','♾','Modo infinito',`Andares sem fim. ${bi?'Seu recorde: andar '+bi:'Vale ranking.'}`,0]];
 return`<p class="svnote">🗝 Chaves de masmorra: <b style="color:#ffd76b">${k}</b>/3 (recarrega 1 a cada 2h)</p>`+M.map(m=>`<div class="svrow"><span class="chi" style="--c:#c0303a">${m[1]}</span><span class="svt"><b>${m[2]}</b><small>${m[3]}</small></span><button data-sv="msm" data-m="${m[0]}" ${m[4]&&k<1?'disabled':''}>${m[4]?'1 🗝':'Grátis'}</button></div>`).join('')}
