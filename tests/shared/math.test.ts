import { describe, expect, it } from 'vitest';
import {
  createSeededRng,
  normalizeVec2,
  resolveCircleMovement,
  resolveCircleVsAABB,
  resolveCircleVsCircle,
} from '@shared/math';
import type { CircleBody, MapCollider } from '@shared/types';

describe('shared/math', () => {
  it('produces deterministic sequences from createSeededRng', () => {
    const a = createSeededRng(4242);
    const b = createSeededRng(4242);
    for (let i = 0; i < 20; i++) {
      expect(a()).toBe(b());
    }
  });

  it('normalizes diagonal movement to unit length', () => {
    const diag = normalizeVec2(1, 1);
    expect(Math.hypot(diag.x, diag.y)).toBeCloseTo(1, 6);
    expect(normalizeVec2(0, 0)).toEqual({ x: 0, y: 0 });
  });

  it('resolves Circle vs AABB with natural corner sliding', () => {
    const body: CircleBody = { x: 96, y: 96, r: 10 };
    const wall = { kind: 'aabb' as const, x: 100, y: 100, w: 50, h: 50 };

    // Pushing diagonally against top-left corner slides out along corner normal
    const hit = resolveCircleVsAABB(body, wall);
    expect(hit).toBe(true);
    const distToCorner = Math.hypot(body.x - 100, body.y - 100);
    expect(distToCorner).toBeCloseTo(10, 5);
  });

  it('resolves Circle vs Circle separation cleanly', () => {
    const body: CircleBody = { x: 10, y: 0, r: 10 };
    const tree = { kind: 'circle' as const, x: 0, y: 0, r: 10 };

    expect(resolveCircleVsCircle(body, tree)).toBe(true);
    expect(body.x).toBeCloseTo(20, 5);
    expect(body.y).toBeCloseTo(0, 5);
  });

  it('keeps circle outside mixed colliders during movement', () => {
    const body: CircleBody = { x: 80, y: 120, r: 12 };
    const colliders: MapCollider[] = [
      { kind: 'aabb', x: 100, y: 80, w: 40, h: 100 },
      { kind: 'circle', x: 60, y: 150, r: 14 },
    ];

    // Simulate 15 fixed frames (0.25s at 60Hz) moving diagonally into the wall
    for (let i = 0; i < 15; i++) {
      resolveCircleMovement(body, 1, 1, 200, 1 / 60, colliders);
    }
    // Must not penetrate the vertical wall at x=100 or the tree at (60, 150)
    expect(body.x).toBeLessThanOrEqual(100 - body.r + 1e-4);
    expect(Math.hypot(body.x - 60, body.y - 150)).toBeGreaterThanOrEqual(14 + body.r - 1e-4);
  });
});
