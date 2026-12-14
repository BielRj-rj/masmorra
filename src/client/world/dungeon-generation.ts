/** Builds dungeon levels, fills them with enemy packs and props, and respawns packs. */

import type { Enemy, LevelCorridor, LevelRoom, MapFeature } from '../game/legacy-types';

import { playSfx } from '../audio/sound-engine';
import { baseEnemyLevel, currentEpisode, pickEnemyType, spawnEnemy } from '../combat/enemy-spawning';
import { PROP_SPRITE_RECTS } from '../data/assets';
import { EQUIP_SLOTS } from '../data/items';
import { addChestKeys } from '../game/character-save';
import { currentRun } from '../game/current-run';
import { createItem, rollItemRarity } from '../game/item-factory';
import { incrementQuestCounter } from '../game/quest-counters';
import { randomUnit, mulberry32 } from '../game/random';
import { spawnParticleBurst, spawnSpriteEffect } from '../game/run-effects';
import { session } from '../game/session';
import { phasesInWorld } from '../game/world-progress';
import { showBanner } from '../ui/run-hud';
import { isInsideRoom } from './level-collision';
import { clamp, TAU } from '@shared/math';

/** One enemy of a pack, before it is spawned. */
export interface PackMember {
  type: string;
  x: number;
  y: number;
  /** Elite enemies are bigger, tougher and drop more. */
  el: boolean;
  lv: number;
}

/** How a pack behaves once spawned. */
export interface PackOptions {
  /** Wander radius around the spawn point. */
  wr?: number;
  /** Aggro radius. */
  ag?: number;
  /** Guards the exit and never wanders. */
  guard?: boolean;
  /** Respawns some time after being wiped out. */
  rsp?: number;
}

export function buildExplorationLevel(){const r=mulberry32((session.world*1000+currentRun.phase*37+(Date.now()&1023))|0),ep=currentEpisode(),GX=ep<6?3:ep<13?4:5,GY=ep<3?2:ep<8?3:4,CW=1050,CH=880,rooms: LevelRoom[]=[],cors: LevelCorridor[]=[],grid: LevelRoom[]=[];
 for(let gy=0;gy<GY;gy++)for(let gx=0;gx<GX;gx++){const w=640+r()*140,h=500+r()*100,x=gx*CW+(CW-w)/2+(r()-.5)*90,y=gy*CH+(CH-h)/2+(r()-.5)*70;const m={x,y,w,h,q:0,k:0,gx,gy,id:rooms.length,nb:[]};rooms.push(m);grid[gy*GX+gx]=m}
 const at=(gx: number,gy: number)=>gx>=0&&gy>=0&&gx<GX&&gy<GY?grid[gy*GX+gx]:null;
 const link=(a: LevelRoom,b: LevelRoom)=>{if(a.nb.includes(b.id))return;a.nb.push(b.id);b.nb.push(a.id);let c: LevelCorridor;if(a.gy===b.gy){const L=a.x<b.x?a:b,Rr=a.x<b.x?b:a,y0=Math.max(L.y,Rr.y)+60,y1=Math.min(L.y+L.h,Rr.y+Rr.h)-60,cy=(y0+y1)/2;c={x:L.x+L.w-40,y:cy-80,w:Rr.x-L.x-L.w+80,h:160,hz:true}}else{const T2=a.y<b.y?a:b,B=a.y<b.y?b:a,x0=Math.max(T2.x,B.x)+60,x1=Math.min(T2.x+T2.w,B.x+B.w)-60,cx=(x0+x1)/2;c={x:cx-75,y:T2.y+T2.h-40,w:150,h:B.y-T2.y-T2.h+80}}c.open=true;c.a=a.id;c.b=b.id;cors.push(c)};
 const start=at(0,GY-1),seen=new Set([start.id]),stack=[start];
 while(stack.length){const m=stack[stack.length-1],opts=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>at(m.gx+dx,m.gy+dy)).filter(n=>n&&!seen.has(n.id));if(!opts.length){stack.pop();continue}const n=opts[r()*opts.length|0];link(m,n);seen.add(n.id);stack.push(n)}
 for(let i=0;i<GX*GY/3;i++){const m=rooms[r()*rooms.length|0],n=at(m.gx+(r()<.5?1:0),m.gy+(r()<.5?0:1));if(n&&n!==m)link(m,n)}
 // distances from start -> exit is farthest
 const dist2={[start.id]:0},q=[start];while(q.length){const m=q.shift();for(const k of m.nb)if(dist2[k]==null){dist2[k]=dist2[m.id]+1;q.push(rooms[k])}}
 let exit=start;for(const m of rooms)if(dist2[m.id]>dist2[exit.id])exit=m;
 const mids=rooms.filter((m: LevelRoom)=>m!==start&&m!==exit).sort(()=>r()-.5),na=ep<4?1:ep<9?2:3;mids.slice(0,na).forEach((m: LevelRoom)=>m.arena=true);
 const dec: MapFeature[]=[],tor: MapFeature[]=[];for(const m of rooms){const nd=m.w*m.h/14000|0;for(let i=0;i<nd;i++)dec.push({x:m.x+30+r()*(m.w-60),y:m.y+40+r()*(m.h-70),k:['bone','crack','grate','stain','bone','crack','crack','stain'][r()*8|0],a:r()*TAU,s:.7+r()*.6});
  for(const fx of[.18,.5,.82]){const tx=m.x+m.w*fx;if(cors.some((c: LevelCorridor)=>!c.hz&&tx>c.x-30&&tx<c.x+c.w+30&&Math.abs(c.y+c.h-40-m.y)<5))continue;tor.push({x:tx,y:m.y-8})}}
 start.seen=true;currentRun.levelMap={rooms,cors,cur:start.id,dec,tor,start:start.id,exit:exit.id}}

export function spawnEnemyPack(m: LevelRoom, list: PackMember[], o: PackOptions): number{const pk=++currentRun.levelMap.pk,es: Enemy[]=[];for(const q of list){const e=spawnEnemy(q.type,q.x,q.y,q.el,q.lv);e.idle=true;e.pack=pk;e.hx=e.x;e.hy=e.y;e.wr=o.wr||70;e.ag=o.ag||0;if(o.guard)e.guard=true;es.push(e)}if(o.rsp)currentRun.levelMap.packs.push({pk,room:m.id,list,t:0,o});return pk}

export function planEnemyPack(m: LevelRoom, n: number, lv: number, cx: number, cy: number, spr: number, elN: number): PackMember[]{const main=pickEnemyType(),L: PackMember[]=[];for(let i=0;i<n;i++){const a=randomUnit()*TAU,rr=20+randomUnit()*spr;L.push({type:randomUnit()<.65?main:pickEnemyType(),x:clamp(cx+Math.cos(a)*rr,m.x+40,m.x+m.w-40),y:clamp(cy+Math.sin(a)*rr*.7,m.y+50,m.y+m.h-40),el:i<elN,lv})}return L}

export function populateExplorationLevel(){currentRun.levelMap.pk=0;currentRun.levelMap.packs=[];currentRun.levelMap.camps=[];currentRun.levelMap.obs=[];currentRun.levelMap.props=[];const bl=baseEnemyLevel(),tot=Math.round((14+6*Math.min(Math.round(currentRun.phase*10/phasesInWorld()),10))*currentRun.levelMap.rooms.length/6),rs=currentRun.levelMap.rooms.filter((m: LevelRoom)=>m.id!==currentRun.levelMap.start&&!m.arena),per=tot/rs.length;
 // depth
 const dd={[currentRun.levelMap.start]:0},q=[currentRun.levelMap.rooms[currentRun.levelMap.start]];while(q.length){const m=q.shift();for(const k of m.nb)if(dd[k]==null){dd[k]=dd[m.id]+1;q.push(currentRun.levelMap.rooms[k])}}currentRun.levelMap.rooms.forEach((m: LevelRoom)=>m.dep=dd[m.id]||0);
 // camps
 const campRooms=rs.filter((m: LevelRoom)=>m.id!==currentRun.levelMap.exit).sort(()=>randomUnit()-.5).slice(0,Math.min(4,1+Math.floor(currentRun.levelMap.rooms.length/4)));
 for(const m of campRooms){const cs=[[0,0],[1,0],[0,1],[1,1]].filter(([a,b])=>!currentRun.levelMap.cors.some((c: LevelCorridor)=>(c.a===m.id||c.b===m.id)&&Math.hypot(c.x+c.w/2-(a?m.x+m.w:m.x),c.y+c.h/2-(b?m.y+m.h:m.y))<260));const [a,b]=cs.length?cs[randomUnit()*cs.length|0]:[1,0];
  const cx=a?m.x+m.w-75:m.x+75,cy=b?m.y+m.h-55:m.y+95,campBonus=(session.world===1&&currentRun.phase===1)?2:5,lv=bl+campBonus+(randomUnit()*2|0),L: PackMember[]=[],tcx=m.x+m.w/2,tcy=m.y+m.h/2,ang=Math.atan2(tcy-cy,tcx-cx),main=pickEnemyType();
  for(let i=0;i<5;i++){const an=ang+(i-2)*.42;L.push({type:i===2?main:pickEnemyType(),x:cx+Math.cos(an)*95,y:cy+Math.sin(an)*85,el:i===2,lv})}
  const pk=spawnEnemyPack(m,L,{wr:18,ag:190});currentRun.levelMap.camps.push({x:cx,y:cy,pk,open:false,room:m.id});m.camp=[cx,cy]}
 for(const m of rs){const ex=m.id===currentRun.levelMap.exit,lv=bl+Math.min(4,m.dep);let left=Math.round(per*(ex?1.4:1));
  if(ex){spawnEnemyPack(m,planEnemyPack(m,left,lv+2,m.x+m.w/2,m.y+m.h*.45,110,1+(currentRun.phase>>2)),{guard:true});continue}
  const np=Math.max(2,Math.min(4,Math.round(left/4)));
  for(let k=0;k<np;k++){const n=Math.ceil(left/(np-k));left-=n;let cx,cy,t=0;do{cx=m.x+110+randomUnit()*(m.w-220);cy=m.y+120+randomUnit()*(m.h-200);t++}while(t<20&&m.camp&&Math.hypot(cx-m.camp[0],cy-m.camp[1])<230);
   const packElites=(session.world===1&&currentRun.phase===1)?0:(randomUnit()<.2+currentRun.phase*.02?1:0);
   spawnEnemyPack(m,planEnemyPack(m,n,lv,cx,cy,70,packElites),{rsp:1})}}
 // wanderers in corridors-adjacent spots of start room? none. Props:
 for(const m of currentRun.levelMap.rooms)decorateRoom(m)}

export function decorateRoom(m: LevelRoom){const P2=currentRun.levelMap.props,blocked=(x: number,y: number,rad: number)=>currentRun.levelMap.cors.some((c: LevelCorridor)=>x>c.x-rad&&x<c.x+c.w+rad&&y>c.y-rad&&y<c.y+c.h+rad)||(m.arena&&Math.hypot(x-m.x-m.w/2,y-m.y-m.h/2)<190+rad)||(m.camp&&Math.hypot(x-m.camp[0],y-m.camp[1])<140+rad)||(m.id===currentRun.levelMap.start&&Math.hypot(x-m.x-m.w/2,y-m.y-m.h/2)<120)||P2.some((o: MapFeature)=>Math.hypot(o.x-x,o.y-y)<o.rr+rad);
 const add=(n: string,x: number,y: number,s: number,solid: boolean)=>{const d=PROP_SPRITE_RECTS[n],w=d[2]*s;if(blocked(x,y,w/2+10))return false;P2.push({n,x,y,s,rr:w/2});if(solid)currentRun.levelMap.obs.push({x,y:y-6,r:Math.max(12,w*.42)});return true};
 // along top wall
 const tops=['shelf','cab1','cab2','cab3','shelf','barrels','hay'];for(let i=0;i<4;i++){const n=tops[randomUnit()*tops.length|0];add(n,m.x+80+randomUnit()*(m.w-160),m.y+(n==='shelf'||n.startsWith('cab')?78:70),1.35,true)}
 // corners
 for(const [a,b] of[[0,0],[1,0],[0,1],[1,1]])if(randomUnit()<.6){const n=['barrels','barrel','hay','bucket','bucketw','rockpile'][randomUnit()*6|0];add(n,a?m.x+m.w-50:m.x+50,b?m.y+m.h-20:m.y+80,1.35,n!=='bucket'&&n!=='bucketw')}
 // interior
 const nI=5+(randomUnit()*4|0);for(let i=0;i<nI;i++){const n=['rockbig','rocks','rocks2','rockpile','vase','bowl','barrel','table','chair','rocks'][randomUnit()*10|0];add(n,m.x+70+randomUnit()*(m.w-140),m.y+90+randomUnit()*(m.h-130),1.35,['rockbig','barrel','table','vase','rockpile'].includes(n))}}

export function updatePacksAndCamps(dt: number){for(const pk of currentRun.levelMap.packs){if(!pk.alive){}const alive=currentRun.enemies.some(e=>!e.dead&&e.pack===pk.pk);if(alive){pk.t=0;continue}if(!pk.t){pk.t=45;continue}pk.t-=dt;const m=currentRun.levelMap.rooms[pk.room];if(pk.t<=0&&!isInsideRoom(m,currentRun.player.x,currentRun.player.y,-200)){pk.t=0;const old=pk.pk,L=pk.list.map((q: PackMember)=>({...q}));currentRun.levelMap.packs=currentRun.levelMap.packs.filter((x: MapFeature)=>x!==pk);spawnEnemyPack(m,L,pk.o);break}}
 for(const c of currentRun.levelMap.camps){if(c.open)continue;if(!currentRun.enemies.some(e=>!e.dead&&e.pack===c.pk)&&Math.hypot(currentRun.player.x-c.x,currentRun.player.y-c.y+10)<46){c.open=true;incrementQuestCounter('camp');incrementQuestCounter('chest');currentRun.pickups.push({x:c.x+30,y:c.y+20,v:1,k:'chest'},{x:c.x,y:c.y+40,k:'item',it:createItem(EQUIP_SLOTS[randomUnit()*3|0],rollItemRarity(2))});for(let i=0;i<20;i++)currentRun.pickups.push({x:c.x+(randomUnit()-.5)*80,y:c.y+20+(randomUnit()-.5)*50,v:1,k:'coin'});spawnParticleBurst(c.x,c.y,'#f5b83d',20);spawnSpriteEffect('spark',c.x,c.y-20,2.5,.4);addChestKeys(0,1);if(randomUnit()<.3)addChestKeys(1,1);showBanner('Baú aberto!','+chave de baú, itens e moedas');playSfx('chest')}}}

export function buildCorridorLevel(){const r=mulberry32((session.world*1000+currentRun.phase*37+(Date.now()&1023))|0),rooms=[],cors=[],n=currentRun.isBossPhase?1:3;let cx=0,cy=0;
 for(let i=0;i<n;i++){const w=currentRun.isBossPhase?1100:620+r()*260,h=currentRun.isBossPhase?900:520+r()*180,x=cx-w/2,y=cy-h;rooms.push({x,y,w,h,q:0,k:0});
  if(i<n-1){const ch=220,cw=150,cx2=clamp(cx+(r()-.5)*420,x+cw/2+50,x+w-cw/2-50);cors.push({x:cx2-cw/2,y:y-ch-40,w:cw,h:ch+80,open:false});cx=cx2;cy=y-ch}}
 const dec: MapFeature[]=[],tor: MapFeature[]=[];for(const m of rooms){const nd=m.w*m.h/26000|0;for(let i=0;i<nd;i++)dec.push({x:m.x+30+r()*(m.w-60),y:m.y+40+r()*(m.h-70),k:['bone','crack','grate','stain','bone','crack'][r()*6|0],a:r()*TAU,s:.7+r()*.6});
  for(const fx of[.18,.5,.82]){const tx=m.x+m.w*fx;if(cors.some((c: LevelCorridor)=>tx>c.x-30&&tx<c.x+c.w+30&&Math.abs(c.y+c.h-40-m.y)<5))continue;tor.push({x:tx,y:m.y-8})}
  tor.push({x:m.x-8,y:m.y+m.h*.5},{x:m.x+m.w+8,y:m.y+m.h*.5})}
 currentRun.levelMap={rooms,cors,cur:0,dec,tor}}

export function pickSpawnPosition(): [number, number]{const m=currentRun.levelMap.rooms[currentRun.levelMap.cur];let x=m.x+m.w/2,y=m.y+m.h/2;for(let t=0;t<14;t++){x=m.x+40+randomUnit()*(m.w-80);y=m.y+50+randomUnit()*(m.h-90);if(Math.hypot(x-currentRun.player.x,y-currentRun.player.y)>280)break}spawnParticleBurst(x,y,'#6a5a7a',6);return[x,y]}

export function startRoomWave(i: number){const m=currentRun.levelMap.rooms[i];m.started=true;currentRun.levelMap.cur=i;if(currentRun.isBossPhase)return;for(let k=0;k<3+(currentRun.phase>>1)&&m.k<m.q;k++){const[x,y]=pickSpawnPosition();spawnEnemy(pickEnemyType(),x,y,false);m.k++}if(i>0)showBanner(`Sala ${i+1} de ${currentRun.levelMap.rooms.length}`,'')}
