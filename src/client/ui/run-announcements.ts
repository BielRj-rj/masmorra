/** Phase names and the world intro banner. */


import { STORY_CHAPTERS, WORLD_THEMES } from '../data/story';
import { session } from '../game/session';
import { getElement } from './dom';

export const phaseDisplayName=(n: number)=>session.mode==='inf'?`Andar ${n}`:session.mode==='gold'?'Cofre do castelo':(STORY_CHAPTERS[session.world].n[n-1]||`Andar ${n}`);

export function showWorldIntro(){const el=document.createElement('div');el.className='wintro';el.innerHTML=`<small>MUNDO ${session.world}</small><b>${WORLD_THEMES[session.world][0]}</b><div class="wchips"><span>◆ Totens</span><span>+ Caçador</span><span>☠ Gangue</span><span>👑 Chefe ao norte</span></div><em>Pra voltar: fique no portal azul do acampamento</em>`;document.body.appendChild(el);setTimeout(()=>el.remove(),3600)}

export function showNodeInfo(t: string){const el=getElement('nodeinfo');if(el){el.innerHTML=`<b>${t}</b>`}}
