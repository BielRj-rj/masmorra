/** Dungeon keys: a stamina-like stock of 3 that refills one key every 2 hours. */

/** Keys in stock and when the refill clock last ticked (ms). */

import { persistSave } from './save-storage';
import { session } from './session';

export interface DungeonKeyStock {
  n: number;
  t: number;
}

export function addDungeonKeys(n: number){refreshDungeonKeys();session.save.keys.n=Math.min(9,session.save.keys.n+n);persistSave()}

export function refreshDungeonKeys(): DungeonKeyStock{const per=2*3600e3,k=session.save.keys||(session.save.keys={n:3,t:Date.now()});while(k.n<3&&Date.now()-k.t>=per){k.n++;k.t+=per}if(k.n>=3)k.t=Date.now();return k}

export function spendDungeonKey(): boolean{const k=refreshDungeonKeys();if(k.n<1)return false;if(k.n===3)k.t=Date.now();k.n--;persistSave();return true}
