/** Mines and side dungeons entered from the open world. */

import type { MapFeature } from '../game/legacy-types';
import type { CraftingMaterials } from '../game/character-save';

import { baseEnemyLevel, pickEnemyTypeForTier, createEnemy } from '../combat/enemy-spawning';
import { EQUIP_SLOTS } from '../data/items';
import { addChestKeys, addToInventory, getClassSave, getCraftingMaterials } from '../game/character-save';
import { currentRun } from '../game/current-run';
import { createItem, rollItemRarity } from '../game/item-factory';
import { incrementQuestCounter } from '../game/quest-counters';
import { randomUnit, mulberry32 } from '../game/random';
import { phasesInWorld } from '../game/world-progress';
import { view } from '../render/view';
import { showBanner, renderPhaseDots } from '../ui/run-hud';
import { buildExplorationLevel, populateExplorationLevel, spawnEnemyPack } from './dungeon-generation';

export function updateSubAreaEntrances(dt: number){if(currentRun.subArea||!currentRun.levelMap.ents)return;for(const en of currentRun.levelMap.ents){if(en.done){en.t=0;continue}const d=Math.hypot(currentRun.player.x-en.x,currentRun.player.y-(en.y+20));if(d<46&&!currentRun.enemies.some(e=>!e.dead&&!e.idle&&Math.hypot(e.x-currentRun.player.x,e.y-currentRun.player.y)<260)){en.t+=dt/1.2;if(en.t>=1){en.t=0;enterSubArea(en)}}else en.t=0}}

export function enterSubArea(en: MapFeature){currentRun.subArea={en,stash:{LV:currentRun.levelMap,E:currentRun.enemies,G:currentRun.pickups,MIN:currentRun.minions,x:currentRun.player.x,y:currentRun.player.y+70,phase:currentRun.phase}};currentRun.enemies=[];currentRun.pickups=[];currentRun.projectiles=[];currentRun.enemyProjectiles=[];currentRun.minions=[];currentRun.delayedStrikes=[];currentRun.exitPortal=null;currentRun.clearTimer=0;
 currentRun.phase=Math.min(phasesInWorld(),Math.max(1,Math.round(1+en.dep*.8))+(en.k==='dg'?1:0));buildExplorationLevel();currentRun.levelMap.sub=en.k;const m0=currentRun.levelMap.rooms[currentRun.levelMap.start];currentRun.player.x=m0.x+m0.w/2;currentRun.player.y=m0.y+m0.h/2;view.camera.x=currentRun.player.x;view.camera.y=currentRun.player.y;
 if(en.k==='dg'){populateExplorationLevel();showBanner('Masmorra','Vença as arenas e o guardião · baú épico no fim')}
 else{currentRun.levelMap.pk=0;currentRun.levelMap.packs=[];currentRun.levelMap.camps=[];currentRun.levelMap.obs=[];currentRun.levelMap.props=[];currentRun.levelMap.mine=true;for(const m of currentRun.levelMap.rooms)m.arena=false;const r=mulberry32(Date.now()&4095);for(const m of currentRun.levelMap.rooms){const n=m.id===currentRun.levelMap.start?2:5+(r()*3|0);for(let i=0;i<n;i++){const e=createEnemy('ore',m.x+60+r()*(m.w-120),m.y+70+r()*(m.h-120),false);e.idle=false;e.gem=r()<.22;e.hp=e.maxHp=e.hp*(e.gem?2:1)}if(m.id!==currentRun.levelMap.start&&r()<.7){const L=[];const c={x:m.x+m.w/2,y:m.y+m.h/2};for(let i=0;i<4;i++)L.push({type:pickEnemyTypeForTier(currentRun.phase),x:c.x+(r()-.5)*200,y:c.y+(r()-.5)*150,el:i===0,lv:baseEnemyLevel()+1});spawnEnemyPack(m,L,{wr:60,ag:220})}}
  currentRun.exitPortal={x:m0.x+m0.w/2,y:m0.y+m0.h/2+150,t:0,mineExit:1};currentRun.levelMap.left=false;showBanner('Mina','Ataque os veios pra minerar · volte pelo portal pra sair')}
 renderPhaseDots()}

export function exitSubArea(won: boolean){const en=currentRun.subArea.en,st0=currentRun.subArea.stash;for(const g of currentRun.pickups){if(g.k==='item'){addToInventory(g.it);continue}if(g.k==='coin'){const v=Math.floor(g.v*(currentRun.player.coinMul||1)+randomUnit());currentRun.coins+=v;getClassSave().coins+=v}if(g.k==='ore'||g.k==='gem'){getCraftingMaterials()[g.k as keyof CraftingMaterials]++}}
 currentRun.levelMap=st0.LV;currentRun.enemies=st0.E;currentRun.pickups=st0.G;currentRun.minions=st0.MIN;currentRun.phase=st0.phase;currentRun.player.x=st0.x;currentRun.player.y=st0.y;view.camera.x=currentRun.player.x;view.camera.y=currentRun.player.y;currentRun.projectiles=[];currentRun.enemyProjectiles=[];currentRun.delayedStrikes=[];currentRun.exitPortal=null;currentRun.clearTimer=0;currentRun.subArea=null;en.done=true;
 if(won&&en.k==='dg'){currentRun.pickups.push({x:currentRun.player.x+30,y:currentRun.player.y,v:1,k:'chest'},{x:currentRun.player.x-30,y:currentRun.player.y,k:'item',it:createItem(EQUIP_SLOTS[randomUnit()*3|0],Math.max(2,rollItemRarity(2)))});for(let i=0;i<25;i++)currentRun.pickups.push({x:currentRun.player.x+(randomUnit()-.5)*120,y:currentRun.player.y+(randomUnit()-.5)*80,v:1,k:'coin'});addChestKeys(1,1);incrementQuestCounter('dungeon');showBanner('Masmorra vencida!','Baú, item épico+ e chave rara')}else showBanner(en.k==='mine'?'Saiu da mina':'Saiu da masmorra',en.k==='mine'?`Minério: ${getCraftingMaterials().ore} · Cristais: ${getCraftingMaterials().gem}`:'')
 renderPhaseDots()}
