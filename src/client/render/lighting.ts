/** Day/night cycle: darkness by local hour and the night overlay pass. */

import { fillRadialGlow } from './canvas-shapes';

/** World light: position, radius, "r,g,b" colour and optional alpha. */
export type LightSource = [x: number, y: number, radius: number, rgb: string, alpha?: number];

/** Main canvas plus the camera snapshot the renderer stores on it every frame. */
export interface ViewportCanvas extends HTMLCanvasElement {
  _v: { Z: number; camX: number; camY: number; vw: number; vh: number; dpr?: number };
  /** v2 2.5D view: maps a client point on the 3D overlay to town world coordinates. */
  _pick?: (clientX: number, clientY: number) => { x: number; y: number } | null;
}

declare global {
  interface Window {
    /** Debug hook: force the hour of day from the browser console. */
    __hour?: number;
    /** Total number of LPC sprite sheets queued during initial asset preload. */
    __ldT?: number;
    /** Online post-boot hook called when the user dismisses the title screen. */
    netAfterBoot?: () => Promise<void>;
  }
}

export function nightDarkness(): number {
  const d = new Date(),
    h = window.__hour != null ? window.__hour : d.getHours() + d.getMinutes() / 60;
  if (h >= 6.5 && h < 17.5) return 0;
  if (h >= 17.5 && h < 19.5) return ((h - 17.5) / 2) * 0.58;
  if (h >= 5 && h < 6.5) return ((6.5 - h) / 1.5) * 0.58;
  return 0.58;
}

export function drawNightOverlay(g: CanvasRenderingContext2D, c: ViewportCanvas, L: readonly LightSource[]) {
  const a = nightDarkness();
  if (a <= 0) return;
  const v = c._v;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = `rgba(14,18,70,${a})`;
  g.fillRect(0, 0, c.width, c.height);
  g.setTransform(v.Z, 0, 0, v.Z, -(v.camX - v.vw / 2) * v.Z, -(v.camY - v.vh / 2) * v.Z);
  g.save();
  g.globalCompositeOperation = 'lighter';
  const k = a / 0.58;
  for (const l of L) {
    const x = l[0],
      y = l[1];
    if (
      x < v.camX - v.vw / 2 - l[2] ||
      x > v.camX + v.vw / 2 + l[2] ||
      y < v.camY - v.vh / 2 - l[2] ||
      y > v.camY + v.vh / 2 + l[2]
    )
      continue;
    fillRadialGlow(g, x, y, l[2], l[3], (l[4] || 0.32) * k);
  }
  g.restore();
}
