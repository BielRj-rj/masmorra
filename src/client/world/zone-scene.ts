/** Sub-area exploration zones: rendering, resource nodes, NPCs and portal transitions. */


import { ZONE_SCOUT } from '../data/npcs';
import { STORY_CHAPTERS, WORLD_THEMES } from '../data/story';
import { clock } from '../game/clock';
import { mountSpeedMultiplier } from '../game/mount';
import { startRun } from '../game/run-flow';
import { session } from '../game/session';
import { bestPhaseReached } from '../game/world-progress';
import { isZoneQuestReady } from '../game/zone-quests';
import { drawGroundShadow, drawOutlinedLabel } from '../render/canvas-shapes';
import { dirOfA } from '../render/glow';
import { drawTownHero } from '../render/hero-sprites';
import { drawNightOverlay, type ViewportCanvas } from '../render/lighting';
import { drawLpcSprite } from '../render/lpc-sprites';
import { loadedImages } from '../render/sprites';
import { flushTopLayer, topLayerQueue, type DepthSortedDraw } from '../render/top-layer';
import { view } from '../render/view';
import { openNpcDialogue } from '../ui/dialogue';
import { requireElement } from '../ui/dom';
import { menuState } from '../ui/menu-state';
import { showTownToast } from '../ui/notifications';
import { renderTownHud } from '../ui/town-hud';
import { stepTownHeroGrid } from './grid-movement';
import { hubLocation } from './hub-location';
import { WORLD_PORTALS } from './town-layout';
import { drawTree, zoneLightSources } from './town-render';
import { townCamera, townHero, townInput, type TownPendingAction } from './town-state';
import { buildZoneMap, isZoneBlocked, showZoneTitle, stepZoneMob } from './zone-map';
import { drawOpenWorldGate, drawPhaseCave, drawZoneCamp, drawZoneReturnPortal, renderZoneBackground } from './zone-render';
import { TAU } from '@shared/math';

export function drawZone(_t: number, c: ViewportCanvas, dt: number){const Z=hubLocation.zone!;if(!Z.bg)Z.bg=renderZoneBackground(Z);const dpr=Math.min(2,devicePixelRatio||1),cw=c.width,ch=c.height;
 if(stepTownHeroGrid(dt,(x,y)=>isZoneBlocked(Z,x,y))){for(const m of Z.mobs)stepZoneMob(Z,m,dt)}else if(!requireElement('tdlg').classList.contains('on')&&!requireElement('psheet').classList.contains('on')){const dx=townHero.tx-townHero.x,dy=townHero.ty-townHero.y,d=Math.hypot(dx,dy);if(d>3){const sp=Math.min(d,175*mountSpeedMultiplier()*dt),nx=townHero.x+dx/d*sp,ny=townHero.y+dy/d*sp;let mv=false;if(!isZoneBlocked(Z,nx,ny)){townHero.x=nx;townHero.y=ny;mv=true}else if(!isZoneBlocked(Z,nx,townHero.y)){townHero.x=nx;mv=true}else if(!isZoneBlocked(Z,townHero.x,ny)){townHero.y=ny;mv=true}if(!mv){const a0=Math.atan2(dy,dx);for(const da of[.6,-.6,1.2,-1.2,1.6,-1.6]){const ax=townHero.x+Math.cos(a0+da)*sp,ay=townHero.y+Math.sin(a0+da)*sp;if(!isZoneBlocked(Z,ax,ay)){townHero.x=ax;townHero.y=ay;mv=true;break}}}if(!mv){townHero.tx=townHero.x;townHero.ty=townHero.y}townHero.dir=dirOfA(Math.atan2(dy,dx));townHero.wt+=dt;townHero.mv=mv}else townHero.mv=false;for(const m of Z.mobs)stepZoneMob(Z,m,dt)}else townHero.mv=false;
 // proximidade
 let near: TownPendingAction | null=null,bd=1e9;if(Z.gate){const d=Math.hypot(townHero.x-Z.gate.x,townHero.y-Z.gate.y-40);if(d<90){bd=d;near={k:'gate'}}}for(const q of Z.nodes){const d=Math.hypot(townHero.x-q.x,townHero.y-(q.y+40));if(d<70&&d<bd){bd=d;near={k:'cave',n:q.n}}}{const d=Math.hypot(townHero.x-Z.sc.x,townHero.y-Z.sc.y);if(d<70&&d<bd){bd=d;near={k:'sc'}}}{const d=Math.hypot(townHero.x-Z.back.x,townHero.y-Z.back.y);if(d<55&&d<bd){near={k:'back'}}}
 const key=near?near.k+(near.n||''):'';if(key!==townInput.promptKey){townInput.promptKey=key;const b=requireElement('tprompt');if(!near)b.hidden=true;else{b.hidden=false;const best=bestPhaseReached(Z.w);b.textContent=near.k==='gate'?'⚔ Explorar o Mundo Aberto':near.k==='sc'?`💬 Falar com ${ZONE_SCOUT.n}`:near.k==='back'?'🌀 Voltar ao reino':(near.n||0)>best+1?`🔒 Fase ${near.n} bloqueada`:`⚔ Entrar: Fase ${near.n} · ${STORY_CHAPTERS[Z.w].n[(near.n||1)-1]||''}`;b.dataset.k=JSON.stringify(near)}}
 if(townInput.pendingAction&&!townHero.mv&&near&&JSON.stringify(near)===JSON.stringify(townInput.pendingAction)){const q=townInput.pendingAction;townInput.pendingAction=null;runZoneAction(q)}else if(townInput.pendingAction&&!townHero.mv&&Math.hypot(townHero.x-townHero.tx,townHero.y-townHero.ty)<4)townInput.pendingAction=null;
 const Zm=Math.max(.95,Math.min(1.6,c.clientWidth/410))*dpr,vw=cw/Zm,vh=ch/Zm;townCamera.x+=(townHero.x-townCamera.x)*Math.min(1,dt*8);townCamera.y+=(townHero.y-30-townCamera.y)*Math.min(1,dt*8);const camX=Math.max(vw/2,Math.min(Z.ZW-vw/2,townCamera.x)),camY=Math.max(vh/2,Math.min(Z.ZH-vh/2,townCamera.y));c._v={Z:Zm,camX,camY,vw,vh,dpr};
 const g=c.getContext('2d')!;g.setTransform(1,0,0,1,0,0);g.fillStyle='#0d1a0a';g.fillRect(0,0,cw,ch);g.setTransform(Zm,0,0,Zm,-(camX-vw/2)*Zm,-(camY-vh/2)*Zm);g.imageSmoothingEnabled=false;
 const x0=Math.max(0,camX-vw/2-120),y0=Math.max(0,camY-vh/2-160),x1=Math.min(Z.ZW,camX+vw/2+120),y1=Math.min(Z.ZH,camY+vh/2+200);g.drawImage(Z.bg,x0,y0,x1-x0,y1-y0,x0,y0,x1-x0,y1-y0);
 if(Math.hypot(townHero.x-townHero.tx,townHero.y-townHero.ty)>6){g.strokeStyle=`rgba(255,230,140,${.5+Math.sin(clock.time*8)*.2})`;g.lineWidth=2;g.beginPath();g.ellipse(townHero.tx,townHero.ty,10,4,0,0,TAU);g.stroke()}
 const O: DepthSortedDraw[]=[];if(Z.gate)O.push([Z.gate.y,()=>drawOpenWorldGate(g,Z)]);for(const q of Z.nodes)if(q.y+40>y0&&q.y-120<y1)O.push([q.y,()=>drawPhaseCave(g,Z,q)]);O.push([Z.camp.y,()=>drawZoneCamp(g,Z)]);O.push([Z.back.y,()=>drawZoneReturnPortal(g,Z)]);
 for(const tr of Z.trees)if(tr[1]>y0&&tr[1]-100<y1&&tr[0]>x0-60&&tr[0]<x1+60)O.push([tr[1],()=>drawTree(g,tr[0],tr[1],tr[2])]);
 O.push([Z.sc.y,()=>{drawGroundShadow(g,Z.sc.x,Z.sc.y,15,6);g.save();g.translate(Z.sc.x,Z.sc.y);const o=view.ctx;view.ctx=g;drawLpcSprite(ZONE_SCOUT.spr,Math.hypot(townHero.x-Z.sc.x,townHero.y-Z.sc.y)<110?dirOfA(Math.atan2(townHero.y-Z.sc.y,townHero.x-Z.sc.x)):2,false,0,1);view.ctx=o;g.restore();drawOutlinedLabel(g,Z.sc.x,Z.sc.y-60,ZONE_SCOUT.n,'#fff',10);if(isZoneQuestReady()){g.fillStyle='#ffd76b';g.strokeStyle='#0c0a2e';g.lineWidth=3;g.font='900 22px Fredoka,sans-serif';g.textAlign='center';const b=Math.sin(clock.time*5)*3;g.strokeText('!',Z.sc.x,Z.sc.y-70+b);g.fillText('!',Z.sc.x,Z.sc.y-70+b)}}]);
 for(const m of Z.mobs)if(m.y>y0&&m.y-80<y1)O.push([m.y,()=>{if(!loadedImages[m.spr+'_walk'])return;drawGroundShadow(g,m.x,m.y,14,5);g.save();g.translate(m.x,m.y);const o=view.ctx;view.ctx=g;drawLpcSprite(m.spr,m.dir,false,m.mv?1+((m.wt*10)|0)%8:0,m.spr==='ogro'?1.25:1);view.ctx=o;g.restore();drawOutlinedLabel(g,m.x,m.y-(m.spr==='ogro'?72:58),`Nv ${m.lv}`,'#ffb0a0',9);if(m.ag>0){g.fillStyle='#ff4a3a';g.font='900 16px Fredoka,sans-serif';g.textAlign='center';g.fillText('!',m.x,m.y-(m.spr==='ogro'?80:66))}}]);
 O.push([townHero.y,()=>drawTownHero(g,townHero.x,townHero.y,townHero.dir,townHero.mv,townHero.wt)]);
 O.sort((a,b)=>a[0]-b[0]);for(const o of O)o[1]();g.save();g.globalAlpha=.38;drawTownHero(g,townHero.x,townHero.y,townHero.dir,townHero.mv,townHero.wt);g.restore();
 try{drawNightOverlay(g,c,zoneLightSources(Z))}catch(e){}try{const v=c._v;g.setTransform(v.Z,0,0,v.Z,-(v.camX-v.vw/2)*v.Z,-(v.camY-v.vh/2)*v.Z);flushTopLayer()}catch(e){topLayerQueue.length=0}
 // névoa do tema
 g.setTransform(1,0,0,1,0,0);const vg=g.createRadialGradient(cw/2,ch/2,Math.min(cw,ch)*.3,cw/2,ch/2,Math.max(cw,ch)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(5,4,20,.6)');g.fillStyle=vg;g.fillRect(0,0,cw,ch)}

export function enterZone(w: number){hubLocation.zone=buildZoneMap(w);session.world=w;menuState.selectedNode=null;townHero.x=townHero.tx=hubLocation.zone.camp.x;townHero.y=townHero.ty=hubLocation.zone.camp.y+90;townCamera.x=townHero.x;townCamera.y=townHero.y;townInput.promptKey=null;townInput.pendingAction=null;showZoneTitle(WORLD_THEMES[w][0]);renderTownHud()}

export function exitZone(){hubLocation.zone=null;townHero.x=townHero.tx=WORLD_PORTALS[0].x;townHero.y=townHero.ty=WORLD_PORTALS[0].y+50;const P=WORLD_PORTALS[(session.world||1)-1];if(P){townHero.x=townHero.tx=P.x;townHero.y=townHero.ty=P.y+50}townCamera.x=townHero.x;townCamera.y=townHero.y;townInput.promptKey=null;townInput.pendingAction=null;showZoneTitle('Reino de Valdoria');renderTownHud()}

export function runZoneAction(q: TownPendingAction){const Z=hubLocation.zone!;if(q.k==='gate'){session.world=1;startRun('open');return}if(q.k==='back'){exitZone();return}if(q.k==='sc'){openNpcDialogue('zona');return}const best=bestPhaseReached(Z.w);if((q.n||0)>best+1){showTownToast(`🔒 Termine a fase ${best+1} primeiro`);return}menuState.selectedNode=q.n||null;session.world=Z.w;startRun('hist')}
