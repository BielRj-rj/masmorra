import { describe, expect, it } from 'vitest';
import {
  LIMBO_ARENA_ROOM,
  LIMBO_CORRIDOR_CENTER_X,
  LIMBO_CORRIDOR_MID_Y,
  LIMBO_HERO_SPAWN,
  LIMBO_OBSTACLE_BOXES,
  LIMBO_OBSTACLE_PILLARS,
  clampLimboTimeScale,
  createDummyDpsTracker,
  isBlockedByLimboTrack,
} from '../../src/client/limbo/limbo-arena';

describe('Limbo obstacle track geometry', () => {
  it('keeps the hero spawn unobstructed inside the arena', () => {
    expect(LIMBO_HERO_SPAWN.x).toBeGreaterThan(LIMBO_ARENA_ROOM.x + 100);
    expect(LIMBO_HERO_SPAWN.x).toBeLessThan(LIMBO_ARENA_ROOM.x + LIMBO_ARENA_ROOM.w - 100);
    expect(isBlockedByLimboTrack(LIMBO_HERO_SPAWN.x, LIMBO_HERO_SPAWN.y, 13)).toBe(false);
  });

  it('blocks circular footprints against AABB walls and round pillars', () => {
    const firstWall = LIMBO_OBSTACLE_BOXES[0];
    expect(isBlockedByLimboTrack(firstWall.x + firstWall.w / 2, firstWall.y + firstWall.h / 2, 13)).toBe(true);

    const firstPillar = LIMBO_OBSTACLE_PILLARS[0];
    expect(isBlockedByLimboTrack(firstPillar.x, firstPillar.y, 13)).toBe(true);
    expect(isBlockedByLimboTrack(firstPillar.x + firstPillar.r + 20, firstPillar.y, 13)).toBe(false);
  });

  it('keeps the narrow corridor passable down its centerline for a hero radius of 13px', () => {
    expect(isBlockedByLimboTrack(LIMBO_CORRIDOR_CENTER_X, LIMBO_CORRIDOR_MID_Y, 13)).toBe(false);
  });
});

describe('DummyDpsTracker', () => {
  it('tracks last hit, total damage and sliding-window DPS accurately', () => {
    const tracker = createDummyDpsTracker(5);

    tracker.recordHit(100, 10.0);
    tracker.recordHit(250, 12.0);
    tracker.recordHit(150, 14.0);

    const snap = tracker.snapshot(14.0);
    expect(snap.lastHit).toBe(150);
    expect(snap.totalDamage).toBe(500);
    expect(snap.hitCount).toBe(3);
    // 500 damage over 4s span (10.0 -> 14.0) => 125 DPS
    expect(snap.dps).toBeCloseTo(125, 1);

    // After 6 seconds without hits, sliding window empties while total & lastHit remain readable
    const idle = tracker.snapshot(20.5);
    expect(idle.dps).toBe(0);
    expect(idle.totalDamage).toBe(500);
    expect(idle.lastHit).toBe(150);

    tracker.reset();
    const cleared = tracker.snapshot(21.0);
    expect(cleared.dps).toBe(0);
    expect(cleared.totalDamage).toBe(0);
    expect(cleared.lastHit).toBe(0);
    expect(cleared.hitCount).toBe(0);
  });
});

describe('clampLimboTimeScale', () => {
  it('bounds slow-motion and speed-up values into safe simulation limits', () => {
    expect(clampLimboTimeScale(0.1)).toBe(0.25);
    expect(clampLimboTimeScale(0.5)).toBe(0.5);
    expect(clampLimboTimeScale(1)).toBe(1);
    expect(clampLimboTimeScale(5)).toBe(2);
    expect(clampLimboTimeScale(Number.NaN)).toBe(1);
  });
});
