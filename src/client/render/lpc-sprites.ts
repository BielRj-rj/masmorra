/** LPC character sheets: drawing a frame and the cache of equipment overlays. */


import { loadedImages, spriteSheetState } from './sprites';
import { view } from './view';

export const equipmentSheetCache: Record<string, HTMLImageElement | 0 | false | undefined> = {};

/** Draws an LPC sheet frame for sprite key k; false when the sheet is not loaded, so callers can fall back. */
export function drawLpcSprite(k: string, dir: number, atk: boolean, prog: number, sc: number){const im=loadedImages[k+(atk?'_atk':'_walk')+(spriteSheetState.drawWhiteFlash?'_wh':'')];if(!im)return false;const F=im.height/4,n=im.width/F,fr=atk?Math.max(0,Math.min(n-1,prog*n|0)):prog,off=(F-64)/2;view.ctx.imageSmoothingEnabled=false;view.ctx.drawImage(im,fr*F,dir*F,F,F,-F/2*sc,-(off+61)*sc,F*sc,F*sc);return true}
