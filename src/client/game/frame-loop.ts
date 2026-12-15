import { hideCombat3D, renderCombat3D } from '../render3d/combat3d';
/** Main requestAnimationFrame loop tying the fixed-timestep simulation clock to rendering and HUD ticks. */


import { drawCombatScene } from '../render/combat-scene';
import { renderMenuPortraits } from '../render/portraits';
import { updateCombatHud } from '../ui/combat-hud';
import { recordFpsFrame } from '../ui/fps-meter';
import { getElement, requireElement } from '../ui/dom';
import { menuState } from '../ui/menu-state';
import { hubLocation } from '../world/hub-location';
import { townHero } from '../world/town-state';
import { getClassSave } from './character-save';
import { frameTimers } from './frame-timers';
import { createFixedStepController } from './loop';
import { persistRun, persistSave } from './save-storage';
import { getLimboTimeScale, isInLimbo } from '../limbo/limbo-session';
import { SIMULATION_STEP_SECONDS } from './clock';
import { session } from './session';
import { stepCombatSimulation } from './simulation-step';

export const simulationClock=createFixedStepController(SIMULATION_STEP_SECONDS,0.05,(fixedDt)=>{
  if(session.screen==='play'){stepCombatSimulation(fixedDt*getLimboTimeScale());if(!isInLimbo()){frameTimers.autosaveCountdown-=fixedDt;if(frameTimers.autosaveCountdown<=0&&session.screen==='play'){frameTimers.autosaveCountdown=2;getClassSave().loc='run';persistRun()}}}
  else if(session.screen==='menu'&&session.heroClass&&session.save.chars&&session.save.chars.length&&!requireElement('cc').classList.contains('on')){frameTimers.autosaveCountdown-=fixedDt;if(frameTimers.autosaveCountdown<=0){frameTimers.autosaveCountdown=3;const o=getClassSave();if(menuState.tab==='mapa'&&!hubLocation.room&&!hubLocation.zone){o.tpos=[townHero.x|0,townHero.y|0]}o.loc='town';persistSave()}}
});

export function runMainLoop(ts: number){recordFpsFrame(ts);const dt=Math.min(.05,(ts-frameTimers.lastFrameTimestamp)/1000||0);frameTimers.lastFrameTimestamp=ts;
 try{simulationClock.step(dt);if(session.screen==='menu'){hideCombat3D();renderMenuPortraits(ts/1000)}else{drawCombatScene(ts);renderCombat3D()}frameTimers.hudRefreshCountdown-=dt;if(frameTimers.hudRefreshCountdown<=0){frameTimers.hudRefreshCountdown=.06;updateCombatHud()}}catch(err){console.error(err)}
 requestAnimationFrame(runMainLoop)}
