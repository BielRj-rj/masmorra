/** LPC/Tiny Tileset character sheets: lazy sprite loading, drawing a frame and the cache of equipment overlays. */

import { loadedImages, spriteSheetState } from './sprites';
import { view } from './view';

export const equipmentSheetCache: Record<string, HTMLImageElement | 0 | false | undefined> = {};

const requestedSprites: Record<string, true> = {};

/** Lazily loads the walk, attack and white-flash sheets for a sprite key on demand (with cache-busting `?v=3`). */
export function ensureSpriteLoaded(k: string): void {
  if (requestedSprites[k]) return;
  requestedSprites[k] = true;
  for (const suffix of ['_walk', '_atk', '_walk_wh', '_atk_wh'] as const) {
    const nm = k + suffix;
    if (loadedImages[nm]) continue;
    const im = new Image();
    let tr = 0;
    im.onload = () => {
      loadedImages[nm] = im;
    };
    im.onerror = () => {
      if (suffix.endsWith('_wh')) return;
      // Keep retrying with backoff: slow tunnels (ngrok) often fail the first burst of requests.
      tr++;
      setTimeout(() => {
        im.src = 'lpc/' + nm + '.png?v=4&r=' + tr;
      }, Math.min(500 * tr, 5000));
    };
    im.src = 'lpc/' + nm + '.png?v=4';
  }
}

/** Draws a 4-direction sheet frame for sprite key k; queues lazy load and returns false when not ready yet. */
export function drawLpcSprite(k: string, dir: number, atk: boolean, prog: number, sc: number): boolean {
  const im = loadedImages[k + (atk ? '_atk' : '_walk') + (spriteSheetState.drawWhiteFlash ? '_wh' : '')];
  if (!im) {
    if (!spriteSheetState.drawWhiteFlash) ensureSpriteLoaded(k);
    return false;
  }
  const F = im.height / 4;
  const n = im.width / F;
  const fr = atk ? Math.max(0, Math.min(n - 1, (prog * n) | 0)) : prog;
  const off = (F - 64) / 2;
  const g = view.ctx;
  g.imageSmoothingEnabled = false;
  const m = g.getTransform();
  if (m.b !== 0 || m.c !== 0 || Math.abs(m.a) !== Math.abs(m.d)) {
    // Rotated/squashed (hurt wobble): integer snapping is impossible, draw as-is.
    g.drawImage(im, fr * F, dir * F, F, F, (-F / 2) * sc, -(off + 61) * sc, F * sc, F * sc);
    return true;
  }
  // Integer scaling: sheets are the pack art upscaled 2x, so one art pixel = 2 sheet pixels.
  // Round to a whole number of device pixels per art pixel and align to the device pixel grid,
  // otherwise fractional scales make pixels uneven ("blurry" heroes).
  const sx = Math.sign(m.a) || 1;
  const artPx = Math.max(1, Math.round(2 * Math.abs(m.a) * sc));
  const sheetPx = artPx / 2;
  const ox = Math.round(m.e) + Math.round((-F / 2) * sheetPx) * sx;
  const oy = Math.round(m.f) + Math.round(-(off + 61) * sheetPx);
  g.save();
  g.setTransform(sx, 0, 0, 1, ox, oy);
  g.drawImage(im, fr * F, dir * F, F, F, 0, 0, F * sheetPx, F * sheetPx);
  g.restore();
  return true;
}
