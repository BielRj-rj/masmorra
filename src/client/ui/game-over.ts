/** The "you fell" screen at the end of a lost run. */


import { currentRun } from '../game/current-run';
import { finishRun, runStatsHtml } from '../game/run-end';
import { clearSavedRun, persistSave } from '../game/save-storage';
import { session } from '../game/session';
import { getElement, requireElement } from './dom';
import { isInLimbo } from '../limbo/limbo-session';
import { showOverlay } from './overlays';

export function showGameOverScreen(){if(isInLimbo()){if(currentRun.player)currentRun.player.hp=currentRun.player.maxHp;return}session.screen='over';finishRun();clearSavedRun();persistSave();requireElement('hud').style.display='none';requireElement('overp').textContent=`${session.mode==='inf'?'Andar '+currentRun.phase:session.mode==='hist'?'Mundo '+session.world+' · fase '+currentRun.phase:'Desafio'}. XP, itens e moedas que você pegou ficam com você.`;requireElement('overs').innerHTML=runStatsHtml();showOverlay('over')}
