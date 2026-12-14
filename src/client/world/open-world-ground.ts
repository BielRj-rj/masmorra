/** Open-world ground: grass pattern, cached 512px chunks and roaming entities (trees, totems, hunters). */


import { WORLD_THEMES } from '../data/story';
import { currentRun } from '../game/current-run';
import { mulberry32 } from '../game/random';
import { session } from '../game/session';
import { drawLpcSprite } from '../render/lpc-sprites';
import { loadedImages } from '../render/sprites';
import { view } from '../render/view';
import { drawWorldGlow } from '../render/world-shapes';
import { openWorldChunkCache } from './open-world';
import { OPEN_WORLD_COLUMNS, OPEN_WORLD_ROWS, OPEN_ZONE_HEIGHT, OPEN_ZONE_WIDTH } from './open-world-layout';
import { openWorldRenderCache } from './open-world-render';
import { drawTree } from './town-render';
import { TAU } from '@shared/math';
import type { WorldObject } from '../game/legacy-types';

export function openWorldGrassPattern(){if(openWorldRenderCache.grassPattern||!loadedImages.m_grass)return openWorldRenderCache.grassPattern;const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d')!;g.imageSmoothingEnabled=false;for(let y=0;y<256;y+=32)for(let x=0;x<256;x+=32)g.drawImage(loadedImages.m_grass,0,160,32,32,x,y,32,32);const r=mulberry32(77);for(let i=0;i<6;i++){const x=32+r()*128|0,y=32+r()*128|0;g.drawImage(loadedImages.m_grass,0,64,96,96,x,y,96,96)}if(loadedImages.m_flowers){const FL=[[6,3,19,24],[136,7,16,16],[38,39,20,15],[7,40,18,16]];for(let i=0;i<7;i++){const q=FL[i%4];g.drawImage(loadedImages.m_flowers,q[0],q[1],q[2],q[3],r()*230|0,r()*228|0,q[2],q[3])}}openWorldRenderCache.grassPattern=view.ctx.createPattern(c,'repeat');return openWorldRenderCache.grassPattern}

/** Ground chunk (512px) at chunk coords cx, cy; cached with LRU eviction. */
export function openWorldGroundChunk(cx: number, cy: number){const k=session.world+':'+(currentRun.levelMap.seed||0)+':'+cx+','+cy;let c=openWorldChunkCache[k];if(c){c.u=++openWorldRenderCache.chunkUseCounter;return c.cv}
 const keys=Object.keys(openWorldChunkCache);if(keys.length>16){keys.sort((a,b)=>openWorldChunkCache[a].u-openWorldChunkCache[b].u);for(const kk of keys.slice(0,4))delete openWorldChunkCache[kk]}
 const cv=document.createElement('canvas');cv.width=cv.height=512;const g=cv.getContext('2d')!;g.imageSmoothingEnabled=false;const r=mulberry32(cx*7919+cy*104729+17);
 for(let y=0;y<512;y+=32)for(let x=0;x<512;x+=32)g.drawImage(loadedImages.m_grass,0,160,32,32,x,y,32,32);
 for(let i=0;i<6;i++){const x=r()*512,y=r()*512,rad=60+r()*110,gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,r()<.5?'rgba(150,200,80,.16)':'rgba(10,50,20,.18)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-rad,y-rad,rad*2,rad*2)}
 for(let i=0;i<4;i++){const x=r()*512,y=r()*512,rx=40+r()*90,ry=rx*.6;g.fillStyle=r()<.5?'rgba(20,60,10,.16)':'rgba(190,220,90,.10)';g.beginPath();g.ellipse(x,y,rx,ry,r()*3,0,TAU);g.fill()}
 if(r()<.35){const x=60+r()*390,y=60+r()*390;g.fillStyle='rgba(110,80,45,.45)';g.beginPath();g.ellipse(x,y,50+r()*40,30+r()*20,r()*3,0,TAU);g.fill();g.fillStyle='rgba(140,104,62,.35)';g.beginPath();g.ellipse(x,y,34,18,0,0,TAU);g.fill()}
 const FL=[[6,3,19,24],[136,7,16,16],[162,37,29,24],[38,39,20,15],[7,40,18,16],[13,98,18,16],[95,104,19,24],[9,72,15,14]];
 if(loadedImages.m_flowers)for(let k=0;k<3;k++){const cx2=r()*512,cy2=r()*512;for(let i=0;i<6;i++){const q=FL[r()*FL.length|0];g.drawImage(loadedImages.m_flowers,q[0],q[1],q[2],q[3],cx2+(r()-.5)*90,cy2+(r()-.5)*60,q[2],q[3])}}
 for(let i=0;i<30;i++){const x=r()*512,y=r()*512;g.fillStyle=r()<.5?'#2f6a24':'#4a8a2e';g.fillRect(x,y,2,5);g.fillRect(x+3,y+1,2,4);g.fillRect(x-3,y+2,2,3)}
 for(let i=0;i<6;i++){const x=r()*512,y=r()*512;g.fillStyle='#8a8792';g.fillRect(x,y,5,3);g.fillStyle='#6d6a73';g.fillRect(x,y+3,5,1)}
 if(currentRun.levelMap.paths&&loadedImages.m_dirt){g.save();g.translate(-cx*512,-cy*512);const pc=document.createElement('canvas');pc.width=pc.height=32;pc.getContext('2d')!.drawImage(loadedImages.m_dirt,32,160,32,32,0,0,32,32);const pat=g.createPattern(pc,'repeat')!;g.lineCap=g.lineJoin='round';const bb=(q: number[][])=>q.some(p=>p[0]>cx*512-80&&p[0]<cx*512+592&&p[1]>cy*512-80&&p[1]<cy*512+592);
  for(const q of currentRun.levelMap.paths){if(!bb(q))continue;g.beginPath();g.moveTo(q[0][0],q[0][1]);for(const p of q)g.lineTo(p[0],p[1]);g.strokeStyle='rgba(60,40,20,.45)';g.lineWidth=52;g.stroke()}
  for(const q of currentRun.levelMap.paths){if(!bb(q))continue;g.beginPath();g.moveTo(q[0][0],q[0][1]);for(const p of q)g.lineTo(p[0],p[1]);g.strokeStyle=pat;g.lineWidth=40;g.stroke()}
  g.fillStyle='rgba(255,240,210,.10)';for(const q of currentRun.levelMap.paths)for(let i=1;i<q.length;i++)if(r()<.6){const p=q[i];g.fillRect(p[0]+(r()-.5)*24,p[1]+(r()-.5)*24,6,4)}g.restore()}
 if(session.world>1){g.fillStyle=WORLD_THEMES[session.world][1];g.fillRect(0,0,512,512)}
 openWorldChunkCache[k]={cv,u:++openWorldRenderCache.chunkUseCounter};return cv}

export function drawOpenWorldGround(x0: number, y0: number, x1: number, y1: number){const MW=OPEN_WORLD_COLUMNS*OPEN_ZONE_WIDTH,MH=OPEN_WORLD_ROWS*OPEN_ZONE_HEIGHT;view.ctx.fillStyle='#10200b';view.ctx.fillRect(x0,y0,x1-x0,y1-y0);view.ctx.imageSmoothingEnabled=false;
 const a=Math.max(0,Math.floor(x0/512)),b=Math.min(Math.ceil(MW/512)-1,Math.floor(x1/512)),c=Math.max(0,Math.floor(y0/512)),d=Math.min(Math.ceil(MH/512)-1,Math.floor(y1/512));
 for(let cy=c;cy<=d;cy++)for(let cx=a;cx<=b;cx++){const w=Math.min(512,MW-cx*512),h=Math.min(512,MH-cy*512);if(w>0&&h>0)view.ctx.drawImage(openWorldGroundChunk(cx,cy),0,0,w,h,cx*512,cy*512,w,h)}}

export function drawOpenWorldEntity(e: WorldObject, now: number){if(e.tr){drawTree(view.ctx,e.tr.x,e.tr.y,e.tr.p);return}
 if(e.tm){const t=e.tm;if(t.done){view.ctx.fillStyle='#4a4050';view.ctx.fillRect(t.x-10,t.y-8,20,8);return}drawWorldGlow(t.x,t.y-30,60,'176,124,255',.35+Math.sin(now/250)*.1);view.ctx.fillStyle='#d8d0c0';for(let k=0;k<3;k++){view.ctx.beginPath();view.ctx.arc(t.x,t.y-10-k*16,9-k,0,TAU);view.ctx.fill();view.ctx.fillStyle=k%2?'#d8d0c0':'#c8c0b0'}view.ctx.fillStyle='#2a1030';view.ctx.fillRect(t.x-5,t.y-46,3,3);view.ctx.fillRect(t.x+2,t.y-46,3,3);view.ctx.fillStyle='#b07cff';view.ctx.fillRect(t.x-2,t.y-62,4,10);if(t.t>0){view.ctx.strokeStyle='#ffd76b';view.ctx.lineWidth=4;view.ctx.beginPath();view.ctx.arc(t.x,t.y-30,30,-Math.PI/2,-Math.PI/2+TAU*t.t);view.ctx.stroke()}return}
 if(e.hu){const h=e.hu;view.ctx.save();view.ctx.translate(h.x,h.y);drawLpcSprite('npc_tonho',2,false,0,1);view.ctx.restore();view.ctx.font="13px 'Fredoka',sans-serif";view.ctx.textAlign='center';view.ctx.fillStyle=h.done?'#7dff8a':'#ffd76b';view.ctx.fillText(h.done?'Caçador (salvo)':'Socorro!',h.x,h.y-62)}}
