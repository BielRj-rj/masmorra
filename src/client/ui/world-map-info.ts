/** Info card of the phase selected on the world map. */


import { STORY_CHAPTERS, WORLD_THEMES } from '../data/story';
import { session } from '../game/session';
import { bestPhaseReached, phasesInWorld } from '../game/world-progress';
import { getElement, requireElement } from './dom';
import { menuState } from './menu-state';

export function renderSelectedPhaseInfo(){const best=bestPhaseReached(session.world),n=Math.min(menuState.selectedNode||Math.min(best+1,phasesInWorld()),phasesInWorld()),ST2=STORY_CHAPTERS[session.world];const hs=getElement('hsname');if(!hs)return;hs.textContent=menuState.isWorldLocked?`${WORLD_THEMES[session.world][0]} · ${phasesInWorld()} fases`:`Fase ${n}: ${ST2.n[n-1]}`;if(getElement('htrack'))requireElement('htrack').innerHTML=Array.from({length:10},(_,i)=>`<i class="${i+1===n?'c':i+1<=best?'d':''} ${i===4||i===9?'b':''}">${i===4||i===9?'☠':i+1}</i>`).join('')}
