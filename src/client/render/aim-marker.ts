/** Marks the monster the hero is aiming at: a ring at its feet and a health bar over its sprite. */

import { TAU } from '@shared/math';
import type { Enemy } from '../game/legacy-types';

import { clock } from '../game/clock';
import { view } from './view';

const MARKER_COLOR = '#ffd23f';
const MARKER_OUTLINE = '#0c0a2e';
/** Sprite height guess before the renderer measures it (same as the enemy renderer's fallback). */
const FALLBACK_HEIGHT_PER_RADIUS = 2.4;

/** Ground ring under the aimed monster; draw before the monsters so the sprite stands on it. */
export function drawAimTargetRing(target: Enemy): void {
  const pulse = 0.5 + 0.5 * Math.sin(clock.time * 8);
  const rx = target.r + 7 + pulse * 2;
  view.ctx.save();
  view.ctx.translate(target.x, target.y);
  view.ctx.scale(1, 0.45);
  view.ctx.lineWidth = 5;
  view.ctx.strokeStyle = MARKER_OUTLINE;
  view.ctx.beginPath();
  view.ctx.arc(0, 0, rx, 0, TAU);
  view.ctx.stroke();
  view.ctx.lineWidth = 2.5;
  view.ctx.strokeStyle = MARKER_COLOR;
  view.ctx.globalAlpha = 0.75 + 0.25 * pulse;
  view.ctx.stroke();
  view.ctx.restore();
}

/**
 * Health bar over the aimed monster (bosses and elites already show theirs) and, on touch,
 * a chevron so the player sees which monster auto-aim picked.
 */
export function drawAimTargetBar(target: Enemy, showChevron: boolean): void {
  const spriteTop = target.y - (target.hgt || target.r * FALLBACK_HEIGHT_PER_RADIUS);
  if (!target.boss && !target.elite) {
    // Tucked between the sprite and the name label, which sits 6px above the sprite.
    const barY = spriteTop - 4;
    const width = Math.max(30, target.r * 2);
    view.ctx.fillStyle = MARKER_OUTLINE;
    view.ctx.fillRect(target.x - width / 2 - 1, barY - 1, width + 2, 6);
    view.ctx.fillStyle = '#e5484d';
    view.ctx.fillRect(target.x - width / 2, barY, width * Math.max(0, target.hp / target.maxHp), 4);
  }
  if (!showChevron) return;
  const bob = Math.sin(clock.time * 6) * 2;
  // Above the name label (and the elite bar) so it never covers text.
  const tipY = spriteTop - (target.elite || target.boss ? 30 : 20) + bob;
  view.ctx.beginPath();
  view.ctx.moveTo(target.x - 6, tipY - 7);
  view.ctx.lineTo(target.x + 6, tipY - 7);
  view.ctx.lineTo(target.x, tipY);
  view.ctx.closePath();
  view.ctx.lineWidth = 3;
  view.ctx.strokeStyle = MARKER_OUTLINE;
  view.ctx.stroke();
  view.ctx.fillStyle = MARKER_COLOR;
  view.ctx.fill();
}
