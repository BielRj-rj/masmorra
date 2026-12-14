/** Sprite-sheet frames and the weapon drawn in the hero's hand. */


import { CLASS_ITEM_ICON_KINDS, renderItemIconDataUrl, type ItemRecord } from '../data/items';
import type { HeroClassId } from '@shared/types';
import { getClassSave } from '../game/character-save';
import { view } from './view';
import { TAU } from '@shared/math';

/** Draws one frame of a 4-direction sheet; walking passes a frame index, attacking passes 0..1 progress. */
export function drawSpriteSheetFrame(im: HTMLImageElement | HTMLCanvasElement, dir: number, atk: boolean, prog: number, sc: number){const F=im.height/4,n=im.width/F,fr=atk?Math.max(0,Math.min(n-1,prog*n|0)):prog,off=(F-64)/2;view.ctx.drawImage(im,fr*F,dir*F,F,F,-F/2*sc,-(off+61)*sc,F*sc,F*sc)}

/** null while the image is loading. */
export const heldWeaponImages: Record<string, HTMLImageElement | null> = {};

export function heldWeaponImage(c: HeroClassId, col: number): HTMLImageElement | null {const k=c+'|'+col;if(heldWeaponImages[k]!==undefined)return heldWeaponImages[k];heldWeaponImages[k]=null;const im=new Image();im.onload=()=>{heldWeaponImages[k]=im};im.src=renderItemIconDataUrl(c,'arma',col);return null}

export function equippedWeapon(c: HeroClassId): ItemRecord | null {try{const o=getClassSave(c),it=o.inv.find(i=>i.u===o.eq.arma);return it?it:null}catch(e){return null}}

export function drawHeldWeapon(c: HeroClassId, it: ItemRecord, dir: number, atk: boolean, prog: number, sc: number){const im=heldWeaponImage(c,it.c);if(!im)return;const kind=(CLASS_ITEM_ICON_KINDS[c]||{}).arma?CLASS_ITEM_ICON_KINDS[c].arma[it.c]:'',rng=/bow|xbow|pistol|blunder|staff|wand|orb|tome/.test(kind);const fr=atk?0:(prog|0),bob=atk?0:Math.sin(fr/8*TAU);const P=[[9,-12],[0,-12],[-9,-12],[0,-12]][dir];let x=P[0],y=P[1]+(dir===0||dir===2?Math.abs(bob)*.8:0);if(dir===1||dir===3)x+=bob*2.2*(dir===1?-1:1);let rot=rng?0:.25;if(atk){const k=Math.sin(Math.min(1,prog)*Math.PI);if(rng){x+=(dir===1?-4:dir===3?4:0)*k;y+=(dir===2?3:dir===0?-3:0)*k;rot+=.5*k}else{rot+=1.8*k;y-=3*k}}const S2=15*sc;view.ctx.save();view.ctx.translate(x*sc,y*sc);if(dir===1||dir===2)view.ctx.scale(-1,1);view.ctx.rotate(rot);view.ctx.imageSmoothingEnabled=false;view.ctx.drawImage(im,-S2*.22,-S2*.78,S2,S2);view.ctx.restore()}
