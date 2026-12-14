/** Level-up card choice during a run. */


import { playSfx } from '../audio/sound-engine';
import { ABILITY_CARDS, ICON_PATHS } from '../data/abilities';
import { currentRun } from '../game/current-run';
import { randomUnit } from '../game/random';
import { session } from '../game/session';
import { availableEvolutionCards, canTakeCard, cardRarity, rollCardRarity, upgradeCardPool } from '../game/upgrade-cards';
import { getElement, requireElement } from './dom';
import { showOverlay } from './overlays';

const CARD_RARITY_LABELS: Record<string, string> = {c:'Comum',r:'Rara',l:'Lendária',e:'Evolução'};

export function openLevelUpChoice(){session.screen='levelup';const lucky=currentRun.luckyChests>0;if(lucky)currentRun.luckyChests--;const av=upgradeCardPool(currentRun.player.cls).filter(canTakeCard);const src=av;currentRun.cardOffer=[];const ev=availableEvolutionCards();
 if(ev.length&&(lucky||randomUnit()<.6))currentRun.cardOffer.push(ev[randomUnit()*ev.length|0]);
 for(let s=currentRun.cardOffer.length;s<(currentRun.player.cards||3);s++){const want=lucky?(randomUnit()<(currentRun.player.lvl>=8?.15:0)?'l':'r'):rollCardRarity();let got=null;for(const rr of[want,'r','c','l']){const c=src.filter(c=>cardRarity(c)===rr&&!currentRun.cardOffer.includes(c));if(c.length){got=c[randomUnit()*c.length|0];break}}if(got)currentRun.cardOffer.push(got)}
 requireElement('cards').classList.toggle('four',(currentRun.player.cards||3)>3);requireElement('lvt').textContent=lucky?'Baú do tesouro!':`Nível ${currentRun.player.lvl}!`;
 requireElement('cards').innerHTML=currentRun.cardOffer.map((c,i)=>{const r=cardRarity(c),ab=c.kind==='ab',evo=c.kind==='evo',L=ab?(currentRun.player.ab[c.id]||0):(currentRun.player.taken[c.id]||0);
  const lv=evo?'Evolução lendária':ab?(L?`Nível ${L} → ${L+1}`:'Nova habilidade'):(L&&c.max<99?`Você já tem ${L}`:'Melhoria');
  const d=evo?c.d:ab?(L?ABILITY_CARDS[c.id].u(L):ABILITY_CARDS[c.id].d):c.d;
  return`<button class="card ${r}" data-i="${i}"><span class="tag">${CARD_RARITY_LABELS[r as string]}</span><svg viewBox="0 0 24 24"><path d="${ICON_PATHS[c.i]}"/></svg><b>${c.n}</b><small>${lv}</small><p>${d}</p></button>`}).join('');
 playSfx(lucky?'chest':'levelup');
 showOverlay('lv')}

export function chooseUpgradeCard(i: number){const c=currentRun.cardOffer[i];if(!c||session.screen!=='levelup')return;playSfx('ui_click');if(c.kind==='evo'){currentRun.player.evo[c.k]=true}else if(c.kind==='ab'){currentRun.player.ab[c.id]=(currentRun.player.ab[c.id]||0)+1;if(currentRun.player.t[c.id]==null)currentRun.player.t[c.id]=.3}else{c.a(currentRun.player);currentRun.player.taken[c.id]=(currentRun.player.taken[c.id]||0)+1}
 currentRun.pendingLevelUps--;if(currentRun.pendingLevelUps>0)openLevelUpChoice();else{showOverlay(null);session.screen='play'}}
