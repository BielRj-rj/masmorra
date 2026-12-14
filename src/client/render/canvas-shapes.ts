/** Small canvas primitives shared by every scene: glows, ground shadows, labels and speech bubbles. */

import { TAU } from '@shared/math';

export function drawGroundShadow(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  a?: number,
) {
  g.fillStyle = `rgba(0,0,0,${a || 0.3})`;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, TAU);
  g.fill();
}

export function drawOutlinedLabel(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: string,
  col: string,
  sz?: number,
) {
  g.font = `700 ${sz || 11}px Fredoka,Nunito,sans-serif`;
  g.textAlign = 'center';
  g.lineWidth = 3;
  g.strokeStyle = '#0c0a2e';
  g.lineJoin = 'round';
  g.strokeText(t, x, y);
  g.fillStyle = col || '#fff';
  g.fillText(t, x, y);
}

export function fillRadialGlow(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rgb: string,
  a: number,
) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

export function hexToRgb(h: string): string {
  const n = parseInt(h.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

export function drawSpeechBubble(g: CanvasRenderingContext2D, x: number, y: number, t: string) {
  g.font = '800 10px Nunito,sans-serif';
  const w = g.measureText(t).width + 14;
  g.fillStyle = '#fffdf6';
  g.strokeStyle = '#0c0a2e';
  g.lineWidth = 2;
  g.beginPath();
  g.roundRect ? g.roundRect(x - w / 2, y - 20, w, 18, 8) : g.rect(x - w / 2, y - 20, w, 18);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(x - 4, y - 2);
  g.lineTo(x, y + 4);
  g.lineTo(x + 4, y - 2);
  g.fill();
  g.fillStyle = '#2b2140';
  g.textAlign = 'center';
  g.fillText(t, x, y - 7);
}
