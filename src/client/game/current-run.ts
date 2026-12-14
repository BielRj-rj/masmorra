import type { Enemy, LevelMap, RunHero, WorldObject } from './legacy-types';

/** Everything that exists only while a dungeon or open-world run is being played. */
export interface RunState {
  player: RunHero;
  levelMap: LevelMap;
  /** True in open-world exploration (fog and line of sight), false in closed dungeon rooms. */
  isExploration: boolean;
  /** Cave entered from the open world; keeps the outside run state stashed until the hero returns. */
  subArea: WorldObject | null;
  /** The run was just started: the next "continue" shows the first phase instead of advancing. */
  awaitingIntro: boolean;

  enemies: Enemy[];
  boss: Enemy | null;
  minions: WorldObject[];
  projectiles: WorldObject[];
  enemyProjectiles: WorldObject[];
  /** Gems, ore, items and chests waiting to be collected. */
  pickups: WorldObject[];
  /** Ground hazards such as poison clouds. */
  hazardZones: WorldObject[];
  /** Attack telegraphs shown before enemy hits land. */
  telegraphs: WorldObject[];
  /** Area strikes that land after a delay (meteors, pillars). */
  delayedStrikes: WorldObject[];
  shockwaves: WorldObject[];
  boulders: WorldObject[];
  exitPortal: WorldObject | null;

  effects: WorldObject[];
  impactEffects: WorldObject[];
  particles: WorldObject[];
  damageNumbers: WorldObject[];
  corpses: WorldObject[];
  /** Afterimages left by the hero's dash. */
  dashGhosts: WorldObject[];

  phase: number;
  phaseTime: number;
  isBossPhase: boolean;
  bossSpawned: boolean;
  bossTimer: number;
  /** Enemies the current phase still has to spawn. */
  enemyQuota: number;
  spawnTimer: number;
  clearTimer: number;
  nextEnemyId: number;

  kills: number;
  coins: number;
  pendingLevelUps: number;
  /** Level-up chests earned that upgrade the next card offer. */
  luckyChests: number;
  cardOffer: WorldObject[];
  /** Item level used for the next drop. */
  dropLevel: number;

  /** Ability currently dealing damage, for the damage log. */
  damageSource: string | null;
  damageBySource: Record<string, number>;
  damageLogSeconds: number;
}

export const currentRun: RunState = {
  player: null,
  levelMap: { rooms: [], cors: [], cur: 0, dec: [], tor: [] },
  isExploration: false,
  subArea: null,
  awaitingIntro: false,

  enemies: [],
  boss: null,
  minions: [],
  projectiles: [],
  enemyProjectiles: [],
  pickups: [],
  hazardZones: [],
  telegraphs: [],
  delayedStrikes: [],
  shockwaves: [],
  boulders: [],
  exitPortal: null,

  effects: [],
  impactEffects: [],
  particles: [],
  damageNumbers: [],
  corpses: [],
  dashGhosts: [],

  phase: 1,
  phaseTime: 0,
  isBossPhase: false,
  bossSpawned: false,
  bossTimer: 0,
  enemyQuota: 0,
  spawnTimer: 0,
  clearTimer: 0,
  nextEnemyId: 0,

  kills: 0,
  coins: 0,
  pendingLevelUps: 0,
  luckyChests: 0,
  cardOffer: [],
  dropLevel: 1,

  damageSource: '',
  damageBySource: {},
  damageLogSeconds: 0,
};
