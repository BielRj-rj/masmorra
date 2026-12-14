/** Furniture owned for the hero's house. */


import { session } from './session';

export const hasFurniture=(k: string): boolean=>!!(session.save.furn&&session.save.furn[k]);
