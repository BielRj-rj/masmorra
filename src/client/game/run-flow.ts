/** Combat run lifecycle: starting runs, resuming saved runs, advancing and clearing phases. */


import { WORLD_BOSSES, WORLD_ENEMY_ROSTERS } from '../data/enemies';
import { EQUIP_SLOTS } from '../data/items';
import { STORY_CHAPTERS, WORLD_THEMES } from '../data/story';
import { ensureSpriteLoaded } from '../render/lpc-sprites';
import { getElement, requireElement } from '../ui/dom';
import { openLevelUpChoice } from '../ui/level-up';
import { menuState } from '../ui/menu-state';
import { showOverlay } from '../ui/overlays';
import { phaseDisplayName, showWorldIntro } from '../ui/run-announcements';
import { exitSubArea } from '../world/sub-areas';
import { addToInventory, getClassSave } from './character-save';
import { clock } from './clock';
import { currentRun } from './current-run';
import { gainExperience } from './experience';
import { createItem, rollItemRarity } from './item-factory';
import { finishOpenWorldRun } from './open-world-run-end';
import { startPhase } from './phase-start';
import { incrementQuestCounter } from './quest-counters';
import { randomUnit } from './random';
import { finishRun, runStatsHtml } from './run-end';
import { createRunHero } from './run-hero-factory';
import { clearSavedRun, loadSavedRun, persistRun, persistSave } from './save-storage';
import { session, type RunMode } from './session';
import { enterLimbo, exitLimbo, isInLimbo } from '../limbo/limbo-session';
import { bestPhaseReached, phasesInWorld } from './world-progress';

export function continueRun(){const r=loadSavedRun();if(!r)return;currentRun.player=r.p;currentRun.player.hurt=0;currentRun.player.spin=0;currentRun.player.t=currentRun.player.t||{};currentRun.player.evo=currentRun.player.evo||{};currentRun.player.dashCd=0;currentRun.player.dashT=0;currentRun.player.critMul=currentRun.player.critMul||2;currentRun.player.dashMul=currentRun.player.dashMul||1;currentRun.player.shield=currentRun.player.shield||0;session.heroClass=r.cls;session.world=r.world;currentRun.phase=r.ph;session.mode=r.mode||'hist';currentRun.awaitingIntro=false;currentRun.kills=r.kills||0;currentRun.coins=r.runCoins||0;currentRun.pendingLevelUps=0;clock.time=0;startPhase();showOverlay(null);requireElement('hud').style.display='block';session.screen='play';if(currentRun.pendingLevelUps>0)openLevelUpChoice()}

export function preloadWorldSprites(w: number): void{try{for(const k of WORLD_ENEMY_ROSTERS[w]||[])ensureSpriteLoaded(k);const b=WORLD_BOSSES[w];if(b){ensureSpriteLoaded(b.mini);ensureSpriteLoaded(b.fin)}}catch(e){}}

export function startRun(m?: RunMode, b?: number){if(m==='limbo'){enterLimbo();return}preloadWorldSprites(session.world);m=m||'hist';session.mode=m;if(m!=='hist')session.world=m==='inf'?1:session.world;clearSavedRun();currentRun.player=createRunHero(session.heroClass);currentRun.phase=m==='boss'?(b||5):m==='gold'?3:1;currentRun.kills=0;currentRun.coins=0;clock.time=0;currentRun.pendingLevelUps=0;currentRun.awaitingIntro=true;session.screen='clear';currentRun.damageBySource={};currentRun.damageLogSeconds=0;
 if(m==='hist'){const ub=Math.min(bestPhaseReached(session.world)+1,phasesInWorld()),sp=Math.min(menuState.selectedNode||ub,ub);currentRun.phase=sp;}
 
 const ti={open:`Mundo ${session.world} · ${WORLD_THEMES[session.world][0]}`,hist:STORY_CHAPTERS[session.world].t,boss:'Desafio do chefe',gold:'Masmorra do ouro',inf:'Modo infinito'}[m],tx={open:(session.world>1?'Os monstros daqui são muito mais fortes que os do mundo anterior. ':'')+'O mundo todo é aberto. Ande pra onde quiser: bandos de monstros rondam por aí, acampamentos guardam baús, totens de osso e um caçador perdido esperam por você. Cuidado com a Gangue dos Ogros (☠ no mapa): é forte demais no começo. O covil do chefe fica no norte.<br><br><small>Pra voltar ao acampamento, fique no círculo azul de SAÍDA.</small>',hist:`${currentRun.phase===1?STORY_CHAPTERS[session.world].i+'<br><br>':''}<b>Fase ${currentRun.phase}: ${STORY_CHAPTERS[session.world].n[currentRun.phase-1]}</b><br><i>${STORY_CHAPTERS[session.world].l[currentRun.phase-1]}</i>`,boss:`Você entra direto na sala do ${b===5?'Golem de pedra':'Rei Lich'}, reforçado. Escolha suas 8 cartas e acabe com ele.`,gold:'O cofre do castelo está cheio de guardas. Cada um que cai derruba muito mais moedas.',inf:'Os andares não acabam. A cada 5 andares vem um chefe. Vá o mais longe que conseguir.'}[m];
 if(m==='open'){nextPhase();showWorldIntro();return}
 requireElement('clrt').textContent=ti;requireElement('clrp').innerHTML=tx;requireElement('next').textContent='Entrar';showOverlay('clr')}

export function clearPhase(){if(isInLimbo()){exitLimbo();return}if(currentRun.subArea){const w=!currentRun.exitPortal||!currentRun.exitPortal.mineExit;currentRun.exitPortal=null;exitSubArea(w);return}currentRun.exitPortal=null;if(session.screen!=='play')return;if(session.mode==='open'){finishOpenWorldRun(!!currentRun.levelMap.bossDown);return}incrementQuestCounter('phase');if(session.mode==='hist'){session.save.prog=session.save.prog||{};session.save.prog[session.world]=Math.max(session.save.prog[session.world]||0,currentRun.phase);if(currentRun.phase>=10&&session.world===1)session.save.prog[2]=session.save.prog[2]||0}
 for(const g of currentRun.pickups){if(g.k==='heal')continue;if(g.k==='item'){addToInventory(g.it);continue}if(g.k==='chest'){currentRun.luckyChests++;continue}if(g.k==='xp')gainExperience(g.v*currentRun.player.xpMul);else{const v=Math.floor(g.v*(currentRun.player.coinMul||1)+randomUnit());currentRun.coins+=v;getClassSave().coins+=v}}currentRun.pickups=[];

 const bonus=3*currentRun.phase*session.world;currentRun.coins+=bonus;getClassSave().coins+=bonus;
 if(session.mode==='boss'||session.mode==='gold'){const rw=session.mode==='boss'?60:0;getClassSave().coins+=rw;currentRun.coins+=rw;if(session.mode==='boss')addToInventory(createItem(EQUIP_SLOTS[randomUnit()*3|0],Math.max(2,rollItemRarity(2))));finishRun();clearSavedRun();persistSave();session.screen='win';requireElement('hud').style.display='none';requireElement('wint').textContent=session.mode==='boss'?'Chefe derrotado!':'Cofre saqueado!';requireElement('winp').textContent=session.mode==='boss'?'Você ganhou 60 moedas e um item épico ou melhor. Veja em Herói.':`Você saiu com ${currentRun.coins} moedas.`;requireElement('wins').innerHTML=runStatsHtml();showOverlay('win');return}
 if(currentRun.phase>=phasesInWorld()&&session.mode==='hist'){if(session.world<10&&(session.save.mundo||1)<session.world+1)session.save.mundo=session.world+1;finishRun();clearSavedRun();persistSave();session.screen='win';requireElement('hud').style.display='none';
  requireElement('wint').textContent=`Mundo ${session.world} conquistado!`;
  requireElement('winp').textContent=session.world===1?'O Rei Lich caiu. O Mundo 2, a Cripta gelada, foi desbloqueado: inimigos bem mais fortes te esperam.':'Você limpou a Cripta gelada. Por enquanto é o fim. Mais mundos vêm nas próximas versões.';
  requireElement('wins').innerHTML=runStatsHtml();showOverlay('win');return}
 persistRun(currentRun.phase+1);session.screen='clear';requireElement('clrt').textContent=`Fase ${currentRun.phase} concluída!`;
 requireElement('clrp').innerHTML=`+${bonus} moedas de bônus. Você recupera 25% da vida.<br>Próxima: <b>${session.mode==='inf'?'':'fase '+(currentRun.phase+1)+': '}${phaseDisplayName(currentRun.phase+1)}</b>${session.mode==='hist'?`<br><i>${STORY_CHAPTERS[session.world].l[currentRun.phase]}</i>`:(currentRun.phase+1)%5===0?' · chefe':''}`;showOverlay('clr')}

export function nextPhase(){requireElement('next').textContent='Próxima fase';if(currentRun.awaitingIntro){currentRun.awaitingIntro=false;startPhase();showOverlay(null);requireElement('hud').style.display='block';session.screen='play';return}currentRun.phase++;currentRun.player.hp=Math.min(currentRun.player.maxHp,currentRun.player.hp+currentRun.player.maxHp*.25);startPhase();showOverlay(null);session.screen='play';if(currentRun.pendingLevelUps>0)openLevelUpChoice()}
