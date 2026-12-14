/** 360-degree free movement with circular corner sliding for the town, interior rooms and zones. */

import { stepFreeMovement, type FreeMovementResult } from '@shared/spatial-hash';
import type { CircleBody } from '@shared/types';
import { pressedKeys } from '../game/input-state';
import { dirOfA } from '../render/glow';
import { isContextMenuOpen } from '../ui/context-menu';
import { getElement } from '../ui/dom';
import type { ColliderSpace } from './town-colliders';
import { townHero, townInput, townTouchJoystick } from './town-state';

export const HUB_HERO_RADIUS = 12;

// Reused scratch objects to keep the 60 Hz hub loop zero-allocation
const heroBody: CircleBody = { x: 0, y: 0, r: HUB_HERO_RADIUS };
const moveScratch: FreeMovementResult = { moved: false, dx: 0, dy: 0 };

/** True when a modal overlay or context menu owns input instead of hub movement. */
export function isHubMovementPaused(): boolean {
  if (isContextMenuOpen()) return true;
  if (getElement('tdlg')?.classList.contains('on')) return true;
  if (getElement('psheet')?.classList.contains('on')) return true;
  return false;
}

/**
 * Steps the hub hero smoothly in 360 degrees using WASD/Arrows, analog virtual joystick,
 * or click-to-walk target, resolving all obstacles via SpatialHashGrid corner sliding.
 */
export function stepHubHeroMovement(dt: number, space: ColliderSpace, speed: number): void {
  if (isHubMovementPaused()) {
    townHero.mv = false;
    return;
  }

  let mx = (pressedKeys.d || pressedKeys.arrowright ? 1 : 0) - (pressedKeys.a || pressedKeys.arrowleft ? 1 : 0);
  let my = (pressedKeys.s || pressedKeys.arrowdown ? 1 : 0) - (pressedKeys.w || pressedKeys.arrowup ? 1 : 0);

  const activeEl = document.activeElement;
  if (activeEl && /INPUT|TEXTAREA/.test(activeEl.tagName)) {
    mx = 0;
    my = 0;
  }

  if (townTouchJoystick.on && townTouchJoystick.mv) {
    const dx = townTouchJoystick.x - townTouchJoystick.ox;
    const dy = townTouchJoystick.y - townTouchJoystick.oy;
    const dist = Math.hypot(dx, dy);
    if (dist > 10) {
      const mag = Math.min(1, dist / 45);
      mx = (dx / dist) * mag;
      my = (dy / dist) * mag;
    }
  }

  heroBody.x = townHero.x;
  heroBody.y = townHero.y;
  heroBody.r = HUB_HERO_RADIUS;

  const manualMag = Math.hypot(mx, my);
  if (manualMag > 0.05) {
    townHero.gm = false;
    townInput.pendingAction = null;
    const res = stepFreeMovement(heroBody, mx, my, speed, dt, space.grid, space, moveScratch);
    townHero.x = heroBody.x;
    townHero.y = heroBody.y;
    townHero.tx = heroBody.x;
    townHero.ty = heroBody.y;
    townHero.dir = dirOfA(Math.atan2(my, mx));
    townHero.mv = res.moved;
    if (res.moved) townHero.wt += dt;
    return;
  }

  // Click-to-walk reuses the same circular corner-sliding solver so tap targets never snag on pillars
  const toX = townHero.tx - townHero.x;
  const toY = townHero.ty - townHero.y;
  const dist = Math.hypot(toX, toY);
  if (dist > 3) {
    const stepSpeed = dt > 0 ? Math.min(speed, dist / dt) : 0;
    const res = stepFreeMovement(heroBody, toX / dist, toY / dist, stepSpeed, dt, space.grid, space, moveScratch);
    townHero.x = heroBody.x;
    townHero.y = heroBody.y;
    townHero.dir = dirOfA(Math.atan2(toY, toX));
    if (!res.moved || Math.hypot(res.dx, res.dy) < 0.08) {
      townHero.tx = townHero.x;
      townHero.ty = townHero.y;
      townHero.mv = false;
    } else {
      townHero.mv = true;
      townHero.wt += dt;
    }
    return;
  }

  townHero.mv = false;
}
