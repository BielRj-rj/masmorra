/** Sprite-sheet drawing: the loaded image cache, prop sprites and animated effect frames. */

import { EFFECT_FRAME_COUNTS, PROP_SPRITE_RECTS } from '../data/assets';
import { view } from './view';

export function drawPropSprite(n: string, x: number, y: number, s: number) {
  const im = loadedImages.props,
    d = PROP_SPRITE_RECTS[n];
  if (!im || !d) return;
  view.ctx.imageSmoothingEnabled = false;
  view.ctx.drawImage(im, d[0], d[1], d[2], d[3], x - (d[2] * s) / 2, y - d[3] * s, d[2] * s, d[3] * s);
}

export function drawEffectFrame(
  n: string,
  fr: number,
  x: number,
  y: number,
  s: number,
  a?: number,
  al?: number,
): boolean {
  const im = loadedImages['fx_' + n];
  if (!im) return false;
  const N = EFFECT_FRAME_COUNTS[n],
    w = im.width / N,
    h = im.height;
  fr = Math.max(0, Math.min(N - 1, fr | 0));
  view.ctx.save();
  view.ctx.translate(x, y);
  if (a) view.ctx.rotate(a);
  if (al != null) view.ctx.globalAlpha = al;
  view.ctx.imageSmoothingEnabled = false;
  view.ctx.drawImage(im, fr * w, 0, w, h, (-w / 2) * s, (-h / 2) * s, w * s, h * s);
  view.ctx.restore();
  return true;
}

/** Images and pre-rendered canvases by key (LPC sheets, props, effects, baked sprites). */
export const loadedImages: Record<string, HTMLImageElement | HTMLCanvasElement> = {};

export const spriteSheetState = {
  /** Every LPC sheet in the manifest finished loading (or gave up retrying). */
  allLoaded: false,
  /** While true, sheet drawers pick the white "_wh" variant to flash a hit. */
  drawWhiteFlash: false,
};

export function drawPropSpriteOn(g: CanvasRenderingContext2D, k: string, x: number, y: number, s?: number) {
  const q = PROP_SPRITE_RECTS[k];
  if (!q || !loadedImages.props) return;
  s = s || 1;
  g.drawImage(
    loadedImages.props,
    q[0],
    q[1],
    q[2],
    q[3],
    x - (q[2] * s) / 2,
    y - q[3] * s,
    q[2] * s,
    q[3] * s,
  );
}

export function drawEffectFrameOn(
  g: CanvasRenderingContext2D,
  n: string,
  fr: number,
  x: number,
  y: number,
  s: number,
): boolean {
  const o = view.ctx;
  view.ctx = g;
  const r = drawEffectFrame(n, fr, x, y, s);
  view.ctx = o;
  return r;
}
