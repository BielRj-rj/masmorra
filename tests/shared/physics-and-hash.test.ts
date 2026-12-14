import { describe, expect, it } from 'vitest';
import { SpatialHashGrid, stepFreeMovement } from '@shared/spatial-hash';
import type { CircleBody, MapCollider } from '@shared/types';

describe('SpatialHashGrid & stepFreeMovement (Seam 1)', () => {
  it('moves diagonally at the exact same speed as cardinal directions', () => {
    const grid = new SpatialHashGrid<MapCollider>(128);
    const cardinal: CircleBody = { x: 100, y: 100, r: 12 };
    const diagonal: CircleBody = { x: 100, y: 100, r: 12 };

    stepFreeMovement(cardinal, 1, 0, 180, 0.5, grid);
    stepFreeMovement(diagonal, 1, 1, 180, 0.5, grid);

    const cardinalDist = Math.hypot(cardinal.x - 100, cardinal.y - 100);
    const diagonalDist = Math.hypot(diagonal.x - 100, diagonal.y - 100);

    expect(cardinalDist).toBeCloseTo(90, 5);
    expect(diagonalDist).toBeCloseTo(90, 5);
  });

  it('slides smoothly around an AABB pillar corner (Portal Plaza Arch scenario) without sticking', () => {
    const grid = new SpatialHashGrid<MapCollider>(128);
    // Exact Portal Plaza left arch pillar from town layout
    const pillar: MapCollider = { kind: 'aabb', x: 406, y: 2112, w: 32, h: 22 };
    grid.insertCollider(pillar);

    // Hero approaching pillar corner diagonally from below-left
    const hero: CircleBody = { x: 398, y: 2144, r: 12 };
    const startX = hero.x;
    const startY = hero.y;

    for (let i = 0; i < 30; i++) {
      stepFreeMovement(hero, 1, -1, 175, 1 / 60, grid);
    }

    // Must never end up penetrating the pillar
    const nearestX = Math.max(pillar.x, Math.min(hero.x, pillar.x + pillar.w));
    const nearestY = Math.max(pillar.y, Math.min(hero.y, pillar.y + pillar.h));
    expect(Math.hypot(hero.x - nearestX, hero.y - nearestY)).toBeGreaterThanOrEqual(hero.r - 1e-4);

    // Must make real forward progress sliding past the corner
    expect(Math.hypot(hero.x - startX, hero.y - startY)).toBeGreaterThan(45);
  });

  it('slides smoothly around circular tree trunks without sticking', () => {
    const grid = new SpatialHashGrid<MapCollider>(128);
    const tree: MapCollider = { kind: 'circle', x: 200, y: 200, r: 16 };
    grid.insertCollider(tree);

    const hero: CircleBody = { x: 170, y: 206, r: 12 };
    for (let i = 0; i < 30; i++) {
      stepFreeMovement(hero, 1, 0, 175, 1 / 60, grid);
    }

    expect(Math.hypot(hero.x - tree.x, hero.y - tree.y)).toBeGreaterThanOrEqual(hero.r + tree.r - 1e-4);
    expect(hero.x).toBeGreaterThan(205);
  });

  it('stays stable inside a tight L-shaped corridor corner without vibrating or escaping', () => {
    const grid = new SpatialHashGrid<MapCollider>(128);
    const northWall: MapCollider = { kind: 'aabb', x: 0, y: 0, w: 200, h: 40 };
    const eastWall: MapCollider = { kind: 'aabb', x: 160, y: 0, w: 40, h: 200 };
    grid.insertCollider(northWall);
    grid.insertCollider(eastWall);

    const hero: CircleBody = { x: 140, y: 60, r: 12 };
    for (let i = 0; i < 40; i++) {
      stepFreeMovement(hero, 1, -1, 180, 1 / 60, grid);
    }

    // Clamped right against both walls: x <= 160 - 12 = 148, y >= 40 + 12 = 52
    expect(hero.x).toBeCloseTo(148, 3);
    expect(hero.y).toBeCloseTo(52, 3);
  });

  it('deduplicates multi-cell colliders and reuses the scratch array across queries', () => {
    const grid = new SpatialHashGrid<MapCollider>(64);
    const wideWall: MapCollider = { kind: 'aabb', x: 0, y: 0, w: 300, h: 20 };
    const farRock: MapCollider = { kind: 'circle', x: 900, y: 900, r: 18 };
    grid.insertCollider(wideWall);
    grid.insertCollider(farRock);

    const first = grid.queryAABB(-10, -10, 310, 30);
    expect(first).toHaveLength(1);
    expect(first[0]).toBe(wideWall);

    const second = grid.queryCircle(900, 900, 30);
    expect(second).toBe(first); // same reused scratch buffer (zero-allocation)
    expect(second).toHaveLength(1);
    expect(second[0]).toBe(farRock);
  });

  it('handles negative coordinates cleanly (town has TOWN_MIN_X = -1100)', () => {
    const grid = new SpatialHashGrid<MapCollider>(128);
    const barn: MapCollider = { kind: 'aabb', x: -920, y: 1610, w: 180, h: 74 };
    grid.insertCollider(barn);

    const hits = grid.queryCircle(-830, 1650, 20);
    expect(hits).toEqual([barn]);
  });

  it('supports clear() and rebuild without losing lookup accuracy for 200+ entities', () => {
    const grid = new SpatialHashGrid<MapCollider>(128);
    for (let i = 0; i < 220; i++) {
      grid.insertCollider({ kind: 'circle', x: (i % 20) * 60, y: Math.floor(i / 20) * 60, r: 14 });
    }
    expect(grid.queryCircle(60, 60, 25).length).toBeGreaterThanOrEqual(1);

    grid.clear();
    expect(grid.queryCircle(60, 60, 25)).toHaveLength(0);

    const fresh: MapCollider = { kind: 'circle', x: 60, y: 60, r: 14 };
    grid.insertCollider(fresh);
    expect(grid.queryCircle(60, 60, 25)).toEqual([fresh]);
  });
});

describe('stepFreeMovement irregular blockers (extraBlocked)', () => {
  it('walks around a blocked region when the input is purely vertical instead of stalling', () => {
    const grid = new SpatialHashGrid<MapCollider>(128);
    const blob = (x: number, y: number): boolean => Math.hypot(x - 300, y - 300) < 30;
    const hero: CircleBody = { x: 306, y: 250, r: 12 };

    for (let tick = 0; tick < 90; tick++) stepFreeMovement(hero, 0, 1, 180, 1 / 60, grid, { extraBlocked: blob });

    expect(hero.y).toBeGreaterThan(330);
    expect(blob(hero.x, hero.y)).toBe(false);
  });
});
