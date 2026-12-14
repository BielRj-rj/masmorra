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
/** A room of a run level (dungeon room or open-world zone cell): bounds, links, spawn bookkeeping. */
export type LevelRoom = NotModelledYet;
/** A corridor joining two dungeon rooms. */
export type LevelCorridor = NotModelledYet;
/** Something placed on a level map: decor, landmark, lair, camp, sub-area entrance. */
export type MapFeature = NotModelledYet;
/** Equipment item: slot, rarity, level and stats. */
export type Item = NotModelledYet;
/** Per-class progress inside the save: coins, upgrades, inventory, equipment, xp. */
export type ClassSave = NotModelledYet;
/** Run snapshot stored in localStorage so a closed tab can resume the run. */
export type SavedRun = NotModelledYet;
/** Short-lived world objects: projectiles, pickups, particles, zones and similar. */
export type WorldObject = NotModelledYet;
