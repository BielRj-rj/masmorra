import { hideHub3D } from '../render3d/hub3d';
import { renderTown3D } from '../render3d/town3d';
import type { ViewportCanvas } from './lighting';
import { hubLocation } from '../world/hub-location';
/** Animated hero preview portraits rendered onto menu and class-card canvases. */


import type { HeroClassId } from '@shared/types';
import { session } from '../game/session';
import { animateCharacterSelect } from '../ui/character-flow';
import { drawDialogueStage } from '../ui/dialogue';
import { getElement, requireElement } from '../ui/dom';
import { heroPreview, menuState } from '../ui/menu-state';
import { drawTown } from '../world/town-scene';
import { gameContext } from './game-canvas';
import { drawHero } from './hero-sprites';
import { heroDrawers } from './procedural-sprites';
import { view } from './view';
import { TAU } from '@shared/math';

export function renderMenuPortraits(t: number){try{drawDialogueStage(t)}catch(e){}try{animateCharacterSelect(t)}catch(e){}if(menuState.tab==='mapa'){try{drawTown(t)}catch(e){console.error(e)}}try{const tc=document.getElementById('town') as ViewportCanvas|null;if(tc)renderTown3D(tc,menuState.tab==='mapa'&&!hubLocation.room&&!hubLocation.zone);if(!(menuState.tab==='mapa'&&hubLocation.zone))hideHub3D()}catch(e){console.error(e)}if(menuState.tab==='heroi'&&menuState.heroSubTab==='heroi'){const c=requireElement<HTMLCanvasElement>('hero');{const cw=Math.min(1400,Math.round(c.clientWidth*2)),ch=Math.min(1400,Math.round(c.clientHeight*2));if(cw>0&&ch>0&&(c.width!==cw||c.height!==ch)){c.width=cw;c.height=ch}}const g=c.getContext('2d')!,SC=Math.min(c.width,c.height)/520;let CX=c.width/2;{const rc=c.getBoundingClientRect(),rs=requireElement('show').getBoundingClientRect();if(rc.width>0)CX=(rs.left+rs.width/2-rc.left)*(c.width/rc.width)}g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.setTransform(SC,0,0,SC,CX-240*SC,c.height-520*SC);const W2=480,H2=480;
  g.save();g.translate(240,250);for(let i=0;i<8;i++){g.rotate(TAU/8);const gr=g.createLinearGradient(0,0,0,-300);gr.addColorStop(0,'rgba(255,200,90,.12)');gr.addColorStop(1,'rgba(255,200,90,0)');g.fillStyle=gr;g.beginPath();g.moveTo(-18,0);g.lineTo(18,0);g.lineTo(60,-300);g.lineTo(-60,-300);g.fill()}g.restore();g.save();g.translate(240,250);g.rotate(t*.15);g.restore();
  const gr=g.createRadialGradient(240,462,10,240,462,200);gr.addColorStop(0,'rgba(245,184,61,.55)');gr.addColorStop(1,'rgba(245,184,61,0)');g.fillStyle=gr;g.fillRect(0,0,W2,H2);
  g.fillStyle='#0c0a2e';g.beginPath();g.ellipse(240,468,150,30,0,0,TAU);g.fill();g.fillStyle='#5b4bd6';g.beginPath();g.ellipse(240,462,140,24,0,0,TAU);g.fill();g.strokeStyle='rgba(245,184,61,.7)';g.lineWidth=3;g.beginPath();g.ellipse(240,462,140,24,0,0,TAU);g.stroke();
  for(let i=0;i<14;i++){const q=(t*.25+i*.17)%1,x=240+Math.sin(i*2.3+t*.6)*150,y=470-q*380;g.fillStyle=`rgba(255,220,130,${(1-q)*.7})`;g.fillRect(x,y,4,4)}
  if(!heroPreview.drag){heroPreview.turnTimer+=1/60;if(heroPreview.turnTimer>2.6){heroPreview.turnTimer=0;heroPreview.facing=[2,3,1,0][([2,3,1,0].indexOf(heroPreview.facing)+1)%4]}}
  g.setTransform(SC,0,0,SC,CX,c.height-58*SC+Math.sin(t*2)*3*SC);g.imageSmoothingEnabled=false;const old=view.ctx;view.ctx=g;if(!drawHero(session.heroClass,heroPreview.facing,false,heroPreview.drag?1+((t*9)|0)%8:0,7.2))heroDrawers[session.heroClass](1,false,t);view.ctx=old}
 for(const c of document.querySelectorAll<HTMLCanvasElement>('.cls canvas')){const cls=(c.parentElement as HTMLElement).dataset.c as HeroClassId,fn=heroDrawers[cls],g=c.getContext('2d')!;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,96,96);g.setTransform(2.2,0,0,2.2,48,62);view.ctx=g;fn(1,false,t)}view.ctx=gameContext}
