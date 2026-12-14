import { describe, expect, it } from 'vitest';
import { AIM_MAGNET_MARGIN, chooseDashAngle, clampToReach, pickAutoAimTarget, pickHoveredTarget, pickInAimCone, predictInterceptPoint, screenToWorld } from '@client/combat/aim-math';

describe('screenToWorld', () => {
  const viewport = { width: 800, height: 600, zoom: 2, camera: { x: 1000, y: 500 } };

  it('maps the screen centre to the camera point', () => {
    expect(screenToWorld(400, 300, viewport)).toEqual({ x: 1000, y: 500 });
  });

  it('divides screen offsets by the zoom', () => {
    expect(screenToWorld(600, 100, viewport)).toEqual({ x: 1100, y: 400 });
  });
});

describe('chooseDashAngle', () => {
  it('dashes along the movement while walking, even with a cursor', () => {
    expect(chooseDashAngle({ moving: true, moveAngle: Math.PI / 2, cursorAngle: 0, facingAngle: Math.PI })).toBe(Math.PI / 2);
  });

  it('dashes toward the cursor when standing still on desktop', () => {
    expect(chooseDashAngle({ moving: false, moveAngle: Math.PI / 2, cursorAngle: -1, facingAngle: Math.PI })).toBe(-1);
  });

  it('dashes where the hero faces when standing still without a cursor (touch)', () => {
    expect(chooseDashAngle({ moving: false, moveAngle: Math.PI / 2, cursorAngle: null, facingAngle: Math.PI })).toBe(Math.PI);
  });
});

describe('clampToReach', () => {
  it('keeps a point inside the reach untouched', () => {
    expect(clampToReach({ x: 0, y: 0 }, { x: 30, y: 40 }, 100)).toEqual({ x: 30, y: 40 });
  });

  it('pulls a far point back onto the reach circle along the same direction', () => {
    expect(clampToReach({ x: 0, y: 0 }, { x: 300, y: 400 }, 100)).toEqual({ x: 60, y: 80 });
  });
});

describe('pickInAimCone', () => {
  const origin = { x: 0, y: 0 };
  const east = 0;

  it('keeps only targets in front of the aim, nearest first', () => {
    const near = { x: 50, y: 5, id: 'near' };
    const far = { x: 200, y: -10, id: 'far' };
    const behind = { x: -30, y: 0, id: 'behind' };
    const side = { x: 0, y: 60, id: 'side' };

    expect(pickInAimCone([far, behind, side, near], origin, east, 300, 5).map((t) => t.id)).toEqual(['near', 'far']);
  });

  it('ignores targets beyond the reach and honours the count', () => {
    const a = { x: 40, y: 0, id: 'a' };
    const b = { x: 80, y: 0, id: 'b' };
    const tooFar = { x: 500, y: 0, id: 'too-far' };

    expect(pickInAimCone([tooFar, b, a], origin, east, 300, 1).map((t) => t.id)).toEqual(['a']);
  });
});

describe('pickHoveredTarget (click the monster, not its feet)', () => {
  // A 48 px tall monster standing at (200, 100): its sprite spans y 52..100 above the feet
  const bat = { x: 200, y: 100, r: 10, hgt: 48, id: 'bat' };

  it('targets the monster when the cursor is on its body, well above the feet hit circle', () => {
    expect(pickHoveredTarget([bat], { x: 205, y: 76 })?.id).toBe('bat');
  });

  it('targets the monster when the cursor is on its head', () => {
    expect(pickHoveredTarget([bat], { x: 196, y: 56 })?.id).toBe('bat');
  });

  it('ignores a cursor beside or above the sprite', () => {
    expect(pickHoveredTarget([bat], { x: 240, y: 80 })).toBeNull();
    expect(pickHoveredTarget([bat], { x: 200, y: 40 })).toBeNull();
  });

  it('prefers the monster drawn in front (lower on screen) when sprites overlap', () => {
    const back = { x: 200, y: 100, r: 10, hgt: 48, id: 'back' };
    const front = { x: 205, y: 120, r: 10, hgt: 48, id: 'front' };
    expect(pickHoveredTarget([back, front], { x: 203, y: 90 })?.id).toBe('front');
  });

  it('falls back to a body box from the hit radius before the sprite height is known', () => {
    const fresh = { x: 0, y: 0, r: 14, id: 'fresh' };
    expect(pickHoveredTarget([fresh], { x: 0, y: -20 })?.id).toBe('fresh');
  });
});

describe('pickHoveredTarget magnetism (#16)', () => {
  const bat = { x: 200, y: 100, r: 10, hgt: 48, id: 'bat' };

  it('locks onto a monster when the cursor is just beside its sprite', () => {
    // Sprite half-width is about 19 px, so x = 225 is 6 px outside it
    expect(pickHoveredTarget([bat], { x: 225, y: 80 }, AIM_MAGNET_MARGIN)?.id).toBe('bat');
  });

  it('still ignores a cursor clearly away from every monster', () => {
    expect(pickHoveredTarget([bat], { x: 260, y: 80 }, AIM_MAGNET_MARGIN)).toBeNull();
  });

  it('prefers the monster the cursor is really on over one that is merely close', () => {
    const under = { x: 300, y: 100, r: 10, hgt: 48, id: 'under' };
    const near = { x: 345, y: 120, r: 10, hgt: 48, id: 'near' };
    expect(pickHoveredTarget([near, under], { x: 315, y: 80 }, AIM_MAGNET_MARGIN)?.id).toBe('under');
  });
});

describe('predictInterceptPoint (lead the shot)', () => {
  it('aims at a still target where it stands', () => {
    expect(predictInterceptPoint({ x: 0, y: 0 }, { x: 300, y: 0 }, { x: 0, y: 0 }, 600)).toEqual({ x: 300, y: 0 });
  });

  it('aims ahead of a target walking sideways so the shot meets it', () => {
    // Target 300 px east walking south at 100 px/s, arrow at 600 px/s: they meet after ~0.507 s
    const aim = predictInterceptPoint({ x: 0, y: 0 }, { x: 300, y: 0 }, { x: 0, y: 100 }, 600);
    expect(aim.x).toBeCloseTo(300, 5);
    expect(aim.y).toBeCloseTo(50.7, 1);
    const flight = Math.hypot(aim.x, aim.y) / 600;
    expect(aim.y).toBeCloseTo(100 * flight, 3);
  });

  it('falls back to the current position when the target outruns the shot', () => {
    expect(predictInterceptPoint({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 900, y: 0 }, 300)).toEqual({ x: 100, y: 0 });
  });
});

describe('pickAutoAimTarget (touch priority)', () => {
  const hero = { x: 0, y: 0 };
  const east = 0;

  it('prefers a boss over closer regular monsters', () => {
    const near = { x: 50, y: 0, id: 'near' };
    const boss = { x: 250, y: 0, boss: true, id: 'boss' };
    expect(pickAutoAimTarget([near, boss], hero, null, 300)?.id).toBe('boss');
  });

  it('prefers an elite over closer regular monsters', () => {
    const near = { x: 50, y: 0, id: 'near' };
    const elite = { x: 200, y: 0, elite: true, id: 'elite' };
    expect(pickAutoAimTarget([near, elite], hero, null, 300)?.id).toBe('elite');
  });

  it('prefers the nearest monster ahead of the walk over a closer one behind', () => {
    const behind = { x: -40, y: 0, id: 'behind' };
    const ahead = { x: 120, y: 10, id: 'ahead' };
    expect(pickAutoAimTarget([behind, ahead], hero, east, 300)?.id).toBe('ahead');
  });

  it('takes the nearest monster when standing still or nothing is ahead', () => {
    const a = { x: -40, y: 0, id: 'a' };
    const b = { x: 0, y: 90, id: 'b' };
    expect(pickAutoAimTarget([b, a], hero, null, 300)?.id).toBe('a');
    expect(pickAutoAimTarget([b, a], hero, east, 300)?.id).toBe('a');
  });

  it('ignores monsters out of reach, even bosses', () => {
    const farBoss = { x: 500, y: 0, boss: true, id: 'far-boss' };
    expect(pickAutoAimTarget([farBoss], hero, null, 300)).toBeNull();
  });
});
