/** Creates enemies scaled to the current episode and picks which enemy type to spawn. */

import type { Enemy } from '../game/legacy-types';

import { ENEMY_STATS, PHASE_SPAWN_TABLES, WORLD_BOSSES, WORLD_ENEMY_ROSTERS } from '../data/enemies';
import { currentRun } from '../game/current-run';
import { randomUnit } from '../game/random';
import { spawnSpriteEffect } from '../game/run-effects';
import { session } from '../game/session';
import { phasesInWorld } from '../game/world-progress';

export function currentEpisode(): number{if(session.mode==='inf')return currentRun.phase;let t=0;for(let w=1;w<session.world;w++)t+=phasesInWorld(w);return currentRun.phase+t}

export function baseEnemyLevel(): number{return 1+(currentEpisode()-1)*4}

export function spawnEnemy(type: string, x: number, y: number, elite?: boolean, lv?: number): Enemy{const __e=createEnemy(type,x,y,elite,lv);if(__e){__e.spT=.45;if(!__e.boss&&currentRun.effects.length<200)spawnSpriteEffect('circle',x,y,Math.max(1.2,__e.r/12),.45)}return __e}

export function createEnemy(type: string, x: number, y: number, elite?: boolean, lv?: number): Enemy{const d=ENEMY_STATS[type as keyof typeof ENEMY_STATS],w2=false,bl=baseEnemyLevel();lv=lv||bl;const dl=lv-bl,ep=currentEpisode(),m=Math.pow(1.24,ep-1)*Math.pow(1.17,dl);
 const e: Enemy={id:currentRun.nextEnemyId++,type,x,y,r:d.r*(elite?1.5:1),hp:d.hp*m*(elite?6:1),spd:d.spd*(w2?1.1:1),dmg:d.dmg*Math.pow(1.09,ep-1)*Math.pow(1.09,dl),xp:d.xp*(elite?5:1)*(1+.15*Math.max(0,dl)),lv:lv+(elite?2:0),elite,hitCd:0,slow:0,stun:0,flash:0,kx:0,ky:0,orbCd:0,thorn:0,atk:1.5+randomUnit()*2,atk2:6,atk3:4,boss:type==='golem'||type==='lich',wind:0};
 if(e.boss){const b=WORLD_BOSSES[session.mode==='inf'?1:session.world]||WORLD_BOSSES[1];e.spr=type==='golem'?b.mini:b.fin;e.bname=type==='golem'?b.mn:b.fn}
 if(!e.boss){e.hp*=2.5;e.dmg*=1.35}if(e.boss)e.hp=d.hp*Math.pow(1.24,ep-1)*.55*(currentRun.player?.8+.03*currentRun.player.lvl:1);e.maxHp=e.hp;currentRun.enemies.push(e);return e}

export function pickEnemyType(): string{const wk=session.mode==='inf'?(((currentRun.phase-1)/3|0)%10)+1:session.world,L=WORLD_ENEMY_ROSTERS[wk];if(L){const pr=session.mode==='inf'?1:Math.min(1,(currentRun.phase-1)/Math.max(1,phasesInWorld()-2));const n=Math.max(3,Math.min(8,3+Math.round(pr*5)));return L[randomUnit()*n|0]}let ph=session.mode==='inf'?((currentRun.phase-1)%9)+1:Math.max(1,Math.round(currentRun.phase*10/phasesInWorld()));if(session.world>=2&&session.mode!=='inf')ph=Math.min(9,ph+Math.min(5,session.world+1)+(currentRun.phase%3)-1);const w=PHASE_SPAWN_TABLES[Math.min(10,Math.max(1,ph))];let s2=0;w.forEach(a=>s2+=a[1]);let r=randomUnit()*s2;for(const a of w){r-=a[1];if(r<=0)return a[0]}return w[0][0]}

export function pickEnemyTypeForTier(ph: number): string{const o=currentRun.phase;currentRun.phase=Math.max(1,Math.min(10,Math.round(ph)));const t=pickEnemyType();currentRun.phase=o;return t}

export function episodeOf(w: number, ph: number): number{let e=ph;for(let k=1;k<w;k++)e+=phasesInWorld(k);return e}
