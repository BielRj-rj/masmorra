/**
 * Sandbox lifecycle and dev tools for World 0 (Limbo dos Portais).
 * Guarantees strict save isolation: nothing performed inside World 0 mutates
 * `session.save`, `ClassSave`, quest counters or localStorage runs.
 */

import type { HeroClassId } from '@shared/types';
import {
  ABILITY_CARDS,
  ACTIVE_SKILLS_BY_CLASS,
  SUBCLASSES_BY_CLASS,
  findActiveSkill,
} from '../data/abilities';
import { abilityLevelFromHeroLevel } from '../data/classes';
import { ENEMY_STATS, WORLD_BOSSES, WORLD_ENEMY_ROSTERS } from '../data/enemies';
import { CLASS_BASE_STATS } from '../data/progression';
import { ensureSpriteLoaded } from '../render/lpc-sprites';
import { view } from '../render/view';
import { clock } from '../game/clock';
import { currentRun } from '../game/current-run';
import type { Enemy, RunHero } from '../game/legacy-types';
import { session } from '../game/session';
import { SHARED_STAT_CARDS, CLASS_UPGRADE_CARDS, type UpgradeCard } from '../game/upgrade-cards';
import { netSession } from '../net/net-session';
import {
  LIMBO_ARENA_ROOM,
  LIMBO_DEFAULT_DUMMIES,
  LIMBO_EXIT_PORTAL_POS,
  LIMBO_HERO_SPAWN,
  clampLimboTimeScale,
  createDummyDpsTracker,
  type DummyDpsSnapshot,
  type DummyDpsTracker,
} from './limbo-arena';
import { TAU } from '@shared/math';

export interface SandboxSkillLoadout {
  own: string[];
  eq: (string | null)[];
}

export interface LimboPanelHooks {
  onEnter?: () => void;
  onExit?: () => void;
  onChange?: () => void;
}

export interface LimboSpawnOptions {
  world: number;
  type: string;
  rarity: 'normal' | 'elite' | 'boss';
  count: number;
}

export interface LimboHeroConfig {
  cls?: HeroClassId;
  subclassId?: string | null;
  level?: number;
}

const EMPTY_DPS: DummyDpsSnapshot = { dps: 0, lastHit: 0, totalDamage: 0, hitCount: 0 };

const state = {
  active: false,
  timeScale: 1,
  savedHeroClass: null as HeroClassId | null,
  savedWorld: 1,
  savedMode: 'hist',
  subclassId: null as string | null,
  sandboxSkills: { own: [], eq: [null, null, null] } as SandboxSkillLoadout,
  dummyTrackers: new Map<number, DummyDpsTracker>(),
  hooks: {} as LimboPanelHooks,
};

export function isInLimbo(): boolean {
  return state.active;
}

/** Portal 0 in the Praça dos Portais is shown only to accounts with `debug.tools` (admin). */
export function canSeeLimboPortal(): boolean {
  return netSession.role === 'admin';
}

export function getLimboTimeScale(): number {
  return state.active ? state.timeScale : 1;
}

export function setLimboTimeScale(scale: number): number {
  state.timeScale = clampLimboTimeScale(scale);
  state.hooks.onChange?.();
  return state.timeScale;
}

export function getLimboSkillLoadout(): SandboxSkillLoadout {
  return state.sandboxSkills;
}

export function getLimboSubclassId(): string | null {
  return state.subclassId;
}

export function setLimboPanelHooks(hooks: LimboPanelHooks): void {
  state.hooks = { ...state.hooks, ...hooks };
}

function defaultSandboxSkillsForClass(cls: HeroClassId): SandboxSkillLoadout {
  const classSkills = ACTIVE_SKILLS_BY_CLASS[cls] ?? [];
  const own = classSkills.map((s) => s[0]);
  return {
    own,
    eq: [own[0] ?? null, own[1] ?? null, own[2] ?? null],
  };
}

function buildSandboxHero(cls: HeroClassId, level: number, subclassId: string | null): RunHero {
  const safeLevel = Math.max(1, Math.min(99, Math.round(level || 1)));
  const B = CLASS_BASE_STATS[cls];
  const hero: RunHero = {
    x: currentRun.player ? currentRun.player.x : LIMBO_HERO_SPAWN.x,
    y: currentRun.player ? currentRun.player.y : LIMBO_HERO_SPAWN.y,
    r: 13,
    cls,
    maxHp: B[0] * (1 + 0.06 * (safeLevel - 1)),
    hp: 0,
    spd: B[1],
    dmg: 1 + 0.05 * (safeLevel - 1),
    cd: 1,
    area: 1,
    proj: 0,
    pierce: 0,
    magnet: 90,
    regen: B[5],
    armor: B[2],
    crit: B[3],
    critMul: 2,
    dashMul: 1,
    shield: 0,
    xpMul: 1,
    ls: 0,
    lvl: safeLevel,
    xp: 0,
    ab: {},
    t: {},
    taken: {},
    face: 1,
    fa: 0,
    moving: false,
    spin: 0,
    spinTick: 0,
    hurt: 0,
    evo: {},
    dashCd: 0,
    dashT: 0,
    skc: [0, 0, 0],
    limboSubAb: null,
  };

  const subclass = subclassId
    ? (SUBCLASSES_BY_CLASS[cls] ?? []).find((s) => s.id === subclassId) ?? null
    : null;
  if (subclass) {
    subclass.mod(hero);
    hero.limboSubAb = subclass.ab;
  }

  const signatureKey = subclass ? subclass.ab : B[4];
  hero.ab[signatureKey] = abilityLevelFromHeroLevel(safeLevel);
  hero.t[signatureKey] = 0;
  hero.hp = hero.maxHp;
  return hero;
}

/** Enters World 0 (Limbo dos Portais) in strict sandbox mode without altering any saved progress. */
export function enterLimbo(): void {
  if (!state.active) {
    state.savedHeroClass = session.heroClass;
    state.savedWorld = session.world;
    state.savedMode = session.mode;
  }

  const cls: HeroClassId = session.heroClass || 'mago';
  state.active = true;
  state.timeScale = 1;
  state.subclassId = null;
  state.sandboxSkills = defaultSandboxSkillsForClass(cls);
  state.dummyTrackers.clear();

  session.world = 0;
  session.mode = 'limbo';
  session.screen = 'play';
  clock.time = 0;

  currentRun.player = null;
  currentRun.player = buildSandboxHero(cls, 10, null);
  currentRun.player.x = LIMBO_HERO_SPAWN.x;
  currentRun.player.y = LIMBO_HERO_SPAWN.y;
  view.camera.x = LIMBO_HERO_SPAWN.x;
  view.camera.y = LIMBO_HERO_SPAWN.y;

  currentRun.levelMap = {
    rooms: [{ ...LIMBO_ARENA_ROOM }],
    cors: [],
    cur: 0,
    dec: [],
    tor: [],
    open: false,
    limbo: true,
  };
  currentRun.isExploration = false;
  currentRun.subArea = null;
  currentRun.awaitingIntro = false;
  currentRun.enemies = [];
  currentRun.boss = null;
  currentRun.minions = [];
  currentRun.projectiles = [];
  currentRun.enemyProjectiles = [];
  currentRun.pickups = [];
  currentRun.hazardZones = [];
  currentRun.telegraphs = [];
  currentRun.delayedStrikes = [];
  currentRun.shockwaves = [];
  currentRun.boulders = [];
  currentRun.effects = [];
  currentRun.impactEffects = [];
  currentRun.particles = [];
  currentRun.damageNumbers = [];
  currentRun.corpses = [];
  currentRun.dashGhosts = [];
  currentRun.phase = 1;
  currentRun.phaseTime = 0;
  currentRun.isBossPhase = false;
  currentRun.bossSpawned = false;
  currentRun.enemyQuota = 0;
  currentRun.spawnTimer = 9999;
  currentRun.clearTimer = 0;
  currentRun.kills = 0;
  currentRun.coins = 0;
  currentRun.pendingLevelUps = 0;
  currentRun.luckyChests = 0;
  currentRun.cardOffer = [];
  currentRun.damageBySource = {};
  currentRun.damageLogSeconds = 0;
  currentRun.exitPortal = {
    x: LIMBO_EXIT_PORTAL_POS.x,
    y: LIMBO_EXIT_PORTAL_POS.y,
    t: 1,
    limboExit: true,
  };

  for (const d of LIMBO_DEFAULT_DUMMIES) {
    spawnLimboDummy(d.x, d.y, d.label);
  }

  state.hooks.onEnter?.();
}

/** Exits World 0 cleanly and restores the player's pre-Limbo session without saving sandbox data. */
export function exitLimbo(): void {
  if (!state.active) return;

  state.active = false;
  state.timeScale = 1;
  state.subclassId = null;
  state.dummyTrackers.clear();

  if (state.savedHeroClass) session.heroClass = state.savedHeroClass;
  session.world = state.savedWorld || 1;
  session.mode = state.savedMode || 'hist';
  session.screen = 'menu';

  currentRun.player = null;
  currentRun.enemies = [];
  currentRun.boss = null;
  currentRun.minions = [];
  currentRun.projectiles = [];
  currentRun.enemyProjectiles = [];
  currentRun.pickups = [];
  currentRun.hazardZones = [];
  currentRun.telegraphs = [];
  currentRun.delayedStrikes = [];
  currentRun.shockwaves = [];
  currentRun.boulders = [];
  currentRun.effects = [];
  currentRun.impactEffects = [];
  currentRun.particles = [];
  currentRun.damageNumbers = [];
  currentRun.corpses = [];
  currentRun.dashGhosts = [];
  currentRun.exitPortal = null;

  state.hooks.onExit?.();
}

/** Spawns a stationary training dummy with infinite HP and live DPS tracking. */
export function spawnLimboDummy(x?: number, y?: number, label = 'Boneco de Treino'): Enemy {
  const px = x ?? (currentRun.player ? currentRun.player.x + 110 : LIMBO_HERO_SPAWN.x + 110);
  const py = y ?? (currentRun.player ? currentRun.player.y - 40 : LIMBO_HERO_SPAWN.y - 80);
  const clampedX = Math.max(80, Math.min(LIMBO_ARENA_ROOM.w - 80, px));
  const clampedY = Math.max(120, Math.min(LIMBO_ARENA_ROOM.h - 100, py));

  const id = currentRun.nextEnemyId++;
  const dummy: Enemy = {
    id,
    type: 'dummy',
    dummy: true,
    dummyLabel: label,
    x: clampedX,
    y: clampedY,
    r: 20,
    hp: 1_000_000,
    maxHp: 1_000_000,
    spd: 0,
    dmg: 0,
    xp: 0,
    lv: 1,
    elite: false,
    boss: false,
    hitCd: 0,
    slow: 0,
    stun: 0,
    flash: 0,
    kx: 0,
    ky: 0,
    orbCd: 0,
    thorn: 0,
    atk: 9999,
    atk2: 9999,
    atk3: 9999,
    wind: 0,
    spT: 0.25,
    hgt: 54,
  };

  state.dummyTrackers.set(id, createDummyDpsTracker(5));
  currentRun.enemies.push(dummy);
  state.hooks.onChange?.();
  return dummy;
}

export function recordLimboDummyHit(enemy: Enemy, damage: number): void {
  let tracker = state.dummyTrackers.get(enemy.id);
  if (!tracker) {
    tracker = createDummyDpsTracker(5);
    state.dummyTrackers.set(enemy.id, tracker);
  }
  tracker.recordHit(damage, clock.time);
  enemy.hp = enemy.maxHp;
}

export function getLimboDummySnapshot(enemyId: number): DummyDpsSnapshot {
  const tracker = state.dummyTrackers.get(enemyId);
  return tracker ? tracker.snapshot(clock.time) : EMPTY_DPS;
}

export function resetLimboDummyMetrics(): void {
  for (const tracker of state.dummyTrackers.values()) {
    tracker.reset();
  }
  currentRun.damageBySource = {};
  currentRun.damageLogSeconds = 0;
  state.hooks.onChange?.();
}

/** Spawns enemies from any world (1..10) as normal, elite or boss around the hero inside World 0. */
export function spawnLimboEnemies(opts: LimboSpawnOptions): Enemy[] {
  if (!state.active) return [];
  const world = Math.max(1, Math.min(10, Math.round(opts.world || 1)));
  const count = opts.rarity === 'boss' ? 1 : Math.max(1, Math.min(30, Math.round(opts.count || 1)));
  const isBoss = opts.rarity === 'boss';
  const isElite = opts.rarity === 'elite';

  const enemyType = isBoss
    ? (opts.type === 'lich' ? 'lich' : 'golem')
    : ENEMY_STATS[opts.type as keyof typeof ENEMY_STATS]
      ? opts.type
      : (WORLD_ENEMY_ROSTERS[world]?.[0] ?? 'esq');

  try {
    ensureSpriteLoaded(enemyType);
    if (isBoss) {
      const b = WORLD_BOSSES[world] || WORLD_BOSSES[1];
      ensureSpriteLoaded(enemyType === 'golem' ? b.mini : b.fin);
    }
  } catch {
    // Headless environment without Image loader
  }

  const baseStats = ENEMY_STATS[enemyType as keyof typeof ENEMY_STATS] || ENEMY_STATS.esq;
  const worldScale = Math.pow(1.24, Math.max(0, (world - 1) * 4));
  const dmgScale = Math.pow(1.09, Math.max(0, (world - 1) * 4));
  const anchorX = currentRun.player ? currentRun.player.x : LIMBO_HERO_SPAWN.x;
  const anchorY = currentRun.player ? currentRun.player.y : LIMBO_HERO_SPAWN.y;

  const created: Enemy[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / Math.max(1, count)) * TAU - Math.PI / 2;
    const dist = isBoss ? 220 : 150 + (i % 3) * 38;
    const x = Math.max(90, Math.min(LIMBO_ARENA_ROOM.w - 90, anchorX + Math.cos(angle) * dist));
    const y = Math.max(130, Math.min(LIMBO_ARENA_ROOM.h - 110, anchorY + Math.sin(angle) * dist));
    const lv = 1 + (world - 1) * 8 + (isElite ? 2 : isBoss ? 4 : 0);

    const enemy: Enemy = {
      id: currentRun.nextEnemyId++,
      type: enemyType,
      x,
      y,
      r: baseStats.r * (isElite ? 1.5 : 1),
      hp: isBoss
        ? baseStats.hp * worldScale * 0.55
        : baseStats.hp * worldScale * 2.5 * (isElite ? 6 : 1),
      maxHp: 0,
      spd: baseStats.spd,
      dmg: baseStats.dmg * dmgScale * (isBoss ? 1 : 1.35),
      xp: baseStats.xp,
      lv,
      elite: isElite,
      boss: isBoss,
      hitCd: 0,
      slow: 0,
      stun: 0,
      flash: 0,
      kx: 0,
      ky: 0,
      orbCd: 0,
      thorn: 0,
      atk: 1.5,
      atk2: 6,
      atk3: 4,
      wind: 0,
      spT: 0.45,
    };
    if (isBoss) {
      const b = WORLD_BOSSES[world] || WORLD_BOSSES[1];
      enemy.spr = enemyType === 'golem' ? b.mini : b.fin;
      enemy.bname = enemyType === 'golem' ? b.mn : b.fn;
      currentRun.boss = enemy;
    }
    enemy.maxHp = enemy.hp;
    currentRun.enemies.push(enemy);
    created.push(enemy);
  }

  state.hooks.onChange?.();
  return created;
}

/** Kills every non-dummy enemy currently in the Limbo arena. Returns how many were killed. */
export function killAllLimboEnemies(): number {
  if (!state.active) return 0;
  let killed = 0;
  for (const e of currentRun.enemies) {
    if (!e.dead && !e.dummy) {
      e.dead = true;
      killed++;
    }
  }
  currentRun.enemies = currentRun.enemies.filter((e) => !e.dead);
  currentRun.boss = null;
  currentRun.enemyProjectiles = [];
  currentRun.telegraphs = [];
  currentRun.shockwaves = [];
  state.hooks.onChange?.();
  return killed;
}

/** Clears enemies, projectiles and hazards from the Limbo arena. Optionally keeps training dummies. */
export function clearLimboArena(keepDummies = true): void {
  if (!state.active) return;
  if (keepDummies) {
    currentRun.enemies = currentRun.enemies.filter((e) => e.dummy && !e.dead);
  } else {
    currentRun.enemies = [];
    state.dummyTrackers.clear();
  }
  currentRun.boss = null;
  currentRun.minions = [];
  currentRun.projectiles = [];
  currentRun.enemyProjectiles = [];
  currentRun.pickups = [];
  currentRun.hazardZones = [];
  currentRun.telegraphs = [];
  currentRun.delayedStrikes = [];
  currentRun.shockwaves = [];
  currentRun.boulders = [];
  state.hooks.onChange?.();
}

/** Rebuilds the sandbox hero on the fly with any class, subclass and level without touching `session.save`. */
export function configureLimboHero(config: LimboHeroConfig): void {
  if (!state.active || !currentRun.player) return;
  const nextClass: HeroClassId = config.cls ?? (currentRun.player.cls as HeroClassId);
  const classChanged = nextClass !== currentRun.player.cls;
  const nextSub =
    config.subclassId !== undefined
      ? config.subclassId
      : classChanged
        ? null
        : state.subclassId;
  const nextLevel = config.level ?? currentRun.player.lvl;

  session.heroClass = nextClass;
  state.subclassId = nextSub;
  if (classChanged) {
    state.sandboxSkills = defaultSandboxSkillsForClass(nextClass);
  }

  const prevX = currentRun.player.x;
  const prevY = currentRun.player.y;
  const hero = buildSandboxHero(nextClass, nextLevel, nextSub);
  hero.x = prevX;
  hero.y = prevY;
  currentRun.player = hero;

  state.hooks.onChange?.();
}

function findUpgradeCard(cardId: string, cls: string): UpgradeCard | null {
  const shared = SHARED_STAT_CARDS.find((c) => c.id === cardId);
  if (shared) return shared;
  const classPool = CLASS_UPGRADE_CARDS[cls]?.st ?? [];
  return classPool.find((c) => c.id === cardId) ?? null;
}

/** Grants any ability card or stat upgrade card immediately to the Limbo hero. */
export function grantLimboCard(cardId: string): boolean {
  if (!state.active || !currentRun.player) return false;
  if (ABILITY_CARDS[cardId]) {
    currentRun.player.ab[cardId] = (currentRun.player.ab[cardId] || 0) + 1;
    if (currentRun.player.t[cardId] == null) currentRun.player.t[cardId] = 0.2;
    state.hooks.onChange?.();
    return true;
  }
  const statCard = findUpgradeCard(cardId, currentRun.player.cls);
  if (statCard && statCard.a) {
    statCard.a(currentRun.player);
    currentRun.player.taken[statCard.id] = (currentRun.player.taken[statCard.id] || 0) + 1;
    state.hooks.onChange?.();
    return true;
  }
  return false;
}

/** Equips any active skill into slot 0..2 (Q/E/R) inside the Limbo sandbox loadout. */
export function equipLimboActiveSkill(slotIndex: number, skillId: string | null): void {
  if (!state.active || slotIndex < 0 || slotIndex > 2) return;
  if (skillId && !findActiveSkill(skillId)) return;
  if (skillId && !state.sandboxSkills.own.includes(skillId)) {
    state.sandboxSkills.own.push(skillId);
  }
  state.sandboxSkills.eq[slotIndex] = skillId;
  state.hooks.onChange?.();
}

/** Resets all active skill cooldowns, dash cooldown, auto-ability timers and restores HP to 100%. */
export function resetLimboCooldowns(): void {
  if (!state.active || !currentRun.player) return;
  currentRun.player.skc = [0, 0, 0];
  currentRun.player.dashCd = 0;
  currentRun.player.hp = currentRun.player.maxHp;
  for (const key in currentRun.player.t) {
    currentRun.player.t[key] = 0;
  }
  state.hooks.onChange?.();
}
