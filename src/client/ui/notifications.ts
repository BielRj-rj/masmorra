/** Small UI notices: town toasts and the unspent-attribute badge. */


import { unspentAttributePoints } from '../game/attributes';
import { session } from '../game/session';
import { getElement } from './dom';

export function showTownToast(t: string){const el=document.createElement('div');el.className='ttoast';el.textContent=t;getElement('t-mapa')!.appendChild(el);setTimeout(()=>el.remove(),2400)}

export function refreshAttributeBadge(){try{const n=session.heroClass&&session.save.chars&&session.save.chars.length?unspentAttributePoints(session.heroClass):0;for(const id of['atHud','atTown']){const b=getElement(id);if(!b)continue;b.hidden=!n||(id==='atHud'&&session.screen!=='play'&&session.screen!=='atpause');b.querySelector('em')!.textContent=String(n)}}catch(e){}}
