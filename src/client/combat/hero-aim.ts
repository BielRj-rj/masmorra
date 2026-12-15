/**
 * Dual aim for the hero. On desktop the signature attack and the active skills follow the mouse,
 * locking onto the monster under (or right beside) the cursor; on touch the signature attack picks
 * a target by priority (boss, elite, ahead of the walk, nearest). Projectiles of the signature attack
 * lead a moving target. Passive upgrade cards always aim at the nearest enemy, because only the
 * signature cast opts into this module's aim.
 */

import type { Enemy } from '../game/legacy-types';

import { SIMULATION_STEP_SECONDS } from '../game/clock';
import { currentRun } from '../game/current-run';
import { view } from '../render/view';
import {
  AIM_MAGNET_MARGIN,
  clampToReach,
  pickAutoAimTarget,
  pickHoveredTarget,
  pickInAimCone,
  predictInterceptPoint,
  screenToWorld,
  type WorldPoint,
} from './aim-math';
import { findNearestEnemies, findNearestEnemy, heroAttackRange, isEnemyVisible } from './targeting';

/** Last mouse position over the game; `active` is false until a mouse moves and after any touch. */
export const cursorAim = { active: false, screenX: 0, screenY: 0 };

/** Cap on the speed used to lead shots, so a knockback burst does not throw the aim far off. */
const MAX_LEAD_SPEED = 320;

let signatureCastActive = false;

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

const hero = () => currentRun.player;
/** Screen to world, honouring the 2.5D ground pick when the hybrid view is on. */
const screenPoint = (x: number, y: number): WorldPoint => view.pick?.(x, y) ?? screenToWorld(x, y, view);
const angleFromHero = (point: WorldPoint): number => Math.atan2(point.y - hero().y, point.x - hero().x);
const aliveEnemies = (): Enemy[] => currentRun.enemies.filter((e: Enemy) => !e.dead);

/** The monster the mouse is locked onto: under the cursor or within the magnet margin of its sprite. */
export function cursorLockedEnemy(): Enemy | null {
  if (!cursorAim.active || !currentRun.player) return null;
  const ground = screenPoint(cursorAim.screenX, cursorAim.screenY);
  return pickHoveredTarget(aliveEnemies(), ground, AIM_MAGNET_MARGIN);
}

/** The monster touch auto-aim fires the signature attack at, within `reach`. */
export function autoAimTarget(reach: number): Enemy | null {
  if (!currentRun.player) return null;
  const visible = currentRun.enemies.filter((e: Enemy) => !e.dead && isEnemyVisible(e));
  return pickAutoAimTarget(visible, hero(), hero().moving ? hero().fa : null, reach);
}

/** The monster the aim marker should show: the cursor lock on desktop, the auto-aim pick on touch. */
export function currentAimTarget(): Enemy | null {
  return cursorAim.active ? cursorLockedEnemy() : autoAimTarget(heroAttackRange());
}

/** Where to shoot a projectile of `projectileSpeed` at `target` so it meets the monster where it will be. */
function leadPoint(target: Enemy, projectileSpeed: number | undefined): WorldPoint {
  if (!projectileSpeed) return { x: target.x, y: target.y };
  // Last simulation step's displacement gives the monster's current velocity
  let vx = (target.x - (target.px ?? target.x)) / SIMULATION_STEP_SECONDS;
  let vy = (target.y - (target.py ?? target.y)) / SIMULATION_STEP_SECONDS;
  const speed = Math.hypot(vx, vy);
  if (speed > MAX_LEAD_SPEED) {
    vx *= MAX_LEAD_SPEED / speed;
    vy *= MAX_LEAD_SPEED / speed;
  }
  return predictInterceptPoint(hero(), target, { x: vx, y: vy }, projectileSpeed);
}

/**
 * World point the mouse aims at, or null when aiming by touch: the locked monster (its feet, where
 * hits land, led for projectiles of `projectileSpeed`), else the ground under the cursor.
 */
export function cursorAimPoint(projectileSpeed?: number): WorldPoint | null {
  if (!cursorAim.active) return null;
  const locked = cursorLockedEnemy();
  return locked ? leadPoint(locked, projectileSpeed) : screenPoint(cursorAim.screenX, cursorAim.screenY);
}

/** Angle from the hero to what the mouse aims at, or null when aiming by touch. */
export function cursorAimAngle(): number | null {
  const point = cursorAimPoint();
  return point && currentRun.player ? angleFromHero(point) : null;
}

/** Mouse aim point pulled within `reach` of the hero, for skills that land on a spot; null when aiming by touch. */
export function cursorPointWithinReach(reach: number, projectileSpeed?: number): WorldPoint | null {
  const point = cursorAimPoint(projectileSpeed);
  return point && currentRun.player ? clampToReach(hero(), point, reach) : null;
}

/** Runs the signature attack caster so its aim helpers use the cursor (desktop) or the touch priority. */
export function castWithSignatureAim(cast: () => number): number {
  signatureCastActive = true;
  try {
    return cast();
  } finally {
    signatureCastActive = false;
  }
}

const followsCursor = (): boolean => signatureCastActive && cursorAim.active;
const usesTouchPriority = (): boolean => signatureCastActive && !cursorAim.active;

/** `first` followed by the other picks, without repeating it, capped at `count`. */
function putFirst(first: Enemy | null, others: Enemy[], count: number): Enemy[] {
  return first ? [first, ...others.filter((e) => e !== first)].slice(0, count) : others;
}

/** Direction the hero turns to after a signature attack: the mouse aim on desktop, the auto-aim pick on touch. */
export function signatureLookAngle(reach: number): number | null {
  const cursorAngle = cursorAimAngle();
  if (cursorAngle != null) return cursorAngle;
  const target = autoAimTarget(Math.min(reach, heroAttackRange())) ?? findNearestEnemy(hero().x, hero().y, reach);
  return target ? angleFromHero(target) : null;
}

/**
 * Where projectiles fly. Signature attack: the mouse aim on desktop, or the touch priority target
 * first; both led by `projectileSpeed` when given. Passive cards: the nearest enemies.
 */
export function aimedTargets(count: number, reach: number, projectileSpeed?: number): WorldPoint[] {
  if (followsCursor()) {
    const point = cursorPointWithinReach(reach, projectileSpeed);
    if (point) return [point];
  }
  const nearest = findNearestEnemies(count, reach);
  if (!usesTouchPriority()) return nearest;
  const picks = putFirst(autoAimTarget(Math.min(reach, heroAttackRange())), nearest, count);
  return picks.map((e, i) => (i === 0 ? leadPoint(e, projectileSpeed) : e));
}

/** Single-shot form of {@link aimedTargets}. */
export function aimedTarget(reach: number, projectileSpeed?: number): WorldPoint | null {
  return aimedTargets(1, reach, projectileSpeed)[0] ?? null;
}

/** Angle of a melee swing or thrust: the mouse aim, the touch priority target, else the nearest enemy. */
export function aimedAngle(reach: number): number | null {
  if (followsCursor()) return cursorAimAngle();
  const priority = usesTouchPriority() ? autoAimTarget(reach) : null;
  const target = priority ?? findNearestEnemy(hero().x, hero().y, reach);
  return target ? angleFromHero(target) : null;
}

function enemiesInFrontOfCursor(count: number, reach: number): Enemy[] | null {
  const angle = followsCursor() ? cursorAimAngle() : null;
  if (angle == null) return null;
  const visible = currentRun.enemies.filter((e: Enemy) => !e.dead && isEnemyVisible(e));
  const inCone = pickInAimCone(visible, hero(), angle, reach, count);
  const locked = cursorLockedEnemy();
  const lockedInReach = locked && Math.hypot(locked.x - hero().x, locked.y - hero().y) <= reach ? locked : null;
  return putFirst(lockedInReach, inCone, count);
}

/** Enemies hit directly (no projectile): the locked one and those in front of the cursor, else by priority. */
export function aimedEnemies(count: number, reach: number): Enemy[] {
  const inFront = enemiesInFrontOfCursor(count, Math.min(reach, heroAttackRange()));
  if (inFront) return inFront;
  const nearest = findNearestEnemies(count, reach);
  return usesTouchPriority() ? putFirst(autoAimTarget(Math.min(reach, heroAttackRange())), nearest, count) : nearest;
}

/** Single-target form of {@link aimedEnemies}, starting point of chained attacks. */
export function aimedEnemy(reach: number): Enemy | null {
  const inFront = enemiesInFrontOfCursor(1, reach);
  if (inFront) return inFront[0] ?? null;
  const priority = usesTouchPriority() ? autoAimTarget(reach) : null;
  return priority ?? findNearestEnemy(hero().x, hero().y, reach);
}
