/** World zone maps (the overworld between town and phases): layout, collision and roaming mobs. */

import type { Vec2 } from '@shared/types';

import { episodeOf } from '../combat/enemy-spawning';
import { mulberry32 } from '../game/random';
import { phasesInWorld } from '../game/world-progress';
import { dirOfA } from '../render/glow';
import { getElement } from '../ui/dom';
import { townHero } from './town-state';

/** A phase entrance (cave) on a zone map. */
export interface ZoneNode extends Vec2 {
  /** Phase number. */
  n: number;
}

/** A monster roaming a zone map; touching it starts its phase. */
export interface ZoneMob extends Vec2 {
  spr: string;
  /** Home point it wanders around. */
  hx: number;
  hy: number;
  /** Current walk target. */
  tx: number;
  ty: number;
  wait: number;
  dir: number;
  /** Walk animation time. */
  wt: number;
  mv: boolean;
  lv: number;
  /** Phase it belongs to. */
  node: number;
  /** Seconds left chasing the hero. */
  ag: number;
}

export type ZoneTree = [x: number, y: number, isPine: boolean];

/** The overworld map of one world: phase caves, camp, return portal and roaming mobs. */
export interface ZoneMap {
  w: number;
  /** Number of phases in this world. */
  n: number;
  ZW: number;
  ZH: number;
  nodes: ZoneNode[];
  camp: Vec2;
  /** Return portal to the town. */
  back: Vec2;
  /** Zone scout NPC. */
  sc: Vec2;
  /** Gate into the open world (world 1 only). */
  gate?: Vec2;
  mobs: ZoneMob[];
  trees: ZoneTree[];
  bg: HTMLCanvasElement | null;
  /** Hero spawn point. */
  px?: number;
  py?: number;
  open?: boolean;
}

export function buildZoneMap(w: number): ZoneMap{if(w===1)return buildFirstZoneMap();const n=phasesInWorld(w),rows=Math.ceil(n/3),ZW=960,ZH=760+rows*250,rr=mulberry32(w*131+7);const nodes: ZoneNode[]=[];
 for(let i=0;i<n;i++){const r=i/3|0,k=i%3,xs=r%2?[760,480,200]:[200,480,760];nodes.push({n:i+1,x:xs[k]+(rr()*60-30),y:ZH-430-r*250-(k===1?40:0)})}
 const camp={x:300,y:ZH-180},back={x:110,y:ZH-110},sc={x:450,y:ZH-200};
 const mobs: ZoneMob[]=[];const MT=['esq','arq','garq','skmago','ogro'];for(let i=0;i<Math.min(14,n+3);i++){const nd=nodes[(i*7)%n],a=rr()*6.28;mobs.push({spr:MT[(w+i)%MT.length],x:nd.x+Math.cos(a)*110,y:nd.y+60+Math.sin(a)*60,hx:nd.x,hy:nd.y+60,tx:0,ty:0,wait:rr()*3,dir:2,wt:0,mv:false,lv:1+(episodeOf(w,nd.n)-1)*4,node:nd.n,ag:0});mobs[i].tx=mobs[i].x;mobs[i].ty=mobs[i].y}
 const trees: ZoneTree[]=[];const near=(x: number,y: number,d: number)=>nodes.some(q=>Math.hypot(q.x-x,q.y-y)<d)||Math.hypot(camp.x-x,camp.y-y)<230;
 for(let i=0;i<ZH/14;i++){const x=20+rr()*(ZW-40),y=40+rr()*(ZH-80);if(near(x,y,150))continue;if(trees.some(t=>Math.hypot(t[0]-x,t[1]-y)<60))continue;trees.push([x,y,rr()<(w===6||w===2||w===8?.85:.45)])}
 return{w,n,ZW,ZH,nodes,camp,back,sc,mobs,trees,bg:null,px:camp.x,py:camp.y+80}}

export function buildFirstZoneMap(): ZoneMap{const ZW=960,ZH=1100,rr=mulberry32(131);const camp={x:300,y:ZH-180},back={x:110,y:ZH-110},sc={x:450,y:ZH-200},gate={x:520,y:420};const mobs: ZoneMob[]=[];const MT=['esq','arq','garq'];for(let i=0;i<5;i++){const a=rr()*6.28;mobs.push({spr:MT[i%3],x:gate.x+Math.cos(a)*200,y:gate.y+120+Math.sin(a)*60,hx:gate.x+Math.cos(a)*200,hy:gate.y+120,tx:0,ty:0,wait:rr()*3,dir:2,wt:0,mv:false,lv:1+i,node:1,ag:0});mobs[i].tx=mobs[i].x;mobs[i].ty=mobs[i].y}
 const trees: ZoneTree[]=[];for(let i=0;i<90;i++){const x=20+rr()*(ZW-40),y=40+rr()*(ZH-80);if(Math.hypot(x-gate.x,y-gate.y)<260||Math.hypot(x-camp.x,y-camp.y)<230||Math.abs(x-(camp.x+(gate.x-camp.x)*((ZH-180-y)/(ZH-600))))<70&&y>gate.y&&y<camp.y)continue;if(trees.some(t=>Math.hypot(t[0]-x,t[1]-y)<60))continue;trees.push([x,y,rr()<.5])}
 return{w:1,n:phasesInWorld(1),ZW,ZH,nodes:[],camp,back,sc,gate,mobs,trees,bg:null,open:true}}

export function isZoneBlocked(Z: ZoneMap, x: number, y: number): boolean{if(x<30||x>Z.ZW-30||y<40||y>Z.ZH-30)return true;if(Z.gate&&Math.abs(x-Z.gate.x)<118&&y>Z.gate.y-60&&y<Z.gate.y+6)return true;for(const t of Z.trees)if(Math.hypot(x-t[0],(y-t[1])*1.5)<18)return true;for(const q of Z.nodes)if(Math.abs(x-q.x)<50&&y>q.y-30&&y<q.y+8)return true;return false}

export function stepZoneMob(Z: ZoneMap, m: ZoneMob, dt: number){const d2=Math.hypot(townHero.x-m.x,townHero.y-m.y);if(d2<110&&m.ag<=0)m.ag=2.5;if(m.ag>0){m.ag-=dt;m.tx=townHero.x;m.ty=townHero.y;if(d2<34){m.tx=m.x;m.ty=m.y}}
 if(m.wait>0&&m.ag<=0){m.wait-=dt;m.mv=false;return}const dx=m.tx-m.x,dy=m.ty-m.y,d=Math.hypot(dx,dy);if(d<4){const a=Math.random()*6.28;m.tx=m.hx+Math.cos(a)*90;m.ty=m.hy+Math.sin(a)*50;m.wait=1+Math.random()*3;m.mv=false;return}
 const sp=(m.ag>0?75:35)*dt,nx=m.x+dx/d*sp,ny=m.y+dy/d*sp;if(!isZoneBlocked(Z,nx,ny)){m.x=nx;m.y=ny;m.mv=true}else{m.tx=m.x;m.ty=m.y}if(Math.hypot(m.x-m.hx,m.y-m.hy)>200){m.ag=0;m.tx=m.hx;m.ty=m.hy}m.dir=dirOfA(Math.atan2(dy,dx));m.wt+=dt}

export function showZoneTitle(t: string){const el=document.createElement('div');el.className='zfade';el.innerHTML=`<b>${t}</b>`;getElement('t-mapa')!.appendChild(el);setTimeout(()=>el.remove(),1900)}
