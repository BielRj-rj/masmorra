/** In-run HUD updates: HP/XP/boss bars, phase indicators, portrait and skill buttons. */


import type { LevelRoom, MapFeature } from '../game/legacy-types';
import { xpRequiredForLevel } from '../data/classes';
import { bossDisplayName } from '../data/enemies';
import { WORLD_THEMES } from '../data/story';
import { getCharacterLevel, getClassSave, getCraftingMaterials } from '../game/character-save';
import { clock } from '../game/clock';
import { currentRun } from '../game/current-run';
import { session } from '../game/session';
import { drawHero } from '../render/hero-sprites';
import { drawLpcSprite } from '../render/lpc-sprites';
import { view } from '../render/view';
import { getElement, setHtml, setText, setWidth, requireElement } from './dom';
import { updateSkillButtons } from './skill-buttons';

let lastPortraitTime = 0;

export function updateCombatHud(){if(!currentRun.player)return;try{updateSkillButtons()}catch(e){}requireElement('dash').style.setProperty('--cd',(Math.max(0,currentRun.player.dashCd)/(2.5*(currentRun.player.dashMul||1))*100)+'%');const hp=requireElement('hpb');setWidth(hp.firstElementChild as HTMLElement,currentRun.player.hp/currentRun.player.maxHp*100);setText(hp.lastElementChild as HTMLElement,`${Math.ceil(currentRun.player.hp)} / ${Math.round(currentRun.player.maxHp)}`);
 {const L=getCharacterLevel(session.heroClass),o=getClassSave(),pv=xpRequiredForLevel(L),nx=xpRequiredForLevel(L+1);requireElement('atHud').style.display=session.screen==='play'?'':'none';setWidth(requireElement('xpb').firstElementChild as HTMLElement,Math.min(100,(o.xp-pv)/(nx-pv)*100));setText(requireElement('lvl'),String(L));currentRun.player.lvl=L}if(!lastPortraitTime||clock.time-lastPortraitTime>1||lastPortraitTime>clock.time){lastPortraitTime=clock.time;try{const c=requireElement<HTMLCanvasElement>('hpor'),g=c.getContext('2d')!;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,96,96);g.imageSmoothingEnabled=false;const o=view.ctx;view.ctx=g;g.save();g.translate(48,182);if(!drawHero(currentRun.player.cls,2,false,0,3.4))drawLpcSprite(currentRun.player.cls,2,false,0,3.4);g.restore();view.ctx=o}catch(e){}}
 setHtml(requireElement('ph'),session.mode==='limbo'?`<b>🌀 Mundo 0 · Limbo</b><small>Sandbox · nada entra no save</small>`:currentRun.subArea?`<b>${currentRun.subArea.en.k==='mine'?'⛏ Mina':'🏰 Masmorra'}</b><div class="qch"><span>⛏ ${getCraftingMaterials().ore}</span><span>💎 ${getCraftingMaterials().gem}</span></div>`:session.mode==='open'?(()=>{const tt=currentRun.levelMap.totems||[],td=tt.filter((t: MapFeature)=>t.done).length,hu=currentRun.levelMap.hunter&&currentRun.levelMap.hunter.done,gg=(currentRun.levelMap.gangPk||[]).some((g: MapFeature)=>g.done);return `<b>${WORLD_THEMES[session.world][0]}</b><div class="qch"><span class="${td>=tt.length&&tt.length?'ok':''}"><i style="color:#c9a7ff">◆</i>${td}/${tt.length}</span><span class="${hu?'ok':''}"><i style="color:#7dff8a">+</i>${hu?'✓':'—'}</span><span class="${gg?'ok':''}"><i style="color:#ff6a5a">☠</i>${gg?'✓':'—'}</span><span class="${currentRun.levelMap.bossDown?'ok':''}"><i>👑</i>${currentRun.levelMap.bossDown?'✓':'—'}</span></div>`})():`${session.mode==='inf'?'Infinito · Andar '+currentRun.phase:session.mode==='boss'?'Desafio do chefe':session.mode==='gold'?'Masmorra do ouro':'Mundo '+session.world+' · Fase '+currentRun.phase}<small>${currentRun.isBossPhase?(currentRun.boss?'Derrote o chefe':currentRun.clearTimer>0?'Vá pro portal':'Prepare-se'):(currentRun.clearTimer>0?'Vá pro portal':currentRun.isExploration?(()=>{const a=currentRun.levelMap.rooms.filter((m: LevelRoom)=>m.arena),cm=currentRun.levelMap.rooms[currentRun.levelMap.cur];return cm&&cm.arenaOn?`Horda · faltam ${cm.q-cm.k+currentRun.enemies.filter(e=>!e.dead&&!e.idle).length}`:`Arenas ${a.filter((m: LevelRoom)=>m.done).length}/${a.length} · Guardião ${currentRun.levelMap.guardDone?'✓':'✗'}`})():(()=>{const m=currentRun.levelMap.rooms[currentRun.levelMap.cur];return m.done?'Siga pelo portão':`Sala ${currentRun.levelMap.cur+1}/${currentRun.levelMap.rooms.length} · Faltam ${m.q-m.k+currentRun.enemies.filter(e=>!e.dead).length}`})())}</small>`);
 const bb=requireElement('bossbar');if(currentRun.boss){bb.style.display='block';requireElement('bossname').textContent=bossDisplayName(currentRun.boss);setWidth(bb.querySelector<HTMLElement>('i')!,Math.max(0,currentRun.boss.hp)/currentRun.boss.maxHp*100)}else bb.style.display='none'}
