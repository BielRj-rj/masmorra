/**
 * Shapes built by the untyped runtime (`runtime.ts`) that are not modelled yet.
 * Each alias becomes a real interface when the code that creates it leaves the runtime,
 * so the remaining typing debt stays visible and greppable in one place.
 */
type NotModelledYet = any;

/** Account save: coins, per-class progress, characters, quests. */
export type SaveData = NotModelledYet;
/** Hero inside a dungeon or open-world run: stats, abilities, cooldowns, position. */
export type RunHero = NotModelledYet;
export type Enemy = NotModelledYet;
/** Rooms, corridors and decorations of the level being played. */
export type LevelMap = NotModelledYet;
/** Short-lived world objects: projectiles, pickups, particles, zones and similar. */
export type WorldObject = NotModelledYet;
