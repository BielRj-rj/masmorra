/** Open-world street lamps, twilight lightmap cutouts and soft drifting fog-of-war canvas pass. */

import { TAU } from '@shared/math';
import { currentRun } from '../game/current-run';
import { gameCanvas } from '../render/game-canvas';
import { view } from '../render/view';

let worldLightCanvas: HTMLCanvasElement | null = null;
let fogCanvas: HTMLCanvasElement | null = null;

export function drawWorldLamp(o: { x: number; y: number }): void {
  const x = o.x;
  const y = o.y;
  const X = view.ctx;
  X.fillStyle = 'rgba(0,0,0,.28)';
  X.beginPath();
  X.ellipse(x, y, 9, 3.5, 0, 0, TAU);
  X.fill();
  X.fillStyle = '#2a2230';
  X.fillRect(x - 2, y - 46, 4, 46);
  X.fillStyle = '#3a3040';
  X.fillRect(x - 4, y - 3, 8, 3);
  X.fillRect(x - 6, y - 50, 12, 4);
  X.fillStyle = '#ffd77a';
  X.fillRect(x - 4, y - 46, 8, 9);
  X.fillStyle = '#fff3c0';
  X.fillRect(x - 2, y - 44, 4, 5);
  X.fillStyle = '#2a2230';
  X.fillRect(x - 5, y - 37, 10, 2);
  X.fillRect(x - 1, y - 46, 2, 9);
}

/** Twilight atmospheric darkness with radial light cutouts around lamps, home camp and player. */
export function drawWorldLighting(now: number): void {
  const X = view.ctx;
  const LV = currentRun.levelMap;
  const p = currentRun.player;
  const m0 = X.getTransform();
  const DS = 4;
  const fw = Math.ceil(gameCanvas.width / DS);
  const fh = Math.ceil(gameCanvas.height / DS);
  if (!fw || !fh) return;
  if (!worldLightCanvas) worldLightCanvas = document.createElement('canvas');
  if (worldLightCanvas.width !== fw || worldLightCanvas.height !== fh) {
    worldLightCanvas.width = fw;
    worldLightCanvas.height = fh;
  }
  const g = worldLightCanvas.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, fw, fh);
  g.fillStyle = 'rgba(18,20,58,.34)';
  g.fillRect(0, 0, fw, fh);
  g.globalCompositeOperation = 'destination-out';

  const tx = (x: number, y: number): [number, number] => [
    (m0.a * x + m0.c * y + m0.e) / DS,
    (m0.b * x + m0.d * y + m0.f) / DS,
  ];
  const zs = m0.a / DS;
  const lights: [number, number, number, number][] = [];
  for (const o of LV.lamps || []) lights.push([o.x, o.y - 40, 150, 1]);
  if (LV.home) lights.push([LV.home.x, LV.home.y, 230, 1]);
  if (p) lights.push([p.x, p.y - 20, 120, 0.7]);

  for (const [x, y, r0, a] of lights) {
    const [sx, sy] = tx(x, y);
    const rr = r0 * zs;
    if (sx < -rr || sy < -rr || sx > fw + rr || sy > fh + rr) continue;
    const rg = g.createRadialGradient(sx, sy, 0, sx, sy, rr);
    rg.addColorStop(0, `rgba(0,0,0,${a})`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
  }
  X.save();
  X.setTransform(1, 0, 0, 1, 0, 0);
  X.imageSmoothingEnabled = true;
  X.drawImage(worldLightCanvas, 0, 0, fw * DS, fh * DS);
  X.restore();

  X.save();
  X.globalCompositeOperation = 'lighter';
  for (const o of LV.lamps || []) {
    const [sx, sy] = tx(o.x, o.y);
    const m = 160 * zs;
    if (sx < -m || sy < -m || sx > fw + m || sy > fh + m) continue;
    const fl = 0.85 + Math.sin(now / 180 + o.x) * 0.06;
    const rg = X.createRadialGradient(o.x, o.y - 40, 0, o.x, o.y - 40, 110);
    rg.addColorStop(0, `rgba(255,190,100,${0.22 * fl})`);
    rg.addColorStop(1, 'rgba(255,190,100,0)');
    X.fillStyle = rg;
    X.fillRect(o.x - 110, o.y - 150, 220, 220);
  }
  X.restore();
}

/** Soft blurred fog-of-war with drifting living clouds over unexplored rooms and corridors. */
export function drawSoftExplorationFog(now: number): void {
  const X = view.ctx;
  const LV = currentRun.levelMap;
  const m0 = X.getTransform();
  const DS = 4;
  const fw = Math.ceil(gameCanvas.width / DS);
  const fh = Math.ceil(gameCanvas.height / DS);
  if (!fw || !fh) return;
  if (!fogCanvas) fogCanvas = document.createElement('canvas');
  if (fogCanvas.width !== fw || fogCanvas.height !== fh) {
    fogCanvas.width = fw;
    fogCanvas.height = fh;
  }
  const g = fogCanvas.getContext('2d')!;
  const tx = (x: number, y: number): [number, number] => [
    (m0.a * x + m0.c * y + m0.e) / DS,
    (m0.b * x + m0.d * y + m0.f) / DS,
  ];
  const zs = m0.a / DS;
  const op = Boolean(LV.open);
  const FC = op ? 'rgb(196,204,218)' : 'rgb(40,44,60)';

  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.clearRect(0, 0, fw, fh);
  g.fillStyle = FC;
  g.fillRect(0, 0, fw, fh);

  g.globalCompositeOperation = 'destination-out';
  const bl = Math.max(6, 70 * zs);
  g.shadowBlur = bl;
  g.shadowColor = '#000';
  g.shadowOffsetX = fw * 3;
  g.fillStyle = '#000';

  const punch = (x: number, y: number, w: number, h: number, a: number) => {
    if (a <= 0) return;
    const [ax, ay] = tx(x, y);
    const [bx, by] = tx(x + w, y + h);
    if (bx < -bl * 2 || ax > fw + bl * 2 || by < -bl * 2 || ay > fh + bl * 2) return;
    g.globalAlpha = Math.min(1, a);
    g.fillRect(ax - fw * 3, ay, bx - ax, by - ay);
  };

  let any = false;
  for (const m of LV.rooms) {
    if (m.fogA == null) m.fogA = m.seen ? 0 : 1;
    if (m.seen && m.fogA > 0) m.fogA = Math.max(0, m.fogA - 0.03);
    if (m.fogA > 0) any = true;
    punch(m.x - 10, m.y - 40, m.w + 20, m.h + 60, 1 - m.fogA);
  }
  for (const c of LV.cors) {
    if (c.fogA == null) c.fogA = c.seen ? 0 : 1;
    if (c.seen && c.fogA > 0) c.fogA = Math.max(0, c.fogA - 0.05);
    punch(c.x, c.y, c.w, c.h, 1 - c.fogA);
  }
  g.shadowBlur = 0;
  g.shadowOffsetX = 0;

  if (any) {
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = 1;
    const t = now / 1000;
    for (let k = 0; k < 14; k++) {
      const sx = (((k * 0.137 + t * (0.012 + 0.004 * (k % 3))) % 1.3) - 0.15) * fw;
      const sy = (((k * 0.389) % 1) + 0.06 * Math.sin(t * 0.3 + k)) * fh;
      const rr = (op ? 0.22 : 0.18) * Math.max(fw, fh) * (0.6 + (0.4 * ((k * 7) % 5)) / 4);
      const rg = g.createRadialGradient(sx, sy, 0, sx, sy, rr);
      rg.addColorStop(0, op ? 'rgba(255,255,255,.55)' : 'rgba(120,130,160,.45)');
      rg.addColorStop(1, op ? 'rgba(255,255,255,0)' : 'rgba(120,130,160,0)');
      g.fillStyle = rg;
      g.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
    }
    for (let k = 0; k < 8; k++) {
      const sx = (((k * 0.271 - t * 0.01) % 1.3) + 1.3) % 1.3 * fw - 0.15 * fw;
      const sy = ((k * 0.613) % 1) * fh;
      const rr = 0.12 * Math.max(fw, fh);
      const rg = g.createRadialGradient(sx, sy, 0, sx, sy, rr);
      rg.addColorStop(0, op ? 'rgba(150,160,185,.35)' : 'rgba(10,12,20,.35)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg;
      g.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
    }
    X.save();
    X.setTransform(1, 0, 0, 1, 0, 0);
    X.globalAlpha = op ? 0.88 : 0.94;
    X.imageSmoothingEnabled = true;
    X.drawImage(fogCanvas, 0, 0, fw * DS, fh * DS);
    X.restore();
  }
}
