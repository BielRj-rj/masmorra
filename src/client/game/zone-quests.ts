/** Quest lines offered per world zone and their completion checks. */


import { WORLD_THEMES } from '../data/story';
import { hubLocation } from '../world/hub-location';
import { getQuestCounter } from './quest-counters';
import { session } from './session';
import { phasesInWorld } from './world-progress';

export interface QuestReward {
  /** Coins. */
  c: number;
  /** Chest keys by tier. */
  k: number[];
  /** Diamonds. */
  d?: number;
}

/** A quest handed out in a world zone. */
export interface ZoneQuest {
  t: string;
  /** Current progress. */
  v: () => number;
  /** Target progress. */
  n: number;
  r: QuestReward;
  /** Phase the quest expects the player to have reached. */
  prog?: number;
  w?: number;
}

export function zoneKillCount(): number{return getQuestCounter('kw'+hubLocation.zone.w)}

export function worldQuests(w: number): ZoneQuest[]{const sf=w===1?'':'_'+w,nm=WORLD_THEMES[w][0];return[{t:`Caçada: derrote 30 monstros em ${nm}`,v:()=>getQuestCounter('okill'+sf),n:30,r:{c:150*w,k:[1,0,0]},prog:2,w},{t:'Derrote 20 Esqueletos',v:()=>getQuestCounter('t_esq'),n:20*w,r:{c:120*w,k:[1,0,0]},prog:3,w},{t:'Destrua 3 totens de osso (◆ roxo no mapa)',v:()=>getQuestCounter('totem'+sf),n:3,r:{c:250*w,k:[0,1,0]},prog:4,w},{t:'Resgate o caçador perdido (+ verde no mapa)',v:()=>getQuestCounter('rescue'+sf),n:1,r:{c:300*w,k:[1,0,0]},prog:5,w},{t:'Derrote 8 Ogros',v:()=>getQuestCounter('t_ogro'),n:8*w,r:{c:300*w,k:[0,1,0]},prog:6,w},{t:'Elimine uma Gangue dos Ogros (☠ vermelho)',v:()=>getQuestCounter('gang'+sf),n:1,r:{c:500*w,k:[0,1,1]},prog:7,w},{t:`Derrote o chefe no covil de ${nm}`,v:()=>getQuestCounter('oboss'+sf),n:1,r:{c:1000*w,k:[0,1,1],d:1},prog:phasesInWorld(w),w}]}

export function firstWorldQuests(): ZoneQuest[]{return worldQuests(1)}

export function kiroActiveWorld(): number{session.save.qi=session.save.qi||{};const mx=Math.min(10,Math.max(1,session.save.mundo||1));for(let w=1;w<=mx;w++)if((session.save.qi['zona'+w]||0)<worldQuests(w).length)return w;return mx}

export function currentZoneQuests(): ZoneQuest[]{const w=hubLocation.zone.w;if(w===1)return firstWorldQuests();return[{t:`Derrote 40 monstros em ${WORLD_THEMES[w][0]}`,v:zoneKillCount,n:40,r:{c:100*w,k:[1,0,0]}},{t:`Derrote 150 monstros em ${WORLD_THEMES[w][0]}`,v:zoneKillCount,n:150,r:{c:250*w,k:[0,1,0]}},{t:`Derrote 500 monstros em ${WORLD_THEMES[w][0]}`,v:zoneKillCount,n:500,r:{c:600*w,k:[0,1,1],d:1}}]}

export function isZoneQuestReady(): boolean{session.save.qi=session.save.qi||{};const L=currentZoneQuests(),m=L[session.save.qi['zona'+hubLocation.zone.w]||0];return !!m&&m.v()>=m.n}
