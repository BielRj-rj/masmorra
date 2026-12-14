/** Hero panel: equipment slots, stats and class description. */


import { CLASS_NAMES, xpRequiredForLevel } from '../data/classes';
import { CLASS_DESCRIPTIONS } from '../data/heroes';
import { RARITY_TIERS, itemIconHtml, CLASS_ITEM_NAMES, EQUIP_SLOTS } from '../data/items';
import { getCharacterLevel, getClassSave } from '../game/character-save';
import { createRunHero } from '../game/run-hero-factory';
import { session } from '../game/session';
import { attributePanelHtml } from './attribute-panel';
import { getElement, requireElement } from './dom';
import { renderTalentPanel } from './talent-panel';

export function renderHeroPanel(){renderTalentPanel();{const o=getClassSave();for(const sl of EQUIP_SLOTS){const it=o.inv.find(i=>i.u===o.eq[sl]),el=requireElement('gs-'+sl);el.style.borderColor=it?RARITY_TIERS[it.c][1]:'#4a3a2e';el.innerHTML=it?`${itemIconHtml(session.heroClass,sl,36,it.c)}<span style="color:${RARITY_TIERS[it.c][1]}">${(CLASS_ITEM_NAMES[session.heroClass]||CLASS_ITEM_NAMES.mago)[sl][it.c]}${it.p?' +'+it.p:''}</span>`:`<span style="opacity:.6">${sl==='arma'?'Arma':sl==='armadura'?'Armadura':'Amuleto'}<br>vazio</span>`}}
const q=createRunHero(session.heroClass),o=getClassSave(),L=getCharacterLevel(session.heroClass),nx=xpRequiredForLevel(L+1),pv=xpRequiredForLevel(L);requireElement('clsdesc').textContent=CLASS_DESCRIPTIONS[session.heroClass];requireElement('hcls').textContent=CLASS_NAMES[session.heroClass];{const pw=Math.round(q.maxHp*2+q.dmg*300+q.crit*400+q.spd*.5+q.armor*500+q.area*80);requireElement('hpow').innerHTML=`<small>PODER</small><b>${pw}</b>`}
 requireElement('hstats').innerHTML=`<div class="xp"><span>Nível ${L}</span><div class="xpbar"><i style="width:${Math.min(100,(o.xp-pv)/(nx-pv)*100)}%"></i></div></div>`+[['Vida',Math.round(q.maxHp)],['Dano','+'+Math.round((q.dmg-1)*100)+'%'],['Crítico',Math.round(q.crit*100)+'%'],['Veloc.',Math.round(q.spd)],['Armad.',Math.round(q.armor*100)+'%'],['Área','+'+Math.round((q.area-1)*100)+'%']].map(r=>`<div><b>${r[1]}</b><span>${r[0]}</span></div>`).join('')+attributePanelHtml()}
