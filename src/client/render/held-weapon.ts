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

export function drawHeldWeapon(c: HeroClassId, it: ItemRecord, dir: number, atk: boolean, prog: number, sc: number){const im=heldWeaponImage(c,it.c);if(!im)return;const fr=atk?0:(prog|0),sw=atk?0:Math.sin(fr/8*TAU)*1.6;const P=[[10,-23],[-5,-21],[-11,-21],[5,-21]][dir];let x=P[0]+(dir===1||dir===3?sw:0),y=P[1]+(dir===0||dir===2?Math.abs(sw)*.5:0),rot=dir===1?-.2:dir===3?.2:-.35;if(atk){const k=Math.sin(Math.min(1,prog)*Math.PI);y-=6*k;rot+=(dir===1?-1:1)*k*.9}const kind=(CLASS_ITEM_ICON_KINDS[c]||{}).arma?CLASS_ITEM_ICON_KINDS[c].arma[it.c]:'';const S2=(/bow|xbow|pistol|blunder/.test(kind)?20:22)*sc;view.ctx.save();view.ctx.translate(x*sc,y*sc);if(dir===1)view.ctx.scale(-1,1);view.ctx.rotate(rot);view.ctx.imageSmoothingEnabled=false;view.ctx.drawImage(im,-S2/2,-S2/2,S2,S2);view.ctx.restore()}
