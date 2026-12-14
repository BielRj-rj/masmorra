/** Main town scene loop: camera, chunked ground, NPCs, hero movement and proximity actions. */


import { clock } from '../game/clock';
import { mountSpeedMultiplier } from '../game/mount';
import { startRun } from '../game/run-flow';
import { session } from '../game/session';
import { drawTutorialIndicator, completeTutorialAtPortal, tryTutorialTalk } from '../game/tutorial-flow';
import { dirOfA } from '../render/glow';
import { drawTownHero } from '../render/hero-sprites';
import { drawNightOverlay, type ViewportCanvas } from '../render/lighting';
import { queueRemotePlayersInTown } from '../render/remote-players';
import { flushTopLayer, topLayerQueue, type DepthSortedDraw } from '../render/top-layer';
import { showLockedWorldDialogue, openNpcDialogue } from '../ui/dialogue';
import { getElement, requireElement } from '../ui/dom';
import { renderTownHud } from '../ui/town-hud';
import { stepTownHeroGrid } from './grid-movement';
import { hubLocation } from './hub-location';
import { drawRoom, enterRoom } from './room-scene';
import { buildTownBackground, townBackgroundChunk } from './town-background';
import { relocationOffset, type RelocatedBuildingId, TOWN_ARCH, TOWN_BARN, TOWN_DOORS, TOWN_GUARD_POST, TOWN_HEIGHT, TOWN_MIN_X, TOWN_OBELISK, TOWN_QUICK_TRAVEL_SPOT, TOWN_WELL, TOWN_WIDTH, TOWN_WINDMILL, WORLD_PORTALS } from './town-layout';
import { drawTownNpc, TOWN_NPCS, isTownBlocked } from './town-npcs';
import { drawAmbientLife, drawArcaneTower, drawArcaneTowerFront, drawArenaFloor, drawArenaWall, drawArenaWallFront, drawBarn, drawCastle, drawDockFront, drawForge, drawForgeFront, drawFountain, drawGuardPost, drawKiroCamp, drawKiroFront, drawMarketStall, drawMarketStallFront, drawObelisk, drawPlazaArch, drawPlazaFloor, drawQuestBoard, drawScarecrow, drawShip, drawTree, drawWell, drawWindmill, drawWorkshop, drawWorkshopFront, drawWorldPortal, townLightSources } from './town-render';
import { queueTownScenery } from './town-scenery';
import { townCamera, townHero, townInput, townScene, type TownPendingAction } from './town-state';
import { drawZone } from './zone-scene';
import { TAU } from '@shared/math';

export function drawTown(t: number){const c=getElement<ViewportCanvas>('town');if(!c||!c.clientWidth)return;const dpr=Math.min(2,devicePixelRatio||1),cw=Math.round(c.clientWidth*dpr),ch=Math.round(c.clientHeight*dpr);if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch}
 if(!townScene.isBackgroundBuilt){townScene.isBackgroundBuilt=buildTownBackground();if(!townScene.isBackgroundBuilt)return;renderTownHud()}const dt=Math.min(.05,t-(townScene.lastFrameTime||t));townScene.lastFrameTime=t;clock.time=t;if(hubLocation.room){drawRoom(t,c,dt);return}if(hubLocation.zone){drawZone(t,c,dt);return}
 // movimento
 if(stepTownHeroGrid(dt,isTownBlocked)){}else if(!requireElement('tdlg').classList.contains('on')&&!requireElement('psheet').classList.contains('on')){const dx=townHero.tx-townHero.x,dy=townHero.ty-townHero.y,d=Math.hypot(dx,dy);if(d>3){const sp=Math.min(d,175*mountSpeedMultiplier()*dt),nx=townHero.x+dx/d*sp,ny=townHero.y+dy/d*sp;let moved=false;if(!isTownBlocked(nx,ny)){townHero.x=nx;townHero.y=ny;moved=true}else if(!isTownBlocked(nx,townHero.y)){townHero.x=nx;moved=true}else if(!isTownBlocked(townHero.x,ny)){townHero.y=ny;moved=true}if(!moved){const a0=Math.atan2(dy,dx);for(const da of[.6,-.6,1.2,-1.2,1.6,-1.6]){const ax=townHero.x+Math.cos(a0+da)*sp,ay=townHero.y+Math.sin(a0+da)*sp;if(!isTownBlocked(ax,ay)){townHero.x=ax;townHero.y=ay;moved=true;break}}}if(!moved){townHero.tx=townHero.x;townHero.ty=townHero.y}townHero.dir=dirOfA(Math.atan2(dy,dx));townHero.wt+=dt;townHero.mv=moved}else townHero.mv=false}else townHero.mv=false;
 // proximidade
 let near: TownPendingAction | null=null,bd=1e9;for(const id in TOWN_NPCS){const N=TOWN_NPCS[id],d=Math.hypot(townHero.x-N.x,townHero.y-N.y);if(d<78&&d<bd){bd=d;near={k:'npc',id}}}for(const P of WORLD_PORTALS){const d=Math.hypot(townHero.x-P.x,townHero.y-(P.y+30));if(d<75&&d<bd){bd=d;near={k:'por',w:P.w}}}{const d=Math.hypot(townHero.x-TOWN_QUICK_TRAVEL_SPOT.x,townHero.y-TOWN_QUICK_TRAVEL_SPOT.y);if(d<60&&d<bd){near={k:'quick'}}}for(const k in TOWN_DOORS){const D=TOWN_DOORS[k];if(Math.hypot(townHero.x-D.x,townHero.y-D.y-14)<44)near={k:'door',d:k}}
 const key=near?near.k+(near.id||near.w||near.d||''):'';if(key!==townInput.promptKey){townInput.promptKey=key;const b=requireElement('tprompt');if(!near)b.hidden=true;else{b.hidden=false;const mx=Math.max(1,session.save.mundo||1);b.textContent=near.k==='door'?`🚪 Entrar: ${TOWN_DOORS[near.d!].n}`:near.k==='npc'?`💬 Falar com ${TOWN_NPCS[near.id!].n}`:near.k==='quick'?`⚡ Atalho: Mundo ${Math.min(10,mx)}`:(near.w||0)>mx?`🔒 Mundo ${near.w} selado`:`🌀 Entrar no Mundo ${near.w}`;b.dataset.k=JSON.stringify(near)}}
 if(townInput.pendingAction&&!townHero.mv&&near&&near.k===townInput.pendingAction.k&&near.id===townInput.pendingAction.id&&near.d===townInput.pendingAction.d&&near.w===townInput.pendingAction.w&&near.n===townInput.pendingAction.n){const q=townInput.pendingAction;townInput.pendingAction=null;runTownAction(q)}else if(townInput.pendingAction&&!townHero.mv&&Math.hypot(townHero.x-townHero.tx,townHero.y-townHero.ty)<4)townInput.pendingAction=null;
 // câmera
 const Z=Math.max(.62,Math.min(1.15,c.clientWidth/560))*dpr,vw=cw/Z,vh=ch/Z;townCamera.x+=(townHero.x-townCamera.x)*Math.min(1,dt*8);townCamera.y+=(townHero.y-30-townCamera.y)*Math.min(1,dt*8);const camX=Math.max(TOWN_MIN_X+vw/2,Math.min(TOWN_WIDTH-vw/2,townCamera.x)),camY=Math.max(vh/2,Math.min(TOWN_HEIGHT-vh/2,townCamera.y));c._v={Z,camX,camY,vw,vh,dpr};
 const g=c.getContext('2d')!;g.setTransform(1,0,0,1,0,0);g.fillStyle='#1d3a14';g.fillRect(0,0,cw,ch);g.setTransform(Z,0,0,Z,-(camX-vw/2)*Z,-(camY-vh/2)*Z);g.imageSmoothingEnabled=false;
 const x0=camX-vw/2-120,x1=camX+vw/2+120,y0=camY-vh/2-160,y1=camY+vh/2+200;
 for(let cy=Math.floor(Math.max(0,y0)/512);cy*512<Math.min(TOWN_HEIGHT+100,y1);cy++)for(let cx=Math.floor(Math.max(TOWN_MIN_X,x0)/512);cx*512<Math.min(TOWN_WIDTH,x1);cx++)g.drawImage(townBackgroundChunk(cx,cy),cx*512,cy*512);
 // alvo de toque
 if(Math.hypot(townHero.x-townHero.tx,townHero.y-townHero.ty)>6){g.strokeStyle=`rgba(255,230,140,${.5+Math.sin(clock.time*8)*.2})`;g.lineWidth=2;g.beginPath();g.ellipse(townHero.tx,townHero.ty,10,4,0,0,TAU);g.stroke()}
 const O: DepthSortedDraw[]=[];const TR=(k: RelocatedBuildingId, sy: number, fn: (ctx: CanvasRenderingContext2D) => void)=>{const[dx,dy]=relocationOffset(k);O.push([sy+dy,()=>{g.save();g.translate(dx,dy);fn(g);g.restore()}])};O.push([420,()=>drawCastle(g)]);O.push([664,()=>drawFountain(g)]);TR('forge',600,drawForge);TR('forge',722,drawForgeFront);TR('stall',600,drawMarketStall);TR('stall',690,drawMarketStallFront);TR('magic',900,drawArcaneTower);TR('magic',1012,drawArcaneTowerFront);TR('rack',0,drawArenaFloor);O[O.length-1][0]=0;TR('rack',900,drawArenaWall);TR('rack',1012,drawArenaWallFront);TR('kiro',1200,drawKiroCamp);TR('kiro',1290,drawKiroFront);TR('board',812,drawQuestBoard);TR('work',500,drawWorkshop);TR('work',600,drawWorkshopFront);O.push([TOWN_GUARD_POST.y,()=>drawGuardPost(g)]);O.push([TOWN_ARCH.y,()=>drawPlazaArch(g)]);O.push([0,()=>drawPlazaFloor(g)]);O.push([TOWN_OBELISK.y,()=>drawObelisk(g)]);O.push([TOWN_WINDMILL.y,()=>drawWindmill(g)]);O.push([TOWN_BARN.y,()=>drawBarn(g)]);O.push([1830,()=>drawScarecrow(g)]);O.push([2350,()=>drawShip(g)]);O.push([2122,()=>drawDockFront(g)]);O.push([TOWN_WELL.y,()=>drawWell(g)]);
 for(const P of WORLD_PORTALS)if(P.y+60>y0&&P.y-160<y1)O.push([P.y,()=>drawWorldPortal(g,P)]);
 for(const tr of townScene.trees)if(tr[1]>y0&&tr[1]-100<y1&&tr[0]>x0&&tr[0]<x1)O.push([tr[1],()=>drawTree(g,tr[0],tr[1],tr[2])]);
 for(const id in TOWN_NPCS)O.push([TOWN_NPCS[id].y,()=>drawTownNpc(g,id)]);queueTownScenery(O,g,dt,y0,y1);try{queueRemotePlayersInTown(O,g)}catch(e){}
 O.push([townHero.y,()=>drawTownHero(g,townHero.x,townHero.y,townHero.dir,townHero.mv,townHero.wt)]);
 O.sort((a,b)=>a[0]-b[0]);for(const o of O)o[1]();g.save();g.globalAlpha=.38;drawTownHero(g,townHero.x,townHero.y,townHero.dir,townHero.mv,townHero.wt);g.restore();drawAmbientLife(g,dt,x0,y0,x1,y1);try{drawNightOverlay(g,c,townLightSources())}catch(e){}try{const v=c._v;g.setTransform(v.Z,0,0,v.Z,-(v.camX-v.vw/2)*v.Z,-(v.camY-v.vh/2)*v.Z);flushTopLayer()}catch(e){topLayerQueue.length=0}try{drawTutorialIndicator(g,c)}catch(e){}
 // vinheta
 g.setTransform(1,0,0,1,0,0);const vg=g.createRadialGradient(cw/2,ch/2,Math.min(cw,ch)*.35,cw/2,ch/2,Math.max(cw,ch)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(10,8,40,.45)');g.fillStyle=vg;g.fillRect(0,0,cw,ch)}

export function runTownAction(q: TownPendingAction){if(q.k==='door'){enterRoom(q.d!);return}if(q.k==='npc'){if(!tryTutorialTalk(q.id!))openNpcDialogue(q.id!,q.tab)}else if(q.k==='quick'){const w=Math.min(10,Math.max(1,session.save.mundo||1));completeTutorialAtPortal(w);session.world=w;startRun('open')}else{const w=q.w||1;completeTutorialAtPortal(w);if(w>Math.max(1,session.save.mundo||1))showLockedWorldDialogue(w);else{session.world=w;startRun('open')}}}
