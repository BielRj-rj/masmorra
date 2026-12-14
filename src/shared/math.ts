import type { CircleBody, CircleCollider, MapCollider, RectCollider, Vec2 } from './types';

export const TAU = Math.PI * 2;

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export function distanceBetween(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Deterministic LCG PRNG compatible with the original game's procedural map seeds.
 */
export function createSeededRng(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) | 0;
    return (state >>> 0) / 4294967296;
  };
}

export function normalizeVec2(x: number, y: number): Vec2 {
  const len = Math.hypot(x, y);
  if (len <= 1e-8) return { x: 0, y: 0 };
  return { x: x / len, y: y / len };
}

/**
 * Pushes a circle body out of an axis-aligned rectangle while preserving
 * tangential velocity (natural corner sliding for 360-degree movement).
 */
export function resolveCircleVsAABB(body: CircleBody, rect: RectCollider): boolean {
  const nearestX = clamp(body.x, rect.x, rect.x + rect.w);
  const nearestY = clamp(body.y, rect.y, rect.y + rect.h);
  const dx = body.x - nearestX;
  const dy = body.y - nearestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= body.r * body.r) return false;

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const push = body.r - dist;
    body.x += (dx / dist) * push;
    body.y += (dy / dist) * push;
    return true;
  }

  // Center is strictly inside the rectangle — push out along the shortest axis.
  const left = body.x - rect.x;
  const right = rect.x + rect.w - body.x;
  const top = body.y - rect.y;
  const bottom = rect.y + rect.h - body.y;
  const minPen = Math.min(left, right, top, bottom);

  if (minPen === left) body.x = rect.x - body.r;
  else if (minPen === right) body.x = rect.x + rect.w + body.r;
  else if (minPen === top) body.y = rect.y - body.r;
  else body.y = rect.y + rect.h + body.r;
  return true;
}

export function resolveCircleVsCircle(body: CircleBody, obstacle: CircleCollider): boolean {
  const dx = body.x - obstacle.x;
  const dy = body.y - obstacle.y;
  const minDist = body.r + obstacle.r;
  const distSq = dx * dx + dy * dy;

  if (distSq >= minDist * minDist) return false;

  const dist = Math.sqrt(distSq);
  if (dist > 1e-8) {
    const push = minDist - dist;
    body.x += (dx / dist) * push;
    body.y += (dy / dist) * push;
  } else {
    body.x += minDist;
  }
  return true;
}

export function resolveCircleMovement(
  body: CircleBody,
  moveX: number,
  moveY: number,
  speed: number,
  dt: number,
  colliders: readonly MapCollider[],
  iterations = 4,
): void {
  const dir = normalizeVec2(moveX, moveY);
  body.x += dir.x * speed * dt;
  body.y += dir.y * speed * dt;

  for (let i = 0; i < iterations; i++) {
    for (const col of colliders) {
      if (col.kind === 'aabb') resolveCircleVsAABB(body, col);
      else resolveCircleVsCircle(body, col);
    }
  }
}
