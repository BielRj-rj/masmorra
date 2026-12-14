/** Spawns short-lived visual effects and particles into the current run. */


import { currentRun } from './current-run';
import { randomUnit } from './random';
import { TAU } from '@shared/math';

export function spawnSpriteEffect(n: string, x: number, y: number, s: number, t: number, a?: number){if(currentRun.effects.length<260)currentRun.effects.push({k:'spr',n,x,y,s,a:a||0,t,m:t})}

export function spawnParticleBurst(x: number, y: number, col: string, n: number){for(let i=0;i<n&&currentRun.particles.length<450;i++){const a=randomUnit()*TAU,s=40+randomUnit()*160;currentRun.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:.4+randomUnit()*.4,m:.8,c:col,s:2+randomUnit()*3})}}
