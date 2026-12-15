/** Active skills on the hotbar (Q/E/R): loadout, casting (aimed at the cursor on desktop) and lingering effects. */

import type { Enemy } from '../game/legacy-types';

import { playSfx } from '../audio/sound-engine';
import { ACTIVE_SKILLS_BY_CLASS, findActiveSkill } from '../data/abilities';
import { getClassSave } from '../game/character-save';
import { currentRun } from '../game/current-run';
import { randomUnit } from '../game/random';
import { spawnParticleBurst, spawnSpriteEffect } from '../game/run-effects';
import { session } from '../game/session';
import { view } from '../render/view';
import { showBanner } from '../ui/run-hud';
import { explodeAt, damageEnemy } from './damage';
import { currentEpisode } from './enemy-spawning';
import { cursorAim, cursorAimAngle, cursorPointWithinReach } from './hero-aim';
import { TAU } from '@shared/math';

/** Skills the class owns and the three hotbar slots. */
export interface SkillLoadout {
  own: string[];
  eq: (string | null)[];
}

import { getLimboSkillLoadout, isInLimbo } from '../limbo/limbo-session';

export function getSkillLoadout(c?: string): SkillLoadout{if(isInLimbo())return getLimboSkillLoadout();const o=getClassSave(c||session.heroClass);if(!o.sk){const f=ACTIVE_SKILLS_BY_CLASS[c||session.heroClass][0][0];o.sk={own:[f],eq:[f,null,null]}}while(o.sk.eq.length<3)o.sk.eq.push(null);return o.sk}

export const skillPowerMultiplier=(): number=>(1+(currentRun.player.lvl-1)*.12)*(1+(currentEpisode()-1)*.25);

export function castActiveSkill(i: number){if(session.screen!=='play'||!currentRun.player)return;const so=getSkillLoadout(),id=so.eq[i];if(!id)return;currentRun.player.skc=currentRun.player.skc||[0,0,0];if(currentRun.player.skc.length<3)currentRun.player.skc.push(0,0);if(currentRun.player.skc[i]>0)return;const d=findActiveSkill(id);if(!d)return;currentRun.player.skc=currentRun.player.skc.length<3?[...currentRun.player.skc,0,0,0].slice(0,3):currentRun.player.skc;
 // On desktop targeted skills pick the enemies closest to the cursor; on touch, the ones closest to the hero
 const k=skillPowerMultiplier(),near=(n: number,r: number): Enemy[]=>{const focus=cursorPointWithinReach(r)??currentRun.player;return currentRun.enemies.filter(e=>!e.dead&&Math.hypot(e.x-currentRun.player.x,e.y-currentRun.player.y)<r).sort((a,b)=>Math.hypot(a.x-focus.x,a.y-focus.y)-Math.hypot(b.x-focus.x,b.y-focus.y)).slice(0,n)};
 const ring=(R: number,dm: number,col: string,f?: (e: Enemy) => void)=>{for(const e of currentRun.enemies)if(!e.dead&&Math.hypot(e.x-currentRun.player.x,e.y-currentRun.player.y)<R+e.r){damageEnemy(e,dm,8);f&&f(e)}currentRun.effects.push({k:'ring',x:currentRun.player.x,y:currentRun.player.y,R,t:.45,m:.45,c:col,fill:true});view.shake=Math.max(view.shake,6)};
 currentRun.damageSource='Habilidade: '+d[1];
 switch(id){
  case'meteoro':{const t=near(6,330);if(!t.length){const cursor=cursorPointWithinReach(330);for(let j=0;j<4;j++){const a=randomUnit()*TAU;t.push(cursor?{x:cursor.x+Math.cos(a)*60,y:cursor.y+Math.sin(a)*60}:{x:currentRun.player.x+Math.cos(a)*150,y:currentRun.player.y+Math.sin(a)*150})}}t.forEach((e,j)=>setTimeout(()=>{if(!currentRun.player)return;explodeAt(e.x,e.y,70,40*k,'#ff9a3c');spawnSpriteEffect('fire',e.x,e.y-20,2.4,.5)},j*120));break}
  case'nova':ring(190,22*k,'#9be7ff',e=>{e.slow=3;e.stun=1.6});break;
  case'escudoa':case'pele':case'santuario':currentRun.player.shield=(currentRun.player.shield||0)+currentRun.player.maxHp*(id==='escudoa'?.4:.5);spawnParticleBurst(currentRun.player.x,currentRun.player.y,'#9ad5ff',24);break;
  case'tempest':{const t=near(12,320);t.forEach((e,j)=>setTimeout(()=>{if(!currentRun.player||e.dead)return;damageEnemy(e,30*k,4);spawnSpriteEffect('spark',e.x,e.y-20,2.2,.35);currentRun.effects.push({k:'ring',x:e.x,y:e.y,R:30,t:.25,m:.25,c:'#fff3a0',fill:true})},j*70));break}
  case'grito':currentRun.player.bDmg=6;ring(170,6*k,'#ff9a8a',e=>{const a=Math.atan2(e.y-currentRun.player.y,e.x-currentRun.player.x);e.x+=Math.cos(a)*70;e.y+=Math.sin(a)*70});break;
  case'terremoto':ring(210,28*k,'#c9a06a',e=>{e.stun=1.4});break;
  case'redemo':currentRun.player.spinSk=3;break;
  case'sombras':currentRun.player.skInv=2.5;currentRun.player.amb=1;spawnParticleBurst(currentRun.player.x,currentRun.player.y,'#3a2a5a',30);currentRun.effects.push({k:'ring',x:currentRun.player.x,y:currentRun.player.y,R:70,t:.5,m:.5,c:'#6a5aa0',fill:true});showBanner('Nas sombras!','Próximo golpe: dano triplo');break;
  case'laminas':near(6,300).forEach((e,j)=>setTimeout(()=>{if(!currentRun.player||e.dead)return;damageEnemy(e,34*k,6);spawnSpriteEffect('slashc',e.x,e.y-10,1.8,.3,randomUnit()*TAU)},j*60));break;
  case'marca':{const t=cursorAim.active?near(1,320)[0]:currentRun.enemies.filter(e=>!e.dead&&Math.hypot(e.x-currentRun.player.x,e.y-currentRun.player.y)<320).sort((a,b)=>b.hp-a.hp)[0];if(t){t.mark=6;spawnParticleBurst(t.x,t.y,'#ff4a3a',20);showBanner('Marcado!','O alvo leva 3x dano')}break}
  case'veneno':currentRun.player.cloud={x:currentRun.player.x,y:currentRun.player.y,t:5,tk:0};break;
  case'chuvaf':{const t=cursorPointWithinReach(330)||near(1,330)[0]||{x:currentRun.player.x+currentRun.player.face*120,y:currentRun.player.y};for(let j=0;j<10;j++)setTimeout(()=>{if(!currentRun.player)return;const a=randomUnit()*TAU,r2=randomUnit()*80;explodeAt(t.x+Math.cos(a)*r2,t.y+Math.sin(a)*r2,40,14*k,'#e8d8a0')},j*60);break}
  case'perfura':{const a=cursorAimAngle()??currentRun.player.fa,dx=Math.cos(a),dy=Math.sin(a);for(const e of currentRun.enemies){if(e.dead)continue;const rx=e.x-currentRun.player.x,ry=e.y-currentRun.player.y,t=rx*dx+ry*dy;if(t>0&&t<520&&Math.abs(rx*dy-ry*dx)<30+e.r)damageEnemy(e,45*k,10)}for(let j=1;j<10;j++)currentRun.effects.push({k:'ring',x:currentRun.player.x+dx*j*52,y:currentRun.player.y+dy*j*52,R:20,t:.3,m:.3,c:'#fff3a0',fill:true});break}
  case'armgelo':ring(170,12*k,'#9be7ff',e=>{e.stun=2.2;e.slow=3});break;
  case'falcao':currentRun.player.bCrit=6;spawnParticleBurst(currentRun.player.x,currentRun.player.y,'#ffd76b',18);break;
  case'exercito':for(let j=0;j<4;j++){const a=j/4*TAU;currentRun.minions.push({x:currentRun.player.x+Math.cos(a)*40,y:currentRun.player.y+Math.sin(a)*40,t:14,dmg:(10+4*currentRun.player.lvl)*k*.3,cd:0,id:currentRun.nextEnemyId++,r:11,mn:1});spawnParticleBurst(currentRun.player.x+Math.cos(a)*40,currentRun.player.y+Math.sin(a)*40,'#9be07a',8)}break;
  case'drenar':{let n=0;ring(200,20*k,'#c0303a',()=>n++);currentRun.player.hp=Math.min(currentRun.player.maxHp,currentRun.player.hp+currentRun.player.maxHp*.04*n);break}
  case'maldicao':ring(260,4*k,'#7a3aa0',e=>{e.curse=6;e.slow=6});break;
  case'ossos':ring(240,40*k,'#e8e0d0');break;
  case'luz':currentRun.player.hp=Math.min(currentRun.player.maxHp,currentRun.player.hp+currentRun.player.maxHp*.4);ring(160,18*k,'#fff3a0');break;
  case'julgamento':near(5,320).forEach((e,j)=>setTimeout(()=>{if(!currentRun.player||e.dead)return;explodeAt(e.x,e.y,50,38*k,'#fff3a0')},j*110));break;
  case'bencao':currentRun.player.regenSk=6;spawnParticleBurst(currentRun.player.x,currentRun.player.y,'#ff9ad5',20);break}
 currentRun.damageSource=null;currentRun.player.skc[i]=d[4]*(currentRun.player.cd||1);spawnSpriteEffect('circle',currentRun.player.x,currentRun.player.y,2,.4);playSfx('skill')}

export function updateActiveSkillEffects(dt: number){if(!currentRun.player)return;currentRun.player.skc=currentRun.player.skc||[0,0,0];if(currentRun.player.skc.length<3)currentRun.player.skc.push(0,0);if(currentRun.player.skInv>0&&randomUnit()<dt*14)currentRun.effects.push({k:'ring',x:currentRun.player.x+(randomUnit()-.5)*30,y:currentRun.player.y-10-randomUnit()*30,R:10+randomUnit()*10,t:.5,m:.5,c:'#3a2a5a',fill:true});for(let i=0;i<3;i++)if(currentRun.player.skc[i]>0)currentRun.player.skc[i]-=dt;
 for(const k of['bDmg','bCrit','skInv','spinSk','regenSk'])if(currentRun.player[k]>0)currentRun.player[k]-=dt;
 if(currentRun.player.regenSk>0)currentRun.player.hp=Math.min(currentRun.player.maxHp,currentRun.player.hp+currentRun.player.maxHp*.06*dt);
 if(currentRun.player.spinSk>0){currentRun.player.spinT=(currentRun.player.spinT||0)-dt;if(currentRun.player.spinT<=0){currentRun.player.spinT=.25;for(const e of currentRun.enemies)if(!e.dead&&Math.hypot(e.x-currentRun.player.x,e.y-currentRun.player.y)<110+e.r)damageEnemy(e,9*skillPowerMultiplier(),5);currentRun.effects.push({k:'ring',x:currentRun.player.x,y:currentRun.player.y,R:110,t:.25,m:.25,c:'#c9ccd6',fill:false})}}
 if(currentRun.player.cloud){const c=currentRun.player.cloud;c.t-=dt;c.tk-=dt;if(c.tk<=0){c.tk=.4;for(const e of currentRun.enemies)if(!e.dead&&Math.hypot(e.x-c.x,e.y-c.y)<130+e.r)damageEnemy(e,6*skillPowerMultiplier(),0);currentRun.effects.push({k:'ring',x:c.x,y:c.y,R:130,t:.4,m:.4,c:'#7ddf6a',fill:true})}if(c.t<=0)currentRun.player.cloud=null}
 for(const e of currentRun.enemies){if(e.mark>0)e.mark-=dt;if(e.curse>0)e.curse-=dt}}
