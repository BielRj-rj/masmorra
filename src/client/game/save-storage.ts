/** Persists the save game and the in-progress run to localStorage. */

import type { SavedRun } from './legacy-types';

import { currentRun } from './current-run';
import { session } from './session';

const savePersistedListeners: (() => void)[] = [];

/** Runs `listener` after every local save, e.g. to sync the save to the server. */
export function onSavePersisted(listener: () => void) {
  savePersistedListeners.push(listener);
}

export function persistSave(){try{localStorage.setItem('masmorra.v1',JSON.stringify(session.save))}catch(e){}for(const listener of savePersistedListeners)listener()}

export function persistRun(ph?: number){if(!currentRun.player)return;try{localStorage.setItem('masmorra.run',JSON.stringify({p:currentRun.player,ph:ph||currentRun.phase,world:session.world,kills:currentRun.kills,runCoins:currentRun.coins,pendLv:currentRun.pendingLevelUps,cls:session.heroClass,mode:session.mode}))}catch(e){}persistSave()}

export function clearSavedRun(){try{localStorage.removeItem('masmorra.run')}catch(e){}}

export function loadSavedRun(): SavedRun | null{try{const r=JSON.parse(localStorage.getItem('masmorra.run') ?? 'null');return r&&r.p?r:null}catch(e){return null}}
