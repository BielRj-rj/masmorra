/** Subclass progression: unlock chapters, the chosen subclass and its signature ability. */

import type { Subclass } from '../data/abilities';

import { SUBCLASSES_BY_CLASS } from '../data/abilities';
import { getClassSave } from './character-save';
import { session } from './session';

/** One step of the quest line that unlocks a subclass. */
export interface SubclassChapter {
  t: string;
  /** Quest counter to watch. */
  k: string;
  n: number;
  s: string;
}

/** Subclass quest state stored per class: chosen id, status and chapter. */
export type SubclassProgress = Record<string, any>;

export function subclassChapters(d: Subclass): SubclassChapter[]{return[{t:`Capítulo 1 · ${d.qd.replace(/\d+/,m=>String(Number(m)*2))}`,k:d.qt,n:d.qn*2,s:'Primeiro, mostre que domina o básico.'},{t:'Capítulo 2 · Derrote 15 elites',k:'elite',n:15,s:'Os inimigos com estrela são mais fortes. Vença 15 deles.'},{t:'Capítulo 3 · Saqueie 3 acampamentos',k:'camp',n:3,s:'Tome os baús dos acampamentos guardados.'},{t:'Capítulo 4 · Elimine uma Gangue dos Ogros',k:'gangall',n:1,s:'Agora enfrente uma gangue inteira.'},{t:`Capítulo final · Derrote um chefe de mundo`,k:'bossall',n:1,s:`Derrote o chefe de um mundo e você será ${d.n}.`}]}

export function getSubclassProgress(c?: string): SubclassProgress | null{return getClassSave(c||session.heroClass).sub||null}

export function getUnlockedSubclass(c?: string): Subclass | null{const s=getSubclassProgress(c);if(!s||s.st!=='done')return null;return SUBCLASSES_BY_CLASS[c||session.heroClass].find(x=>x.id===s.id)||null}

import { currentRun } from './current-run';

export function getSubclassAbility(c?: string): string | null{if(currentRun.player?.limboSubAb)return currentRun.player.limboSubAb;const d=getUnlockedSubclass(c);return d?d.ab:null}
