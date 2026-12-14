/**
 * Zero-allocation Spatial Hash Grid and 360-degree circular movement solver.
 * Runtime-agnostic (runs identically in browser client and Node.js server/tests).
 */

import { clamp, resolveCircleVsAABB, resolveCircleVsCircle } from './math';
import type { CircleBody, MapCollider, RectCollider } from './types';

function packCellKey(cx: number, cy: number): number {
  return ((cx & 0xffff) << 16) | (cy & 0xffff);
}

/**
 * Spatial Hash Grid with 32-bit integer keys and reusable scratch buffers.
 * Avoids string keys and per-query allocations inside 60 Hz simulation loops.
 */
export class SpatialHashGrid<T> {
  private readonly invCellSize: number;
  private readonly cells = new Map<number, number[]>();
  private readonly items: T[] = [];
  private seenStamp = new Int32Array(256);
  private queryStamp = 0;
  private readonly scratch: T[] = [];

  constructor(public readonly cellSize = 128) {
    this.invCellSize = 1 / cellSize;
  }

  get size(): number {
    return this.items.length;
  }

  clear(): void {
    this.items.length = 0;
    for (const bucket of this.cells.values()) {
      bucket.length = 0;
    }
  }

  insertAABB(item: T, minX: number, minY: number, maxX: number, maxY: number): void {
    const id = this.items.length;
    this.items.push(item);
    if (id >= this.seenStamp.length) {
      const next = new Int32Array(this.seenStamp.length * 2);
      next.set(this.seenStamp);
      this.seenStamp = next;
    }

    const x0 = Math.floor(minX * this.invCellSize);
    const y0 = Math.floor(minY * this.invCellSize);
    const x1 = Math.floor(maxX * this.invCellSize);
    const y1 = Math.floor(maxY * this.invCellSize);

    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const key = packCellKey(cx, cy);
        let bucket = this.cells.get(key);
        if (!bucket) {
          bucket = [];
          this.cells.set(key, bucket);
        }
        bucket.push(id);
      }
    }
  }

  insertCircle(item: T, x: number, y: number, r: number): void {
    this.insertAABB(item, x - r, y - r, x + r, y + r);
  }

  insertCollider(this: SpatialHashGrid<MapCollider>, col: MapCollider): void {
    if (col.kind === 'aabb') {
      this.insertAABB(col, col.x, col.y, col.x + col.w, col.y + col.h);
    } else {
      this.insertCircle(col, col.x, col.y, col.r);
    }
  }

  /** Returns a reused scratch array containing unique items overlapping the AABB. */
  queryAABB(minX: number, minY: number, maxX: number, maxY: number): readonly T[] {
    let stamp = ++this.queryStamp;
    if (stamp === 0x7fffffff) {
      this.seenStamp.fill(0);
      this.queryStamp = 1;
      stamp = 1;
    }

    const out = this.scratch;
    out.length = 0;

    const x0 = Math.floor(minX * this.invCellSize);
    const y0 = Math.floor(minY * this.invCellSize);
    const x1 = Math.floor(maxX * this.invCellSize);
    const y1 = Math.floor(maxY * this.invCellSize);

    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const bucket = this.cells.get(packCellKey(cx, cy));
        if (!bucket || bucket.length === 0) continue;
        for (let i = 0; i < bucket.length; i++) {
          const id = bucket[i];
          if (this.seenStamp[id] !== stamp) {
            this.seenStamp[id] = stamp;
            out.push(this.items[id]);
          }
        }
      }
    }

    return out;
  }

  queryCircle(x: number, y: number, r: number): readonly T[] {
    return this.queryAABB(x - r, y - r, x + r, y + r);
  }

  /** Iterates all stored items (used by debug overlays). */
  allItems(): readonly T[] {
    return this.items;
  }
}

export interface FreeMovementOptions {
  /** Walkable outer bounding box (optional). */
  bounds?: RectCollider;
  /** Extra irregular blocker check (e.g. coastline polygon before LDtk migration). */
  extraBlocked?: (x: number, y: number) => boolean;
  /** Solver passes per step for tight corners (default 4). */
  iterations?: number;
}

export interface FreeMovementResult {
  moved: boolean;
  dx: number;
  dy: number;
}

const RECOVERY_ANGLES = [0.5, -0.5, 1.0, -1.0, 1.4, -1.4] as const;
/** Bisection passes used to walk the body up to an irregular blocker before trying to slide around it. */
const APPROACH_BISECTIONS = 5;
/** Below this share of the step the body is considered in contact, so sliding takes over. */
const MIN_APPROACH_FRACTION = 0.25;
const DEFAULT_EMPTY_OPTIONS: FreeMovementOptions = {};
const SHARED_RESULT_SCRATCH: FreeMovementResult = { moved: false, dx: 0, dy: 0 };

function clampToBounds(body: CircleBody, bounds: RectCollider): void {
  body.x = clamp(body.x, bounds.x + body.r, bounds.x + bounds.w - body.r);
  body.y = clamp(body.y, bounds.y + body.r, bounds.y + bounds.h - body.r);
}

function resolveCandidatePasses(
  body: CircleBody,
  candidates: readonly MapCollider[],
  iterations: number,
  bounds?: RectCollider,
): void {
  for (let pass = 0; pass < iterations; pass++) {
    for (let i = 0; i < candidates.length; i++) {
      const col = candidates[i];
      if (col.kind === 'aabb') resolveCircleVsAABB(body, col);
      else resolveCircleVsCircle(body, col);
    }
    if (bounds) clampToBounds(body, bounds);
  }
}

function tryExtraBlockedCandidate(
  body: CircleBody,
  cx: number,
  cy: number,
  candidates: readonly MapCollider[],
  bounds: RectCollider | undefined,
  extraBlocked: (x: number, y: number) => boolean,
): boolean {
  body.x = cx;
  body.y = cy;
  resolveCandidatePasses(body, candidates, 2, bounds);
  return !extraBlocked(body.x, body.y);
}

/** Moves the body as far along the blocked step as it can go; false when it is already in contact. */
function tryApproachAlongStep(
  body: CircleBody,
  startX: number,
  startY: number,
  stepX: number,
  stepY: number,
  candidates: readonly MapCollider[],
  bounds: RectCollider | undefined,
  extraBlocked: (x: number, y: number) => boolean,
): boolean {
  let free = 0;
  let blocked = 1;
  for (let i = 0; i < APPROACH_BISECTIONS; i++) {
    const mid = (free + blocked) / 2;
    if (tryExtraBlockedCandidate(body, startX + stepX * mid, startY + stepY * mid, candidates, bounds, extraBlocked)) free = mid;
    else blocked = mid;
  }
  if (free < MIN_APPROACH_FRACTION) return false;
  return tryExtraBlockedCandidate(body, startX + stepX * free, startY + stepY * free, candidates, bounds, extraBlocked);
}

/**
 * Advances a circular footprint in 360 degrees with normalized diagonals,
 * broad-phase spatial-hash lookup and natural corner sliding.
 * Pass a caller-owned `out` scratch object to stay zero-allocation in 60 Hz loops.
 */
export function stepFreeMovement(
  body: CircleBody,
  moveX: number,
  moveY: number,
  speed: number,
  dt: number,
  grid: SpatialHashGrid<MapCollider>,
  options: FreeMovementOptions = DEFAULT_EMPTY_OPTIONS,
  out: FreeMovementResult = SHARED_RESULT_SCRATCH,
): FreeMovementResult {
  const startX = body.x;
  const startY = body.y;
  const len = Math.hypot(moveX, moveY);
  if (len <= 1e-6 || speed <= 0 || dt <= 0) {
    out.moved = false;
    out.dx = 0;
    out.dy = 0;
    return out;
  }

  const nx = len > 1 ? moveX / len : moveX;
  const ny = len > 1 ? moveY / len : moveY;
  const stepX = nx * speed * dt;
  const stepY = ny * speed * dt;
  const iterations = options.iterations ?? 4;
  const bounds = options.bounds;
  const extraBlocked = options.extraBlocked;

  body.x += stepX;
  body.y += stepY;

  const queryPad = body.r + Math.abs(stepX) + Math.abs(stepY) + 8;
  const candidates = grid.queryCircle(body.x, body.y, queryPad);
  resolveCandidatePasses(body, candidates, iterations, bounds);

  // Fallback slide for non-convex irregular regions (e.g. sea polygon)
  if (extraBlocked && extraBlocked(body.x, body.y)) {
    const stepLen = Math.hypot(stepX, stepY);
    const baseAngle = Math.atan2(stepY, stepX);
    // An axis with no input would "recover" by standing still, so only real axis moves count
    let recovered =
      (stepX !== 0 && tryExtraBlockedCandidate(body, startX + stepX, startY, candidates, bounds, extraBlocked)) ||
      (stepY !== 0 && tryExtraBlockedCandidate(body, startX, startY + stepY, candidates, bounds, extraBlocked)) ||
      tryApproachAlongStep(body, startX, startY, stepX, stepY, candidates, bounds, extraBlocked);

    if (!recovered) {
      for (let i = 0; i < RECOVERY_ANGLES.length; i++) {
        const a = baseAngle + RECOVERY_ANGLES[i];
        if (
          tryExtraBlockedCandidate(
            body,
            startX + Math.cos(a) * stepLen,
            startY + Math.sin(a) * stepLen,
            candidates,
            bounds,
            extraBlocked,
          )
        ) {
          recovered = true;
          break;
        }
      }
    }

    if (!recovered) {
      body.x = startX;
      body.y = startY;
    }
  }

  const dx = body.x - startX;
  const dy = body.y - startY;
  out.moved = dx * dx + dy * dy > 1e-6;
  out.dx = dx;
  out.dy = dy;
  return out;
}
