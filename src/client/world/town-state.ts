/** Mutable state of the kingdom town: hero position, camera and ambient actors. */

import { TOWN_HEIGHT, TOWN_WIDTH } from './town-layout';

export interface TownHeroState {
  x: number;
  y: number;
  tx: number;
  ty: number;
  dir: number;
  wt: number;
  mv: boolean;
  /** Whether grid-aligned keyboard/joystick stepping is active. */
  gm?: boolean;
  gtx?: number;
  gty?: number;
}

export const townHero: TownHeroState = { x: 480, y: 830, tx: 480, ty: 830, dir: 2, wt: 0, mv: false },
  townCamera = { x: 480, y: 830 };

/** Shared touch joystick state used by town, interior rooms and zones. */
export const townTouchJoystick: {
  on: boolean;
  id: number | null;
  ox: number;
  oy: number;
  x: number;
  y: number;
  t: number;
  mv: boolean;
  p2: { x: number; y: number } | null;
} = { on: false, id: null, ox: 0, oy: 0, x: 0, y: 0, t: 0, mv: false, p2: null };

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
  /** Short line shown while sayT runs. */
  say?: string;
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

/** Scattered ground details baked into the town background. */
export interface TownDecorations {
  /** Flowers: [x, y, source rect in the flowers sheet]. */
  fl: [x: number, y: number, sprite: number[]][];
  /** Rocks: [x, y]. */
  rk: [x: number, y: number][];
  /** Grass tufts: [x, y, variant]. */
  tf: [x: number, y: number, variant: number][];
  /** Darker grass blobs: [x, y, radius, flipped]. */
  bl: [number, number, number, boolean][];
}

/** Baked town scenery and the town render clock. */
export const townScene = {
  /** Set once the background chunks could be built (needs the ground sheets loaded). */
  isBackgroundBuilt: null as true | null,
  decorations: null as TownDecorations | null,
  /** Tree trunks used for collision and depth: [x, y, isPine]. */
  trees: [] as [number, number, boolean][],
  /** Time of the previous town frame, in seconds. */
  lastFrameTime: 0,
};

/** What the player is reaching for or pressing in the town. */
export interface TownPendingAction {
  /** 'npc', 'door', 'por' (world portal), 'gate', 'cave', 'rn' (resident), 'sc', 'back', 'quick', 'out', 'bed', 'tro'. */
  k: string;
  id?: string;
  /** Optional NPC service tab to open directly upon arrival (e.g. 'sell', 'forja', 'sub'). */
  tab?: string;
  d?: string;
  w?: number;
  n?: number;
}

export const townInput = {
  /** Walk target the hero acts on when he arrives. */
  pendingAction: null as TownPendingAction | null,
  /** Key of the interaction prompt on screen; changes trigger a prompt rewrite. */
  promptKey: null as string | null,
  /** A mouse button is held on the ground, so the hero follows the pointer. */
  isPointerHeld: false,
  /** Movement keys are held this frame. */
  isKeyboardWalking: false,
};
