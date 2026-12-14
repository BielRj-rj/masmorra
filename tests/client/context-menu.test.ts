import { describe, expect, it } from 'vitest';
import { clampMenuPosition } from '@client/ui/context-menu';

describe('clampMenuPosition', () => {
  it('anchors top-left to the cursor when there is ample space', () => {
    expect(clampMenuPosition(200, 150, 220, 180, 1280, 720)).toEqual({
      left: 200,
      top: 150,
      originX: 'left',
      originY: 'top',
    });
  });

  it('flips horizontally to the left of the cursor near the right edge', () => {
    expect(clampMenuPosition(1200, 150, 220, 180, 1280, 720)).toEqual({
      left: 980,
      top: 150,
      originX: 'right',
      originY: 'top',
    });
  });

  it('flips vertically above the cursor near the bottom edge', () => {
    expect(clampMenuPosition(200, 680, 220, 180, 1280, 720)).toEqual({
      left: 200,
      top: 500,
      originX: 'left',
      originY: 'bottom',
    });
  });

  it('flips both axes near the bottom-right corner', () => {
    expect(clampMenuPosition(1250, 700, 220, 180, 1280, 720)).toEqual({
      left: 1030,
      top: 520,
      originX: 'right',
      originY: 'bottom',
    });
  });

  it('clamps cleanly inside small viewports respecting padding', () => {
    const pos = clampMenuPosition(4, 4, 240, 260, 260, 280, 8);
    expect(pos.left).toBe(8);
    expect(pos.top).toBe(8);
    expect(pos.originX).toBe('left');
    expect(pos.originY).toBe('top');
  });
});
