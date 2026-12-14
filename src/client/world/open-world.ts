/** Builds and populates the open world: zones, packs, camps, landmarks and sub-area entrances. */

import type { Vec2 } from '@shared/types';
import type { LevelRoom, MapFeature } from '../game/legacy-types';

import { baseEnemyLevel, pickEnemyTypeForTier } from '../combat/enemy-spawning';
import { clock } from '../game/clock';
import { currentRun } from '../game/current-run';
import { mulberry32 } from '../game/random';
import { session } from '../game/session';
import { spawnEnemyPack } from './dungeon-generation';
import { OPEN_WORLD_COLUMNS, OPEN_WORLD_ROWS, OPEN_ZONE_HEIGHT, OPEN_ZONE_WIDTH } from './open-world-layout';
import { TAU } from '@shared/math';

/** A circle kept free while scattering features: [x, y, radius]. */
export type ReservedArea = [x: number, y: number, radius: number];
/** Whether a point is far enough from home, the boss, reserved areas and trees (at least `d` from trees). */
export type IsClearOfFeatures = (x: number, y: number, d: number) => boolean;

export const worldCounterSuffix=()=>session.world===1?'':'_'+session.world;

export const openWorldChunkCache: Record<string, { cv: HTMLCanvasElement; u: number }>={};

export function scatterOpenWorldDecor(r: () => number, far: IsClearOfFeatures, reserved: ReservedArea[]){currentRun.levelMap.ponds=[];currentRun.levelMap.ruins=[];currentRun.levelMap.logs=[];currentRun.levelMap.mush=[];const MW=OPEN_WORLD_COLUMNS*OPEN_ZONE_WIDTH,MH=OPEN_WORLD_ROWS*OPEN_ZONE_HEIGHT;
 for(let i=0;i<9;i++){const x=200+r()*(MW-400),y=200+r()*(MH-500);if(!far(x,y,180))continue;const rx=90+r()*80,ry=rx*.55;currentRun.levelMap.ponds.push({x,y,rx,ry});reserved.push([x,y,rx+80]);for(let k=0;k<7;k++){const a=k/7*TAU;currentRun.levelMap.obs.push({x:x+Math.cos(a)*rx*.55,y:y+Math.sin(a)*ry*.55,r:rx*.42})}}
 for(let i=0;i<7;i++){const x=200+r()*(MW-400),y=200+r()*(MH-500);if(!far(x,y,160))continue;const n=3+(r()*3|0),L=[];for(let k=0;k<n;k++){const px=x+(k-n/2)*46+(r()-.5)*10,py=y+(r()-.5)*30,h=20+r()*50;L.push({x:px,y:py,h});currentRun.levelMap.obs.push({x:px,y:py-4,r:14})}currentRun.levelMap.ruins.push({x,y,L});reserved.push([x,y,150])}
 for(let i=0;i<22;i++){const x=120+r()*(MW-240),y=120+r()*(MH-240);if(!far(x,y,60))continue;currentRun.levelMap.logs.push({x,y,f:r()<.5});currentRun.levelMap.obs.push({x,y:y-4,r:16})}
 for(let i=0;i<30;i++){const x=120+r()*(MW-240),y=120+r()*(MH-240);if(!far(x,y,30))continue;currentRun.levelMap.mush.push({x,y,c:r()<.5?'#e5484d':'#b07cff'})}}

export function buildOpenWorld(){const r=mulberry32(9001+session.world*7919),rooms: LevelRoom[]=[],OV=90;
 for(let gy=0;gy<OPEN_WORLD_ROWS;gy++)for(let gx=0;gx<OPEN_WORLD_COLUMNS;gx++)rooms.push({x:gx*OPEN_ZONE_WIDTH-OV/2,y:gy*OPEN_ZONE_HEIGHT-OV/2,w:OPEN_ZONE_WIDTH+OV,h:OPEN_ZONE_HEIGHT+OV,q:0,k:0,gx,gy,id:rooms.length,nb:[]});
 rooms.forEach((m: LevelRoom)=>m.dep=Math.abs(m.gx-2)+(OPEN_WORLD_ROWS-1-m.gy));
 const start=rooms[(OPEN_WORLD_ROWS-1)*OPEN_WORLD_COLUMNS+2],top=rooms.filter((m: LevelRoom)=>m.gy===0),bossR=top[r()*top.length|0];
 const cand=rooms.filter((m: LevelRoom)=>m!==bossR&&m.dep>=3&&m.gy>0).sort(()=>r()-.5),gang=cand.slice(0,2);
 const ctr=(m: LevelRoom)=>({x:m.gx*OPEN_ZONE_WIDTH+OPEN_ZONE_WIDTH/2,y:m.gy*OPEN_ZONE_HEIGHT+OPEN_ZONE_HEIGHT/2});
 currentRun.levelMap={rooms,cors:[],cur:start.id,dec:[],tor:[],start:start.id,exit:bossR.id,open:true,home:{x:ctr(start).x,y:ctr(start).y+150},bossR:bossR.id,bossC:ctr(bossR),gang:gang.map((m: LevelRoom)=>m.id),homeT:0,t0:clock.time};
 start.seen=true}

export function populateOpenWorld(){currentRun.levelMap.lairs=[];currentRun.levelMap.pk=0;currentRun.levelMap.packs=[];currentRun.levelMap.camps=[];currentRun.levelMap.obs=[];currentRun.levelMap.props=[];currentRun.levelMap.trees=[];currentRun.levelMap.totems=[];currentRun.levelMap.gangPk=[];currentRun.levelMap.hunter=null;
 const r=mulberry32(4242+(Date.now()&4095)),MW=OPEN_WORLD_COLUMNS*OPEN_ZONE_WIDTH,MH=OPEN_WORLD_ROWS*OPEN_ZONE_HEIGHT,H0=currentRun.levelMap.home,BC=currentRun.levelMap.bossC,ctr=(m: LevelRoom)=>({x:m.gx*OPEN_ZONE_WIDTH+OPEN_ZONE_WIDTH/2,y:m.gy*OPEN_ZONE_HEIGHT+OPEN_ZONE_HEIGHT/2});
 const reserved: ReservedArea[]=[];const far: IsClearOfFeatures=(x,y,d)=>Math.hypot(x-H0.x,y-H0.y)>300&&Math.hypot(x-BC.x,y-BC.y)>320&&!reserved.some(q=>Math.hypot(q[0]-x,q[1]-y)<q[2])&&!currentRun.levelMap.trees.some((t: MapFeature)=>Math.hypot(t.x-x,t.y-y)<d);
 const R=currentRun.levelMap.rooms,pick=(f: (m: LevelRoom) => boolean): LevelRoom[]=>{const L=R.filter(f).sort(()=>r()-.5);return L};
 const BL=baseEnemyLevel(),lvOf=(m: LevelRoom)=>session.world===1?BL+(m.dep>0?1+(m.dep-1)*2:0):BL+1+m.dep*3;
 // gangues
 for(const id of currentRun.levelMap.gang){const m=R[id],c=ctr(m),lv=lvOf(m)+10,L=[];reserved.push([c.x,c.y,260]);for(let i=0;i<6;i++){const a=i/6*TAU;L.push({type:i%2?'ogro':pickEnemyTypeForTier(6+m.dep),x:c.x+Math.cos(a)*80,y:c.y+Math.sin(a)*60,el:i<3,lv})}const pk=spawnEnemyPack(m,L,{wr:60,ag:240});currentRun.levelMap.gangPk.push({pk,room:id,x:c.x,y:c.y,done:false})}
 // totens
 const tr=pick((m: LevelRoom)=>m.dep>=1&&m.dep<=5&&!currentRun.levelMap.gang.includes(m.id)&&m.id!==currentRun.levelMap.bossR).slice(0,3);
 for(const m of tr){const c=ctr(m),x=c.x+(r()-.5)*300,y=c.y+(r()-.5)*240;reserved.push([x,y,200]);const lv=lvOf(m)+1,L=[];for(let i=0;i<4;i++){const a=i/4*TAU+.4;L.push({type:pickEnemyTypeForTier(1+m.dep*1.6),x:x+Math.cos(a)*90,y:y+Math.sin(a)*70,el:i===0,lv})}const pk=spawnEnemyPack(m,L,{wr:40,ag:220});currentRun.levelMap.totems.push({x,y,pk,done:false,t:0});currentRun.levelMap.obs.push({x,y:y-4,r:16})}
 // caçador perdido
 {const m=pick((m: LevelRoom)=>m.dep>=3&&!currentRun.levelMap.gang.includes(m.id)&&m.id!==currentRun.levelMap.bossR&&!tr.includes(m))[0]||R[0],c=ctr(m),x=c.x+(r()-.5)*200,y=c.y+(r()-.5)*160;reserved.push([x,y,200]);const lv=lvOf(m)+1,L=[];for(let i=0;i<5;i++){const a=i/5*TAU;L.push({type:pickEnemyTypeForTier(1+m.dep*1.6),x:x+Math.cos(a)*100,y:y+Math.sin(a)*80,el:i===0,lv})}const pk=spawnEnemyPack(m,L,{wr:40,ag:220});currentRun.levelMap.hunter={x,y,pk,done:false}}
 // acampamentos com baú
 for(const m of pick((m: LevelRoom)=>m.dep>=(session.world===1?2:1)&&m.dep<=5&&!currentRun.levelMap.gang.includes(m.id)&&m.id!==currentRun.levelMap.bossR).slice(0,4)){const c=ctr(m);let cx=c.x+(r()-.5)*380,cy=c.y+(r()-.5)*300;if(reserved.some(q=>Math.hypot(q[0]-cx,q[1]-cy)<q[2]))continue;reserved.push([cx,cy,220]);const lv=lvOf(m)+(session.world===1?2:4),L=[];for(let i=0;i<5;i++){const an=(i-2)*.5+Math.PI/2;L.push({type:pickEnemyTypeForTier(2+m.dep*1.6),x:cx+Math.cos(an)*95,y:cy+Math.sin(an)*85,el:i===2,lv})}const pk=spawnEnemyPack(m,L,{wr:18,ag:190});currentRun.levelMap.camps.push({x:cx,y:cy,pk,open:false,room:m.id})}
 // bandos normais (renascem)
 for(const m of R){if(m.id===currentRun.levelMap.start||m.id===currentRun.levelMap.bossR||currentRun.levelMap.gang.includes(m.id))continue;const np=1+(m.dep>1?1:0),c=ctr(m);for(let k=0;k<np;k++){let x=0,y=0,t=0;do{x=c.x+(r()-.5)*(OPEN_ZONE_WIDTH-160);y=c.y+(r()-.5)*(OPEN_ZONE_HEIGHT-160);t++}while(t<20&&reserved.some(q=>Math.hypot(q[0]-x,q[1]-y)<q[2]));const n=4+(r()*3|0)+(m.dep>2?1:0),lv=lvOf(m)+(r()*2|0),main=pickEnemyTypeForTier(1+m.dep*1.6),L=[];currentRun.levelMap.lairs=currentRun.levelMap.lairs||[];currentRun.levelMap.lairs.push({x,y,t:main,s:r()*1000|0});const allowElite=session.world>1||m.dep>1;for(let i=0;i<n;i++){const a=r()*TAU,rr=20+r()*70;L.push({type:r()<.65?main:pickEnemyTypeForTier(1+m.dep*1.6),x:x+Math.cos(a)*rr,y:y+Math.sin(a)*rr*.7,el:allowElite&&((r()<.2+m.dep*.05&&i===0)||(m.dep>3&&i===1)),lv})}spawnEnemyPack(m,L,{rsp:1,wr:90,ag:300})}}
 currentRun.levelMap.seed=(r()*1e9)|0;currentRun.levelMap.paths=[];currentRun.levelMap.pathPts=[];currentRun.levelMap.lairs=currentRun.levelMap.lairs||[];currentRun.levelMap.marks=[];
 {const tg=[...currentRun.levelMap.totems,currentRun.levelMap.hunter,...currentRun.levelMap.camps,...currentRun.levelMap.gangPk,{x:BC.x,y:BC.y+120}].filter(Boolean);const mk=(a: Vec2,b: Vec2)=>{const L=[],mx=(a.x+b.x)/2+(r()-.5)*260,my=(a.y+b.y)/2+(r()-.5)*200;for(let i=0;i<=24;i++){const t=i/24,x=(1-t)*(1-t)*a.x+2*(1-t)*t*mx+t*t*b.x,y=(1-t)*(1-t)*a.y+2*(1-t)*t*my+t*t*b.y;L.push([x,y]);currentRun.levelMap.pathPts.push([x,y])}currentRun.levelMap.paths.push(L)};
  const order=tg.slice().sort((a,b)=>Math.hypot(a.x-H0.x,a.y-H0.y)-Math.hypot(b.x-H0.x,b.y-H0.y));let prev={x:H0.x,y:H0.y-60};const used=[];for(const t of order){let best=prev,bd=Math.hypot(t.x-prev.x,t.y-prev.y);for(const u of used){const d=Math.hypot(t.x-u.x,t.y-u.y);if(d<bd){bd=d;best=u}}mk(best,{x:t.x,y:t.y+40});used.push(t);prev=t}
  for(const p of currentRun.levelMap.pathPts)reserved.push([p[0],p[1],46]);
  currentRun.levelMap.lamps=[];for(const L of currentRun.levelMap.paths)for(let i=3;i<L.length-2;i+=7){const a=L[i],b=L[i+1],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,sd=(i/7|0)%2?1:-1;currentRun.levelMap.lamps.push({x:a[0]-dy/d*34*sd,y:a[1]+dx/d*34*sd})}}
 for(const L of currentRun.levelMap.lairs)reserved.push([L.x,L.y,90]);
 // marcos do mapa: cemitério, círculo de pedras, carroça, estátua, poço
 {const K=['tombs','stones','wagon','statue','tombs','well','statue','stones'];for(let i=0;i<K.length;i++){for(let t=0;t<25;t++){const x=250+r()*(MW-500),y=250+r()*(MH-500);if(!far(x,y,120))continue;currentRun.levelMap.marks.push({k:K[i],x,y,s:r()*1000|0});reserved.push([x,y,170]);currentRun.levelMap.obs.push({x,y:y-6,r:K[i]==='tombs'||K[i]==='stones'?10:26});break}}}
 scatterOpenWorldDecor(r,far,reserved);placeSubAreaEntrances(r,far,reserved);
 // árvores e pedras
 for(let x=20;x<MW;x+=64){currentRun.levelMap.trees.push({x:x+r()*20,y:-20+r()*20,p:r()<.5},{x:x+r()*20,y:MH-30+r()*10,p:r()<.5})}
 for(let y=40;y<MH;y+=60){currentRun.levelMap.trees.push({x:-10+r()*20,y:y+r()*20,p:r()<.5},{x:MW-10+r()*14,y:y+r()*20,p:r()<.5})}
 for(let i=0;i<340;i++){const x=80+r()*(MW-160),y=80+r()*(MH-160);if(!far(x,y,70))continue;const cl=r()<.5;currentRun.levelMap.trees.push({x,y,p:r()<.55});if(cl)for(let k=0;k<2;k++){const x2=x+(r()-.5)*120,y2=y+(r()-.5)*90;if(far(x2,y2,60))currentRun.levelMap.trees.push({x:x2,y:y2,p:r()<.55})}}
 for(const t of currentRun.levelMap.trees)currentRun.levelMap.obs.push({x:t.x,y:t.y-6,r:18});
 for(let i=0;i<70;i++){const x=80+r()*(MW-160),y=80+r()*(MH-160);if(!far(x,y,40))continue;const n=['rockbig','rocks','rocks2','rockpile','rocks'][r()*5|0],s=1.35;currentRun.levelMap.props.push({n,x,y,s,rr:20});if(n==='rockbig'||n==='rockpile')currentRun.levelMap.obs.push({x,y:y-6,r:16})}}

export function placeSubAreaEntrances(r: () => number, far: IsClearOfFeatures, reserved: ReservedArea[]){currentRun.levelMap.ents=[];const R2=currentRun.levelMap.rooms.filter((m: LevelRoom)=>m.id!==currentRun.levelMap.start&&m.id!==currentRun.levelMap.bossR&&!currentRun.levelMap.gang.includes(m.id)).sort(()=>r()-.5),ctr=(m: LevelRoom)=>({x:m.gx*OPEN_ZONE_WIDTH+OPEN_ZONE_WIDTH/2,y:m.gy*OPEN_ZONE_HEIGHT+OPEN_ZONE_HEIGHT/2});
 const kinds=['mine','dg','dg','mine'];let n=0;for(const m of R2){if(n>=kinds.length)break;const c=ctr(m),x=c.x+(r()-.5)*240,y=c.y+(r()-.5)*180;if(reserved.some(q=>Math.hypot(q[0]-x,q[1]-y)<q[2]))continue;reserved.push([x,y,200]);currentRun.levelMap.ents.push({x,y,k:kinds[n],done:false,t:0,dep:m.dep});currentRun.levelMap.obs.push({x:x-60,y:y-20,r:26},{x:x+60,y:y-20,r:26});n++}}
