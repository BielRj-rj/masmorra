/** Dialogue box: typewriter text, story pages and the speaker portrait. */


import { loadedImages } from '../render/sprites';
import { dialogueState } from './dialogue-state';
import { getElement, requireElement } from './dom';
import type { DialogueSpeaker } from '../game/legacy-types';

export function showStoryPage(){const s=dialogueState.story!;typeDialogueLine(s.pages[s.i]);requireElement('tdact').innerHTML=`<button data-s="1">${s.i<s.pages.length-1?'Continuar ▶':'Vamos lá!'}</button><small class="tdpg">${s.pages.map((_,k)=>`<i class="${k===s.i?'on':''}"></i>`).join('')}</small>`;if(s.choices&&s.i===s.pages.length-1){requireElement('tdact').innerHTML=s.choices.map((c,k)=>`<button data-ch="${k}" class="${k?'alt2':''}">${c[0]}</button>`).join('')}}

export function restartDialogueStage(){dialogueState.stage={t0:performance.now()/1000,P:[]}}

/** Types t into the dialogue box two characters per tick; finishTypingLine() skips to the end. */
export function typeDialogueLine(t: string){dialogueState.currentLine=t;clearInterval(dialogueState.typewriterTimer??undefined);const el=requireElement('tdtext');el.textContent='';requireElement('tdmore').style.visibility='hidden';let i=0;dialogueState.typewriterTimer=setInterval(()=>{i+=2;el.textContent=t.slice(0,i);if(i>=t.length){clearInterval(dialogueState.typewriterTimer??undefined);dialogueState.typewriterTimer=null;requireElement('tdmore').style.visibility='visible'}},16)}

export function finishTypingLine(){if(!dialogueState.typewriterTimer)return false;clearInterval(dialogueState.typewriterTimer);dialogueState.typewriterTimer=null;requireElement('tdtext').textContent=dialogueState.currentLine;requireElement('tdmore').style.visibility='visible';return true}

export function showDialoguePortrait(N: DialogueSpeaker){if(dialogueState.npc!==N)restartDialogueStage();dialogueState.npc=N;const g=requireElement<HTMLCanvasElement>('tdpor').getContext('2d')!;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,128,128);g.imageSmoothingEnabled=false;const im=loadedImages[N.spr+'_walk'];if(im)g.drawImage(im,0,128,64,64,-44,-4,216,216)}
