/** Builds and caches SpatialHashGrid<MapCollider> spaces for the town, interior rooms and world zones. */

import { SpatialHashGrid } from '@shared/spatial-hash';
import type { MapCollider, RectCollider } from '@shared/types';
import type { InteriorRoom } from './rooms';
import { isInSea } from './town-collision';
import {
  isOnDock,
  TOWN_BOX_COLLIDERS,
  TOWN_HEIGHT,
  TOWN_LAKE,
  TOWN_MIN_X,
  TOWN_OBELISK,
  TOWN_WIDTH,
  WORLD_PORTALS,
} from './town-layout';
import { TOWN_NPCS } from './town-npcs';
import { townScene } from './town-state';
import type { ZoneMap } from './zone-map';

export interface ColliderSpace {
  grid: SpatialHashGrid<MapCollider>;
  bounds: RectCollider;
  extraBlocked?: (x: number, y: number) => boolean;
}

let cachedTownSpace: ColliderSpace | null = null;
let cachedBoxesLen = -1;
let cachedTreesLen = -1;
let cachedPortalsLen = -1;
let cachedLakeX = NaN;
let cachedLakeY = NaN;

const roomSpaces = new WeakMap<InteriorRoom, ColliderSpace>();
const zoneSpaces = new WeakMap<ZoneMap, ColliderSpace>();

function addEllipseAsCircles(
  grid: SpatialHashGrid<MapCollider>,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  count: number,
): void {
  const halfSpan = Math.max(0, rx - ry);
  for (let i = 0; i < count; i++) {
    const ratio = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
    const x = cx + ratio * halfSpan;
    const r = Math.max(12, ry * Math.sqrt(Math.max(0.25, 1 - ratio * ratio * 0.45)));
    grid.insertCollider({ kind: 'circle', x, y: cy, r });
  }
}

/** Returns the cached spatial-hash collider space for the main town, rebuilding only when layout changes. */
export function getTownColliderSpace(): ColliderSpace {
  if (
    cachedTownSpace &&
    cachedBoxesLen === TOWN_BOX_COLLIDERS.length &&
    cachedTreesLen === townScene.trees.length &&
    cachedPortalsLen === WORLD_PORTALS.length &&
    cachedLakeX === TOWN_LAKE.x &&
    cachedLakeY === TOWN_LAKE.y
  ) {
    return cachedTownSpace;
  }

  const grid = new SpatialHashGrid<MapCollider>(128);

  for (let i = 0; i < TOWN_BOX_COLLIDERS.length; i++) {
    const box = TOWN_BOX_COLLIDERS[i];
    const width = box[2] - box[0];
    const height = box[3] - box[1];
    if (width > 0 && height > 0) {
      grid.insertCollider({ kind: 'aabb', x: box[0], y: box[1], w: width, h: height });
    }
  }

  // Plaza fountain (elliptical cluster around 480, 660)
  addEllipseAsCircles(grid, 480, 660, 86, 38, 5);

  // Portal plaza obelisk
  grid.insertCollider({
    kind: 'aabb',
    x: TOWN_OBELISK.x - 36,
    y: TOWN_OBELISK.y - 14,
    w: 72,
    h: 28,
  });

  // Town lake (smooth circular cluster keeping the southern fishing pier open)
  addEllipseAsCircles(
    grid,
    TOWN_LAKE.x,
    TOWN_LAKE.y - 12,
    TOWN_LAKE.rx - 10,
    Math.max(24, TOWN_LAKE.ry - 22),
    7,
  );

  for (let i = 0; i < WORLD_PORTALS.length; i++) {
    const portal = WORLD_PORTALS[i];
    grid.insertCollider({ kind: 'aabb', x: portal.x - 34, y: portal.y - 12, w: 68, h: 16 });
  }

  for (const id in TOWN_NPCS) {
    const npc = TOWN_NPCS[id];
    if (npc.x < TOWN_MIN_X - 50) continue;
    grid.insertCollider({ kind: 'circle', x: npc.x, y: npc.y, r: 12 });
  }

  for (let i = 0; i < townScene.trees.length; i++) {
    const tree = townScene.trees[i];
    grid.insertCollider({ kind: 'circle', x: tree[0], y: tree[1], r: 14 });
  }

  cachedTownSpace = {
    grid,
    bounds: {
      kind: 'aabb',
      x: TOWN_MIN_X + 28,
      y: 418,
      w: TOWN_WIDTH - TOWN_MIN_X - 56,
      h: TOWN_HEIGHT - 418 - 28,
    },
    extraBlocked: (x, y) => isInSea(x, y) && !isOnDock(x, y),
  };
  cachedBoxesLen = TOWN_BOX_COLLIDERS.length;
  cachedTreesLen = townScene.trees.length;
  cachedPortalsLen = WORLD_PORTALS.length;
  cachedLakeX = TOWN_LAKE.x;
  cachedLakeY = TOWN_LAKE.y;
  return cachedTownSpace;
}

/** Returns the cached spatial-hash collider space for an interior room (tavern or house). */
export function getRoomColliderSpace(room: InteriorRoom): ColliderSpace {
  const cached = roomSpaces.get(room);
  if (cached) return cached;

  const grid = new SpatialHashGrid<MapCollider>(128);
  for (let i = 0; i < room.col.length; i++) {
    const box = room.col[i];
    const width = box[2] - box[0];
    const height = box[3] - box[1];
    if (width > 0 && height > 0) grid.insertCollider({ kind: 'aabb', x: box[0], y: box[1], w: width, h: height });
  }
  for (let i = 0; i < room.tables.length; i++) {
    const table = room.tables[i];
    grid.insertCollider({ kind: 'aabb', x: table[0] - 34, y: table[1] - 12, w: 68, h: 24 });
  }
  for (let i = 0; i < room.npc.length; i++) {
    const resident = room.npc[i];
    grid.insertCollider({ kind: 'circle', x: resident.x, y: resident.y, r: 12 });
  }
  if (room.k === 'casa') {
    grid.insertCollider({ kind: 'aabb', x: 300, y: 96, w: room.W - 300, h: 74 });
  }

  const space: ColliderSpace = {
    grid,
    bounds: {
      kind: 'aabb',
      x: 14,
      y: 98,
      w: room.W - 28,
      h: room.H - 98 - 2,
    },
  };
  roomSpaces.set(room, space);
  return space;
}

/** Returns the cached spatial-hash collider space for a world exploration zone map. */
export function getZoneColliderSpace(zone: ZoneMap): ColliderSpace {
  const cached = zoneSpaces.get(zone);
  if (cached) return cached;

  const grid = new SpatialHashGrid<MapCollider>(128);
  if (zone.gate) {
    grid.insertCollider({
      kind: 'aabb',
      x: zone.gate.x - 114,
      y: zone.gate.y - 58,
      w: 228,
      h: 62,
    });
  }
  for (let i = 0; i < zone.trees.length; i++) {
    const tree = zone.trees[i];
    grid.insertCollider({ kind: 'circle', x: tree[0], y: tree[1], r: 14 });
  }
  for (let i = 0; i < zone.nodes.length; i++) {
    const node = zone.nodes[i];
    grid.insertCollider({ kind: 'aabb', x: node.x - 46, y: node.y - 28, w: 92, h: 34 });
  }

  const space: ColliderSpace = {
    grid,
    bounds: {
      kind: 'aabb',
      x: 18,
      y: 28,
      w: zone.ZW - 36,
      h: zone.ZH - 46,
    },
  };
  zoneSpaces.set(zone, space);
  return space;
}
