/** End of a run: rewards, records, the summary stats and the damage log export. */


import { baseEnemyLevel, currentEpisode } from '../combat/enemy-spawning';
import { EQUIP_SLOTS } from '../data/items';
import { getClassSave } from './character-save';
import { currentRun } from './current-run';
import { incrementQuestCounter } from './quest-counters';
import { session } from './session';

export function finishRun(){const o=getClassSave();incrementQuestCounter('coins',currentRun.coins||0);o.xp+=currentRun.kills+currentRun.phase*10*session.world;if(session.mode==='inf'){session.save.inf=session.save.inf||{};session.save.inf[session.heroClass]=Math.max(session.save.inf[session.heroClass]||0,currentRun.phase);return}if(session.mode!=='hist')return;session.save.rec=session.save.rec||{};const r=session.save.rec[session.heroClass],sc=session.world*100+currentRun.phase;if(!r||sc>r.w*100+r.ph||(sc===r.w*100+r.ph&&currentRun.player.lvl>r.lvl))session.save.rec[session.heroClass]={w:session.world,ph:currentRun.phase,lvl:currentRun.player.lvl,k:currentRun.kills,d:new Date().toLocaleDateString('pt-BR')}}

export function runStatsHtml(){return`<div><b>${currentRun.player.lvl}</b><span>nível</span></div><div><b>${currentRun.kills}</b><span>abates</span></div><div><b>${currentRun.coins}</b><span>moedas</span></div>`}

export function exportDamageLog(){const r=(v: number)=>Math.round(v);return JSON.stringify({classe:currentRun.player.cls,mundo:session.world,fase:currentRun.phase,modo:session.mode,nivel:currentRun.player.lvl,tempo_s:r(currentRun.damageLogSeconds),abates:currentRun.kills,dano_total:r(Object.values(currentRun.damageBySource).reduce((a,b)=>a+b,0)),dano_por_poder:Object.fromEntries(Object.entries(currentRun.damageBySource).map(([k,v])=>[k,r(v)])),poderes:currentRun.player.ab,cartas:currentRun.player.taken,evolucoes:currentRun.player.evo,atributos:{vida:r(currentRun.player.maxHp),dano:+currentRun.player.dmg.toFixed(2),recarga:+currentRun.player.cd.toFixed(2),area:+currentRun.player.area.toFixed(2),crit:+currentRun.player.crit.toFixed(2),critMul:currentRun.player.critMul,proj:currentRun.player.proj,armadura:+currentRun.player.armor.toFixed(2)},itens:EQUIP_SLOTS.map(sl=>{const it=getClassSave().inv.find(i=>i.u===getClassSave().eq[sl]);return it?{slot:sl,cor:it.c,nivel:it.lv||1,mais:it.p}:null}),nivel_inimigos:baseEnemyLevel(),vida_inimigo_base:r(Math.pow(1.24,currentEpisode()-1))})}
