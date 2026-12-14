import { describe, expect, it } from 'vitest';
import { abLvOf, atEff, atFx, xpFor } from '@client/data/classes';
import { itxt, ival, type ItemRecord } from '@client/data/items';
import { createFixedStepController } from '@client/game/loop';

describe('client/data/classes & items', () => {
  it('computes diminishing attribute returns accurately', () => {
    expect(atEff(0)).toBe(0);
    expect(atEff(100)).toBe(50);
    const fx = atFx({ dan: 100, vid: 100, def: 100 });
    expect(fx.dmg).toBeCloseTo(0.5, 6);
    expect(fx.hp).toBeCloseTo(0.6, 6);
    expect(fx.arm).toBeCloseTo(0.125, 6);
  });

  it('scales XP curve monotonically and caps ability level at 5', () => {
    expect(xpFor(1)).toBe(0);
    expect(xpFor(2)).toBe(40);
    expect(xpFor(10)).toBeGreaterThan(xpFor(5));
    expect(abLvOf(1)).toBe(1);
    expect(abLvOf(5)).toBe(2);
    expect(abLvOf(99)).toBe(5);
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
    const dmg = ival(sword, 'dmg');
    expect(dmg).toBeCloseTo(0.06 * 1.5 * 2.4 * 1.3 * 1.1, 6);
    expect(itxt(sword)).toContain('Dano +');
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
