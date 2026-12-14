/**
 * Dual aim for the hero: on desktop the signature attack and the active skills follow the
 * mouse cursor; on touch devices they keep aiming at the nearest visible enemy.
 * Passive upgrade cards always auto-aim, because only the signature cast opts into the cursor.
 */

import type { Enemy } from '../game/legacy-types';

import { currentRun } from '../game/current-run';
import { view } from '../render/view';
import { clampToReach, pickHoveredTarget, pickInAimCone, screenToWorld, type WorldPoint } from './aim-math';
import { findNearestEnemies, findNearestEnemy, heroAttackRange, isEnemyVisible } from './targeting';

/** Last mouse position over the game; `active` is false until a mouse moves and after any touch. */
export const cursorAim = { active: false, screenX: 0, screenY: 0 };

let signatureCastFollowsCursor = false;

/** Tracks which device aims: a mouse turns cursor aim on, a finger or pen turns it off. */
export function trackAimPointer(e: PointerEvent): void {
  if (e.pointerType !== 'mouse') {
    cursorAim.active = false;
    return;
  }
  cursorAim.active = true;
  // The game canvas is fixed at the viewport origin, so client coordinates are canvas coordinates
  cursorAim.screenX = e.clientX;
  cursorAim.screenY = e.clientY;
}

/**
 * World point the mouse aims at, or null when aiming by touch: the feet of the monster under the
 * cursor (hits land on the feet circle, while sprites are drawn above it), else the ground under it.
 */
export function cursorAimPoint(): WorldPoint | null {
  if (!cursorAim.active) return null;
  const ground = screenToWorld(cursorAim.screenX, cursorAim.screenY, view);
  const hovered = pickHoveredTarget(
    currentRun.enemies.filter((e: Enemy) => !e.dead),
    ground,
  );
  return hovered ? { x: hovered.x, y: hovered.y } : ground;
}

/** Angle from the hero to the mouse cursor, or null when aiming by touch. */
export function cursorAimAngle(): number | null {
  const cursor = cursorAimPoint();
  if (!cursor || !currentRun.player) return null;
  return Math.atan2(cursor.y - currentRun.player.y, cursor.x - currentRun.player.x);
}

/** Cursor point pulled within `reach` of the hero, for skills that land on a spot; null when aiming by touch. */
export function cursorPointWithinReach(reach: number): WorldPoint | null {
  const cursor = cursorAimPoint();
  return cursor && currentRun.player ? clampToReach(currentRun.player, cursor, reach) : null;
}

/** Runs the signature attack caster so its aim helpers follow the cursor while it casts. */
export function castWithSignatureAim(cast: () => number): number {
  signatureCastFollowsCursor = cursorAim.active;
  try {
    return cast();
  } finally {
    signatureCastFollowsCursor = false;
  }
}

/** Direction the hero turns to after a signature attack: the cursor on desktop, the nearest enemy on touch. */
export function signatureLookAngle(reach: number): number | null {
  const cursorAngle = cursorAimAngle();
  if (cursorAngle != null) return cursorAngle;
  const target = findNearestEnemy(currentRun.player.x, currentRun.player.y, reach);
  return target ? Math.atan2(target.y - currentRun.player.y, target.x - currentRun.player.x) : null;
}

const followsCursor = (): boolean => signatureCastFollowsCursor && cursorAim.active;

/** Where projectile attacks fly: the cursor while it aims the signature attack, otherwise the nearest enemies. */
export function aimedTargets(count: number, reach: number): WorldPoint[] {
  if (followsCursor()) {
    const point = cursorPointWithinReach(reach);
    if (point) return [point];
  }
  return findNearestEnemies(count, reach);
}

/** Single-shot form of {@link aimedTargets}. */
export function aimedTarget(reach: number): WorldPoint | null {
  return aimedTargets(1, reach)[0] ?? null;
}

/** Angle of a melee swing or thrust: toward the cursor, else the nearest enemy; null when nothing to face. */
export function aimedAngle(reach: number): number | null {
  if (followsCursor()) return cursorAimAngle();
  const target = findNearestEnemy(currentRun.player.x, currentRun.player.y, reach);
  return target ? Math.atan2(target.y - currentRun.player.y, target.x - currentRun.player.x) : null;
}

function enemiesInFrontOfCursor(count: number, reach: number): Enemy[] | null {
  const angle = followsCursor() ? cursorAimAngle() : null;
  if (angle == null) return null;
  const visible = currentRun.enemies.filter((e: Enemy) => !e.dead && isEnemyVisible(e));
  return pickInAimCone(visible, currentRun.player, angle, reach, count);
}

/** Enemies hit directly (no projectile): those in front of the cursor, else the nearest ones. */
export function aimedEnemies(count: number, reach: number): Enemy[] {
  return enemiesInFrontOfCursor(count, Math.min(reach, heroAttackRange())) ?? findNearestEnemies(count, reach);
}

/** Single-target form of {@link aimedEnemies}, starting point of chained attacks. */
export function aimedEnemy(reach: number): Enemy | null {
  const inFront = enemiesInFrontOfCursor(1, reach);
  return inFront ? (inFront[0] ?? null) : findNearestEnemy(currentRun.player.x, currentRun.player.y, reach);
}
