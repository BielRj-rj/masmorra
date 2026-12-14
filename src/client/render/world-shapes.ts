/** Shapes drawn straight onto the main view in world coordinates. */


import { drawGlow } from './glow';
import { view } from './view';
import { TAU } from '@shared/math';

export function drawWorldGlow(x: number, y: number, r: number, rgb: string, a?: number){drawGlow(view.ctx,x,y,r,rgb,a)}

export function fillWorldCircle(x: number, y: number, r: number){view.ctx.beginPath();view.ctx.arc(x,y,r,0,TAU);view.ctx.fill()}
