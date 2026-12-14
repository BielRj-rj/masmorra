/** Quest lines handed out by town NPCs, daily quests and their rewards. */

import type { HeroClassId } from '@shared/types';
import type { QuestReward, QuestStep } from '../data/progression';

import { CLASS_NAMES } from '../data/classes';
import { DAILY_QUESTS, questRewardXp, scaledCoinReward } from '../data/progression';
import { WORLD_THEMES } from '../data/story';
import { getElement } from '../ui/dom';
import { refreshAttributeBadge, showTownToast } from '../ui/notifications';
import { hubLocation } from '../world/hub-location';
import { addChestKeys, getCharacterLevel, getClassSave } from './character-save';
import { equippedItemCount, highestEquippedRarity } from './equipment';
import { getQuestCounter, getQuestCounters } from './quest-counters';
import { persistSave } from './save-storage';
import { session } from './session';
import { bestPhaseReached, phasesInWorld } from './world-progress';
import { currentZoneQuests, kiroActiveWorld, worldQuests } from './zone-quests';

/** Today's daily quests: counter baselines at day start, rewards claimed and the all-done bonus. */
export interface DailyQuestState {
  d: string;
  b: Record<string, number>;
  got: boolean[];
  all?: boolean;
}

export function npcQuestLine(id: string): QuestStep[]{const N=CLASS_NAMES[session.heroClass as HeroClassId];
 if(id==='zona')return hubLocation.zone?currentZoneQuests():[];
 if(id==='kiro')return worldQuests(kiroActiveWorld());
 if(id==='brok')return[{t:'Minere 20 minérios',v:()=>getQuestCounter('ore'),n:20,r:{c:200,k:[1,0,0]}},{t:'Ache 3 cristais',v:()=>getQuestCounter('gem'),n:3,r:{c:300,k:[0,1,0]}},{t:'Vença 2 masmorras',v:()=>getQuestCounter('dungeon'),n:2,r:{c:500,k:[0,1,0],d:1}},{t:'Minere 150 minérios',v:()=>getQuestCounter('ore'),n:150,r:{c:1000,k:[0,1,1]}},{t:'Ache 25 cristais',v:()=>getQuestCounter('gem'),n:25,r:{c:2000,k:[0,0,2]}}];
 if(id==='rei'){const L: QuestStep[]=[{t:'Chegue à fase 3 do Mundo 1',v:()=>bestPhaseReached(1),n:3,r:{c:150,k:[1,0,0]}},{t:'Derrote o Golem (fase 5 do Mundo 1)',v:()=>bestPhaseReached(1),n:5,r:{c:300,k:[1,1,0]}}];for(let w=1;w<=10;w++)L.push({t:`Liberte o Mundo ${w}: ${WORLD_THEMES[w][0]}`,v:()=>bestPhaseReached(w),n:phasesInWorld(w),r:{c:400*w,k:[1,1,w>1?1:0],d:1}});return L}
 if(id==='ferreiro')return[{t:'Equipe 3 itens (arma, armadura, amuleto)',v:equippedItemCount,n:3,r:{c:120,k:[1,0,0]}},{t:'Funda 1 item na forja',v:()=>getQuestCounter('forge'),n:1,r:{c:200,k:[1,0,0]}},{t:'Equipe um item Raro (azul)',v:()=>highestEquippedRarity()>=1?1:0,n:1,r:{c:250,k:[0,1,0]}},{t:'Funda 5 itens na forja',v:()=>getQuestCounter('forge'),n:5,r:{c:500,k:[1,1,0]}},{t:'Equipe um item Épico (roxo)',v:()=>highestEquippedRarity()>=2?1:0,n:1,r:{c:800,k:[0,1,1]}},{t:'Funda 15 itens na forja',v:()=>getQuestCounter('forge'),n:15,r:{c:1500,k:[0,2,1]}},{t:'Equipe um item Lendário (dourado)',v:()=>highestEquippedRarity()>=3?1:0,n:1,r:{c:3000,k:[0,0,2]}}];
 if(id==='mercador')return[{t:'Abra 1 baú na loja',v:()=>getQuestCounter('buy'),n:1,r:{c:100,k:[1,0,0]}},{t:'Abra 5 baús (loja ou acampamento)',v:()=>getQuestCounter('chest'),n:5,r:{c:300,k:[1,1,0]}},{t:'Junte 3.000 moedas nas aventuras',v:()=>getQuestCounter('coins'),n:3000,r:{c:500,k:[0,1,0]}},{t:'Abra 15 baús na loja',v:()=>getQuestCounter('buy'),n:15,r:{c:1000,k:[0,1,1]}},{t:'Junte 25.000 moedas nas aventuras',v:()=>getQuestCounter('coins'),n:25000,r:{c:2500,k:[0,2,1]}}];
 if(id==='mestre'){const k='k_'+session.heroClass,b='b_'+session.heroClass;return[{t:`Derrote 60 inimigos de ${N}`,v:()=>getQuestCounter(k),n:60,r:{c:150,tal:1}},{t:`Chegue ao nível 5 com o ${N}`,v:()=>getCharacterLevel(session.heroClass),n:5,r:{c:250,k:[1,0,0]}},{t:`Derrote 2 chefes de ${N}`,v:()=>getQuestCounter(b),n:2,r:{c:400,tal:1}},{t:`Derrote 400 inimigos de ${N}`,v:()=>getQuestCounter(k),n:400,r:{c:700,k:[0,1,0]}},{t:`Chegue ao nível 10 com o ${N}`,v:()=>getCharacterLevel(session.heroClass),n:10,r:{c:1000,tal:1}},{t:`Derrote 10 chefes de ${N}`,v:()=>getQuestCounter(b),n:10,r:{c:1500,k:[0,1,1]}},{t:`Derrote 2.000 inimigos de ${N}`,v:()=>getQuestCounter(k),n:2000,r:{c:3000,tal:2}}]}
 if(id==='arena')return[{t:'Vença 2 arenas',v:()=>getQuestCounter('arena'),n:2,r:{c:150,d:1}},{t:'Saqueie 2 acampamentos (5 guardas + baú)',v:()=>getQuestCounter('camp'),n:2,r:{c:250,k:[1,0,0]}},{t:'Derrote 15 elites (inimigos grandes)',v:()=>getQuestCounter('elite'),n:15,r:{c:400,d:1}},{t:'Vença 10 arenas',v:()=>getQuestCounter('arena'),n:10,r:{c:800,k:[0,1,0],d:1}},{t:'Saqueie 12 acampamentos',v:()=>getQuestCounter('camp'),n:12,r:{c:1200,k:[0,1,1]}},{t:'Derrote 80 elites',v:()=>getQuestCounter('elite'),n:80,r:{c:2000,d:2}},{t:'Derrote 15 chefes',v:()=>getQuestCounter('boss'),n:15,r:{c:3000,k:[0,0,2]}}];
 return[]}

export const questProgressKey=(id: string): string=>id==='kiro'?'zona'+kiroActiveWorld():id==='mestre'?'mestre_'+session.heroClass:id==='zona'?'zona'+(hubLocation.zone?hubLocation.zone.w:0):id;

export function currentNpcQuest(id: string): { L: QuestStep[]; i: number; m: QuestStep | undefined }{session.save.qi=session.save.qi||{};const L=npcQuestLine(id),i=session.save.qi[questProgressKey(id)]||0;return{L,i,m:L[i]}}

export function getDailyQuestState(): DailyQuestState{const d=new Date().toDateString(),q=getQuestCounters();if(!session.save.qd||session.save.qd.d!==d||session.save.qd.got.length!==DAILY_QUESTS.length)session.save.qd={d,b:{kill:q.kill||0,phase:q.phase||0,chest:q.chest||0,t_esq:q.t_esq||0},got:[0,0,0,0],all:0};return session.save.qd}

export const dailyQuestProgress=(i: number): number=>{const D=getDailyQuestState();return getQuestCounter(DAILY_QUESTS[i].k)-(D.b[DAILY_QUESTS[i].k]||0)};

export function hasQuestReady(id: string): boolean{if(id==='capitao'){const D=getDailyQuestState();return DAILY_QUESTS.some((m,i)=>!D.got[i]&&dailyQuestProgress(i)>=m.n)||(!D.all&&D.got.every(x=>x))}const{m}=currentNpcQuest(id);return !!m&&m.v()>=m.n}

export function describeReward(r: QuestReward): string{const a=[];if(r.c)a.push(`${scaledCoinReward(r.c)} moedas`);a.push(`${questRewardXp(r)} XP`);{const keys=r.k;if(keys){['comum','rara','épica'].forEach((n,i)=>{if(keys[i])a.push(`${keys[i]} chave ${n}`)})}}if(r.d)a.push(`${r.d} chave de masmorra`);if(r.tal)a.push(`+${r.tal} ponto de talento`);return a.join(' · ')}

export function grantReward(r: QuestReward){const o=getClassSave();if(r.c)o.coins+=scaledCoinReward(r.c);{const L0=getCharacterLevel(session.heroClass);o.xp=(o.xp||0)+questRewardXp(r);const L1=getCharacterLevel(session.heroClass);if(L1>L0)setTimeout(()=>{try{showTownToast('Nível '+L1+'! +'+2*(L1-L0)+' pontos de atributo');refreshAttributeBadge()}catch(e){}},900)}if(r.k)r.k.forEach((n,i)=>{if(n)addChestKeys(i,n)});if(r.d){session.save.keys=session.save.keys||{n:0,t:Date.now()};session.save.keys.n+=r.d}if(r.tal)o.btal=(o.btal||0)+r.tal;persistSave();try{getElement('coins')!.textContent=String(Math.floor(o.coins))}catch(e){}}
