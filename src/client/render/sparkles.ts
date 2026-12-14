/** Twinkling sparkles around magical objects. */


import { clock } from '../game/clock';
import { drawWorldGlow } from './world-shapes';

export function drawSparkles(x: number, y: number, r: number, rgb: string, n: number, seed: number){for(let i=0;i<n;i++){const q=(clock.time*1.3+i*.37+seed)%1,a=i*2.4+seed,rr=r*(.2+((i*53)%10)/12);drawWorldGlow(x+Math.cos(a)*rr,y+Math.sin(a)*rr*.55-q*30,4+(1-q)*4,rgb,1-q)}}
