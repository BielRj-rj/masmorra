/**
 * Arcane Void ("Vazio Arcano") renderer for World 0 (Limbo dos Portais):
 * - Measurement grid (64 px / 256 px) for testing ranges, speeds and hitboxes
 * - Ten distant portal silhouettes hovering beyond the north rim
 * - Movement test track obstacles (90° corner, narrow corridor, straight wall, round pillars)
 * - Stationary training dummy sprite with live DPS / last-hit telemetry
 * - Portal 0 rendering inside the Praça dos Portais (visible only to `debug.tools` admins)
 */

import { TAU } from '@shared/math';
import { WORLD_THEMES } from '../data/story';
import { clock } from '../game/clock';
import type { Enemy } from '../game/legacy-types';
import {
  LIMBO_ARENA_ROOM,
  LIMBO_EXIT_PORTAL_POS,
  LIMBO_OBSTACLE_BOXES,
  LIMBO_OBSTACLE_PILLARS,
  LIMBO_TOWN_PORTAL,
} from './limbo-arena';
import { getLimboDummySnapshot } from './limbo-session';

/** Draws the deep arcane void backdrop in screen space before world-space camera transforms. */
export function drawLimboVoidBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  now: number,
): void {
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#070615');
  bg.addColorStop(0.55, '#0e0b24');
  bg.addColorStop(1, '#080c1c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle drifting arcane nebulae
  for (let i = 0; i < 4; i++) {
    const t = now / 11000 + i * 1.7;
    const px = width * (0.5 + 0.42 * Math.sin(t + i));
    const py = height * (0.45 + 0.35 * Math.cos(t * 0.8 + i * 1.3));
    const r = Math.max(width, height) * 0.42;
    const g = ctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(130, 80, 255, 0.14)' : 'rgba(56, 189, 248, 0.11)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(px - r, py - r, r * 2, r * 2);
  }
}

/** Draws the Limbo arena floor, measurement grid, north portal silhouettes and obstacle track in world space. */
export function drawLimboArenaFloor(ctx: CanvasRenderingContext2D, now: number): void {
  const { x, y, w, h } = LIMBO_ARENA_ROOM;

  // Distant silhouettes of the 10 world portals hovering beyond the north edge
  ctx.save();
  for (let i = 0; i < 10; i++) {
    const px = x + 110 + (i * (w - 220)) / 9;
    const py = y - 62 + Math.sin(now / 900 + i * 0.7) * 6;
    const col = WORLD_THEMES[i + 1]?.[3] || '#5ad1ff';
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(px, py, 24, 38, 0, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.14;
    ctx.fill();
    ctx.globalAlpha = 0.7;
    ctx.font = "700 11px 'Fredoka', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d8e4ff';
    ctx.fillText(`M${i + 1}`, px, py + 4);
  }
  ctx.restore();

  // Outer glowing arcane platform border
  ctx.fillStyle = '#14112b';
  ctx.fillRect(x - 16, y - 16, w + 32, h + 32);
  ctx.strokeStyle = 'rgba(148, 114, 255, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);

  // Subtle 64 px minor grid & 256 px major grid for range/hitbox measurements
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.strokeStyle = 'rgba(130, 140, 210, 0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = x + 64; gx < x + w; gx += 64) {
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
  }
  for (let gy = y + 64; gy < y + h; gy += 64) {
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(90, 209, 255, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let gx = x + 256; gx < x + w; gx += 256) {
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
  }
  for (let gy = y + 256; gy < y + h; gy += 256) {
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
  }
  ctx.stroke();

  // Zone divider & labels
  ctx.strokeStyle = 'rgba(176, 140, 255, 0.25)';
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(1060, y + 24);
  ctx.lineTo(1060, y + h - 24);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = "700 13px 'Fredoka', sans-serif";
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(190, 205, 255, 0.42)';
  ctx.fillText('LIMBO DOS PORTAIS · ARENA DE COMBATE & DPS', 530, 46);
  ctx.fillText('PISTA DE MOVIMENTO · QUINAS, CORREDOR & PILARES', 1410, 46);

  // Subtle range rings around combat center (150px & 300px)
  ctx.strokeStyle = 'rgba(90, 209, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(640, 520, 150, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(640, 520, 300, 0, TAU);
  ctx.stroke();

  // Exit portal label
  ctx.fillStyle = 'rgba(90, 209, 255, 0.85)';
  ctx.font = "700 12px 'Fredoka', sans-serif";
  ctx.fillText('SAÍDA · VOLTAR AO REINO', LIMBO_EXIT_PORTAL_POS.x, LIMBO_EXIT_PORTAL_POS.y + 42);

  // Movement track AABB walls
  for (const box of LIMBO_OBSTACLE_BOXES) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(box.x + 4, box.y + 6, box.w, box.h);

    ctx.fillStyle = '#27224d';
    ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.fillStyle = '#3b3375';
    ctx.fillRect(box.x, box.y, box.w, Math.min(10, box.h));
    ctx.strokeStyle = '#7c6ff5';
    ctx.lineWidth = 2;
    ctx.strokeRect(box.x, box.y, box.w, box.h);

    if (box.label) {
      ctx.fillStyle = 'rgba(216, 228, 255, 0.72)';
      ctx.font = "700 11px 'Fredoka', sans-serif";
      ctx.textAlign = 'left';
      ctx.fillText(box.label, box.x + 6, box.y - 6);
    }
  }

  // Movement track circular pillars
  for (const p of LIMBO_OBSTACLE_PILLARS) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(p.x + 3, p.y + 6, p.r, p.r * 0.72, 0, 0, TAU);
    ctx.fill();

    ctx.fillStyle = '#25214a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, TAU);
    ctx.fill();

    ctx.fillStyle = '#3d357c';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 4, p.r * 0.78, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = '#5ad1ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, TAU);
    ctx.stroke();
  }

  ctx.restore();
}

/** Draws a stationary Limbo training dummy with hit wobble and live DPS / last-hit readout. */
export function drawTrainingDummy(ctx: CanvasRenderingContext2D, e: Enemy): void {
  const wobble = e.flash > 0 ? Math.sin(clock.time * 55) * e.flash * 2.2 : 0;

  ctx.save();
  ctx.translate(e.x, e.y);

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 2, e.r * 1.1, e.r * 0.42, 0, 0, TAU);
  ctx.fill();

  // Base pedestal
  ctx.fillStyle = '#4e3524';
  ctx.fillRect(-14, -4, 28, 7);

  ctx.save();
  ctx.rotate(wobble);

  // Wooden pole + crossbar arms
  ctx.fillStyle = '#6f4a2e';
  ctx.fillRect(-4, -48, 8, 46);
  ctx.fillRect(-20, -34, 40, 6);

  // Straw torso + bullseye target
  ctx.fillStyle = e.flash > 0 ? '#fff4d6' : '#c89b52';
  ctx.beginPath();
  ctx.roundRect(-13, -42, 26, 28, 6);
  ctx.fill();
  ctx.strokeStyle = '#6b4723';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Bullseye rings on chest
  ctx.fillStyle = '#e5484d';
  ctx.beginPath();
  ctx.arc(0, -28, 8, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff5e0';
  ctx.beginPath();
  ctx.arc(0, -28, 4.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#e5484d';
  ctx.beginPath();
  ctx.arc(0, -28, 2, 0, TAU);
  ctx.fill();

  // Straw sack head
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : '#d8b06a';
  ctx.beginPath();
  ctx.arc(0, -50, 9, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#6b4723';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.restore();

  // Floating DPS + last hit telemetry
  const snap = getLimboDummySnapshot(e.id);
  const label = e.dummyLabel || 'Boneco';
  const dpsLine = `DPS ${Math.round(snap.dps)} · Últ ${Math.round(snap.lastHit)}`;
  const subLine = snap.totalDamage > 0 ? `${label} · Total ${Math.round(snap.totalDamage)}` : `${label} · ∞ HP`;

  ctx.font = "700 12px 'Fredoka', sans-serif";
  ctx.textAlign = 'center';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#060511';
  ctx.strokeText(dpsLine, 0, -68);
  ctx.fillStyle = snap.dps > 0 ? '#ffd23f' : '#9ad5ff';
  ctx.fillText(dpsLine, 0, -68);

  ctx.font = "600 10.5px 'Fredoka', sans-serif";
  ctx.strokeText(subLine, 0, -82);
  ctx.fillStyle = '#d8e4ff';
  ctx.fillText(subLine, 0, -82);

  ctx.restore();
}

/** Draws Portal 0 (Limbo dos Portais) inside the Praça dos Portais in 2D town view. */
export function drawLimboTownPortal(g: CanvasRenderingContext2D): void {
  const { x, y } = LIMBO_TOWN_PORTAL;
  const cy = y - 52;
  const rx = 28;
  const ry = 42;
  const t = clock.time;

  g.save();
  // Ground aura
  const gr = g.createRadialGradient(x, y, 4, x, y, 52);
  gr.addColorStop(0, 'rgba(176, 120, 255, 0.45)');
  gr.addColorStop(1, 'rgba(90, 209, 255, 0)');
  g.fillStyle = gr;
  g.beginPath();
  g.ellipse(x, y, 52, 22, 0, 0, TAU);
  g.fill();

  // Outer arcane arch
  g.fillStyle = '#1b1438';
  g.beginPath();
  g.ellipse(x, cy, rx + 7, ry + 7, 0, 0, TAU);
  g.fill();
  g.strokeStyle = '#b08cff';
  g.lineWidth = 3;
  g.stroke();

  // Swirling portal vortex
  const vg = g.createRadialGradient(x, cy, 2, x, cy, ry);
  vg.addColorStop(0, '#ffffff');
  vg.addColorStop(0.35, '#5ad1ff');
  vg.addColorStop(0.75, '#7c3aed');
  vg.addColorStop(1, '#1e103d');
  g.fillStyle = vg;
  g.beginPath();
  g.ellipse(x, cy, rx, ry, 0, 0, TAU);
  g.fill();

  g.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  g.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const a = t * (2.2 + i * 0.5) * (i % 2 ? -1 : 1);
    g.beginPath();
    g.ellipse(x, cy, rx * (0.4 + i * 0.22), ry * (0.4 + i * 0.22), 0, a, a + 2.4);
    g.stroke();
  }

  // Label
  g.font = "700 12px 'Fredoka', sans-serif";
  g.textAlign = 'center';
  g.lineWidth = 3.5;
  g.strokeStyle = '#070512';
  g.strokeText('🌀 M0 · Limbo (Dev)', x, y - 104);
  g.fillStyle = '#d8b4fe';
  g.fillText('🌀 M0 · Limbo (Dev)', x, y - 104);
  g.restore();
}
