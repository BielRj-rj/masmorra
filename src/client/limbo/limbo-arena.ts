/**
 * Pure geometry, obstacle-track colliders and DPS tracking for World 0 (Limbo dos Portais).
 * Kept free of DOM/Canvas dependencies so every movement and damage invariant is unit-testable.
 */

import { clamp } from '@shared/math';
import type { WorldPortal } from '../world/town-layout';
import { TOWN_OBELISK } from '../world/town-layout';

export interface LimboBoxCollider {
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
}

export interface LimboPillarCollider {
  x: number;
  y: number;
  r: number;
}

/** Single open arena room for World 0: spacious center for combat + dedicated movement track on the east side. */
export const LIMBO_ARENA_ROOM = {
  id: 0,
  x: 0,
  y: 0,
  w: 1760,
  h: 1120,
  seen: true,
  started: true,
  done: true,
  k: 0,
  q: 0,
} as const;

export const LIMBO_HERO_SPAWN = { x: 640, y: 640 } as const;
export const LIMBO_EXIT_PORTAL_POS = { x: 640, y: 990 } as const;
export const LIMBO_DEFAULT_DUMMIES: readonly { x: number; y: number; label: string }[] = [
  { x: 640, y: 410, label: 'Alvo Único' },
  { x: 820, y: 430, label: 'Alvo Área' },
];

/** Portal 0 inside the Praça dos Portais (centered north of the obelisk, visible only to debug.tools). */
export const LIMBO_TOWN_PORTAL: WorldPortal = {
  w: 0,
  x: TOWN_OBELISK.x,
  y: TOWN_OBELISK.y - 140,
};

/**
 * Movement test track (east wing of the Limbo arena):
 * - L-shaped 90° corner wall for corner-sliding checks
 * - Narrow corridor (~72 px clearance for a 13 px hero radius)
 * - Straight dash barrier
 */
export const LIMBO_CORRIDOR_CENTER_X = 1480;
export const LIMBO_CORRIDOR_MID_Y = 390;

export const LIMBO_OBSTACLE_BOXES: readonly LimboBoxCollider[] = [
  // L-shaped 90° corner (top-west of track)
  { x: 1140, y: 210, w: 190, h: 32, label: 'Quina 90°' },
  { x: 1140, y: 242, w: 32, h: 170 },
  // Narrow corridor (x=1412..1444 and x=1516..1548 -> 72 px gap centered at x=1480)
  { x: 1412, y: 230, w: 32, h: 320, label: 'Corredor' },
  { x: 1516, y: 230, w: 32, h: 320 },
  // Straight wall for dash & line-of-sight tests
  { x: 1160, y: 540, w: 210, h: 30, label: 'Parede' },
];

/** Round pillars (slalom track in the south-east wing) for Circle-vs-Circle sliding tests. */
export const LIMBO_OBSTACLE_PILLARS: readonly LimboPillarCollider[] = [
  { x: 1180, y: 740, r: 28 },
  { x: 1320, y: 790, r: 34 },
  { x: 1470, y: 730, r: 26 },
  { x: 1260, y: 920, r: 30 },
  { x: 1440, y: 910, r: 36 },
];

/** Returns true when a circle at (x, y) with radius `r` overlaps any obstacle on the Limbo movement track. */
export function isBlockedByLimboTrack(x: number, y: number, r: number): boolean {
  const pad = Math.max(0, r);
  for (let i = 0; i < LIMBO_OBSTACLE_BOXES.length; i++) {
    const b = LIMBO_OBSTACLE_BOXES[i];
    const cx = clamp(x, b.x, b.x + b.w);
    const cy = clamp(y, b.y, b.y + b.h);
    const dx = x - cx;
    const dy = y - cy;
    if (dx * dx + dy * dy < pad * pad + (pad === 0 ? 1e-6 : 0)) {
      if (pad > 0 || (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)) return true;
    }
  }
  for (let i = 0; i < LIMBO_OBSTACLE_PILLARS.length; i++) {
    const p = LIMBO_OBSTACLE_PILLARS[i];
    const rr = p.r + pad;
    const dx = x - p.x;
    const dy = y - p.y;
    if (dx * dx + dy * dy < rr * rr) return true;
  }
  return false;
}

export const LIMBO_MIN_TIME_SCALE = 0.25;
export const LIMBO_MAX_TIME_SCALE = 2.0;

/** Clamps the Limbo slow-motion / fast-forward multiplier to safe simulation bounds. */
export function clampLimboTimeScale(scale: number): number {
  if (!Number.isFinite(scale)) return 1;
  return clamp(scale, LIMBO_MIN_TIME_SCALE, LIMBO_MAX_TIME_SCALE);
}

export interface DummyDpsSnapshot {
  dps: number;
  lastHit: number;
  totalDamage: number;
  hitCount: number;
}

export interface DummyDpsTracker {
  recordHit(amount: number, nowSeconds: number): void;
  snapshot(nowSeconds: number): DummyDpsSnapshot;
  reset(): void;
}

/** Tracks sliding-window DPS, last hit and cumulative damage for a Limbo training dummy. */
export function createDummyDpsTracker(windowSeconds = 5): DummyDpsTracker {
  const hits: { t: number; dmg: number }[] = [];
  let totalDamage = 0;
  let lastHit = 0;
  let hitCount = 0;

  function prune(nowSeconds: number): void {
    const cutoff = nowSeconds - windowSeconds;
    while (hits.length > 0 && hits[0].t < cutoff) {
      hits.shift();
    }
  }

  return {
    recordHit(amount: number, nowSeconds: number): void {
      if (!Number.isFinite(amount) || amount <= 0) return;
      hits.push({ t: nowSeconds, dmg: amount });
      totalDamage += amount;
      lastHit = amount;
      hitCount++;
      prune(nowSeconds);
    },
    snapshot(nowSeconds: number): DummyDpsSnapshot {
      prune(nowSeconds);
      if (hits.length === 0) {
        return { dps: 0, lastHit, totalDamage, hitCount };
      }
      let windowDmg = 0;
      for (let i = 0; i < hits.length; i++) windowDmg += hits[i].dmg;
      const elapsed = Math.max(1, nowSeconds - hits[0].t);
      return {
        dps: windowDmg / elapsed,
        lastHit,
        totalDamage,
        hitCount,
      };
    },
    reset(): void {
      hits.length = 0;
      totalDamage = 0;
      lastHit = 0;
      hitCount = 0;
    },
  };
}
