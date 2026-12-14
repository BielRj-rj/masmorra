/** 360-degree free movement with corner sliding for the hero inside combat runs (dungeons and the Open World). */

import { SpatialHashGrid, stepFreeMovement, type FreeMovementOptions, type FreeMovementResult } from '@shared/spatial-hash';
import type { CircleBody, MapCollider } from '@shared/types';

/** The slice of the run hero that movement reads and writes. */
export interface RunHeroBody {
  x: number;
  y: number;
  r: number;
  spd: number;
  /** Seconds left in an active dash; the dash drives the hero on its own. */
  dashT: number;
  moving: boolean;
  /** Facing angle in radians (360 degrees). */
  fa: number;
  /** Horizontal sprite flip: -1 faces left, 1 faces right. */
  face: number;
}

/** Below this horizontal input share the sprite keeps its current flip (pure vertical walking). */
const HORIZONTAL_FLIP_THRESHOLD = 0.1;

// Run levels are carved by walkable rooms and corridors, so every blocker comes from the predicate.
const NO_BROAD_PHASE_COLLIDERS = new SpatialHashGrid<MapCollider>();
const heroCircle: CircleBody = { x: 0, y: 0, r: 0 };
const movementOptions: FreeMovementOptions = {};
const movementResult: FreeMovementResult = { moved: false, dx: 0, dy: 0 };

/**
 * Moves the run hero along the analog input (mx, my), sliding along walls and around
 * round obstacles. `isBlocked` answers whether the hero's centre may stand at (x, y).
 */
export function stepRunHeroMovement(
  hero: RunHeroBody,
  mx: number,
  my: number,
  dt: number,
  isBlocked: (x: number, y: number) => boolean,
): void {
  if (hero.dashT > 0 || (mx === 0 && my === 0)) {
    hero.moving = false;
    return;
  }
  heroCircle.x = hero.x;
  heroCircle.y = hero.y;
  heroCircle.r = hero.r;
  movementOptions.extraBlocked = isBlocked;
  stepFreeMovement(heroCircle, mx, my, hero.spd, dt, NO_BROAD_PHASE_COLLIDERS, movementOptions, movementResult);
  hero.x = heroCircle.x;
  hero.y = heroCircle.y;
  hero.moving = movementResult.moved;
  hero.fa = Math.atan2(my, mx);
  if (Math.abs(mx) > HORIZONTAL_FLIP_THRESHOLD) hero.face = mx < 0 ? -1 : 1;
}
