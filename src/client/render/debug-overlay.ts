/** Optional F3 debug overlay drawing map colliders (green), hurtboxes (blue) and hitboxes (red). */

import { TAU } from '@shared/math';
import { currentRun } from '../game/current-run';
import { LIMBO_OBSTACLE_BOXES, LIMBO_OBSTACLE_PILLARS } from '../limbo/limbo-arena';
import { isInLimbo } from '../limbo/limbo-session';
import type { ColliderSpace } from '../world/town-colliders';
import { townHero } from '../world/town-state';

let enabled = false;

export function isDebugOverlayEnabled(): boolean {
  return enabled;
}

export function toggleDebugOverlay(): boolean {
  enabled = !enabled;
  return enabled;
}

/** Draws static map colliders (green) and hero footprint (blue) in town/room/zone world space. */
export function drawHubDebugOverlay(ctx: CanvasRenderingContext2D, space: ColliderSpace, heroRadius: number): void {
  if (!enabled) return;

  ctx.save();
  ctx.lineWidth = 1.5;

  ctx.strokeStyle = 'rgba(80, 255, 140, 0.7)';
  ctx.setLineDash([6, 4]);
  ctx.strokeRect(space.bounds.x, space.bounds.y, space.bounds.w, space.bounds.h);
  ctx.setLineDash([]);

  ctx.strokeStyle = '#4dff88';
  ctx.fillStyle = 'rgba(77, 255, 136, 0.14)';
  const items = space.grid.allItems();
  for (let i = 0; i < items.length; i++) {
    const col = items[i];
    if (col.kind === 'aabb') {
      ctx.fillRect(col.x, col.y, col.w, col.h);
      ctx.strokeRect(col.x, col.y, col.w, col.h);
    } else {
      ctx.beginPath();
      ctx.arc(col.x, col.y, col.r, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.strokeStyle = '#4db8ff';
  ctx.fillStyle = 'rgba(77, 184, 255, 0.22)';
  ctx.beginPath();
  ctx.arc(townHero.x, townHero.y, heroRadius, 0, TAU);
  ctx.fill();
  ctx.stroke();

  if (Math.hypot(townHero.tx - townHero.x, townHero.ty - townHero.y) > 4) {
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)';
    ctx.beginPath();
    ctx.moveTo(townHero.x, townHero.y);
    ctx.lineTo(townHero.tx, townHero.ty);
    ctx.stroke();
  }

  ctx.restore();
}

/** Draws combat colliders (green), hurtboxes (blue) and active hitboxes (red) in combat world space. */
export function drawCombatDebugOverlay(ctx: CanvasRenderingContext2D): void {
  if (!enabled || !currentRun.player) return;

  ctx.save();
  ctx.lineWidth = 1.5;

  // Walkable room/corridor bounds and static obstacle colliders (green)
  ctx.strokeStyle = '#4dff88';
  ctx.fillStyle = 'rgba(77, 255, 136, 0.14)';
  const rooms = currentRun.levelMap?.rooms;
  if (rooms) {
    ctx.setLineDash([6, 4]);
    for (let i = 0; i < rooms.length; i++) {
      const room = rooms[i];
      ctx.strokeRect(room.x, room.y, room.w, room.h);
    }
    const cors = currentRun.levelMap?.cors;
    if (cors) {
      for (let i = 0; i < cors.length; i++) {
        const cor = cors[i];
        if (cor.open) ctx.strokeRect(cor.x, cor.y, cor.w, cor.h);
      }
    }
    ctx.setLineDash([]);
  }
  const obs = currentRun.levelMap?.obs;
  if (obs) {
    for (let i = 0; i < obs.length; i++) {
      const obstacle = obs[i];
      ctx.beginPath();
      ctx.arc(obstacle.x, obstacle.y, obstacle.r, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
  }
  if (isInLimbo()) {
    for (let i = 0; i < LIMBO_OBSTACLE_BOXES.length; i++) {
      const box = LIMBO_OBSTACLE_BOXES[i];
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.strokeRect(box.x, box.y, box.w, box.h);
    }
    for (let i = 0; i < LIMBO_OBSTACLE_PILLARS.length; i++) {
      const pillar = LIMBO_OBSTACLE_PILLARS[i];
      ctx.beginPath();
      ctx.arc(pillar.x, pillar.y, pillar.r, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Hurtboxes: hero + active enemies (blue)
  ctx.strokeStyle = '#4db8ff';
  ctx.fillStyle = 'rgba(77, 184, 255, 0.18)';
  ctx.beginPath();
  ctx.arc(currentRun.player.x, currentRun.player.y, currentRun.player.r, 0, TAU);
  ctx.fill();
  ctx.stroke();

  for (let i = 0; i < currentRun.enemies.length; i++) {
    const enemy = currentRun.enemies[i];
    if (enemy.dead) continue;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.r, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }

  // Active hitboxes: projectiles, enemy projectiles, telegraphs, hazard zones, delayed strikes and shockwaves (red)
  ctx.strokeStyle = '#ff4d6d';
  ctx.fillStyle = 'rgba(255, 77, 109, 0.18)';
  for (let i = 0; i < currentRun.projectiles.length; i++) {
    const proj = currentRun.projectiles[i];
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.r, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  for (let i = 0; i < currentRun.enemyProjectiles.length; i++) {
    const proj = currentRun.enemyProjectiles[i];
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.r, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  for (let i = 0; i < currentRun.telegraphs.length; i++) {
    const tele = currentRun.telegraphs[i];
    ctx.beginPath();
    ctx.arc(tele.x, tele.y, tele.R, 0, TAU);
    ctx.stroke();
  }
  for (let i = 0; i < currentRun.hazardZones.length; i++) {
    const zone = currentRun.hazardZones[i];
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, zone.R, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  for (let i = 0; i < currentRun.delayedStrikes.length; i++) {
    const strike = currentRun.delayedStrikes[i];
    ctx.beginPath();
    ctx.arc(strike.x, strike.y, strike.R, 0, TAU);
    ctx.stroke();
  }
  for (let i = 0; i < currentRun.shockwaves.length; i++) {
    const wave = currentRun.shockwaves[i];
    if (wave.dl > 0) continue;
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, wave.r, 0, TAU);
    ctx.stroke();
  }

  ctx.restore();
}
