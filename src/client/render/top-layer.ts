/** Draw calls deferred until after the scene, so they render above every actor, plus per-frame label de-overlapping. */

import { drawOutlinedLabel } from './canvas-shapes';

/** A draw call keyed by its ground y; scenes sort these so nearer things cover farther ones. */
/** y sorts the draw; the optional x and static cache key let the 2.5D view turn it into a billboard. */
export type DepthSortedDraw = [y: number, draw: () => void, x?: number, key?: string];

export interface PlacedLabel {
  x: number;
  y: number;
  hw: number;
}

export const topLayerQueue: (() => void)[] = [];

const placedLabels: PlacedLabel[] = [];
const LABEL_VERTICAL_STEP = 13;

/** Nudges a label upward until it no longer collides with previously placed labels in the same frame. */
export function resolveLabelY(x: number, y: number, halfWidth: number, placed: readonly PlacedLabel[]): number {
  let ny = y;
  let guard = 0;
  while (guard < 8 && placed.some((p) => Math.abs(x - p.x) < halfWidth + p.hw && Math.abs(ny - p.y) < LABEL_VERTICAL_STEP)) {
    ny -= LABEL_VERTICAL_STEP;
    guard++;
  }
  return ny;
}

/** Draws an outlined label at (x, y), shifting upward if another actor label already occupies that spot this frame. */
export function drawNonOverlappingLabel(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  color: string,
  size: number,
): number {
  g.font = `700 ${size}px Fredoka,sans-serif`;
  const hw = g.measureText(text).width / 2 + 4;
  const finalY = resolveLabelY(x, y, hw, placedLabels);
  placedLabels.push({ x, y: finalY, hw });
  drawOutlinedLabel(g, x, finalY, text, color, size);
  return finalY;
}

export function flushTopLayer(): void {
  placedLabels.length = 0;
  while (topLayerQueue.length) topLayerQueue.shift()!();
}
