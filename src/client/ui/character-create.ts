/** Character creation: class cards and the selected class's description. */


import { CLASS_NAMES } from '../data/classes';
import { CLASS_DESCRIPTIONS, CLASS_ORDER, CLASS_ROLES, CLASS_STAT_BARS } from '../data/heroes';
import { characterSlotPrice } from '../data/progression';
import { getClassSave } from '../game/character-save';
import { currentCharacter } from '../game/characters';
import { session } from '../game/session';
import { drawLpcSprite } from '../render/lpc-sprites';
import { view } from '../render/view';
import { characterSelect } from './character-select';
import { getElement, requireElement } from './dom';
import type { CharacterSlot } from '../game/characters';

export function renderClassChoices(){requireElement('ccls').innerHTML=CLASS_ORDER.map(c=>{const has=session.save.chars.some((h: CharacterSlot)=>h.cls===c);return`<button data-cc="${c}" class="${c===characterSelect.selectedClass?'sel':''} ${has?'has':''}" ${has?'disabled':''}><canvas width="80" height="80"></canvas><b>${CLASS_NAMES[c]}</b>${has?'<i>criado</i>':''}</button>`}).join('');
 requireElement('ccls').querySelectorAll('canvas').forEach(cv=>{const c=(cv.parentNode as HTMLElement).dataset.cc??'',g=cv.getContext('2d')!;g.imageSmoothingEnabled=false;const o=view.ctx;view.ctx=g;g.save();g.translate(40,76);drawLpcSprite(c,2,false,0,1.15);g.restore();view.ctx=o})}

export function renderSelectedClassInfo(){const c=characterSelect.selectedClass;requireElement('ccrole').textContent=CLASS_ROLES[c];requireElement('cctit').textContent=CLASS_NAMES[c];requireElement('ccdesc').textContent=CLASS_DESCRIPTIONS[c];const L=['Vida','Dano','Velocidade'];requireElement('ccbars').innerHTML=CLASS_STAT_BARS[c].map((v,i)=>`<span><small>${L[i]}</small><em>${'<i></i>'.repeat(v)}${'<u></u>'.repeat(5-v)}</em></span>`).join('');
 const n=session.save.chars.length,pr=characterSlotPrice(n),o=getClassSave(currentCharacter()?session.heroClass:c);requireElement('ccgo').textContent=n===0?'Criar e entrar no reino':`Comprar personagem · ${pr.toLocaleString('pt-BR')} moedas`;requireElement<HTMLButtonElement>('ccgo').disabled=n>0&&(!currentCharacter()||getClassSave(session.heroClass).coins<pr);requireElement('ccnote').classList.remove('err');requireElement('ccnote').textContent=n===0?'Seu primeiro personagem é grátis.':`Pago com as moedas do ${currentCharacter()?.name??''} (você tem ${Math.floor(getClassSave(session.heroClass).coins).toLocaleString('pt-BR')}).`;requireElement('ccback').hidden=n===0}
