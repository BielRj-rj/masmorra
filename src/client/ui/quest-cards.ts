/** Quest rows, reward chips and the quest tracker card. */


import { questRewardXp, scaledCoinReward, type QuestReward } from '../data/progression';
import { loadSavedRun } from '../game/save-storage';
import { session } from '../game/session';
import { bestPhaseReached } from '../game/world-progress';
import { hubLocation } from '../world/hub-location';
import { townHero } from '../world/town-state';
import { requireElement } from './dom';

export function questIcon(t: string){t=t||'';return /chef|Lich|Golem|Rei |rei /i.test(t)?'👑':/masmorra|dungeon/i.test(t)?'🏰':/minér|cristal|mina|veio/i.test(t)?'⛏':/totem/i.test(t)?'🗿':/caçador|resgat/i.test(t)?'🏹':/baú|bau/i.test(t)?'🧰':/equip|item|forj|arma/i.test(t)?'🛡':/fase|mundo|portal|explor|liberte|chegue/i.test(t)?'🌀':/derrote|mate|elimine|abata|monstro|esquelet|ogro|goblin/i.test(t)?'⚔':/nível|nivel/i.test(t)?'⭐':'📜'}

export function rewardChipsHtml(r: QuestReward){const a: string[]=[];if(r.c)a.push(`<span class="rc coin"><img src="lpc/ui_coin.png" alt="">${scaledCoinReward(r.c)}</span>`);const xp=questRewardXp(r);if(xp)a.push(`<span class="rc xp">✦ ${xp} XP</span>`);const keys=r.k;if(keys)['comum','rara','épica'].forEach((n,i)=>{if(keys[i])a.push(`<span class="rc key k${i}"><img src="lpc/ui_key.png" alt="">${keys[i]} ${n}</span>`)});if(r.d)a.push(`<span class="rc key k2">🗝 ${r.d} masmorra</span>`);if(r.tal)a.push(`<span class="rc tal">✚ ${r.tal} talento</span>`);return a.join('')}

export function questRowHtml(t: string, v: number, n: number, r: QuestReward, state: '' | 'done', btn: string, lock?: boolean){const pc=Math.max(0,Math.min(1,v/n)),done=state==='done',ok=pc>=1&&!done;const vv=n>=1000?`${Math.min(v,n).toLocaleString('pt-BR')}/${n.toLocaleString('pt-BR')}`:`${Math.min(v,n)}/${n}`;
 return`<div class="tq2 ${done?'done':''} ${ok?'ok':''} ${lock?'lock':''}"><div class="tqi">${lock?'🔒':done?'✔':questIcon(t)}</div><div class="tqb"><b>${t}</b>${lock?'<small>próxima missão</small>':`<div class="tqbar"><u style="width:${done?100:pc*100}%"></u><span>${done?'Concluída':vv}</span></div>`}<div class="tqr">${rewardChipsHtml(r)}</div></div>${done||lock?'':`<button data-q="${btn}" ${ok?'':'disabled'}>${ok?'Pegar!':'Em andamento'}</button>`}</div>`}

export function questTrackerHtml(ic: string, kind: string, title: string, cur: number, max: number, tone: string, tgt?: {x: number; y: number} | null, sub?: string){let dist='';if(tgt&&typeof townHero!=='undefined'){const dx=tgt.x-townHero.x,dy=tgt.y+92-townHero.y,d=Math.hypot(dx,dy);if(d>90){const a=Math.atan2(dy,dx)*180/Math.PI;dist=`<span class="qdir"><i style="transform:rotate(${a.toFixed(0)}deg)">➤</i>${Math.round(d/10)} m</span>`}else dist='<span class="qdir here">aqui!</span>'}
 const bar=max>0?`<div class="qbar"><u style="width:${Math.round(cur/max*100)}%"></u><span>${cur}/${max}</span></div>`:'';return`<div class="qcard q-${tone}"><div class="qic">${ic}</div><div class="qtx"><small>${kind}</small><b>${title}</b>${sub?`<em>${sub}</em>`:''}${bar}</div>${dist}</div>`}

export function renderContinueButton(){const r=loadSavedRun(),b=requireElement('qplay');if(r&&r.cls===session.heroClass){b.innerHTML=`▶ Continuar<small>Mundo ${r.world} · fase ${r.ph}</small>`;return}if(hubLocation.zone){b.textContent=hubLocation.zone.gate?'EXPLORAR':`JOGAR · Fase ${Math.min(bestPhaseReached(hubLocation.zone.w)+1,hubLocation.zone.n)}`;return}b.textContent='JOGAR';}
