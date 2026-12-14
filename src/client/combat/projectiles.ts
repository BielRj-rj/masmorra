/** Launches hero and enemy projectiles into the current run. */

import type { WorldObject } from '../game/legacy-types';

import { currentRun } from '../game/current-run';

export function launchHeroProjectile(o: WorldObject){o.hit=new Set();o.age=0;currentRun.projectiles.push(o)}

export function launchEnemyProjectile(x: number, y: number, a: number, sp: number, r: number, dmg: number, k: string){currentRun.enemyProjectiles.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,r,dmg,k,t:4})}
