/** Walkability tests for the kingdom town: roads, sea and polygon checks. */

import {
  TOWN_EAST_HOUSES,
  TOWN_ELLIPSE_COLLIDERS,
  TOWN_FARM,
  TOWN_GUILD_HALL,
  TOWN_LAKE,
  TOWN_PET_SHOP,
  TOWN_ROADS,
  TOWN_SEA_POLYGON,
} from './town-layout';

export function isOnPavement(x: number, y: number): boolean {
  for (const r of TOWN_ROADS) {
    const dx = r[2] - r[0],
      dy = r[3] - r[1],
      L2 = dx * dx + dy * dy,
      t = Math.max(0, Math.min(1, ((x - r[0]) * dx + (y - r[1]) * dy) / L2));
    if (Math.hypot(x - (r[0] + dx * t), y - (r[1] + dy * t)) < r[4] / 2 - 4) return true;
  }
  for (const d of TOWN_ELLIPSE_COLLIDERS)
    if (Math.hypot((x - d[0]) / d[2], (y - d[1]) / d[3]) < 0.97) return true;
  return false;
}

export function isDecorationBlocked(x: number, y: number): boolean {
  for (const r of TOWN_ROADS) {
    const dx = r[2] - r[0],
      dy = r[3] - r[1],
      L2 = dx * dx + dy * dy,
      t = Math.max(0, Math.min(1, ((x - r[0]) * dx + (y - r[1]) * dy) / L2));
    if (Math.hypot(x - (r[0] + dx * t), y - (r[1] + dy * t)) < r[4] / 2 + 18) return true;
  }
  for (const d of TOWN_ELLIPSE_COLLIDERS)
    if (Math.hypot((x - d[0]) / (d[2] + 20), (y - d[1]) / (d[3] + 20)) < 1) return true;
  if (Math.hypot((x - TOWN_LAKE.x) / (TOWN_LAKE.rx + 50), (y - TOWN_LAKE.y) / (TOWN_LAKE.ry + 50)) < 1)
    return true;
  if ([TOWN_GUILD_HALL, TOWN_PET_SHOP].some((B) => Math.abs(x - B.x) < 110 && y > B.y - 150 && y < B.y + 70))
    return true;
  if (TOWN_EAST_HOUSES.some((H) => Math.abs(x - H.x) < H.w / 2 + 30 && y > H.y - H.h - 60 && y < H.y + 40))
    return true;
  if (
    isInSea(x, y) ||
    isInsidePolygon(x, y, [
      [1200, 3100],
      [1250, 2320],
      [1380, 2150],
      [1530, 2090],
      [2250, 2040],
      [2250, 3100],
    ])
  )
    return true;
  if (x > TOWN_FARM.x0 - 30 && x < TOWN_FARM.x1 + 30 && y > TOWN_FARM.y0 - 30 && y < TOWN_FARM.y1 + 30)
    return true;
  return false;
}

export function isInsidePolygon(x: number, y: number, P: readonly (readonly number[])[]): boolean {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i],
      b = P[j];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}

export const isInSea = (x: number, y: number) => isInsidePolygon(x, y, TOWN_SEA_POLYGON);
