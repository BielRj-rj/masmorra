/** Town HUD bar (active quest tracker, controls) and closing NPC dialogue overlays. */


import { TUTORIAL_STEP_HINTS, WORLD_THEMES } from '../data/story';
import { currentNpcQuest, hasQuestReady } from '../game/npc-quests';
import { session } from '../game/session';
import { isTutorialActive, tutorialStep } from '../game/tutorial';
import { tutorialTarget } from '../game/tutorial-flow';
import { bestPhaseReached } from '../game/world-progress';
import { currentZoneQuests } from '../game/zone-quests';
import { hubLocation } from '../world/hub-location';
import { TOWN_DOORS } from '../world/town-layout';
import { TOWN_NPCS } from '../world/town-npcs';
import { dialogueState } from './dialogue-state';
import { getElement, requireElement } from './dom';
import { renderMountButton } from './npc-services';
import { questTrackerHtml, renderContinueButton } from './quest-cards';

export function closeDialogue(){requireElement('tdlg').classList.remove('on');dialogueState.npcId=null;renderTownHud()}

export function renderTownHud(){try{renderMountButton();renderContinueButton();if(hubLocation.room){requireElement('tquest').innerHTML=questTrackerHtml('🏠','Você está em',TOWN_DOORS[hubLocation.room.k].n,0,0,'blue',null,'saia pela porta de baixo');return}if(hubLocation.zone){const b=bestPhaseReached(hubLocation.zone.w);if(hubLocation.zone.gate){session.save.qi=session.save.qi||{};const L=currentZoneQuests(),m=L[session.save.qi['zona1']||0];requireElement('tquest').innerHTML=m?`<b>📜 ${m.t}</b>${Math.min(m.v(),m.n)}/${m.n} · fale com o Kiro`:'<b>📍 Mundo 1 libertado!</b>';return}requireElement('tquest').innerHTML=`<b>📍 ${WORLD_THEMES[hubLocation.zone.w][0]}</b>fase ${Math.min(b,hubLocation.zone.n)}/${hubLocation.zone.n} · volte pelo portal azul`;return}const{m}=currentNpcQuest('rei');let ready=0;for(const id in TOWN_NPCS)if(hasQuestReady(id))ready++;
 requireElement('tquest').innerHTML=(isTutorialActive()&&tutorialStep()>0?questTrackerHtml('📜','Tutorial',TUTORIAL_STEP_HINTS[tutorialStep()],tutorialStep()-1,5,'gold',tutorialTarget()):m?questTrackerHtml('👑','Missão principal',m.t,Math.min(m.v(),m.n),m.n,'violet'):questTrackerHtml('🏆','Reino','Reino libertado!',1,1,'green'))+(ready?`<div class="qrw"><i>🎁</i>${ready} recompensa${ready>1?'s':''} pra pegar<small>procure o ! amarelo</small></div>`:'');
 const nb=document.querySelector<HTMLElement>('#nav [data-t="mapa"]');if(nb){let d=nb.querySelector<HTMLElement>('.ndot');if(!d){d=document.createElement('i');d.className='ndot';(nb.querySelector('svg')&&getComputedStyle(nb).position==='static'?nb:nb).appendChild(d)}d.hidden=!(ready>0);if(getComputedStyle(nb).position==='static')nb.style.position='relative'}}catch(e){console.error(e)}}
