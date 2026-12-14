/** Mutable state of the kingdom town: hero position, camera and ambient actors. */

import { TOWN_HEIGHT, TOWN_WIDTH } from './town-layout';

export const townHero = { x: 480, y: 830, tx: 480, ty: 830, dir: 2, wt: 0, mv: false },
  townCamera = { x: 480, y: 830 };

/** Pre-rendered 512px town background chunks, keyed "cx,cy" (LRU, max 36). */
export const townChunkCache = new Map<string, HTMLCanvasElement>();

interface WalkerBase {
  /** Sprite key and display name. */
  spr: string;
  n: string;
  x: number;
  y: number;
  /** Current walk target. */
  tx: number;
  ty: number;
  wait: number;
  dir: number;
  /** Walk-cycle timer. */
  wt: number;
  mv?: boolean;
  /** Seconds the speech bubble stays visible. */
  sayT: number;
}

/** Townsfolk wandering the waypoint graph and saying random lines. */
export interface WaypointWalker extends WalkerBase {
  ni: number;
  WP: readonly (readonly number[])[];
  SAY: readonly string[];
  say: string;
  nextSay: number;
  patrol?: undefined;
  g?: undefined;
}

/** Guard, farmer or sailor walking a fixed loop of points. */
export interface PatrolWalker extends WalkerBase {
  patrol: [number, number][];
  pi: number;
  /** Guard flag: carries a lantern and walks slower. */
  g?: number;
  SAY?: undefined;
}

export type TownWalker = WaypointWalker | PatrolWalker;

export const townWalkers: TownWalker[] = [];

export const fireflies = Array.from({ length: 10 }, (_, i) => ({
  x: Math.random() * TOWN_WIDTH,
  y: 450 + Math.random() * (TOWN_HEIGHT - 500),
  a: Math.random() * 6,
  c: ['#ffd76b', '#ff9ad5', '#9ad5ff', '#fff'][i % 4],
}));

export const driftingClouds = Array.from({ length: 8 }, () => ({
  x: Math.random() * TOWN_WIDTH,
  y: Math.random() * TOWN_HEIGHT,
  r: 120 + Math.random() * 80,
  v: 8 + Math.random() * 6,
}));
