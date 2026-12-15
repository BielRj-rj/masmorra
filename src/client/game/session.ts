import type { HeroClassId } from '@shared/types';
import type { SaveData } from './legacy-types';

/** Available run modes in the client. */
export type RunMode = 'open' | 'hist' | 'boss' | 'gold' | 'inf' | 'limbo';

/** What the player is doing right now, independent of any single run. */
export interface SessionState {
  save: SaveData;
  /** Active screen: 'menu', 'play', 'levelup', 'clear', 'dead'... */
  screen: string;
  /** Class of the selected hero (e.g. 'mago', 'guerreiro'). */
  heroClass: HeroClassId;
  /** World (1-10) chosen for the next or current run. */
  world: number;
  /** Run mode: story ('hist'), 'boss', 'gold' or infinite ('inf'). */
  mode: string;
}

export const session: SessionState = {
  save: { coins: 0, up: { vida: 0, dano: 0, vel: 0, ima: 0 }, mundo: 1 },
  screen: 'menu',
  heroClass: 'mago',
  world: 1,
  mode: 'hist',
};
