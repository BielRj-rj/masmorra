import { describe, expect, it } from 'vitest';
import { stepRunHeroMovement, type RunHeroBody } from '@client/world/run-hero-movement';

const openField = (): boolean => false;

function makeHero(x = 100, y = 100): RunHeroBody {
  return { x, y, r: 12, spd: 180, dashT: 0, moving: false, fa: 0, face: 1 };
}

describe('stepRunHeroMovement (combat runs, 360 degrees)', () => {
  it('walks diagonally at the same speed as cardinally', () => {
    const cardinal = makeHero();
    const diagonal = makeHero();

    stepRunHeroMovement(cardinal, 1, 0, 0.5, openField);
    stepRunHeroMovement(diagonal, 1, 1, 0.5, openField);

    expect(Math.hypot(cardinal.x - 100, cardinal.y - 100)).toBeCloseTo(90, 5);
    expect(Math.hypot(diagonal.x - 100, diagonal.y - 100)).toBeCloseTo(90, 5);
  });
});

describe('stepRunHeroMovement corner sliding', () => {
  it('slides along a wall when walking diagonally into it', () => {
    const hero = makeHero(100, 195);
    const southWall = (_x: number, y: number): boolean => y > 200;

    stepRunHeroMovement(hero, 1, 1, 0.5, southWall);

    expect(hero.x).toBeGreaterThan(150);
    expect(hero.y).toBeLessThanOrEqual(200);
    expect(hero.moving).toBe(true);
  });

  it('walks up to a flat wall and stops there without drifting sideways', () => {
    const hero = makeHero(100, 150);
    const southWall = (_x: number, y: number): boolean => y > 200;

    for (let tick = 0; tick < 60; tick++) stepRunHeroMovement(hero, 0, 1, 1 / 60, southWall);

    expect(hero.y).toBeGreaterThan(199);
    expect(hero.y).toBeLessThanOrEqual(200);
    expect(Math.abs(hero.x - 100)).toBeLessThan(1);
    expect(hero.moving).toBe(false);
  });

  it('walks around a tree trunk instead of sticking when pushing straight into it off-centre', () => {
    // Open World south tree line: elliptic trunk footprint like isWalkable's obstacle test
    const trunk = { x: 300, y: 300, rx: 40, ry: 24 };
    const insideTrunk = (x: number, y: number): boolean => ((x - trunk.x) / trunk.rx) ** 2 + ((y - trunk.y) / trunk.ry) ** 2 < 1;
    const hero = makeHero(310, 270);

    for (let tick = 0; tick < 120; tick++) stepRunHeroMovement(hero, 0, 1, 1 / 60, insideTrunk);

    expect(hero.y).toBeGreaterThan(trunk.y + trunk.ry);
    expect(insideTrunk(hero.x, hero.y)).toBe(false);
  });

  it('lets the dash own the hero while it lasts', () => {
    const hero = makeHero();
    hero.dashT = 0.1;

    stepRunHeroMovement(hero, 1, 0, 0.5, openField);

    expect(hero.x).toBe(100);
    expect(hero.moving).toBe(false);
  });
});
