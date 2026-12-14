/** Enemy behaviour: idle packs, waking a pack up and boss attack patterns. */

import type { Enemy } from '../game/legacy-types';

import { damageHero } from '../combat/damage';
import { spawnEnemy } from '../combat/enemy-spawning';
import { launchEnemyProjectile } from '../combat/projectiles';
import { isEnemyVisible } from '../combat/targeting';
import { RANGED_ENEMY_ATTACKS } from '../data/enemies';
import { clock } from '../game/clock';
import { currentRun } from '../game/current-run';
import { randomUnit } from '../game/random';
import { spawnParticleBurst, spawnSpriteEffect } from '../game/run-effects';
import { view } from '../render/view';
import { clamp, TAU } from '@shared/math';

export function alertEnemyPack(e: Enemy){if(!e.idle)return;for(const o of currentRun.enemies)if(o.idle&&o.pack===e.pack){o.idle=false;o.alert=.8;if(currentRun.damageNumbers.length<80)currentRun.damageNumbers.push({x:o.x,y:o.y-o.r-14,t:.8,v:'!',c:1})}}

export function updateIdleEnemy(e: Enemy, d: number, dt: number): boolean{if((!(e.calm>0)&&d<(e.ag||(RANGED_ENEMY_ATTACKS[e.type]?340:270))&&isEnemyVisible(e))||e.flash>0){alertEnemyPack(e);return false}
 if(!e.wt||e.wt<=0||Math.hypot(e.wx-e.x,e.wy-e.y)<8){e.wt=1.5+randomUnit()*2.5;const a=randomUnit()*TAU,rr=randomUnit()*(e.wr||70);e.wx=e.hx+Math.cos(a)*rr;e.wy=e.hy+Math.sin(a)*rr}e.wt-=dt;
 const dx=e.wx-e.x,dy=e.wy-e.y,dd=Math.hypot(dx,dy)||1;if(dd>8){e.x+=dx/dd*e.spd*.35*dt;e.y+=dy/dd*e.spd*.35*dt}return true}

export function updateBossAttacks(e: Enemy, dt: number, dx: number, dy: number){const half=e.hp<e.maxHp/2;
 if(e.type==='golem'){const m=currentRun.levelMap.rooms[currentRun.levelMap.cur];
  if(e.tele>0){e.tele-=dt;if(e.tele>.35)e.chgA=Math.atan2(dy,dx);if(e.tele<=0){e.chg=half?.75:.6;e.chgHit=0}return}
  if(e.chg>0){e.chg-=dt;const sp=half?660:540,nx=e.x+Math.cos(e.chgA)*sp*dt,ny=e.y+Math.sin(e.chgA)*sp*dt;if(randomUnit()<.5)spawnParticleBurst(e.x,e.y,'#9a8f84',1);
   if(!e.chgHit&&Math.hypot(currentRun.player.x-e.x,currentRun.player.y-e.y)<e.r+currentRun.player.r+8){damageHero(26);e.chgHit=1}
   if(nx<m.x+e.r||nx>m.x+m.w-e.r||ny<m.y+e.r+6||ny>m.y+m.h-e.r*.6){e.chg=0;view.shake=Math.min(14,view.shake+8);spawnSpriteEffect('rock',e.x,e.y-10,3,.6);for(let i=0;i<(half?10:6);i++)launchEnemyProjectile(e.x,e.y,i/(half?10:6)*TAU,170,7,9,'shard')}else{e.x=nx;e.y=ny}return}
  e.atk-=dt;if(e.atk<=0&&e.wind<=0){e.atk=half?2.3:3;e.wind=e.windM=.55;const n=half?2:1;for(let i=0;i<n;i++){const tx=currentRun.player.x+(i?(randomUnit()-.5)*160:0),ty=currentRun.player.y+(i?(randomUnit()-.5)*160:0),fl=half?.95:1.15;currentRun.boulders.push({x0:e.x,y0:e.y-50,x1:tx,y1:ty,t:fl+.25,m:fl+.25,d:.25});currentRun.telegraphs.push({x:tx,y:ty,R:70,t:fl+.25,m:fl+.25,dmg:22,sh:half?10:6})}}
  e.atk2-=dt;if(e.atk2<=0&&e.wind<=0){e.atk2=7.5;e.wind=e.windM=1.1;currentRun.telegraphs.push({x:e.x,y:e.y,R:170,t:1.1,m:1.1,dmg:28,f:e,sw:half?2:1})}
  e.atk3-=dt;if(e.atk3<=0&&e.wind<=0){e.atk3=half?7:9;e.tele=.9;e.chgA=Math.atan2(dy,dx)}
  if(half){e.atk4=(e.atk4??3)-dt;if(e.atk4<=0){e.atk4=9;for(let i=0;i<6;i++){const a=randomUnit()*TAU,r=40+randomUnit()*200;currentRun.telegraphs.push({x:clamp(currentRun.player.x+Math.cos(a)*r,m.x+30,m.x+m.w-30),y:clamp(currentRun.player.y+Math.sin(a)*r,m.y+40,m.y+m.h-30),R:55,t:1.1+i*.12,m:1.1+i*.12,dmg:16,fall:1})}}}}
 else{e.atk-=dt;if(e.atk<=0){e.atk=half?2:2.8;const n=half?18:12;for(let i=0;i<n;i++)launchEnemyProjectile(e.x,e.y-20,i/n*TAU+clock.time,170,9,10,'skull')}
  e.atk2-=dt;if(e.atk2<=0){e.atk2=7;for(let i=0;i<5;i++){const a=i/5*TAU,x2=e.x+Math.cos(a)*70,y2=e.y+Math.sin(a)*70;spawnEnemy('esq',x2,y2,false);spawnSpriteEffect('circle',x2,y2,2.4,.6);spawnSpriteEffect('flamg',x2,y2-14,1.6,.5)}}
  e.atk3-=dt;if(e.atk3<=0){e.atk3=4;const a=Math.atan2(dy,dx);for(let i=-1;i<=1;i++)launchEnemyProjectile(e.x,e.y-20,a+i*.2,250,9,12,'skull')}}}
