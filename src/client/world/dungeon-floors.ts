/** Tiled floor patterns for dungeons, one per world theme. */


import { WORLD_THEMES } from '../data/story';
import { mulberry32 } from '../game/random';
import { gameContext } from '../render/game-canvas';
import { loadedImages } from '../render/sprites';

export function buildThemedFloorPatterns(){for(let w=1;w<=10;w++){const c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d')!;g.imageSmoothingEnabled=false;const r=mulberry32(w*7);for(let y=0;y<6;y++)for(let x=0;x<6;x++){const v=r()*3|0;g.drawImage(loadedImages.floor,(5+v)*32,5*32,32,32,x*32,y*32,32,32)}
 g.globalCompositeOperation='source-atop';g.fillStyle=WORLD_THEMES[w][1];g.fillRect(0,0,192,192);dungeonFloorPatterns[w]=gameContext.createPattern(c,'repeat')!}}

export function createBrickFloorPattern(h: number, s: number, l: number, mortar: string): CanvasPattern{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d')!;const r=mulberry32(h);g.fillStyle=mortar;g.fillRect(0,0,256,256);
for(let y=0;y<4;y++)for(let x=-1;x<4;x++){const off=(y%2)*32,px=x*64+off,py=y*64;g.fillStyle=`hsl(${h},${s}%,${l+r()*7-3.5}%)`;g.fillRect(px+2,py+2,60,60);g.fillStyle='rgba(255,255,255,.05)';g.fillRect(px+2,py+2,60,3);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(px+2,py+59,60,3)}
for(let i=0;i<160;i++){g.fillStyle=`rgba(0,0,0,${r()*.25})`;g.fillRect(r()*256,r()*256,2,2)}
return gameContext.createPattern(c,'repeat')!}

export const dungeonFloorPatterns: Record<number, CanvasPattern>={1:createBrickFloorPattern(28,13,23,'#130f0c'),2:createBrickFloorPattern(212,16,25,'#0b1016')};
