/** Main menu orchestration, daily reward popup, tab switching and modal sheet navigation. */


import { CLASS_NAMES, xpRequiredForLevel } from '../data/classes';
import { WORLD_THEMES } from '../data/story';
import { addChestKeys, getCharacterLevel, getClassSave } from '../game/character-save';
import { currentCharacter } from '../game/characters';
import { currentRun } from '../game/current-run';
import { refreshDungeonKeys } from '../game/dungeon-keys';
import { createRunHero } from '../game/run-hero-factory';
import { persistSave } from '../game/save-storage';
import { session } from '../game/session';
import { isTutorialActive } from '../game/tutorial';
import { heroDrawers } from '../render/procedural-sprites';
import { view } from '../render/view';
import { closeContextMenu } from './context-menu';
import { getElement, requireElement } from './dom';
import { renderEquipmentPanel } from './equipment-panel';
import { renderGameModesPanel } from './game-modes-panel';
import { renderHeroPanel } from './hero-panel';
import { selectHeroSubTab } from './hero-tabs';
import { chestKeyIconHtml } from './item-icons';
import { menuState } from './menu-state';
import { showOverlay } from './overlays';
import { renderEndlessRecords, renderShopPanel } from './shop-panel';
import { renderTownHud } from './town-hud';
import { renderWorldMap } from './world-map';
import { renderSelectedPhaseInfo } from './world-map-info';

export function returnToMainMenu(){session.screen='menu';currentRun.player=null;requireElement('hud').style.display='none';refreshMainMenu();showOverlay('menu')}

export function setTab(t: string){closeContextMenu();menuState.tab=t;try{requireElement('hub').classList.toggle('town',t==='mapa')}catch(e){}try{requireElement('psheet').classList.remove('on');requireElement('tdlg').classList.remove('on');if(t==='mapa')setTimeout(renderTownHud,0)}catch(e){}if(t==='mapa')setTimeout(renderWorldMap,30);document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',x.id==='t-'+t));document.querySelectorAll<HTMLElement>('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));requireElement('tabs').scrollTop=0}

export function navigateSidebar(g: string){if(g==='tal'){setTab('heroi');selectHeroSubTab('tal')}else if(g==='equip'){setTab('heroi');selectHeroSubTab('equip')}else if(g==='map'){requireElement('mapmodal').classList.add('on');requestAnimationFrame(()=>{const el=document.querySelector('.node.here'),w=getElement('mapwrap');if(el&&w){const r1=el.getBoundingClientRect(),r2=w.getBoundingClientRect();w.scrollTop+=r1.top-r2.top-w.clientHeight/2}})}else setTab(g)}

export function checkDailyReward(){if(session.screen!=='menu'){setTimeout(checkDailyReward,5000);return}const d=new Date().toDateString();if(session.save.dl&&session.save.dl.d===d)return;const day=session.save.dl?((session.save.dl.n||0)%7):0;const R7:[string,number][]=[['moedas',50],['chave comum',1],['moedas',120],['chave rara',1],['moedas',250],['chave comum',2],['chave épica',1]];const ov=requireElement('dailyov');ov.innerHTML=`<div class="dbox"><b class="dt">Prêmio diário</b><small>Entre todo dia pra ganhar mais</small><div class="dgrid">${R7.map((r,i)=>`<div class="dd ${i<day?'got':i===day?'now':''}"><em>Dia ${i+1}</em>${r[0]==='moedas'?'<img class="pxk" src="lpc/ui_coin.png" style="width:28px;height:28px">':chestKeyIconHtml(r[0]==='chave comum'?0:r[0]==='chave rara'?1:2,28)}<b>${r[0]==='moedas'?r[1]:'×'+r[1]}</b>${i<day?'<i>✓</i>':''}</div>`).join('')}</div><button class="big" id="dclaim">Pegar prêmio do dia ${day+1}</button></div>`;ov.classList.add('show');requireElement('dclaim').onclick=()=>{const r=R7[day];if(r[0]==='moedas')getClassSave().coins+=r[1];else addChestKeys(r[0]==='chave comum'?0:r[0]==='chave rara'?1:2,r[1]);session.save.dl={d,n:day+1};persistSave();ov.classList.remove('show');refreshMainMenu()}}

export function refreshMainMenu(){refreshDungeonKeys();if(!menuState.dailyChecked&&!requireElement('cc').classList.contains('on')&&session.save.chars&&session.save.chars.length&&!isTutorialActive()){menuState.dailyChecked=true;menuState.dailyEnteredChecked=true;setTimeout(checkDailyReward,700)}setTimeout(renderSelectedPhaseInfo,0);renderEquipmentPanel();renderEndlessRecords();renderWorldMap();renderHeroPanel();renderShopPanel();renderGameModesPanel();requireElement('shopcls').textContent=CLASS_NAMES[session.heroClass];requireElement('coins').textContent=String(Math.floor(getClassSave().coins));requireElement('tname').textContent=(currentCharacter()?.name||CLASS_NAMES[session.heroClass]);{const L=getCharacterLevel(session.heroClass),o=getClassSave(),nx=xpRequiredForLevel(L+1),pv=xpRequiredForLevel(L),q=createRunHero(session.heroClass);requireElement('tlvn').textContent=String(L);requireElement('txpb').style.width=Math.min(100,Math.max(0,(o.xp-pv)/(nx-pv)*100))+'%';requireElement('thpt').textContent=`${Math.round(q.maxHp)} / ${Math.round(q.maxHp)}`;requireElement('tlvl').textContent='Poder '+Math.round(q.maxHp*2+q.dmg*300+q.crit*400+q.spd*.5+q.armor*500+q.area*80)}
 const ac=requireElement<HTMLCanvasElement>('avc').getContext('2d')!,old=view.ctx;ac.setTransform(1,0,0,1,0,0);ac.clearRect(0,0,96,96);ac.setTransform(2.4,0,0,2.4,48,60);view.ctx=ac;heroDrawers[session.heroClass](1,false,0);view.ctx=old;
 {const mx=Math.max(1,session.save.mundo||1);requireElement('wnum').textContent='MUNDO '+session.world;requireElement('wtit').textContent=WORLD_THEMES[session.world][0];requireElement('wsel').style.setProperty('--wc',WORLD_THEMES[session.world][3]);requireElement('wsel').style.setProperty('--wb',WORLD_THEMES[session.world][2]);requireElement('wdots').innerHTML=Array.from({length:10},(_,i)=>`<i class="${i+1===session.world?'on':i+1<=mx?'ok':''}"></i>`).join('');requireElement<HTMLButtonElement>('wprev').disabled=session.world<=1;requireElement<HTMLButtonElement>('wnext').disabled=session.world>=10;requireElement('wnext').classList.remove('lock');requireElement('wsel').classList.toggle('locked',session.world>mx)}
 document.querySelectorAll<HTMLElement>('.cls').forEach(b=>b.classList.toggle('sel',b.dataset.c===session.heroClass))}

export function openWorldSheet(w: number){session.world=w;menuState.selectedNode=null;requireElement('psheet').classList.add('on');refreshMainMenu();requestAnimationFrame(()=>renderWorldMap())}
