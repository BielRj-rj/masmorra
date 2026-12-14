/** 32px grid-aligned movement (4-direction tile stepping) for combat runs, town, rooms and zones. */

import { pressedKeys } from '../game/input-state';
import type { RunHero } from '../game/legacy-types';
import { mountSpeedMultiplier } from '../game/mount';
import { dirOfA } from '../render/glow';
import { requireElement } from '../ui/dom';
import { isWalkable, movePlayer } from './level-collision';
import { townHero, townInput, townTouchJoystick } from './town-state';

export const GRID_TILE_SIZE = 32;
export const tileCenter = (v: number): number => Math.floor(v / GRID_TILE_SIZE) * GRID_TILE_SIZE + GRID_TILE_SIZE / 2;

/** Moves the combat run hero from tile center to tile center (4 cardinal directions). */
export function stepRunHeroGrid(p: RunHero, mx: number, my: number, ml: number, dt: number): void {
  let ix = 0;
  let iy = 0;
  if (ml > 0.3) {
    if (Math.abs(mx) >= Math.abs(my)) ix = Math.sign(mx);
    else iy = Math.sign(my);
  }
  if (p.gtx == null || p.dashT > 0 || Math.hypot(p.gtx - p.x, p.gty - p.y) > GRID_TILE_SIZE * 1.3) {
    p.gtx = tileCenter(p.x);
    p.gty = tileCenter(p.y);
    if (p.dashT > 0) {
      p.moving = false;
      return;
    }
  }
  // Allow instant reversal mid-tile
  const cx = p.gtx - p.x;
  const cy = p.gty - p.y;
  if ((ix && Math.sign(cx) === -ix && Math.abs(cx) > 0.5) || (iy && Math.sign(cy) === -iy && Math.abs(cy) > 0.5)) {
    p.gtx = tileCenter(p.gtx + ix * GRID_TILE_SIZE);
    p.gty = tileCenter(p.gty + iy * GRID_TILE_SIZE);
  }
  let rem = p.spd * dt;
  let moved = false;
  for (let it = 0; it < 4 && rem > 0; it++) {
    const dx = p.gtx - p.x;
    const dy = p.gty - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.01) {
      p.x = p.gtx;
      p.y = p.gty;
      if (!ix && !iy) break;
      const nx = p.gtx + ix * GRID_TILE_SIZE;
      const ny = p.gty + iy * GRID_TILE_SIZE;
      p.fa = Math.atan2(iy, ix);
      if (ix) p.face = ix;
      if (!isWalkable(nx, ny, p.r)) break;
      p.gtx = nx;
      p.gty = ny;
      continue;
    }
    const stp = Math.min(rem, d);
    const ox = p.x;
    const oy = p.y;
    movePlayer((dx / d) * stp, (dy / d) * stp);
    rem -= stp;
    moved = true;
    p.fa = Math.atan2(dy, dx);
    if (Math.abs(dx) > 0.1) p.face = dx < 0 ? -1 : 1;
    if (Math.hypot(p.x - ox, p.y - oy) < stp * 0.5) {
      p.gtx = tileCenter(p.x);
      p.gty = tileCenter(p.y);
      break;
    }
  }
  p.moving = moved;
}

/** Moves the hub hero in 32px tiles when steered by keyboard or touch joystick; returns false during tap-to-walk. */
export function stepTownHeroGrid(dt: number, isBlocked: (x: number, y: number) => boolean): boolean {
  let mx = (pressedKeys.d || pressedKeys.arrowright ? 1 : 0) - (pressedKeys.a || pressedKeys.arrowleft ? 1 : 0);
  let my = (pressedKeys.s || pressedKeys.arrowdown ? 1 : 0) - (pressedKeys.w || pressedKeys.arrowup ? 1 : 0);
  const ae = document.activeElement;
  if (ae && /INPUT|TEXTAREA/.test(ae.tagName)) {
    mx = 0;
    my = 0;
  }
  if (townTouchJoystick.on && townTouchJoystick.mv) {
    const dx = townTouchJoystick.x - townTouchJoystick.ox;
    const dy = townTouchJoystick.y - townTouchJoystick.oy;
    const d = Math.hypot(dx, dy);
    if (d > 10) {
      mx = dx / d;
      my = dy / d;
    }
  }
  const ml = Math.hypot(mx, my);
  if (requireElement('tdlg').classList.contains('on') || requireElement('psheet').classList.contains('on') || !(ml > 0.3 || townHero.gm)) {
    return false;
  }
  if (ml > 0.3) townInput.pendingAction = null;
  let ix = 0;
  let iy = 0;
  if (ml > 0.3) {
    if (Math.abs(mx) >= Math.abs(my)) ix = Math.sign(mx);
    else iy = Math.sign(my);
  }
  if (!townHero.gm || townHero.gtx == null || townHero.gty == null || Math.hypot(townHero.gtx - townHero.x, townHero.gty - townHero.y) > GRID_TILE_SIZE * 1.3) {
    townHero.gtx = tileCenter(townHero.x);
    townHero.gty = tileCenter(townHero.y);
    townHero.gm = true;
    if (isBlocked(townHero.gtx, townHero.gty)) {
      townHero.gtx = townHero.x;
      townHero.gty = townHero.y;
    }
  }
  {
    const cx = townHero.gtx - townHero.x;
    const cy = townHero.gty - townHero.y;
    if ((ix && Math.sign(cx) === -ix && Math.abs(cx) > 0.5) || (iy && Math.sign(cy) === -iy && Math.abs(cy) > 0.5)) {
      const nx = tileCenter(townHero.gtx + ix * GRID_TILE_SIZE);
      const ny = tileCenter(townHero.gty + iy * GRID_TILE_SIZE);
      if (!isBlocked(nx, ny)) {
        townHero.gtx = nx;
        townHero.gty = ny;
      }
    }
  }
  let rem = 175 * mountSpeedMultiplier() * dt;
  let mv = false;
  for (let it = 0; it < 4 && rem > 0; it++) {
    const dx = townHero.gtx - townHero.x;
    const dy = townHero.gty - townHero.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.01) {
      townHero.x = townHero.gtx;
      townHero.y = townHero.gty;
      if (!ix && !iy) {
        townHero.gm = false;
        break;
      }
      townHero.dir = dirOfA(Math.atan2(iy, ix));
      const nx = tileCenter(townHero.x) + ix * GRID_TILE_SIZE;
      const ny = tileCenter(townHero.y) + iy * GRID_TILE_SIZE;
      if (isBlocked(nx, ny)) break;
      townHero.gtx = nx;
      townHero.gty = ny;
      continue;
    }
    const stp = Math.min(rem, d);
    const nx = townHero.x + (dx / d) * stp;
    const ny = townHero.y + (dy / d) * stp;
    if (isBlocked(nx, ny)) {
      townHero.gtx = townHero.x;
      townHero.gty = townHero.y;
      break;
    }
    townHero.x = nx;
    townHero.y = ny;
    rem -= stp;
    mv = true;
    townHero.dir = dirOfA(Math.atan2(dy, dx));
  }
  townHero.tx = townHero.x;
  townHero.ty = townHero.y;
  if (mv) townHero.wt += dt;
  townHero.mv = mv;
  return true;
}
