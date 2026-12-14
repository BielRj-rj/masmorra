/** Draws world zone maps: background, phase caves, camp, gate and return portal. */

import type { ZoneMap, ZoneNode } from './zone-map';

import { EFFECT_FRAME_COUNTS } from '../data/assets';
import { WORLD_THEMES } from '../data/story';
import { clock } from '../game/clock';
import { mulberry32 } from '../game/random';
import { bestPhaseReached } from '../game/world-progress';
import { drawGroundShadow, drawOutlinedLabel, fillRadialGlow } from '../render/canvas-shapes';
import { drawEffectFrameOn, drawPropSpriteOn, loadedImages } from '../render/sprites';
import { TAU } from '@shared/math';

export function drawOpenWorldGate(g: CanvasRenderingContext2D, Z: ZoneMap){const x=Z.gate!.x,y=Z.gate!.y;drawGroundShadow(g,x,y+6,120,20,.4);g.save();g.globalCompositeOperation='lighter';fillRadialGlow(g,x,y-70,130,'255,200,90',.3+Math.sin(clock.time*3)*.08);g.restore();
 g.fillStyle='#5f5a66';g.fillRect(x-110,y-150,40,150);g.fillRect(x+70,y-150,40,150);g.fillStyle='#7d7888';g.fillRect(x-116,y-162,52,16);g.fillRect(x+64,y-162,52,16);g.fillStyle='rgba(0,0,0,.25)';for(let k=0;k<8;k++){g.fillRect(x-110,y-140+k*18,40,2);g.fillRect(x+70,y-140+k*18,40,2)}
 g.fillStyle='#4a2a18';g.fillRect(x-70,y-170,140,22);g.fillStyle='#ffd76b';g.fillRect(x-70,y-170,140,3);drawOutlinedLabel(g,x,y-154,'MUNDO ABERTO','#ffd76b',13);
 g.fillStyle='#6a4428';g.fillRect(x-70,y-130,140,130);g.fillStyle='#5a3a22';for(let k=0;k<7;k++)g.fillRect(x-70+k*20,y-130,2,130);g.fillStyle='#3a3a44';g.fillRect(x-70,y-100,140,6);g.fillRect(x-70,y-40,140,6);g.fillStyle='#ffd76b';g.beginPath();g.arc(x+20,y-64,5,0,TAU);g.fill();
 for(const s2 of[-1,1]){const tx=x+s2*90,ty=y-170;g.fillStyle='#3a2a20';g.fillRect(tx-2,ty-20,4,20);drawEffectFrameOn(g,'fire',((clock.time*10)|0)%(EFFECT_FRAME_COUNTS.fire||4),tx,ty-20,.7);g.save();g.globalCompositeOperation='lighter';fillRadialGlow(g,tx,ty-28,40,'255,160,60',.4);g.restore()}
 drawOutlinedLabel(g,x,y+26,'Floresta, gangues e o covil do Rei Lich','#fff',10)}

export function renderZoneBackground(Z: ZoneMap): HTMLCanvasElement{const c=document.createElement('canvas');c.width=Z.ZW;c.height=Z.ZH;const g=c.getContext('2d')!;g.imageSmoothingEnabled=false;const rr=mulberry32(Z.w*977);
 for(let y=0;y<Z.ZH;y+=32)for(let x=0;x<Z.ZW;x+=32)g.drawImage(loadedImages.m_grass,0,160,32,32,x,y,32,32);
 for(let i=0;i<Z.ZH/12;i++){const x=rr()*Z.ZW,y=rr()*Z.ZH;g.drawImage(loadedImages.m_grass,0,64,96,96,x-48,y-48,96,96)}
 const pc=document.createElement('canvas');pc.width=pc.height=32;pc.getContext('2d')!.drawImage(loadedImages.m_dirt,32,160,32,32,0,0,32,32);const pat=g.createPattern(pc,'repeat')!;
 const pts: [number, number][]=[[Z.camp.x,Z.ZH],[Z.camp.x,Z.camp.y],...Z.nodes.map((q): [number, number]=>[q.x,q.y+40]),...(Z.gate?[[Z.gate.x,Z.gate.y+20] as [number, number]]:[])];g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(...pts[0]);for(const q of pts.slice(1))g.lineTo(...q);g.strokeStyle='rgba(50,30,14,.6)';g.lineWidth=60;g.stroke();g.strokeStyle=pat;g.lineWidth=48;g.stroke();
 g.fillStyle='rgba(50,30,14,.6)';g.beginPath();g.ellipse(Z.camp.x,Z.camp.y+20,200,110,0,0,TAU);g.fill();g.fillStyle=pat;g.beginPath();g.ellipse(Z.camp.x,Z.camp.y+20,190,100,0,0,TAU);g.fill();
 const FL=[[6,3,19,24],[136,7,16,16],[162,37,29,24],[38,39,20,15],[7,40,18,16],[13,98,18,16]];if(loadedImages.m_flowers)for(let i=0;i<Z.ZH/5;i++){const x=rr()*Z.ZW,y=rr()*Z.ZH;const q=FL[rr()*FL.length|0];g.drawImage(loadedImages.m_flowers,q[0],q[1],q[2],q[3],x,y,q[2],q[3])}
 if(loadedImages.m_rock)for(let i=0;i<Z.ZH/60;i++){g.drawImage(loadedImages.m_rock,0,0,40,32,rr()*Z.ZW,rr()*Z.ZH,40,32)}
 // tema do mundo
 g.fillStyle=WORLD_THEMES[Z.w][1];g.fillRect(0,0,Z.ZW,Z.ZH);
 if(Z.w===3||Z.w===9)for(let i=0;i<Z.ZH/220;i++){const x=rr()*Z.ZW,y=rr()*Z.ZH;if(Z.nodes.some(q=>Math.hypot(q.x-x,q.y-y)<170))continue;g.fillStyle=Z.w===3?'rgba(60,110,30,.8)':'rgba(30,100,140,.8)';g.beginPath();g.ellipse(x,y,70+rr()*50,30+rr()*20,0,0,TAU);g.fill()}
 return c}

export function drawPhaseCave(g: CanvasRenderingContext2D, Z: ZoneMap, q: ZoneNode){const best=bestPhaseReached(Z.w),open=q.n<=best+1,done=q.n<=best,boss=q.n%5===0||q.n===Z.n,nx=q.n===best+1,x=q.x,y=q.y;
 drawGroundShadow(g,x,y+4,70,16,.35);g.fillStyle='#5f5a66';g.beginPath();g.ellipse(x,y-30,72,46,0,Math.PI,0);g.lineTo(x+72,y);g.lineTo(x-72,y);g.fill();g.fillStyle='#7d7888';g.beginPath();g.ellipse(x-8,y-44,52,30,0,Math.PI,0);g.fill();
 g.fillStyle='rgba(0,0,0,.2)';for(let k=0;k<6;k++)g.fillRect(x-60+k*20,y-40+(k%2)*10,14,4);
 g.fillStyle=boss?'#2a0a0a':'#120e18';g.beginPath();g.ellipse(x,y-22,28,30,0,Math.PI,0);g.lineTo(x+28,y);g.lineTo(x-28,y);g.fill();
 if(open&&!done){g.save();g.globalCompositeOperation='lighter';fillRadialGlow(g,x,y-20,46,boss?'255,60,40':'255,200,80',.35+Math.sin(clock.time*4)*.1);g.restore()}
 if(boss){g.fillStyle='#e8e0d0';g.beginPath();g.arc(x,y-66,10,0,TAU);g.fill();g.fillRect(x-6,y-60,12,8);g.fillStyle='#2a0a0a';g.fillRect(x-6,y-69,4,4);g.fillRect(x+2,y-69,4,4)}
 if(!open){drawPropSpriteOn(g,'rockpile',x-12,y+4,1.1);drawPropSpriteOn(g,'rockbig',x+14,y+4,.9);g.fillStyle='#c9a640';g.fillRect(x-7,y-34,14,10);g.strokeStyle='#c9a640';g.lineWidth=2;g.beginPath();g.arc(x,y-34,5,Math.PI,0);g.stroke()}
 if(done){g.fillStyle='#3a2a20';g.fillRect(x+34,y-60,3,46);g.fillStyle='#22c55e';g.beginPath();g.moveTo(x+37,y-60);g.lineTo(x+56,y-54);g.lineTo(x+37,y-46);g.fill()}
 g.fillStyle='#0c0a2ecc';g.fillRect(x-48,y+8,96,26);g.fillStyle=boss?'#ff6a5a':open?WORLD_THEMES[Z.w][3]:'#555';g.fillRect(x-48,y+8,96,3);drawOutlinedLabel(g,x,y+21,`${boss?'☠ ':''}FASE ${q.n}`,open?'#fff':'#888',10);drawOutlinedLabel(g,x,y+31,done?'✔ concluída':open?'aberta':'bloqueada',done?'#7dffb0':open?'#ffd76b':'#777',8);
 if(nx){const b=Math.sin(clock.time*6)*4;g.fillStyle='#ffd76b';g.strokeStyle='#0c0a2e';g.lineWidth=3;g.save();g.translate(x,y-96+b);g.beginPath();g.moveTo(-10,-12);g.lineTo(10,-12);g.lineTo(10,-2);g.lineTo(17,-2);g.lineTo(0,13);g.lineTo(-17,-2);g.lineTo(-10,-2);g.closePath();g.stroke();g.fill();g.restore()}}

export function drawZoneCamp(g: CanvasRenderingContext2D, Z: ZoneMap){const x=Z.camp.x,y=Z.camp.y;
 // barraca
 const tx=x-70,ty=y;drawGroundShadow(g,tx,ty+2,54,12,.35);g.fillStyle='#b0402e';g.beginPath();g.moveTo(tx-50,ty);g.lineTo(tx,ty-70);g.lineTo(tx+50,ty);g.fill();g.fillStyle='#8a2e20';g.beginPath();g.moveTo(tx,ty-70);g.lineTo(tx+50,ty);g.lineTo(tx+12,ty);g.fill();g.fillStyle='#2a1410';g.beginPath();g.moveTo(tx-12,ty);g.lineTo(tx,ty-34);g.lineTo(tx+12,ty);g.fill();g.fillStyle='#3a2a20';g.fillRect(tx-1,ty-80,3,12);
 // fogueira
 const fx=x+30,fy=y+30;drawGroundShadow(g,fx,fy,22,6);g.fillStyle='#5a3a22';g.fillRect(fx-16,fy-4,32,5);g.fillRect(fx-4,fy-10,8,14);g.save();g.globalCompositeOperation='lighter';fillRadialGlow(g,fx,fy-12,70,'255,140,40',.35+Math.sin(clock.time*9)*.06);g.restore();drawEffectFrameOn(g,'fire',((clock.time*10)|0)%(EFFECT_FRAME_COUNTS.fire||4),fx,fy-12,1);
 drawPropSpriteOn(g,'barrel',x+110,y+10,.8);drawPropSpriteOn(g,'chest',x+80,y+40,.8);drawOutlinedLabel(g,x,y-96,'ACAMPAMENTO','#ffd76b',12)}

export function drawZoneReturnPortal(g: CanvasRenderingContext2D, Z: ZoneMap){const x=Z.back.x,y=Z.back.y;drawGroundShadow(g,x,y+2,30,9);g.save();g.globalCompositeOperation='lighter';fillRadialGlow(g,x,y-30,50,'110,170,255',.45+Math.sin(clock.time*4)*.1);g.restore();g.save();g.translate(x,y-30);g.scale(1,1.3);g.lineWidth=4;g.strokeStyle='#9ad5ff';g.beginPath();g.arc(0,0,20,0,TAU);g.stroke();g.rotate(-clock.time*2);g.strokeStyle='#fff8';g.lineWidth=2;for(let i=0;i<3;i++){g.rotate(TAU/3);g.beginPath();g.arc(0,0,12,0,2);g.stroke()}g.restore();drawOutlinedLabel(g,x,y+14,'VOLTAR AO REINO','#9ad5ff',9)}
