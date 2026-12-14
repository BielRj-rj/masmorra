/** Draws building interiors: floor, walls, tables and beds. */

import type { InteriorRoom } from './rooms';

import { drawGroundShadow } from '../render/canvas-shapes';
import { nightDarkness } from '../render/lighting';
import { drawPropSpriteOn } from '../render/sprites';
import { TAU } from '@shared/math';

export function drawRoomFloorAndWalls(g: CanvasRenderingContext2D, R: InteriorRoom){for(let y=96;y<R.H;y+=16){g.fillStyle=(y/16)%2?'#7a4f2e':'#714829';g.fillRect(0,y,R.W,16);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,y+15,R.W,1);for(let x=((y/16)%3)*40;x<R.W;x+=120)g.fillRect(x,y,1,16)}
 g.fillStyle='#5f5a66';g.fillRect(0,0,R.W,96);g.fillStyle='#4a4652';for(let y=0;y<96;y+=16)for(let x=((y/16)%2)*20;x<R.W;x+=40){g.fillRect(x,y,38,2);g.fillRect(x,y,2,16)}g.fillStyle='#3a2a20';g.fillRect(0,90,R.W,8);
 for(const wx of[80,R.W-120]){g.fillStyle='#2a1a12';g.fillRect(wx,22,44,40);const a=nightDarkness();g.fillStyle=a>.2?'#1a2350':'#8fc8ff';g.fillRect(wx+3,25,38,34);g.fillStyle='#2a1a12';g.fillRect(wx+20,25,3,34);g.fillRect(wx+3,40,38,3)}
 g.fillStyle='#3a2a20';g.fillRect(R.door.x-26,R.H-8,52,8);g.fillStyle='#ffd76b';g.fillRect(R.door.x-24,R.H-6,48,2)}

export function drawTavernTable(g: CanvasRenderingContext2D, x: number, y: number){drawGroundShadow(g,x,y+6,40,8);drawPropSpriteOn(g,'table',x,y+8,1.1);drawPropSpriteOn(g,'chair',x-44,y+10,.9);drawPropSpriteOn(g,'chair',x+44,y+10,.9);g.fillStyle='#f4efe6';g.fillRect(x-10,y-34,6,8);g.fillStyle='#e8b04a';g.fillRect(x+6,y-32,6,7)}

export function drawBed(g: CanvasRenderingContext2D, x: number, y: number, royal?: boolean){// x,y = canto sup. esq.; 116x96
 const W=116,H=100;drawGroundShadow(g,x+W/2,y+H+4,W/2+6,8,.35);
 if(royal){g.fillStyle='#4a2a18';for(const px of[x-4,x+W-4]){g.fillRect(px,y-60,8,H+60)}g.fillStyle='#8a1f2a';g.fillRect(x-6,y-66,W+12,14);g.fillStyle='#ffd76b';g.fillRect(x-6,y-54,W+12,3);for(let k=0;k<6;k++){g.fillStyle='#a8303a';g.beginPath();g.arc(x+k*(W/5),y-52,10,0,Math.PI);g.fill()}
  g.fillStyle='rgba(168,48,58,.85)';g.fillRect(x-8,y-52,14,H+40);g.fillRect(x+W-6,y-52,14,H+40);g.fillStyle='rgba(0,0,0,.15)';for(let k=0;k<3;k++){g.fillRect(x-6+k*4,y-52,1,H+40);g.fillRect(x+W-4+k*4,y-52,1,H+40)}}
 // cabeceira
 g.fillStyle=royal?'#5a2e16':'#6a4428';g.fillRect(x,y-14,W,30);g.fillStyle=royal?'#7a4420':'#8a5a32';g.beginPath();g.moveTo(x,y-14);g.quadraticCurveTo(x+W/2,y-34,x+W,y-14);g.fill();g.fillStyle='rgba(255,255,255,.12)';g.fillRect(x+4,y-10,W-8,3);if(royal){g.fillStyle='#ffd76b';g.beginPath();g.arc(x+W/2,y-20,5,0,TAU);g.fill()}
 for(const px of[x-3,x+W-5]){g.fillStyle=royal?'#4a2410':'#5a3a22';g.fillRect(px,y-22,8,H+20);g.fillStyle=royal?'#ffd76b':'#9a6a3e';g.beginPath();g.arc(px+4,y-24,5,0,TAU);g.fill()}
 // colchão e lençol
 g.fillStyle='#e8e0d0';g.fillRect(x+3,y+12,W-6,H-12);
 // travesseiros
 for(const k of[0,1]){const px=x+10+k*50;g.fillStyle='#fffaf0';g.beginPath();g.ellipse(px+22,y+26,22,11,0,0,TAU);g.fill();g.fillStyle='rgba(0,0,0,.08)';g.beginPath();g.ellipse(px+22,y+30,20,6,0,0,Math.PI);g.fill()}
 // colcha
 const qc=royal?['#8a1f2a','#a8303a','#ffd76b']:['#2f5fa8','#3b78c8','#f4efe6'];g.fillStyle=qc[0];g.fillRect(x+3,y+40,W-6,H-40);for(let r=0;r<3;r++)for(let c=0;c<5;c++)if((r+c)%2){g.fillStyle=qc[1];g.fillRect(x+3+c*(W-6)/5,y+48+r*16,(W-6)/5,16)}
 g.fillStyle=qc[2];g.fillRect(x+3,y+40,W-6,4);g.fillStyle='rgba(255,255,255,.15)';g.fillRect(x+3,y+44,W-6,3);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x+3,y+H-4,W-6,4);
 // pé da cama
 g.fillStyle=royal?'#5a2e16':'#6a4428';g.fillRect(x-2,y+H-6,W+4,12);g.fillStyle='rgba(255,255,255,.12)';g.fillRect(x,y+H-4,W,2)}
