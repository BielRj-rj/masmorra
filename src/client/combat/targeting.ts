/** Finds what the hero can hit: line of sight, visibility, nearest enemies and attack range. */

import type { Enemy, LevelRoom } from '../game/legacy-types';

import { CLASS_BASE_STATS } from '../data/progression';
import { clock } from '../game/clock';
import { currentRun } from '../game/current-run';
import { getSubclassAbility } from '../game/subclasses';
import { view } from '../render/view';
import { isInsideRoom, isWalkable } from '../world/level-collision';

export function hasLineOfSight(x0: number, y0: number, x1: number, y1: number): boolean{const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d/22);for(let i=1;i<n;i++){const k=i/n;if(!isWalkable(x0+(x1-x0)*k,y0+(y1-y0)*k,0,true))return false}return true}

export function isEnemyVisible(e: Enemy): boolean{if(!currentRun.player)return true;if(Math.hypot(e.x-currentRun.player.x,e.y-currentRun.player.y)>(currentRun.levelMap.open?320:300))return false;if(Math.abs(e.x-view.camera.x)>view.width/2/view.zoom+10||Math.abs(e.y-view.camera.y)>view.height/2/view.zoom+10)return false;if(!currentRun.isExploration)return true;if(e.vt>clock.time)return e.vv;e.vt=clock.time+.15;e.vv=currentRun.levelMap.rooms.some((m: LevelRoom)=>m.seen&&isInsideRoom(m,e.x,e.y,-20))&&hasLineOfSight(currentRun.player.x,currentRun.player.y-10,e.x,e.y-10);return e.vv}

export function findNearestEnemy(x: number, y: number, max: number, ex?: Set<Enemy>): Enemy | null{let b=null,bd=max;for(const e of currentRun.enemies){if(e.dead||(ex&&ex.has(e))||!isEnemyVisible(e))continue;const d=Math.hypot(e.x-x,e.y-y);if(d<bd){bd=d;b=e}}return b}

export const heroAttackRange=(): number=>(({espada:200,machados:200,martelo:200,escudada:200,garras:180} as Record<string, number>)[getSubclassAbility(currentRun.player.cls)||CLASS_BASE_STATS[currentRun.player.cls as string][4]]||300);

export function findNearestEnemies(n: number, max: number): Enemy[]{max=Math.min(max,heroAttackRange());return currentRun.enemies.filter(e=>!e.dead&&Math.hypot(e.x-currentRun.player.x,e.y-currentRun.player.y)<max&&isEnemyVisible(e)).sort((a,b)=>Math.hypot(a.x-currentRun.player.x,a.y-currentRun.player.y)-Math.hypot(b.x-currentRun.player.x,b.y-currentRun.player.y)).slice(0,n)}
