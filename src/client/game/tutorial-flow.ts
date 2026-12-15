/** Town tutorial progression, scripted NPC conversations and floating objective arrow. */


import { TUTORIAL_STEP_HINTS, TUTORIAL_STEP_NPCS } from '../data/story';
import type { ViewportCanvas } from '../render/lighting';
import { openStoryDialogue } from '../ui/dialogue';
import { requireElement } from '../ui/dom';
import { menuState } from '../ui/menu-state';
import { showTownToast } from '../ui/notifications';
import { renderTownHud } from '../ui/town-hud';
import { NPC_HOMES, TOWN_DOORS, WORLD_PORTALS } from '../world/town-layout';
import { TOWN_NPCS } from '../world/town-npcs';
import { getClassSave } from './character-save';
import { clock } from './clock';
import { grantReward } from './npc-quests';
import { persistSave } from './save-storage';
import { session } from './session';
import { isTutorialActive, tutorialPrompts, tutorialStep } from './tutorial';

export const setTutorialStep=(n: number)=>{session.save.tut=session.save.tut||{};session.save.tut[session.heroClass]=n;persistSave();renderTownHud()};

export function tryTutorialTalk(id: string){const s=tutorialStep();if(!isTutorialActive()||TUTORIAL_STEP_NPCS[s]!==id)return false;openStoryDialogue(id,tutorialPrompts(id)||[],()=>{const o=getClassSave();o.coins+=id==='mercador'?150:50;persistSave();try{requireElement('coins').textContent=String(Math.floor(o.coins))}catch(e){}setTutorialStep(s+1);showTownToast(`✔ ${TUTORIAL_STEP_HINTS[s]} · +${id==='mercador'?150:50} moedas`)});return true}

export function startTutorialIntro(){if(tutorialStep()!==0||requireElement('cc').classList.contains('on'))return;openStoryDialogue('capitao',tutorialPrompts('intro')||[],()=>{setTutorialStep(1);showTownToast('📜 Nova missão: '+TUTORIAL_STEP_HINTS[1])})}

export function completeTutorialAtPortal(w: number){if(tutorialStep()===5&&w===1){setTutorialStep(6);grantReward({c:300,k:[1,0,0]});showTownToast('🏆 Tutorial concluído! +300 moedas e 1 chave comum');setTimeout(()=>{if(!menuState.dailyChecked){menuState.dailyChecked=true;menuState.dailyEnteredChecked=true}},0)}}

export function tutorialTarget(){const s=tutorialStep();if(!isTutorialActive()||s<1)return null;if(s===5){const P=WORLD_PORTALS[0];return{x:P.x,y:P.y-110}}const id=TUTORIAL_STEP_NPCS[s]!,home=NPC_HOMES[id];if(home){const D=TOWN_DOORS[home];return{x:D.x,y:D.y-60}}const N=TOWN_NPCS[id];return{x:N.x,y:N.y-92}}

export function drawTutorialIndicator(g: CanvasRenderingContext2D, c: ViewportCanvas){const t=tutorialTarget();if(!t)return;const v=c._v,dpr=v.dpr||1,b=Math.sin(clock.time*6)*5;
 g.save();g.translate(t.x,t.y+b);g.fillStyle='#ffd76b';g.strokeStyle='#0c0a2e';g.lineWidth=3;g.beginPath();g.moveTo(-12,-14);g.lineTo(12,-14);g.lineTo(12,-2);g.lineTo(20,-2);g.lineTo(0,16);g.lineTo(-20,-2);g.lineTo(-12,-2);g.closePath();g.stroke();g.fill();g.restore();
 // seta na borda da tela quando o alvo está fora
 const sx=(t.x-(v.camX-v.vw/2))*v.Z,sy=(t.y+40-(v.camY-v.vh/2))*v.Z,W=c.width,H=c.height,m=40*dpr;if(sx>m&&sx<W-m&&sy>m&&sy<H-m)return;
 const cx=W/2,cy=H/2,a=Math.atan2(sy-cy,sx-cx),k=Math.min((W/2-m)/Math.abs(Math.cos(a)||1e-6),(H/2-m*2.2)/Math.abs(Math.sin(a)||1e-6)),ex=cx+Math.cos(a)*k,ey=cy+Math.sin(a)*k;
 g.setTransform(dpr,0,0,dpr,0,0);g.translate(ex/dpr,ey/dpr);g.rotate(a);const p=1+Math.sin(clock.time*6)*.12;g.scale(p,p);g.fillStyle='#ffd76b';g.strokeStyle='#0c0a2e';g.lineWidth=3;g.beginPath();g.moveTo(18,0);g.lineTo(-10,-14);g.lineTo(-4,0);g.lineTo(-10,14);g.closePath();g.stroke();g.fill();g.setTransform(1,0,0,1,0,0)}
