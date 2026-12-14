/** Pure aiming math shared by the cursor aim and the dash: no game state, no DOM. */

export interface WorldPoint {
  x: number;
  y: number;
}

/** The parts of the camera that place the world on screen (the camera point sits at the screen centre). */
export interface ScreenViewport {
  width: number;
  height: number;
  zoom: number;
  camera: WorldPoint;
}

/** Converts a canvas position in CSS pixels to the world point drawn under it. */
export function screenToWorld(screenX: number, screenY: number, viewport: ScreenViewport): WorldPoint {
  return {
    x: viewport.camera.x + (screenX - viewport.width / 2) / viewport.zoom,
    y: viewport.camera.y + (screenY - viewport.height / 2) / viewport.zoom,
  };
}

export interface DashAim {
  moving: boolean;
  moveAngle: number;
  /** Angle from the hero to the mouse cursor; null on touch devices. */
  cursorAngle: number | null;
  facingAngle: number;
}

/** The dash follows the movement; standing still it goes toward the cursor, or where the hero faces on touch. */
export function chooseDashAngle(aim: DashAim): number {
  if (aim.moving) return aim.moveAngle;
  return aim.cursorAngle ?? aim.facingAngle;
}

/** Half-width of the cone in front of the cursor where aimed attacks look for targets (about 50 degrees). */
export const AIM_CONE_HALF_ANGLE = 0.9;

/** Returns `point`, pulled back onto the circle of radius `reach` around `origin` when it lies outside. */
export function clampToReach(origin: WorldPoint, point: WorldPoint, reach: number): WorldPoint {
  const dx = point.x - origin.x;
  const dy = point.y - origin.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= reach) return { x: point.x, y: point.y };
  const scale = reach / distance;
  return { x: origin.x + dx * scale, y: origin.y + dy * scale };
}

/** Up to `count` targets within `reach` and inside the aim cone around `angle`, nearest first. */
export function pickInAimCone<T extends WorldPoint>(targets: readonly T[], origin: WorldPoint, angle: number, reach: number, count: number): T[] {
  const inCone: { target: T; distance: number }[] = [];
  for (const target of targets) {
    const dx = target.x - origin.x;
    const dy = target.y - origin.y;
    const distance = Math.hypot(dx, dy);
    if (distance > reach) continue;
    const turn = Math.atan2(dy, dx) - angle;
    const offAxis = Math.atan2(Math.sin(turn), Math.cos(turn));
    if (Math.abs(offAxis) <= AIM_CONE_HALF_ANGLE) inCone.push({ target, distance });
  }
  inCone.sort((a, b) => a.distance - b.distance);
  return inCone.slice(0, count).map((entry) => entry.target);
}

/** A monster as the cursor sees it: feet position, hit radius and drawn sprite height. */
export interface HoverableTarget extends WorldPoint {
  r: number;
  /** Sprite height in world pixels, filled in by the renderer; unknown until first drawn. */
  hgt?: number;
}

/** Sprite height guess before the renderer measures it (same ratio the renderer falls back to). */
const FALLBACK_HEIGHT_PER_RADIUS = 2.4;
/** Half-width of the hover box as a share of the sprite height (sprites are roughly square). */
const HOVER_HALF_WIDTH_SHARE = 0.4;
/** Slack below the feet so the shadow under the monster also counts. */
const HOVER_BELOW_FEET_SHARE = 0.5;

/** Margin around a sprite, in world pixels, within which the cursor still locks onto the monster. */
export const AIM_MAGNET_MARGIN = 12;

/** Distance from `point` to the monster's drawn body box: 0 when the point is on the sprite. */
export function distanceToTargetBody(target: HoverableTarget, point: WorldPoint): number {
  const height = target.hgt ?? target.r * FALLBACK_HEIGHT_PER_RADIUS;
  const halfWidth = Math.max(target.r + 4, height * HOVER_HALF_WIDTH_SHARE);
  const outsideX = Math.max(0, Math.abs(point.x - target.x) - halfWidth);
  const top = target.y - height;
  const bottom = target.y + target.r * HOVER_BELOW_FEET_SHARE;
  const outsideY = point.y < top ? top - point.y : point.y > bottom ? point.y - bottom : 0;
  return Math.hypot(outsideX, outsideY);
}

/**
 * The monster under the cursor, as in click-to-target ARPGs: sprites are drawn above the feet hit
 * circle, so aiming at the body must lock onto the monster rather than the empty ground behind it.
 * A monster the cursor is really on wins (the one drawn in front when sprites overlap); otherwise the
 * closest body within `magnetMargin` is taken, so near misses on small sprites still lock.
 */
export function pickHoveredTarget<T extends HoverableTarget>(targets: readonly T[], point: WorldPoint, magnetMargin = 0): T | null {
  let front: T | null = null;
  let closest: T | null = null;
  let closestDistance = Infinity;
  for (const target of targets) {
    const distance = distanceToTargetBody(target, point);
    if (distance === 0) {
      if (!front || target.y > front.y) front = target;
    } else if (distance <= magnetMargin && distance < closestDistance) {
      closest = target;
      closestDistance = distance;
    }
  }
  return front ?? closest;
}

/**
 * Where to shoot so a projectile of `projectileSpeed` meets a target moving at `velocity`
 * (straight-line lead). Falls back to the target's current position when it cannot be caught.
 */
export function predictInterceptPoint(shooter: WorldPoint, target: WorldPoint, velocity: WorldPoint, projectileSpeed: number): WorldPoint {
  const rx = target.x - shooter.x;
  const ry = target.y - shooter.y;
  // |r + v t| = s t  ->  (v.v - s^2) t^2 + 2 (r.v) t + r.r = 0
  const a = velocity.x * velocity.x + velocity.y * velocity.y - projectileSpeed * projectileSpeed;
  const b = 2 * (rx * velocity.x + ry * velocity.y);
  const c = rx * rx + ry * ry;
  let time: number;
  if (Math.abs(a) < 1e-9) {
    time = b < 0 ? -c / b : -1;
  } else {
    const discriminant = b * b - 4 * a * c;
    if (discriminant < 0) return { x: target.x, y: target.y };
    const root = Math.sqrt(discriminant);
    const t1 = (-b - root) / (2 * a);
    const t2 = (-b + root) / (2 * a);
    time = Math.min(t1, t2) > 0 ? Math.min(t1, t2) : Math.max(t1, t2);
  }
  if (!(time > 0)) return { x: target.x, y: target.y };
  return { x: target.x + velocity.x * time, y: target.y + velocity.y * time };
}

/** A monster as auto-aim ranks it. */
export interface AutoAimCandidate extends WorldPoint {
  boss?: unknown;
  elite?: unknown;
}

/**
 * Touch auto-aim priority within `reach`: a boss, then an elite, then the nearest monster ahead of
 * the walk (inside the aim cone around `moveAngle`), then simply the nearest one.
 */
export function pickAutoAimTarget<T extends AutoAimCandidate>(candidates: readonly T[], hero: WorldPoint, moveAngle: number | null, reach: number): T | null {
  let boss: T | null = null;
  let elite: T | null = null;
  let ahead: T | null = null;
  let nearest: T | null = null;
  let bossDistance = Infinity;
  let eliteDistance = Infinity;
  let aheadDistance = Infinity;
  let nearestDistance = Infinity;
  for (const candidate of candidates) {
    const dx = candidate.x - hero.x;
    const dy = candidate.y - hero.y;
    const distance = Math.hypot(dx, dy);
    if (distance > reach) continue;
    if (candidate.boss && distance < bossDistance) {
      boss = candidate;
      bossDistance = distance;
    }
    if (candidate.elite && distance < eliteDistance) {
      elite = candidate;
      eliteDistance = distance;
    }
    if (moveAngle != null && distance < aheadDistance) {
      const turn = Math.atan2(dy, dx) - moveAngle;
      if (Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) <= AIM_CONE_HALF_ANGLE) {
        ahead = candidate;
        aheadDistance = distance;
      }
    }
    if (distance < nearestDistance) {
      nearest = candidate;
      nearestDistance = distance;
    }
  }
  return boss ?? elite ?? ahead ?? nearest;
}
