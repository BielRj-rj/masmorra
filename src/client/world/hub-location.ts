import type { WorldObject } from '../game/legacy-types';

/**
 * Where the hero stands outside a run. Both null means the kingdom town itself.
 */
export interface HubLocation {
  /** Open-world zone being explored from the portal plaza. */
  zone: WorldObject | null;
  /** Interior being visited (tavern, the hero's house). */
  room: WorldObject | null;
}

export const hubLocation: HubLocation = { zone: null, room: null };
