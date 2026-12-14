/** Where new enemies appear and the level shown above them. */

import type { Enemy } from '../game/legacy-types';

import { currentRun } from '../game/current-run';
import { randomUnit } from '../game/random';
import { session } from '../game/session';
import { view } from '../render/view';
import { DUNGEON_SIZE } from '../world/open-world-layout';
import { baseEnemyLevel } from './enemy-spawning';
import { clamp, TAU } from '@shared/math';

export const displayedEnemyLevel=(e: Enemy): number=>Math.max(1,1+(session.world-1)*8+Math.round(((e.lv||baseEnemyLevel())-baseEnemyLevel())*.6));

export function offscreenSpawnPosition(): [number, number]{const a=randomUnit()*TAU,d=Math.hypot(view.width,view.height)/(2*view.zoom)+40;return[clamp(currentRun.player.x+Math.cos(a)*d,30,DUNGEON_SIZE-30),clamp(currentRun.player.y+Math.sin(a)*d,30,DUNGEON_SIZE-30)]}
