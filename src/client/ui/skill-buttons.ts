/** On-screen attack, dash and Q/E/R buttons: visibility and cooldown display. */


import { getSkillLoadout } from '../combat/active-skills';
import { findActiveSkill } from '../data/abilities';
import { currentRun } from '../game/current-run';
import { session } from '../game/session';
import { getElement, requireElement } from './dom';
import { menuState } from './menu-state';

export function updateSkillButtons(){{const v=(session.screen==='play'||session.screen==='levelup')&&!menuState.isPauseMenuOpen?'':'hidden';for(const id of['atkb','dash','sk1','sk2','sk3']){const b=getElement(id);if(b&&b.style.visibility!==v)b.style.visibility=v}}if(!currentRun.player)return;const so=getSkillLoadout();for(let i=0;i<3;i++){const b=requireElement('sk'+(i+1)),id=so.eq[i];if(!id){b.style.display='none';continue}b.style.display='';const d=findActiveSkill(id)!;if(b.dataset.id!==id){b.dataset.id=id;b.innerHTML=`<span>${d[2]}</span>`}const c=Math.max(0,(currentRun.player.skc||[0,0,0])[i]||0);b.style.setProperty('--cd',(c/(d[4]*(currentRun.player.cd||1))*100)+'%');b.classList.toggle('rdy',c<=0)}}
