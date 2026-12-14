/** Queues the y-sorted town scenery (houses, lake, lamps, walkers, banners) for drawing. */


import { clock } from '../game/clock';
import { drawGroundShadow, drawSpeechBubble } from '../render/canvas-shapes';
import { drawLpcSprite } from '../render/lpc-sprites';
import { drawNonOverlappingLabel, topLayerQueue, type DepthSortedDraw } from '../render/top-layer';
import { view } from '../render/view';
import { TOWN_BANNER_XS, TOWN_EAST_HOUSES, TOWN_GUILD_HALL, TOWN_HOUSES, TOWN_PET_SHOP, TOWN_STREET_LAMPS } from './town-layout';
import { drawGuildHall, drawGuildHallFront, drawHomeGarden, drawLake, drawPetShop, drawStreetLamp, drawTownHouse, stepTownWalker } from './town-render';
import { townWalkers } from './town-state';

/** Queues the scenery visible between y0 and y1 and advances the walkers by dt. */
export function queueTownScenery(O: DepthSortedDraw[], g: CanvasRenderingContext2D, dt: number, y0: number, y1: number){for(const w of townWalkers)stepTownWalker(w,dt);
 for(const H of TOWN_HOUSES)if(H.y>y0&&H.y-180<y1)O.push([H.y,()=>drawTownHouse(g,H)]);
 O.push([0,()=>drawLake(g)]);O.push([TOWN_GUILD_HALL.y,()=>drawGuildHall(g)]);O.push([TOWN_GUILD_HALL.y+50,()=>drawGuildHallFront(g)]);O.push([TOWN_PET_SHOP.y,()=>drawPetShop(g)]);for(const H of TOWN_EAST_HOUSES)O.push([H.y,()=>drawTownHouse(g,H)]);for(const L of TOWN_STREET_LAMPS)if(L[1]>y0&&L[1]-60<y1)O.push([L[1],()=>drawStreetLamp(g,L[0],L[1])]);
 O.push([TOWN_HOUSES[1].y,()=>drawHomeGarden(g,TOWN_HOUSES[1])]);
 for(const w of townWalkers)O.push([w.y,()=>{drawGroundShadow(g,w.x,w.y,14,5);g.save();g.translate(w.x,w.y);const o=view.ctx;view.ctx=g;drawLpcSprite(w.spr,w.dir,false,w.mv?1+((w.wt*10)|0)%8:0,1);view.ctx=o;g.restore();{const wx=w.x,wy=w.y,wn=w.n,ws=w.say,st=w.sayT>0,gg=!w.g;topLayerQueue.push(()=>{if(gg)drawNonOverlappingLabel(g,wx,wy-58,wn,'#9ad5ff',9);if(st)drawSpeechBubble(g,wx,wy-64,ws??'')})}}]);
 // bandeiras na muralha
 O.push([300,()=>{for(const bx of TOWN_BANNER_XS){const s=Math.sin(clock.time*2+bx)*2;g.fillStyle='#c0303a';g.beginPath();g.moveTo(bx-12,318);g.lineTo(bx+12,318);g.lineTo(bx+12+s,370);g.lineTo(bx+s,360);g.lineTo(bx-12+s,370);g.fill();g.fillStyle='#ffd76b';g.fillRect(bx-4+s/2,334,8,8);g.fillStyle='#3a2a20';g.fillRect(bx-14,314,28,4)}}])}
