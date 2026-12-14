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

/** Whether `point` lies on the monster's drawn body: from just below its feet up to the top of its sprite. */
export function isPointOverTarget(target: HoverableTarget, point: WorldPoint): boolean {
  const height = target.hgt ?? target.r * FALLBACK_HEIGHT_PER_RADIUS;
  const halfWidth = Math.max(target.r + 4, height * HOVER_HALF_WIDTH_SHARE);
  return (
    Math.abs(point.x - target.x) <= halfWidth &&
    point.y >= target.y - height &&
    point.y <= target.y + target.r * HOVER_BELOW_FEET_SHARE
  );
}

/**
 * The monster under the cursor, as in click-to-target ARPGs: sprites are drawn above the feet hit
 * circle, so aiming at the body must lock onto the monster rather than the empty ground behind it.
 * When sprites overlap, the one drawn in front (lowest on screen) wins.
 */
export function pickHoveredTarget<T extends HoverableTarget>(targets: readonly T[], point: WorldPoint): T | null {
  let front: T | null = null;
  for (const target of targets) {
    if (isPointOverTarget(target, point) && (!front || target.y > front.y)) front = target;
  }
  return front;
}
