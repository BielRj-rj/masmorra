/** Starts a phase: clears the run arrays and builds the open world, exploration level or corridor. */


import { view } from '../render/view';
import { phaseDisplayName } from '../ui/run-announcements';
import { renderPhaseDots, showBanner } from '../ui/run-hud';
import { buildCorridorLevel, buildExplorationLevel, populateExplorationLevel, startRoomWave } from '../world/dungeon-generation';
import { buildOpenWorld, populateOpenWorld } from '../world/open-world';
import { currentRun } from './current-run';
import { session } from './session';
import { phasesInWorld } from './world-progress';
import type { LevelRoom } from './legacy-types';

export function startPhase(){currentRun.minions=[];currentRun.hazardZones=[];currentRun.enemies=[];currentRun.projectiles=[];currentRun.enemyProjectiles=[];currentRun.pickups=[];currentRun.telegraphs=[];currentRun.delayedStrikes=[];currentRun.effects=[];currentRun.shockwaves=[];currentRun.boulders=[];currentRun.boss=null;currentRun.bossSpawned=false;currentRun.clearTimer=0;
 currentRun.isBossPhase=session.mode==='boss'||(currentRun.phase%5===0||currentRun.phase===phasesInWorld())&&session.mode!=='gold';currentRun.phaseTime=40;currentRun.bossTimer=1.5;currentRun.spawnTimer=1;
 for(const k in currentRun.player.ab)currentRun.player.t[k]=.4;currentRun.enemyQuota=currentRun.isBossPhase?0:Math.round((20+7.5*currentRun.phase)*(session.world===2?1.3:1));currentRun.exitPortal=null;
 currentRun.isExploration=!currentRun.isBossPhase;
 if(currentRun.isExploration&&session.mode==='open'){buildOpenWorld();currentRun.player.x=currentRun.levelMap.home.x;currentRun.player.y=currentRun.levelMap.home.y;view.camera.x=currentRun.player.x;view.camera.y=currentRun.player.y;populateOpenWorld();renderPhaseDots();return}
 if(currentRun.isExploration){buildExplorationLevel();const m0=currentRun.levelMap.rooms[currentRun.levelMap.start];currentRun.player.x=m0.x+m0.w/2;currentRun.player.y=m0.y+m0.h/2;view.camera.x=currentRun.player.x;view.camera.y=currentRun.player.y;populateExplorationLevel();const na=currentRun.levelMap.rooms.filter((m: LevelRoom)=>m.arena).length;
  showBanner(`${session.mode==='inf'?'':'Fase '+currentRun.phase+': '}${phaseDisplayName(currentRun.phase)}`,`Explore · Vença ${na>1?'as '+na+' arenas':'a arena'} e o guardião`);renderPhaseDots();return}
 buildCorridorLevel();const n=currentRun.levelMap.rooms.length;currentRun.levelMap.rooms.forEach((m: LevelRoom,i: number)=>m.q=Math.floor(currentRun.enemyQuota/n)+(i===n-1?currentRun.enemyQuota%n:0));const m0=currentRun.levelMap.rooms[0];currentRun.player.x=m0.x+m0.w/2;currentRun.player.y=m0.y+m0.h-50;view.camera.x=currentRun.player.x;view.camera.y=currentRun.player.y;startRoomWave(0);
 showBanner(`${session.mode==='inf'?'':'Fase '+currentRun.phase+': '}${phaseDisplayName(currentRun.phase)}`,currentRun.isBossPhase?'Chefe!':`Sala 1 de ${n}`);renderPhaseDots()}
