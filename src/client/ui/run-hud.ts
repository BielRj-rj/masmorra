/** Run HUD widgets: the centre banner and the phase progress dots. */


import { currentRun } from '../game/current-run';
import { session } from '../game/session';
import { getElement } from './dom';

export function showBanner(a: string, b?: string){const el=getElement('ban')!;el.innerHTML=`${a}<small>${b||''}</small>`;el.classList.remove('go');void el.offsetWidth;el.classList.add('go')}

export function renderPhaseDots(){let h='';if(session.mode!=='hist'){getElement('dots')!.innerHTML='';return}for(let i=1;i<=10;i++)h+=`<i class="${i===5||i===10?'b ':''}${i<currentRun.phase?'done':i===currentRun.phase?'on':''}"></i>`;getElement('dots')!.innerHTML=h}
