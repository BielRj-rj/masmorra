/** Leaving the open world: banks pickups, records the boss win and shows the result screen. */


import { EQUIP_SLOTS } from '../data/items';
import { getElement, requireElement } from '../ui/dom';
import { showOverlay } from '../ui/overlays';
import { worldCounterSuffix } from '../world/open-world';
import { addToInventory, getClassSave, getCraftingMaterials, type CraftingMaterials } from './character-save';
import { currentRun } from './current-run';
import { createItem, rollItemRarity } from './item-factory';
import { incrementQuestCounter } from './quest-counters';
import { randomUnit } from './random';
import { finishRun, runStatsHtml } from './run-end';
import { clearSavedRun, persistSave } from './save-storage';
import { session } from './session';
import { phasesInWorld } from './world-progress';

/** won: the world boss fell; false when the hero walks back to camp. */
export function finishOpenWorldRun(won: boolean){const o=getClassSave();for(const g of currentRun.pickups){if(g.k==='item'){addToInventory(g.it);continue}if(g.k==='ore'||g.k==='gem'){getCraftingMaterials()[g.k as keyof CraftingMaterials]++;continue}if(g.k==='coin'){const v=Math.floor(g.v*(currentRun.player.coinMul||1)+randomUnit());currentRun.coins+=v;o.coins+=v}}currentRun.pickups=[];
 if(won){incrementQuestCounter('oboss'+worldCounterSuffix());incrementQuestCounter('bossall');session.save.prog=session.save.prog||{};session.save.prog[session.world]=Math.max(session.save.prog[session.world]||0,phasesInWorld(session.world));if(session.world<10&&(session.save.mundo||1)<session.world+1)session.save.mundo=session.world+1;const b=400;o.coins+=b;currentRun.coins+=b;addToInventory(createItem(EQUIP_SLOTS[randomUnit()*3|0],Math.max(2,rollItemRarity(2))))}
 finishRun();clearSavedRun();persistSave();session.screen='win';requireElement('hud').style.display='none';requireElement('wint').textContent=won?'Rei Lich derrotado!':'De volta ao acampamento';requireElement('winp').textContent=won?`O Mundo ${session.world} foi libertado${session.world<10?' e o Mundo '+(session.world+1)+' abriu':''}! Fale com o Batedor Kiro e com o Rei Aldric pra pegar suas recompensas.`:`Você voltou ao reino com ${currentRun.coins} moedas. Fale com o Batedor Kiro, perto dos portais, pra entregar as missões.`;requireElement('wins').innerHTML=runStatsHtml();showOverlay('win')}
