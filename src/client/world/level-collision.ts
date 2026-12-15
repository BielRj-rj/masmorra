/** Walkability inside run levels (rooms, corridors, obstacles) and player movement. */

import type { LevelRoom } from '../game/legacy-types';

import { currentRun } from '../game/current-run';
import { isBlockedByLimboTrack } from '../limbo/limbo-arena';
import { isInLimbo } from '../limbo/limbo-session';

export function isInsideRoom(m: LevelRoom, x: number, y: number, pad: number): boolean{return x>m.x+pad&&x<m.x+m.w-pad&&y>m.y+pad&&y<m.y+m.h-pad}

export function isWalkable(x: number, y: number, r: number, no?: boolean): boolean{if(isInLimbo()&&isBlockedByLimboTrack(x,y,r))return false;if(!no&&currentRun.levelMap.obs&&r>0)for(const o of currentRun.levelMap.obs){const dx=x-o.x,dy=y-o.y,rr=o.r+r*.7;if(dx<rr&&dx>-rr&&dy<rr*.6&&dy>-rr*.6&&dx*dx+dy*dy/.36<rr*rr)return false}for(const m of currentRun.levelMap.rooms)if(x>m.x+r&&x<m.x+m.w-r&&y>m.y+r+6&&y<m.y+m.h-r*.6)return true;for(const c of currentRun.levelMap.cors)if(c.open&&(c.hz?x>c.x&&x<c.x+c.w&&y>c.y+r+6&&y<c.y+c.h-r*.6:x>c.x+r&&x<c.x+c.w-r&&y>c.y&&y<c.y+c.h))return true;return false}

export function movePlayer(dx: number, dy: number){if(isWalkable(currentRun.player.x+dx,currentRun.player.y,currentRun.player.r))currentRun.player.x+=dx;if(isWalkable(currentRun.player.x,currentRun.player.y+dy,currentRun.player.r))currentRun.player.y+=dy}
