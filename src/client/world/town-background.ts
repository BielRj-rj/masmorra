/** Baked town ground: decorations, roads, walls and the 512px background chunks. */


import { mulberry32 } from '../game/random';
import { loadedImages } from '../render/sprites';
import { isDecorationBlocked, isInSea, isOnPavement } from './town-collision';
import { TOWN_DECOR_EXCLUSION_ZONES, TOWN_EAST_HOUSES, TOWN_ELLIPSE_COLLIDERS, TOWN_FARM, TOWN_HEIGHT, TOWN_HOUSES, TOWN_MIN_X, TOWN_ROADS, TOWN_STREET_LAMPS, TOWN_WIDTH, WORLD_PORTALS } from './town-layout';
import { drawTownOutskirts } from './town-render';
import { townChunkCache, townScene, type TownDecorations } from './town-state';
import { TAU } from '@shared/math';

export function buildTownBackground(){if(!loadedImages.m_grass||!loadedImages.m_castle||!loadedImages.m_dirt)return null;const rr=mulberry32(4242),D: TownDecorations={fl:[],rk:[],tf:[],bl:[]};const onRoad=isDecorationBlocked;
 for(let i=0;i<420;i++)D.bl.push([TOWN_MIN_X+rr()*(TOWN_WIDTH-TOWN_MIN_X),rr()*TOWN_HEIGHT,60+rr()*120,rr()<.5]);
 for(let i=0;i<2600;i++){const x=TOWN_MIN_X+rr()*(TOWN_WIDTH-TOWN_MIN_X),y=420+rr()*(TOWN_HEIGHT-420);if(!onRoad(x,y))D.tf.push([x,y,rr()*3|0])}
 const FL=[[6,3,19,24],[136,7,16,16],[162,37,29,24],[38,39,20,15],[7,40,18,16],[13,98,18,16],[95,104,19,24],[9,72,15,14],[1,112,18,16]];
 for(let i=0;i<700;i++){const x=TOWN_MIN_X+rr()*(TOWN_WIDTH-TOWN_MIN_X),y=420+rr()*(TOWN_HEIGHT-420),q=FL[rr()*FL.length|0];if(!onRoad(x,y))D.fl.push([x,y,q])}
 for(let i=0;i<45;i++){const x=TOWN_MIN_X+rr()*(TOWN_WIDTH-TOWN_MIN_X),y=440+rr()*(TOWN_HEIGHT-440);if(!onRoad(x,y))D.rk.push([x,y])}
 townScene.decorations=D;
 townScene.trees=[];const ok=(x: number,y: number)=>!onRoad(x,y)&&!TOWN_STREET_LAMPS.some(l=>Math.hypot(x-l[0],y-l[1])<50)&&Math.hypot(x-480,y-480)>90&&!TOWN_HOUSES.some(H=>Math.abs(x-H.x)<H.w/2+50&&y>H.y-H.h-60&&y<H.y+50)&&!TOWN_EAST_HOUSES.some(H=>Math.abs(x-H.x)<H.w/2+50&&y>H.y-H.h-60&&y<H.y+50)&&y>430&&!WORLD_PORTALS.some(p=>Math.hypot(x-p.x,y-p.y)<120)&&!TOWN_DECOR_EXCLUSION_ZONES.some(k=>Math.hypot(x-k[0],y-k[1])<k[2])&&!(x>TOWN_FARM.x0-40&&x<TOWN_FARM.x1+40&&y>TOWN_FARM.y0-40&&y<TOWN_FARM.y1+60);
 for(let y=440;y<TOWN_HEIGHT+60;y+=56){for(const x of[TOWN_MIN_X+14+rr()*20,TOWN_WIDTH-14-rr()*20])if(!isInSea(x,y))townScene.trees.push([x,y,rr()<.6])}
 for(let x=TOWN_MIN_X+40;x<TOWN_WIDTH;x+=60){const xx=x+rr()*20;if(!isInSea(xx,TOWN_HEIGHT))townScene.trees.push([xx,TOWN_HEIGHT+10,rr()<.6])}
 for(let i=0;i<260;i++){const x=TOWN_MIN_X+60+rr()*(TOWN_WIDTH-TOWN_MIN_X-120),y=440+rr()*(TOWN_HEIGHT-480);if(ok(x,y)&&!townScene.trees.some(t=>Math.hypot(t[0]-x,t[1]-y)<70))townScene.trees.push([x,y,rr()<.6])}
 townChunkCache.clear();return true}

export function townBackgroundChunk(cx: number, cy: number){const k=cx+','+cy;let c=townChunkCache.get(k);if(c){townChunkCache.delete(k);townChunkCache.set(k,c);return c}c=renderTownBackgroundArea(cx*512,cy*512,512,512);townChunkCache.set(k,c);if(townChunkCache.size>36)townChunkCache.delete(townChunkCache.keys().next().value!);return c}

/** Bakes the town ground for the rectangle at (OX, OY) of size CW2 x CH2. */
export function renderTownBackgroundArea(OX: number, OY: number, CW2: number, CH2: number){const c=document.createElement('canvas');c.width=CW2;c.height=CH2;const g=c.getContext('2d')!;g.imageSmoothingEnabled=false;g.translate(-OX,-OY);const D=townScene.decorations!,inB=(x: number,y: number,m: number)=>x>OX-m&&x<OX+CW2+m&&y>OY-m&&y<OY+CH2+m;
 for(let y=Math.floor(OY/32)*32;y<OY+CH2;y+=32)for(let x=Math.floor(OX/32)*32;x<OX+CW2;x+=32)g.drawImage(loadedImages.m_grass,0,160,32,32,x,y,32,32);
 // manchas suaves de grama (claras e escuras)
 for(const b of D.bl){if(!inB(b[0],b[1],b[2]))continue;const gr=g.createRadialGradient(b[0],b[1],0,b[0],b[1],b[2]);gr.addColorStop(0,b[3]?'rgba(150,200,80,.16)':'rgba(10,50,20,.16)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(b[0]-b[2],b[1]-b[2],b[2]*2,b[2]*2)}
 // tufinhos
 for(const t of D.tf){if(!inB(t[0],t[1],10))continue;const x=t[0]|0,y=t[1]|0;g.fillStyle=['#2f6a26','#3f8a32','#4f9a3a'][t[2]];g.fillRect(x,y-5,2,5);g.fillRect(x+3,y-7,2,7);g.fillRect(x+6,y-4,2,4)}
 const pc=document.createElement('canvas');pc.width=pc.height=32;pc.getContext('2d')!.drawImage(loadedImages.m_dirt,32,160,32,32,0,0,32,32);const pat=g.createPattern(pc,'repeat')!;
 g.lineCap=g.lineJoin='round';
 // ruas em duas passadas: borda de tudo primeiro, depois o miolo (sem risco cruzando)
 for(const r of TOWN_ROADS){g.beginPath();g.moveTo(r[0],r[1]);g.lineTo(r[2],r[3]);g.strokeStyle='rgba(70,48,24,.55)';g.lineWidth=r[4]+12;g.stroke()}
 for(const d of TOWN_ELLIPSE_COLLIDERS){g.fillStyle='rgba(70,48,24,.55)';g.beginPath();g.ellipse(d[0],d[1],d[2]+7,d[3]+7,0,0,TAU);g.fill()}
 for(const r of TOWN_ROADS){g.beginPath();g.moveTo(r[0],r[1]);g.lineTo(r[2],r[3]);g.strokeStyle=pat;g.lineWidth=r[4];g.stroke()}
 for(const d of TOWN_ELLIPSE_COLLIDERS){g.fillStyle=pat;g.beginPath();g.ellipse(d[0],d[1],d[2],d[3],0,0,TAU);g.fill()}
 // pedrinhas de calçamento
 const rr=mulberry32(OX*7+OY*13+5);g.fillStyle='rgba(255,240,210,.10)';for(let i=0;i<120;i++){const x=OX+rr()*CW2,y=OY+rr()*CH2;if(isOnPavement(x,y))g.fillRect(x|0,y|0,6,4)}
 drawTownOutskirts(g,mulberry32(4243));
 if(loadedImages.m_flowers)for(const f of D.fl){if(!inB(f[0],f[1],30))continue;const q=f[2];g.drawImage(loadedImages.m_flowers,q[0],q[1],q[2],q[3],f[0],f[1],q[2],q[3])}
 if(loadedImages.m_rock)for(const r of D.rk)if(inB(r[0],r[1],40))g.drawImage(loadedImages.m_rock,0,0,40,32,r[0],r[1],40,32);
 // muralha do castelo
 if(OY<420){g.fillStyle='#6d6a73';g.fillRect(TOWN_MIN_X,300,TOWN_WIDTH-TOWN_MIN_X,110);g.fillStyle='#8a8792';for(let x=TOWN_MIN_X;x<TOWN_WIDTH;x+=40){g.fillRect(x,286,26,22)}g.fillStyle='#55525c';for(let y=318;y<410;y+=18)for(let x=TOWN_MIN_X+(y/18%2)*20;x<TOWN_WIDTH;x+=40)g.fillRect(x,y,38,2);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(TOWN_MIN_X,404,TOWN_WIDTH-TOWN_MIN_X,10)}
 return c}
