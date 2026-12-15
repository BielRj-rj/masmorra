/** Building interiors (tavern, houses): layout, collision and resident quest state. */

import type { Vec2 } from '@shared/types';

import { getQuestCounter } from '../game/quest-counters';
import { session } from '../game/session';
import { hubLocation } from './hub-location';

export interface RoomResident extends Vec2 {
  id: string;
  dir: number;
}

/** A hero of another class sitting in the tavern. */
export interface SeatedPatron extends Vec2 {
  spr: string | undefined;
  dir: number;
  n: string;
}

/** Interior of a building the hero walked into. */
export interface InteriorRoom {
  k: string;
  W: number;
  H: number;
  door: Vec2;
  npc: RoomResident[];
  sit: SeatedPatron[];
  tables: [x: number, y: number][];
  /** Solid boxes: [x0, y0, x1, y1]. */
  col: [number, number, number, number][];
}

/** Progress of the tavern residents' quests, stored in the save. */
export type ResidentQuestState = Record<string, any>;

export function buildInteriorRoom(k: string): InteriorRoom{if(k==='taverna')return{k,W:440,H:560,door:{x:220,y:540},npc:[{id:'rosa',x:220,y:150,dir:2},{id:'tonho',x:90,y:380,dir:3},{id:'bardo',x:360,y:300,dir:1}],sit:[{spr:['arqueiro','guerreiro','curandeiro','mago'].find(c=>c!==session.heroClass),x:330,y:430,dir:1,n:'Lia'}],tables:[[120,300],[300,420],[110,460]],col:[[60,88,380,190],[0,0,440,96]]};
 if(k==='ferraria')return{k,W:440,H:500,door:{x:220,y:480},npc:[{id:'ferreiro',x:220,y:240,dir:2}],sit:[],tables:[],col:[[0,0,440,96],[300,100,420,190],[30,110,130,170],[175,250,265,275]]};
 return{k,W:420,H:520,door:{x:210,y:500},npc:[],sit:[],tables:[],col:[[0,0,420,96],[30,110,150,200]]}}

export function isRoomBlocked(x: number, y: number): boolean{const R=hubLocation.room;if(x<26||x>R.W-26||y<110||y>R.H-14)return true;for(const b of R.col)if(x>b[0]&&x<b[2]&&y>b[1]&&y<b[3])return true;for(const t of R.tables)if(Math.abs(x-t[0])<40&&Math.abs(y-t[1])<16)return true;for(const n of R.npc)if(Math.hypot(x-n.x,(y-n.y)*1.6)<16)return true;if(R.k==='casa'&&x>300&&y<170)return true;return false}

export function getResidentQuestState(): ResidentQuestState{return session.save.cq||(session.save.cq={})}

export function hasResidentQuestReady(id: string): boolean{const q=getResidentQuestState();if(id==='tonho')return !q.farm||(q.farm.s==='on'&&getQuestCounter('kill')-q.farm.b>=60);if(id==='rosa')return !!(q.farm&&q.farm.s==='done'&&!q.chest);if(id==='bardo')return !q.song;return false}
