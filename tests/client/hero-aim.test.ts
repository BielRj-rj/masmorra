import { describe, expect, it } from 'vitest';
import { chooseDashAngle, clampToReach, pickHoveredTarget, pickInAimCone, screenToWorld } from '@client/combat/aim-math';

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
