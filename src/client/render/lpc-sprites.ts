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
  view.ctx.imageSmoothingEnabled = false;
  view.ctx.drawImage(im, fr * F, dir * F, F, F, (-F / 2) * sc, -(off + 61) * sc, F * sc, F * sc);
  return true;
}
