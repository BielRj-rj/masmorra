import { describe, expect, it } from 'vitest';
import { abilityLevelFromHeroLevel, effectiveAttributePoints, computeAttributeEffects, xpRequiredForLevel } from '@client/data/classes';
import { formatItemStats, itemStatValue, type ItemRecord } from '@client/data/items';
import { createFixedStepController } from '@client/game/loop';
import { resolveLabelY } from '@client/render/top-layer';

describe('client/data/classes & items', () => {
  it('computes diminishing attribute returns accurately', () => {
    expect(effectiveAttributePoints(0)).toBe(0);
    expect(effectiveAttributePoints(100)).toBe(50);
    const fx = computeAttributeEffects({ dan: 100, vid: 100, def: 100 });
    expect(fx.dmg).toBeCloseTo(0.5, 6);
    expect(fx.hp).toBeCloseTo(0.6, 6);
    expect(fx.arm).toBeCloseTo(0.125, 6);
  });

  it('scales XP curve monotonically and caps ability level at 5', () => {
    expect(xpRequiredForLevel(1)).toBe(0);
    expect(xpRequiredForLevel(2)).toBe(40);
    expect(xpRequiredForLevel(10)).toBeGreaterThan(xpRequiredForLevel(5));
    expect(abilityLevelFromHeroLevel(1)).toBe(1);
    expect(abilityLevelFromHeroLevel(5)).toBe(2);
    expect(abilityLevelFromHeroLevel(99)).toBe(5);
  });

  it('formats item stats and scales by rarity, enhancement, and item level', () => {
    const sword: ItemRecord = {
      u: 'abc',
      s: 'arma',
      c: 2, // Épica (CMUL = 2.4)
      p: 2, // +2 (+30%)
      lv: 3, // +10%
      st: { dmg: 1.5 },
    };
    const dmg = itemStatValue(sword, 'dmg');
    expect(dmg).toBeCloseTo(0.06 * 1.5 * 2.4 * 1.3 * 1.1, 6);
    expect(formatItemStats(sword)).toContain('Dano +');
  });
});

describe('client/game/loop', () => {
  it('runs deterministic fixed ticks regardless of frame rate and clamps huge spikes', () => {
    let totalSimTime = 0;
    let tickCount = 0;
    const ctrl = createFixedStepController(1 / 60, 0.05, (dt) => {
      totalSimTime += dt;
      tickCount++;
    });

    // Simulate 120Hz for 0.5s (60 frames of 1/120s) -> must produce ~30 ticks
    for (let i = 0; i < 60; i++) {
      ctrl.step(1 / 120);
    }
    expect(tickCount).toBe(30);
    expect(totalSimTime).toBeCloseTo(0.5, 4);

    // Tab switch spike of 5 seconds must clamp to 0.05s (3 ticks max, no spiral of death)
    const before = tickCount;
    ctrl.step(5.0);
    expect(tickCount - before).toBe(3);
  });
});

describe('client/render/top-layer', () => {
  it('nudges overlapping actor labels upward while keeping distant labels untouched', () => {
    const placed = [{ x: 100, y: 200, hw: 28 }];
    // Overlapping horizontally and vertically -> nudged upward by 13px
    expect(resolveLabelY(115, 200, 28, placed)).toBe(187);
    // Far horizontally -> unchanged
    expect(resolveLabelY(250, 200, 28, placed)).toBe(200);
    // Stacks cleanly over multiple colliding labels
    const stacked = [
      { x: 100, y: 200, hw: 28 },
      { x: 108, y: 187, hw: 28 },
    ];
    expect(resolveLabelY(105, 200, 28, stacked)).toBe(174);
  });
});
