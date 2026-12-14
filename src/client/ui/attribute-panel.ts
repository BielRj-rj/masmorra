/** Attribute points panel, also applying points live during a run. */


import { effectiveAttributePoints, computeAttributeEffects, ATTRIBUTE_TOOLTIPS, ATTRIBUTE_DEFS } from '../data/classes';
import { getAttributeAllocation, unspentAttributePoints } from '../game/attributes';
import { currentRun } from '../game/current-run';
import { session } from '../game/session';
import { getElement, requireElement } from './dom';
import { refreshAttributeBadge } from './notifications';

export function attributePanelHtml(){const a=getAttributeAllocation(session.heroClass),n=unspentAttributePoints(session.heroClass);return`<div class="atbox"><div class="atpt">Atributos · <b>${n}</b> ponto${n===1?'':'s'} pra distribuir</div>`+ATTRIBUTE_DEFS.map(r=>`<div class="atrow"><span><b>${r[2]} ${r[1]}</b><small>${a[r[0]]?r[3](effectiveAttributePoints(a[r[0]])).replace(/\./g,','):ATTRIBUTE_TOOLTIPS[r[0]]+' por ponto'}</small></span><em>${a[r[0]]}</em><button data-at="${r[0]}" ${n>0?'':'disabled'}>+</button></div>`).join('')+`<div class="atnote">Quanto mais pontos no mesmo atributo, menos cada ponto rende.</div></div>`}

export function applyAttributeChangeToRun(k: string){if(!currentRun.player||session.screen==='menu')return;const A=getAttributeAllocation(session.heroClass),B=Object.assign({},A);B[k]--;const o=computeAttributeEffects(B),n=computeAttributeEffects(A);currentRun.player.dmg*=(1+n.dmg)/(1+o.dmg);const r=(1+n.hp)/(1+o.hp);currentRun.player.maxHp*=r;currentRun.player.hp*=r;currentRun.player.armor=Math.min(.75,currentRun.player.armor+n.arm-o.arm);currentRun.player.crit+=n.crit-o.crit;currentRun.player.critMul+=n.crm-o.crm;currentRun.player.cd*=(1+o.as)/(1+n.as);currentRun.player.spd*=(1+n.ms)/(1+o.ms);currentRun.player.regen+=n.reg-o.reg}

export function renderAttributePanel(){const el=getElement('atbody');if(el)el.innerHTML=attributePanelHtml()}

export function openAttributePanel(){requireElement('atov').classList.add('show');renderAttributePanel()}

export function closeAttributePanel(){requireElement('atov').classList.remove('show');if(session.screen==='atpause')session.screen='play';refreshAttributeBadge()}
