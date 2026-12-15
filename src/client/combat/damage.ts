/** Damage in both directions: hits and kills on enemies, area explosions and damage taken by the hero. */

import { adminDebug } from '../game/admin-debug';
import type { Enemy, MapFeature } from '../game/legacy-types';

import { playSfx } from '../audio/sound-engine';
import { ENEMY_PARTICLE_COLORS } from '../data/enemies';
import { EQUIP_SLOTS } from '../data/items';
import { addChestKeys } from '../game/character-save';
import { currentRun } from '../game/current-run';
import { createItem, rollItemRarity } from '../game/item-factory';
import { incrementQuestCounter } from '../game/quest-counters';
import { randomUnit } from '../game/random';
import { spawnParticleBurst, spawnSpriteEffect } from '../game/run-effects';
import { session } from '../game/session';
import { spawnExplosionEffect } from '../render/impact-effects';
import { view } from '../render/view';
import { showBanner } from '../ui/run-hud';
import { openExitPortal } from '../world/exit-portal';
import { worldCounterSuffix } from '../world/open-world';
import { baseEnemyLevel, spawnEnemy } from './enemy-spawning';
import { notifyHeroDefeated } from './hero-defeat';
import { isInLimbo, recordLimboDummyHit } from '../limbo/limbo-session';
import { distanceBetween, TAU } from '@shared/math';

/** Set while a corpse explosion resolves, so its kills cannot chain into more corpse explosions. */
let isCorpseExplosionChaining = false;

export function damageHero(d: number){if(session.screen!=='play'||currentRun.player.dashT>0||currentRun.player.skInv>0||adminDebug.invulnerable)return;d*=(1-currentRun.player.armor);if(currentRun.player.shield>0){const a=Math.min(currentRun.player.shield,d);currentRun.player.shield-=a;d-=a;if(d<=0)return}currentRun.player.hp-=d;currentRun.player.hurt=.3;currentRun.player.hurtK=.18;view.shake=Math.min(12,view.shake+5);playSfx('hurt');if(currentRun.damageNumbers.length<80)currentRun.damageNumbers.push({x:currentRun.player.x+(randomUnit()-.5)*16,y:currentRun.player.y-46,t:.9,v:'-'+Math.max(1,Math.round(d)),pd:1,dx:(randomUnit()-.5)});for(let i=0;i<10&&currentRun.particles.length<450;i++){const a=randomUnit()*TAU,v=60+randomUnit()*120;currentRun.particles.push({x:currentRun.player.x,y:currentRun.player.y-18,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,t:.45,m:.45,c:i%2?'#ff4a4a':'#ffd0d0',s:3})}if(currentRun.player.hp<=0){if(currentRun.player.revive&&!currentRun.player.revived){currentRun.player.revived=1;currentRun.player.hp=currentRun.player.maxHp*.3;showBanner('Segunda chance!','');spawnParticleBurst(currentRun.player.x,currentRun.player.y,'#fff3a0',30);for(const e of currentRun.enemies)if(!e.dead&&distanceBetween(e,currentRun.player)<200){e.stun=1.5}return}currentRun.player.hp=0;notifyHeroDefeated()}}

export function damageEnemy(e: Enemy, base: number, kb?: number){if(e.dead)return;let d=base*(currentRun.player.amb&&currentRun.player.skInv<2.3?(currentRun.player.amb=0,spawnParticleBurst(e.x,e.y,'#b07cff',22),3):1)*currentRun.player.dmg*(currentRun.player.bDmg>0?1.4:1)*(e.mark>0?3:1)*(e.curse>0?1.5:1);if(currentRun.player.exe&&e.hp<e.maxHp*.3)d*=1+.3*currentRun.player.exe;if(currentRun.player.giant&&(e.elite||e.boss))d*=1+.25*currentRun.player.giant;if(currentRun.player.stack>0&&currentRun.player.stackT>0)d*=1+.01*currentRun.player.stack;const c=randomUnit()<currentRun.player.crit+(currentRun.player.bCrit>0?.6:0);if(c){d*=currentRun.player.critMul||2;spawnSpriteEffect('spark',e.x,e.y-e.r,1.4,.25);if(currentRun.player.burn){e.burn=3;e.burnD=Math.max(e.burnD||0,d*.12*currentRun.player.burn)}}if(currentRun.player.chill&&randomUnit()<.15*currentRun.player.chill)e.slow=1.5;{const k=currentRun.damageSource||'outros';currentRun.damageBySource[k]=(currentRun.damageBySource[k]||0)+Math.min(d,Math.max(0,e.hp))}if(e.dummy){recordLimboDummyHit(e,d);e.flash=.08;if(currentRun.damageNumbers.length<70)currentRun.damageNumbers.push({x:e.x+(randomUnit()-.5)*14,y:e.y-e.r,t:.7,v:Math.round(d),c});playSfx(c?'crit':'attack',{volume:c?1:.65});return}e.hp-=d;e.flash=.08;if(currentRun.effects.length<200&&randomUnit()<.35)spawnSpriteEffect('psp',e.x+(randomUnit()-.5)*e.r,e.y-e.r*.6,1.6,.18,randomUnit()*TAU);
 if(currentRun.player.ls)currentRun.player.hp=Math.min(currentRun.player.maxHp,currentRun.player.hp+d*currentRun.player.ls);
 if(currentRun.damageNumbers.length<70)currentRun.damageNumbers.push({x:e.x+(randomUnit()-.5)*14,y:e.y-e.r,t:.7,v:Math.round(d),c});
 if(kb&&!e.boss){const a=Math.atan2(e.y-currentRun.player.y,e.x-currentRun.player.x);e.kx+=Math.cos(a)*kb*7;e.ky+=Math.sin(a)*kb*7}
 playSfx(c?'crit':'attack',{volume:c?1:.65});
 if(e.hp<=0)killEnemy(e)}

export function killEnemy(e: Enemy){if(e.dummy)return;if(e.type==='ore'){e.dead=true;const n=e.gem?1:2+(randomUnit()*2|0);for(let i=0;i<n;i++)currentRun.pickups.push({x:e.x+(randomUnit()-.5)*30,y:e.y+(randomUnit()-.5)*20,k:e.gem?'gem':'ore',v:1});for(let i=0;i<10&&currentRun.particles.length<300;i++){const a=randomUnit()*TAU,v=60+randomUnit()*120;currentRun.particles.push({x:e.x,y:e.y-14,vx:Math.cos(a)*v,vy:Math.sin(a)*v-50,t:.5,m:.5,c:e.gem?'#5ad1ff':'#8a8792',s:4})}view.shake=Math.min(8,view.shake+2);playSfx('coin',{volume:.8});return}e.dead=true;playSfx(e.boss||e.elite?'elite_kill':'kill');if(currentRun.corpses.length<40)currentRun.corpses.push({e,t:.4});{const DC: Record<string, string>={slime:'#5aff7a',bee:'#ffd23f',eye:'#ff6a8a',ghost:'#cfe8ff',flor:'#7dff6a',bat:'#a07ad0',snake:'#9acd32'};const c=DC[e.type]||'#e8e0d0';for(let i=0;i<(e.elite?16:7)&&currentRun.particles.length<300;i++){const a=randomUnit()*TAU,v=60+randomUnit()*140;currentRun.particles.push({x:e.x,y:e.y-e.r,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,t:.5,m:.5,c,s:3+randomUnit()*2})}if(e.elite){view.shake=Math.min(12,view.shake+5);spawnSpriteEffect('flam',e.x,e.y-e.r,e.r/9,.5)}}if(currentRun.player&&currentRun.player.combo){currentRun.player.stack=Math.min(20*currentRun.player.combo,(currentRun.player.stack||0)+1);currentRun.player.stackT=5}spawnSpriteEffect('spirit',e.x,e.y-e.r,Math.max(1.2,e.r/14),.35);currentRun.kills++;if(isInLimbo()){spawnParticleBurst(e.x,e.y,ENEMY_PARTICLE_COLORS[e.type],e.boss?40:8);if(e.boss){currentRun.boss=null;view.shake=14}return}incrementQuestCounter('kill');incrementQuestCounter('t_'+e.type);if(session.mode==='open')incrementQuestCounter('okill'+worldCounterSuffix());incrementQuestCounter('kw'+session.world);incrementQuestCounter('k_'+session.heroClass);if(e.elite)incrementQuestCounter('elite');if(e.boss){incrementQuestCounter('boss');incrementQuestCounter('b_'+session.heroClass)}if(e.type==='slime'&&!e.small){for(let i=0;i<2;i++){const s2=spawnEnemy('slime',e.x+(i?14:-14),e.y,false);s2.small=1;s2.r*=.65;s2.hp=s2.maxHp=s2.hp*.4;s2.xp=1;s2.spd*=1.25}}currentRun.pickups.push({x:e.x,y:e.y,v:e.xp,k:'xp'});
 const nc=e.boss?15:e.elite?3:randomUnit()<(session.mode==='gold'?.5:.03)?(session.mode==='gold'?2:1):0;if(e.boss||(e.elite&&randomUnit()<.15))currentRun.pickups.push({x:e.x+20,y:e.y,v:1,k:'chest'});if(randomUnit()<(e.elite?1:.025))currentRun.pickups.push({x:e.x,y:e.y,v:25,k:'heal'});for(let i=0;i<nc;i++)currentRun.pickups.push({x:e.x+(randomUnit()-.5)*40,y:e.y+(randomUnit()-.5)*40,v:1,k:'coin'});
 {currentRun.dropLevel=Math.max(1,(e.lv||baseEnemyLevel())+(e.boss?3:0));const camp=currentRun.isExploration&&currentRun.levelMap.camps&&currentRun.levelMap.camps.some((c: MapFeature)=>c.pk===e.pack),ch=e.boss?1:e.elite?.35:camp?.25:.015*(1+Math.max(0,(e.lv||1)-currentRun.player.lvl)*.15);if(randomUnit()<ch)currentRun.pickups.push({x:e.x-20,y:e.y,v:1,k:'item',it:createItem(EQUIP_SLOTS[randomUnit()*3|0],rollItemRarity(e.boss||camp?2:1))});if(e.boss){currentRun.pickups.push({x:e.x+30,y:e.y+20,v:1,k:'item',it:createItem(EQUIP_SLOTS[randomUnit()*3|0],rollItemRarity(2))});addChestKeys(1,1);if(session.mode==='boss'||randomUnit()<.25)addChestKeys(2,1)}}
 if(currentRun.player.ab.cadaver&&!e.boss&&!isCorpseExplosionChaining&&randomUnit()<(.2+.1*currentRun.player.ab.cadaver)*(currentRun.player.evo.cadaver?2:1)){isCorpseExplosionChaining=true;explodeAt(e.x,e.y,60*currentRun.player.area,(15+6*currentRun.player.ab.cadaver)*(currentRun.player.evo.cadaver?1.5:1),'#9be07a');isCorpseExplosionChaining=false}
 spawnParticleBurst(e.x,e.y,ENEMY_PARTICLE_COLORS[e.type],e.boss?40:8);
 if(e.boss){currentRun.boss=null;openExitPortal();view.shake=14;currentRun.enemies.forEach(o=>{if(!o.dead){o.dead=true;spawnParticleBurst(o.x,o.y,ENEMY_PARTICLE_COLORS[o.type],4)}})}}

export function explodeAt(x: number, y: number, Rr: number, dmg: number, col?: string){for(const e of currentRun.enemies)if(!e.dead&&Math.hypot(e.x-x,e.y-y)<Rr+e.r)damageEnemy(e,dmg,6);currentRun.effects.push({k:'ring',x,y,R:Rr,t:.35,m:.35,c:col||'#ff9a3c',fill:true});if(col==='#fff3a0'){spawnSpriteEffect('circle',x,y,Rr/11,.4);spawnSpriteEffect('spark',x,y-10,Rr/14,.35)}else spawnExplosionEffect(x,y,Rr,col);spawnParticleBurst(x,y,col||'#ffb347',10)}
