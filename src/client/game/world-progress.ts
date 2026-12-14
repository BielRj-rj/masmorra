/** How far the player got in each world. */

import { session } from './session';

export function phasesInWorld(w?: number): number {
  return 10 + ((w || session.world) - 1) * 2;
}

export function bestPhaseReached(w: number): number {
  let b = 0;
  for (const k in session.save.rec || {}) {
    const rc = session.save.rec[k];
    b = Math.max(b, rc.w > w ? phasesInWorld(w) : rc.w === w ? rc.ph - 1 : 0);
  }
  return Math.max(b, (session.save.prog || {})[w] || 0);
}
