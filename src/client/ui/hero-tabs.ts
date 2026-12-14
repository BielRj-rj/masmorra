/** Sub-tabs of the hero screen. */


import { menuState } from './menu-state';

export function selectHeroSubTab(h: string){menuState.heroSubTab=h;document.querySelectorAll<HTMLElement>('.subt button').forEach(b=>b.classList.toggle('on',b.dataset.h===h));document.querySelectorAll('.hpane').forEach(x=>x.classList.toggle('on',x.id==='hp-'+h))}
