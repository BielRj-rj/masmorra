/**
 * Static layout of the kingdom town: bounds, buildings, roads, lamps, colliders and NPC spots.
 * Phase 3 replaces these hand-written coordinates with a compiled LDtk/Tiled map (ADR-0003).
 */

export const TOWN_WIDTH = 2100,
  TOWN_HEIGHT = 3000,
  TOWN_MIN_X = -1100,
  TOWN_SPAWN = { x: 480, y: 830 };

export const TOWN_QUICK_TRAVEL_SPOT = { x: 604, y: 868 };

export const TOWN_BOX_COLLIDERS = [
  [60, 0, 1300, 410],
  [1170, 880, 1340, 990],
  [1195, 995, 1315, 1020],
  [1180, 1150, 1330, 1240],
  [955, 895, 1085, 970],
  [955, 1165, 1085, 1240],
  [66, 560, 234, 728],
  [724, 570, 896, 694],
  [90, 880, 250, 1016],
  [282, 795, 338, 815],
  [690, 860, 890, 1014],
  [160, 1218, 250, 1240],
  [240, 1272, 272, 1292],
  [166, 1262, 196, 1282],
  [892, 990, 914, 1024],
];

export const TOWN_LAKE = { x: 1160, y: 530, rx: 150, ry: 70 };

export const TOWN_GUILD_HALL = { x: 1255, y: 965 },
  TOWN_PET_SHOP = { x: 1255, y: 1235 },
  TOWN_EAST_HOUSES: TownHouse[] = [
    { x: 1020, y: 965, w: 120, h: 60, roof: '#8a4a8a', wall: '#c2a07a' },
    { x: 1020, y: 1235, w: 120, h: 60, roof: '#a8602f', wall: '#b98b5a' },
  ];

export const TOWN_ROADS = [
  [480, 400, 480, 2150, 64],
  [-950, 900, 1950, 900, 52],
  [-950, 1450, 1950, 1450, 52],
  [-950, 2000, 1950, 2000, 52],
  [1590, 700, 1590, 2130, 48],
  [-560, 1950, -560, 2000, 44],
  [110, 708, 300, 708, 42],
  [680, 708, 850, 708, 42],
  [1250, 1400, 1250, 1450, 40],
  [1830, 1395, 1830, 1450, 36],
];

export const TOWN_ELLIPSE_COLLIDERS = [
  [480, 700, 230, 140],
  [480, 2500, 650, 380],
];

export interface TownHouse {
  x: number;
  y: number;
  w: number;
  h: number;
  roof: string;
  wall: string;
}

export const TOWN_HOUSES: TownHouse[] = [
  { x: 175, y: 522, w: 130, h: 66, roof: '#2f5fa8', wall: '#c9a273' },
  { x: 790, y: 522, w: 130, h: 66, roof: '#3f8a4a', wall: '#b98b5a' },
];

export const TOWN_WELL = { x: -999, y: -999 };

export const TOWN_STREET_LAMPS = [
  [430, 600],
  [530, 600],
  [430, 930],
  [530, 930],
  [300, 790],
  [660, 790],
  [430, 1130],
  [530, 1130],
  [250, 1030],
  [710, 1030],
  [1100, 790],
  [1200, 790],
  [1100, 1040],
  [1200, 1100],
  [1100, 1270],
];

export const TOWN_BANNER_XS = [120, 300, 660, 840];

/** Town walkers wander between waypoints: index -> neighbour indexes. */
export const TOWN_WAYPOINT_GRAPH: Record<number, number[]> = {
  0: [1, 2],
  1: [0, 12],
  2: [0, 13],
  3: [12, 13, 6],
  4: [12],
  5: [13, 14],
  6: [3, 7, 8, 9],
  7: [6],
  8: [6, 15],
  9: [6, 10, 11],
  10: [9],
  11: [9, 16],
  12: [1, 3, 4],
  13: [2, 3, 5],
  14: [5, 15, 17],
  15: [14, 16, 8],
  16: [15, 11],
  17: [14],
};

export const TOWN_OBELISK = { x: 480, y: 2500 };

export const TOWN_SEA_POLYGON = [
  [1250, 3100],
  [1300, 2350],
  [1420, 2190],
  [1540, 2140],
  [1800, 2110],
  [2250, 2100],
  [2250, 3100],
];

export const TOWN_DOCK = { x0: 1560, x1: 1620, y0: 2120, y1: 2440 };

export const isOnDock = (x: number, y: number) =>
  (x > TOWN_DOCK.x0 && x < TOWN_DOCK.x1 && y > TOWN_DOCK.y0 - 30 && y < TOWN_DOCK.y1) ||
  (x > TOWN_DOCK.x0 - 60 && x < TOWN_DOCK.x1 + 60 && y > TOWN_DOCK.y1 - 40 && y < TOWN_DOCK.y1);

export const TOWN_FARM = { x0: -1000, x1: -220, y0: 1540, y1: 1950, gx: -560 };

export const TOWN_WINDMILL = { x: -820, y: 1905 },
  TOWN_BARN = { x: -830, y: 1680 },
  TOWN_GUARD_POST = { x: 300, y: 845 },
  TOWN_ARCH = { x: 480, y: 2130 },
  TOWN_QUEST_BOARD = { x: 185, y: 858 };

/** Buildings moved from their original spot: [fromX, fromY, toX, toY]. */
export const RELOCATED_BUILDINGS = {
  forge: [150, 690, 130, 640],
  stall: [810, 690, 830, 640],
  magic: [170, 985, -170, 845],
  rack: [790, 982, 1130, 790],
  board: [310, 812, TOWN_QUEST_BOARD.x, TOWN_QUEST_BOARD.y],
  work: [630, 570, 180, 1380],
  kiro: [217, 1262, 480, 2290],
} satisfies Record<string, readonly [number, number, number, number]>;

export type RelocatedBuildingId = keyof typeof RELOCATED_BUILDINGS;

export const relocationOffset = (building: RelocatedBuildingId): [number, number] => {
  const [fromX, fromY, toX, toY] = RELOCATED_BUILDINGS[building];
  return [toX - fromX, toY - fromY];
};

export const relocateBox = (building: RelocatedBuildingId, box: readonly number[]) => {
  const [dx, dy] = relocationOffset(building);
  return [box[0] + dx, box[1] + dy, box[2] + dx, box[3] + dy];
};

export const TOWN_NPC_POSITIONS = {
  ferreiro: [140, 650],
  mercador: [830, 618],
  mestre: [-170, 852],
  arena: [1130, 796],
  kiro: [480, 2290],
  pescador: [1590, 664],
  marceneiro: [180, 1395],
  capitao: [TOWN_GUARD_POST.x, TOWN_GUARD_POST.y + 30],
  brok: [TOWN_GUILD_HALL.x, TOWN_GUILD_HALL.y + 38],
};

export const TOWN_DECOR_EXCLUSION_ZONES = [
  [TOWN_WINDMILL.x, TOWN_WINDMILL.y, 130],
  [TOWN_BARN.x, TOWN_BARN.y, 150],
  [TOWN_GUARD_POST.x, TOWN_GUARD_POST.y, 110],
  [TOWN_QUEST_BOARD.x, TOWN_QUEST_BOARD.y, 60],
  [TOWN_ARCH.x, TOWN_ARCH.y, 140],
  [TOWN_OBELISK.x, TOWN_OBELISK.y, 140],
  [TOWN_WELL.x, TOWN_WELL.y, 60],
  [1590, 2120, 130],
  [130, 600, 150],
  [830, 600, 150],
  [-170, 790, 140],
  [1130, 770, 170],
  [180, 1340, 150],
  [-650, 1360, 120],
  [-250, 1360, 130],
  [820, 1360, 110],
  [TOWN_GUILD_HALL.x, TOWN_GUILD_HALL.y - 40, 150],
  [TOWN_PET_SHOP.x, TOWN_PET_SHOP.y - 40, 130],
  [480, 2300, 110],
];

export const TOWN_DOORS: Record<string, { x: number; y: number; n: string }> = {
  taverna: { x: 175, y: 530, n: 'Taverna do Javali' },
  casa: { x: 790, y: 530, n: 'Sua casa' },
  ferraria: { x: 130, y: 682, n: 'Ferraria do Borin' },
};

/** Town NPCs who live inside a building: they are met through its door. */
export const NPC_HOMES: Record<string, string> = { ferreiro: 'ferraria' };

/** Portal to each world in the portal plaza. */
export interface WorldPortal {
  /** World number (1-10). */
  w: number;
  x: number;
  y: number;
}

export const WORLD_PORTALS: WorldPortal[] = Array.from({ length: 10 }, (_, i) => ({
  w: i + 1,
  x: 130 + (i % 5) * 175,
  y: i < 5 ? 1210 : 1440,
}));
