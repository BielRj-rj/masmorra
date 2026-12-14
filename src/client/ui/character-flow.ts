/** Character selection and creation flow: hero cards, preview animation and entering the town. */


import type { HeroClassId } from '@shared/types';
import { CLASS_NAMES } from '../data/classes';
import { CLASS_ORDER } from '../data/heroes';
import { characterSlotPrice } from '../data/progression';
import { getCharacterLevel, getClassSave } from '../game/character-save';
import { currentCharacter } from '../game/characters';
import { clock } from '../game/clock';
import { continueRun } from '../game/run-flow';
import { createRunHero } from '../game/run-hero-factory';
import { loadSavedRun, persistSave } from '../game/save-storage';
import { session } from '../game/session';
import { getUnlockedSubclass } from '../game/subclasses';
import { isTutorialActive } from '../game/tutorial';
import { startTutorialIntro } from '../game/tutorial-flow';
import { drawHero } from '../render/hero-sprites';
import { drawLpcSprite } from '../render/lpc-sprites';
import { view } from '../render/view';
import { TOWN_SPAWN } from '../world/town-layout';
import { isTownBlocked } from '../world/town-npcs';
import { townCamera, townHero } from '../world/town-state';
import { renderClassChoices, renderSelectedClassInfo } from './character-create';
import { characterSelect, closeCharacterSelect } from './character-select';
import { getElement, requireElement } from './dom';
import { escapeHtml } from './escape';
import { refreshMainMenu, checkDailyReward, setTab } from './menu';
import { menuState } from './menu-state';
import { TAU } from '@shared/math';

let lastCreateTick = -1;
let lastSelectTick = -1;

export function openCharacterSelect(mode: 'select' | 'create'){characterSelect.mode=mode;const ov=requireElement('cc');ov.classList.add('on');ov.dataset.m=mode;
 if(mode==='select'){characterSelect.pickedClass=(currentCharacter()||session.save.chars[0]||{}).cls;renderCharacterList()}else{const free=CLASS_ORDER.filter(c=>!session.save.chars.some((h: { cls: HeroClassId })=>h.cls===c));characterSelect.selectedClass=free[0]||'mago';requireElement<HTMLInputElement>('ccname').value='';renderClassChoices();renderSelectedClassInfo()}}

export function renderCharacterList(){const cards=session.save.chars.map((h: { cls: HeroClassId; name: string })=>{const L=getCharacterLevel(h.cls);return`<button class="chc ${h.cls===characterSelect.pickedClass?'sel':''}" data-pk="${h.cls}"><canvas width="96" height="96"></canvas><span><b>${escapeHtml(h.name)}</b><small>${(getUnlockedSubclass(h.cls)||{}).n||CLASS_NAMES[h.cls]} · nível ${L}</small><small class="w">Mundo ${Math.max(1,session.save.mundo||1)}</small></span></button>`});
 const n=session.save.chars.length;if(n<CLASS_ORDER.length)cards.push(`<button class="chc add" data-new="1"><span class="plus">+</span><span><b>Novo personagem</b><small>${characterSlotPrice(n).toLocaleString('pt-BR')} moedas</small></span></button>`);
 requireElement('chlist').innerHTML=cards.join('');renderSelectedCharacterPreview();requireElement('chlist').querySelectorAll<HTMLCanvasElement>('.chc canvas').forEach(cv=>{const c=(cv.parentElement as HTMLElement).dataset.pk as HeroClassId,g=cv.getContext('2d')!;g.imageSmoothingEnabled=false;const o=view.ctx;view.ctx=g;g.save();g.translate(48,92);if(!drawHero(c,2,false,0,1.35))drawLpcSprite(c,2,false,0,1.35);g.restore();view.ctx=o})}

export function renderSelectedCharacterPreview(){const c=(characterSelect.pickedClass||(session.save.chars[0]||{}).cls) as HeroClassId | undefined;if(!c)return;const h=session.save.chars.find((x: { cls: HeroClassId })=>x.cls===c)||{};let pw=0;try{const q=createRunHero(c);pw=Math.round(q.maxHp*2+q.dmg*300+q.crit*400+q.spd*.5+q.armor*500+q.area*80)}catch(e){}const o=getClassSave(c),r=loadSavedRun(),where=o.loc==='run'&&r&&r.cls===c?`No Mundo ${r.world}`:'No reino';requireElement('csinfo').innerHTML=`<b>${escapeHtml(h.name||CLASS_NAMES[c])}</b><small>${(getUnlockedSubclass(c)||{}).n||CLASS_NAMES[c]} · ${where}</small><div class="csst"><span><em>${getCharacterLevel(c)}</em>Nível</span><span><em>${pw}</em>Poder</span><span><em>${(o.coins||0).toLocaleString('pt-BR')}</em>Moedas</span></div>`;const cv=requireElement<HTMLCanvasElement>('csbig'),g=cv.getContext('2d')!;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,220,220);g.imageSmoothingEnabled=false;g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(110,200,46,10,0,0,TAU);g.fill();const ox=view.ctx;view.ctx=g;g.save();g.translate(110,204);if(!drawHero(c,2,false,((performance.now()/120)|0)%8+1,3.1))drawLpcSprite(c,2,false,((performance.now()/120)|0)%8+1,3.1);g.restore();view.ctx=ox}

export function enterCharacter(c: HeroClassId){session.heroClass=c;session.save.lastCls=c;persistSave();closeCharacterSelect();menuState.tab='mapa';setTab('mapa');refreshMainMenu();{const o=getClassSave(c),tp=o.tpos;let x=TOWN_SPAWN.x,y=TOWN_SPAWN.y;if(Array.isArray(tp)&&tp.length===2&&!isTownBlocked(tp[0],tp[1])){x=tp[0];y=tp[1]}townHero.x=townHero.tx=x;townHero.y=townHero.ty=y;townCamera.x=x;townCamera.y=y;const r=loadSavedRun();if(o.loc==='run'&&r&&r.cls===c){setTimeout(()=>{try{continueRun()}catch(e){console.error(e)}},300);return}}if(isTutorialActive())setTimeout(startTutorialIntro,700);else if(!menuState.dailyEnteredChecked){menuState.dailyEnteredChecked=true;setTimeout(checkDailyReward,600)}}

export function animateCharacterSelect(t: number){if(requireElement('cc').classList.contains('on')&&characterSelect.mode==='create'&&((t*2)|0)!==lastCreateTick){lastCreateTick=(t*2)|0;try{requireElement('ccls').querySelectorAll<HTMLCanvasElement>('canvas').forEach(cv=>{const c=(cv.parentElement as HTMLElement).dataset.cc!,g=cv.getContext('2d')!;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,80,80);g.imageSmoothingEnabled=false;const o=view.ctx;view.ctx=g;g.save();g.translate(40,76);drawLpcSprite(c,2,false,0,1.15);g.restore();view.ctx=o})}catch(e){}}if(requireElement('cc').classList.contains('on')&&characterSelect.mode==='select'&&((t*2)|0)!==lastSelectTick){lastSelectTick=(t*2)|0;try{requireElement('chlist').querySelectorAll<HTMLCanvasElement>('.chc canvas').forEach(cv=>{const c=(cv.parentElement as HTMLElement).dataset.pk as HeroClassId,g=cv.getContext('2d')!;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,96,96);g.imageSmoothingEnabled=false;const o=view.ctx;view.ctx=g;g.save();g.translate(48,92);if(!drawHero(c,2,false,0,1.35))drawLpcSprite(c,2,false,0,1.35);g.restore();view.ctx=o})}catch(e){}}if(!requireElement('cc').classList.contains('on')||characterSelect.mode!=='create')return;const cv=requireElement<HTMLCanvasElement>('ccbig');const w=cv.clientWidth,h=cv.clientHeight;if(!w)return;const dpr=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.round(w*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}const g=cv.getContext('2d')!;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.imageSmoothingEnabled=false;const sc=Math.min(cv.width,cv.height)/64*.82;
 g.save();g.translate(cv.width/2,cv.height*.93);g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(0,0,16*sc,5*sc,0,0,TAU);g.fill();const o=view.ctx;view.ctx=g;const ph=(t*.35)%4,dir=[2,3,2,1][ph|0],atk=(t%5)>4;clock.time=t;drawLpcSprite(characterSelect.selectedClass,dir,atk,atk?(t%1):1+((t*9)|0)%8,sc);view.ctx=o;g.restore()}
