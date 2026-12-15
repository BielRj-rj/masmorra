import { DUNGEON_SIZE } from '../world/open-world-layout';

/** Viewport shared by every renderer. */
export interface ViewState {
  /** Current draw target; renderers swap it to bake sprites on offscreen canvases. */
  ctx: CanvasRenderingContext2D;
  /** Canvas size in CSS pixels. */
  width: number;
  height: number;
  pixelRatio: number;
  zoom: number;
  /** World point at the centre of the screen. */
  camera: { x: number; y: number };
  /** Screen-shake intensity in pixels; decays every frame. */
  shake: number;
  /** Cached edge-darkening gradient; cleared on resize. */
  vignette: CanvasGradient | null;
  /** Screen area of the run minimap; tapping it opens the big map. */
  minimapBounds: { x: number; y: number; w: number; h: number } | null;
  /** v2 2.5D view: screen point to ground point (replaces the flat camera math while set). */
  pick?: (screenX: number, screenY: number) => { x: number; y: number } | null;
}

export const view: ViewState = {
  // Assigned by the boot sequence before the first frame is drawn.
  ctx: undefined as unknown as CanvasRenderingContext2D,
  width: 0,
  height: 0,
  pixelRatio: 1,
  zoom: 1,
  camera: { x: DUNGEON_SIZE / 2, y: DUNGEON_SIZE / 2 },
  shake: 0,
  vignette: null,
  minimapBounds: null,
};
