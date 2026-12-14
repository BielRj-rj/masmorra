/** Per-tick world updates for Open World and Exploration dungeon modes. */


import type { LevelRoom, MapFeature } from '../game/legacy-types';
import { playSfx } from '../audio/sound-engine';
import { baseEnemyLevel, spawnEnemy } from '../combat/enemy-spawning';
import { EQUIP_SLOTS } from '../data/items';
import { addChestKeys, getClassSave } from '../game/character-save';
import { currentRun } from '../game/current-run';
import { createItem, rollItemRarity } from '../game/item-factory';
import { incrementQuestCounter } from '../game/quest-counters';
import { randomUnit } from '../game/random';
import { spawnParticleBurst, spawnSpriteEffect } from '../game/run-effects';
import { clearPhase } from '../game/run-flow';
import { session } from '../game/session';
import { view } from '../render/view';
import { showBanner } from '../ui/run-hud';
import { updatePacksAndCamps } from './dungeon-generation';
import { openExitPortal } from './exit-portal';
import { isInsideRoom } from './level-collision';
import { worldCounterSuffix } from './open-world';
import { updateSubAreaEntrances } from './sub-areas';

export function tickOpenWorld(dt: number){updatePacksAndCamps(dt);updateSubAreaEntrances(dt);if(currentRun.subArea||!currentRun.levelMap.open)return;
 for(const m of currentRun.levelMap.rooms){if(isInsideRoom(m,currentRun.player.x,currentRun.player.y,40))currentRun.levelMap.cur=m.id;if(!m.seen&&isInsideRoom(m,currentRun.player.x,currentRun.player.y,-160)){m.seen=true;if(m.id===currentRun.levelMap.bossR)showBanner(session.world===1?'Covil do Rei Lich':'Covil do Lich Ancião','Chegue perto do altar se tiver coragem');else if(currentRun.levelMap.gang.includes(m.id))showBanner('⚠ Gangue dos Ogros','Muito mais fortes que você. Fuja se precisar!')}}
 for(const t of currentRun.levelMap.totems){if(t.done)continue;const d=Math.hypot(currentRun.player.x-t.x,currentRun.player.y-t.y);if(d<60){const alive=currentRun.enemies.some(e=>!e.dead&&e.pack===t.pk);if(alive){if(!t.warn){t.warn=1;showBanner('Totem protegido','Derrote os guardas primeiro')}}else{t.t+=dt;if(t.t>1){t.done=true;incrementQuestCounter('totem'+worldCounterSuffix());spawnParticleBurst(t.x,t.y,'#b07cff',30);spawnSpriteEffect('spark',t.x,t.y-30,3,.5);view.shake=6;const n=currentRun.levelMap.totems.filter((x: MapFeature)=>x.done).length;showBanner('Totem destruído!',`${n}/3 neste mapa`)}}}else t.t=0}
 const hu=currentRun.levelMap.hunter;if(hu&&!hu.done&&Math.hypot(currentRun.player.x-hu.x,currentRun.player.y-hu.y)<60){if(currentRun.enemies.some(e=>!e.dead&&e.pack===hu.pk)){if(!hu.warn){hu.warn=1;showBanner('Caçador cercado!','Derrote os monstros em volta dele')}}else{hu.done=true;incrementQuestCounter('rescue'+worldCounterSuffix());spawnParticleBurst(hu.x,hu.y,'#7dff8a',24);showBanner('Caçador resgatado!','"Valeu, herói! Vou contar pro Batedor Kiro."');getClassSave().coins+=80;currentRun.coins+=80}}
 for(const g of currentRun.levelMap.gangPk){if(g.done)continue;if(!currentRun.enemies.some(e=>!e.dead&&e.pack===g.pk)){g.done=true;incrementQuestCounter('gang'+worldCounterSuffix());incrementQuestCounter('gangall');showBanner('Gangue eliminada!','Os ogros não vão mais incomodar');addChestKeys(1,1);for(let i=0;i<20;i++)currentRun.pickups.push({x:g.x+(randomUnit()-.5)*120,y:g.y+(randomUnit()-.5)*90,v:1,k:'coin'});currentRun.pickups.push({x:g.x,y:g.y,k:'item',it:createItem(EQUIP_SLOTS[randomUnit()*3|0],Math.max(2,rollItemRarity(2)))})}}
 if(!currentRun.levelMap.bossOn&&!currentRun.levelMap.bossDown&&Math.hypot(currentRun.player.x-currentRun.levelMap.bossC.x,currentRun.player.y-currentRun.levelMap.bossC.y)<280){currentRun.levelMap.bossOn=true;currentRun.boss=spawnEnemy('lich',currentRun.levelMap.bossC.x,currentRun.levelMap.bossC.y-60,false,baseEnemyLevel()+16);spawnSpriteEffect('circle',currentRun.boss.x,currentRun.boss.y,7,.9);spawnSpriteEffect('aura',currentRun.boss.x,currentRun.boss.y-30,5,.9);showBanner('Rei Lich','Chefão do Mundo 1!');view.shake=10;playSfx('boss_warn')}
 const dh=Math.hypot(currentRun.player.x-currentRun.levelMap.home.x,currentRun.player.y-currentRun.levelMap.home.y);if(dh>160)currentRun.levelMap.left=true;if(dh<70&&currentRun.levelMap.left&&!currentRun.enemies.some(e=>!e.dead&&!e.idle&&Math.hypot(e.x-currentRun.player.x,e.y-currentRun.player.y)<320)){currentRun.levelMap.homeT+=dt;if(currentRun.levelMap.homeT>=1.6){currentRun.levelMap.homeT=0;clearPhase()}}else currentRun.levelMap.homeT=0}

export function tickExploration(dt: number){if(currentRun.levelMap.open){tickOpenWorld(dt);return}if(currentRun.levelMap.mine){updatePacksAndCamps(dt);for(const m of currentRun.levelMap.rooms)if(!m.seen&&isInsideRoom(m,currentRun.player.x,currentRun.player.y,-30))m.seen=true;for(const c of currentRun.levelMap.cors)if(!c.seen&&(currentRun.levelMap.rooms[c.a].seen||currentRun.levelMap.rooms[c.b].seen))c.seen=true;for(const m of currentRun.levelMap.rooms)if(isInsideRoom(m,currentRun.player.x,currentRun.player.y,10))currentRun.levelMap.cur=m.id;return}updatePacksAndCamps(dt);for(const m of currentRun.levelMap.rooms)if(!m.seen&&isInsideRoom(m,currentRun.player.x,currentRun.player.y,-30)){m.seen=true;if(m.arena&&!m.done)showBanner('Arena!','Entre no círculo pra começar a horda');else if(m.id===currentRun.levelMap.exit)showBanner('Sala do guardião','Derrote o guardião pra abrir o portal')}
 for(const c of currentRun.levelMap.cors)if(!c.seen&&(currentRun.levelMap.rooms[c.a].seen||currentRun.levelMap.rooms[c.b].seen))c.seen=true;
 const cm=currentRun.levelMap.rooms[currentRun.levelMap.cur];
 if(cm&&cm.arenaOn){if(cm.k>=cm.q&&!currentRun.enemies.some(e=>!e.dead&&!e.idle&&isInsideRoom(cm,e.x,e.y,-40))){cm.arenaOn=false;cm.done=true;incrementQuestCounter('arena');for(const c of currentRun.levelMap.cors)if(c.a===cm.id||c.b===cm.id)c.open=true;currentRun.pickups.push({x:cm.x+cm.w/2,y:cm.y+cm.h/2,v:1,k:'chest'});for(const g of currentRun.pickups)g.pull=1;const a=currentRun.levelMap.rooms.filter((m: LevelRoom)=>m.arena),d=a.filter((m: LevelRoom)=>m.done).length;if(randomUnit()<.35)addChestKeys(0,1);showBanner('Arena vencida!',`Arenas ${d}/${a.length} · o portão abriu`)}}
 else for(const m of currentRun.levelMap.rooms)if(m.arena&&!m.done&&!m.arenaOn&&Math.hypot(currentRun.player.x-(m.x+m.w/2),currentRun.player.y-(m.y+m.h/2))<120){m.arenaOn=true;currentRun.levelMap.cur=m.id;m.k=0;m.q=Math.round(10+4*currentRun.phase);for(const c of currentRun.levelMap.cors)if(c.a===m.id||c.b===m.id)c.open=false;currentRun.spawnTimer=.3;view.shake=8;showBanner('Horda!','Sobreviva e mate todos');break}
 if(!currentRun.levelMap.guardDone&&!currentRun.enemies.some(e=>!e.dead&&e.guard)){currentRun.levelMap.guardDone=true;const a=currentRun.levelMap.rooms.filter((m: LevelRoom)=>m.arena);if(a.every((m: LevelRoom)=>m.done))openExitPortal();else showBanner('Guardião derrotado!',`Falta vencer ${a.length-a.filter((m: LevelRoom)=>m.done).length>1?'as arenas':'a arena'}`)}
 else if(currentRun.levelMap.guardDone&&!currentRun.exitPortal&&currentRun.levelMap.rooms.every((m: LevelRoom)=>!m.arena||m.done))openExitPortal()}
