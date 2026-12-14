import type { Direction } from '@shared/types';

const glowCache: Record<string, HTMLCanvasElement> = {};

export function glowTex(rgb: string): HTMLCanvasElement {
  if (glowCache[rgb]) return glowCache[rgb];
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${rgb},1)`);
  gr.addColorStop(0.35, `rgba(${rgb},.45)`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  glowCache[rgb] = c;
  return c;
}

export function drawGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rgb: string,
  alpha?: number,
): void {
  const tex = glowTex(rgb);
  const prevAlpha = ctx.globalAlpha;
  const prevOp = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = prevAlpha * (alpha == null ? 1 : alpha);
  ctx.drawImage(tex, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = prevAlpha;
  ctx.globalCompositeOperation = prevOp;
}

export function dirOfA(angle: number): Direction {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return Math.abs(c) > Math.abs(s) ? (c < 0 ? 1 : 3) : s < 0 ? 0 : 2;
}
