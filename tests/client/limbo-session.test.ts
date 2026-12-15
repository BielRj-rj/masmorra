import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { damageEnemy } from '../../src/client/combat/damage';
import { getSkillLoadout } from '../../src/client/combat/active-skills';
import { cursorAim } from '../../src/client/combat/hero-aim';
import { currentRun } from '../../src/client/game/current-run';
import { attackInput } from '../../src/client/game/input-state';
import { session } from '../../src/client/game/session';
import { stepCombatSimulation } from '../../src/client/game/simulation-step';
import { netSession } from '../../src/client/net/net-session';
import { view } from '../../src/client/render/view';
import {
  canSeeLimboPortal,
  clearLimboArena,
  configureLimboHero,
  enterLimbo,
  equipLimboActiveSkill,
  exitLimbo,
  getLimboDummySnapshot,
  grantLimboCard,
  isInLimbo,
  killAllLimboEnemies,
  resetLimboCooldowns,
  spawnLimboEnemies,
} from '../../src/client/limbo/limbo-session';

function resetTestState(): void {
  session.heroClass = 'mago';
  session.world = 2;
  session.mode = 'open';
  session.screen = 'menu';
  session.save = {
    coins: 120,
    up: { vida: 0, dano: 0, vel: 0, ima: 0 },
    mundo: 2,
    cl: {
      mago: {
        coins: 500,
        xp: 350,
        up: { vida: 1, dano: 1, vel: 0, ima: 0 },
        inv: [],
        eq: { arma: null, armadura: null, amuleto: null },
        sk: { own: ['meteoro'], eq: ['meteoro', null, null] },
      },
    },
  };
  netSession.role = 'player';
}

describe('Limbo sandbox session (World 0)', () => {
  beforeEach(() => {
    resetTestState();
  });

  afterEach(() => {
    if (isInLimbo()) exitLimbo();
  });

  it('shows Portal 0 only for accounts with admin role (debug.tools)', () => {
    netSession.role = 'player';
    expect(canSeeLimboPortal()).toBe(false);
    netSession.role = 'mod';
    expect(canSeeLimboPortal()).toBe(false);
    netSession.role = 'admin';
    expect(canSeeLimboPortal()).toBe(true);
  });

  it('enters World 0 with default training dummies and restores session on exit without mutating save', () => {
    const saveBefore = JSON.stringify(session.save);

    enterLimbo();

    expect(isInLimbo()).toBe(true);
    expect(session.world).toBe(0);
    expect(session.mode).toBe('limbo');
    expect(session.screen).toBe('play');
    expect(currentRun.player).toBeTruthy();
    expect(currentRun.enemies.filter((e) => e.dummy).length).toBeGreaterThanOrEqual(2);
    expect(currentRun.exitPortal).toBeTruthy();

    exitLimbo();

    expect(isInLimbo()).toBe(false);
    expect(session.heroClass).toBe('mago');
    expect(session.world).toBe(2);
    expect(session.mode).toBe('open');
    expect(JSON.stringify(session.save)).toBe(saveBefore);
  });

  it('keeps training dummies alive with infinite HP and tracks DPS + last hit', () => {
    enterLimbo();
    const dummy = currentRun.enemies.find((e) => e.dummy)!;
    expect(dummy).toBeDefined();

    damageEnemy(dummy, 999_999, 10);

    expect(dummy.dead).toBeFalsy();
    expect(dummy.hp).toBe(dummy.maxHp);
    const snap = getLimboDummySnapshot(dummy.id);
    expect(snap.hitCount).toBe(1);
    expect(snap.lastHit).toBeGreaterThan(0);
    expect(snap.dps).toBeGreaterThan(0);
  });

  it('spawns normal/elite/boss enemies and kills/clears them without writing to save', () => {
    enterLimbo();
    const saveBefore = JSON.stringify(session.save);

    const spawned = spawnLimboEnemies({ world: 3, type: 'esq', rarity: 'elite', count: 3 });
    expect(spawned).toHaveLength(3);
    expect(spawned.every((e) => e.elite && !e.dummy)).toBe(true);

    const killed = killAllLimboEnemies();
    expect(killed).toBe(3);
    // Training dummies survive killAll
    expect(currentRun.enemies.filter((e) => e.dummy && !e.dead).length).toBeGreaterThanOrEqual(2);
    expect(JSON.stringify(session.save)).toBe(saveBefore);

    clearLimboArena(false);
    expect(currentRun.enemies).toHaveLength(0);
  });

  it('customizes hero class, subclass, level, cards, active skills and cooldowns without touching ClassSave', () => {
    enterLimbo();
    const saveBefore = JSON.stringify(session.save);

    configureLimboHero({ cls: 'arqueiro', subclassId: 'pistoleiro', level: 25 });
    expect(currentRun.player.cls).toBe('arqueiro');
    expect(currentRun.player.lvl).toBe(25);
    expect(currentRun.player.ab.pistola).toBeGreaterThan(0);

    expect(grantLimboCard('forca2')).toBe(true);
    expect(currentRun.player.taken.forca2).toBe(1);

    equipLimboActiveSkill(1, 'perfura');
    expect(getSkillLoadout().eq[1]).toBe('perfura');

    currentRun.player.skc = [12, 8, 5];
    currentRun.player.dashCd = 3;
    resetLimboCooldowns();
    expect(currentRun.player.skc).toEqual([0, 0, 0]);
    expect(currentRun.player.dashCd).toBe(0);

    // Exiting restores original hero class and leaves save completely untouched
    exitLimbo();
    expect(session.heroClass).toBe('mago');
    expect(JSON.stringify(session.save)).toBe(saveBefore);
  });

  it('fires the hero signature basic attack when holding left-click attack input in Limbo', () => {
    view.width = 1280;
    view.height = 720;
    view.zoom = 1;
    enterLimbo();
    cursorAim.active = true;
    cursorAim.screenX = 640;
    cursorAim.screenY = 240;
    attackInput.on = true;
    try {
      stepCombatSimulation(0.05);
      const fired =
        currentRun.projectiles.length > 0 ||
        currentRun.effects.length > 0 ||
        currentRun.enemies.some((e) => e.dummy && getLimboDummySnapshot(e.id).hitCount > 0);
      expect(fired).toBe(true);
    } finally {
      attackInput.on = false;
      cursorAim.active = false;
    }
  });
});
