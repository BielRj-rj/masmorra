/** Hero sprite rendering with armor/weapon/amulet tiers and lazy equipment sheet loading. */


import type { HeroClassId } from '@shared/types';
import { RARITY_TIERS } from '../data/items';
import { clock } from '../game/clock';
import { equippedRarityTiers } from '../game/equipment';
import { isMounted } from '../game/mount';
import { session } from '../game/session';
import { refreshMainMenu } from '../ui/menu';
import { drawFlyingCarpet } from '../world/town-render';
import { drawGroundShadow } from './canvas-shapes';
import { drawHeldWeapon, drawSpriteSheetFrame, equippedWeapon } from './held-weapon';
import { drawLpcSprite, equipmentSheetCache } from './lpc-sprites';
import { heroDrawers } from './procedural-sprites';
import { view } from './view';
import { TAU } from '@shared/math';

export function loadEquipmentSheet(k: string): HTMLImageElement | null{if(equipmentSheetCache[k]!==undefined){const v=equipmentSheetCache[k];return v instanceof HTMLImageElement?v:null}equipmentSheetCache[k]=0;const im=new Image();im.onload=()=>{equipmentSheetCache[k]=im;if(session.screen==='menu')try{refreshMainMenu()}catch(e){}};let tr=0;im.onerror=()=>{if(tr<3){tr++;setTimeout(()=>{im.src='lpc/eq/'+k+'.png?r='+tr},500*tr);return}equipmentSheetCache[k]=false};im.src='lpc/eq/'+k+'.png';return null}

export function drawHero(c: HeroClassId, dir: number, atk: boolean, prog: number, sc: number): boolean{const[ta,tw,tm]=equippedRarityTiers(c),an=atk?'atk':'walk';if(tm>0){view.ctx.save();view.ctx.globalAlpha=.35+Math.sin(clock.time*4)*.1;view.ctx.fillStyle=RARITY_TIERS[tm][1];view.ctx.beginPath();view.ctx.ellipse(0,0,16*sc,6*sc,0,0,TAU);view.ctx.fill();view.ctx.restore()}
 {const wit=equippedWeapon(c);if(wit){const A=loadEquipmentSheet(`${c}_${an}_a${ta}`);if(A){view.ctx.imageSmoothingEnabled=false;if(dir===0)drawHeldWeapon(c,wit,dir,atk,prog,sc);drawSpriteSheetFrame(A,dir,atk,prog,sc);if(dir!==0)drawHeldWeapon(c,wit,dir,atk,prog,sc);return true}}}
 if(!ta&&!tw)return drawLpcSprite(c,dir,atk,prog,sc);const A=loadEquipmentSheet(`${c}_${an}_a${ta}`),WB=loadEquipmentSheet(`${c}_${an}_wb${tw}`),WF=loadEquipmentSheet(`${c}_${an}_wf${tw}`);if(!A)return drawLpcSprite(c,dir,atk,prog,sc);view.ctx.imageSmoothingEnabled=false;if(WB)drawSpriteSheetFrame(WB,dir,atk,prog,sc);drawSpriteSheetFrame(A,dir,atk,prog,sc);if(WF)drawSpriteSheetFrame(WF,dir,atk,prog,sc);return true}

export function drawTownHero(g: CanvasRenderingContext2D, x: number, y: number, dir: number, mv: boolean, wt: number){const m=isMounted();drawGroundShadow(g,x,y,m?22:15,6);if(m)drawFlyingCarpet(g,x,y,dir);g.save();g.translate(x,y-(m?12+Math.sin(clock.time*3)*2:0));const o=view.ctx;view.ctx=g;if(!drawHero(session.heroClass,dir,false,mv&&!m?1+((wt*11)|0)%8:0,1))heroDrawers[session.heroClass](1,false,clock.time);view.ctx=o;g.restore()}
