/** Hand-drawn canvas sprites for heroes and bosses, used when no sprite sheet is loaded. */


import { clock } from '../game/clock';
import { view } from './view';
import { fillWorldCircle } from './world-shapes';
import { TAU } from '@shared/math';

/** f = facing (1 or -1), mov = walking, t = animation clock in seconds. */
export type HeroDrawer = (f: number, mov: boolean, t: number) => void;

/** The fields a procedural enemy/boss drawer reads. */
interface SpriteBody {
  id: number;
  r: number;
}

export function drawBodyShadow(r: number){view.ctx.fillStyle='rgba(0,0,0,.38)';view.ctx.beginPath();view.ctx.ellipse(0,r*.95,r*.95,r*.36,0,0,TAU);view.ctx.fill()}

export function drawMage(f: number, mov: boolean, t: number){const b=mov?Math.sin(t*14)*1.6:Math.sin(t*3)*.8;view.ctx.save();view.ctx.scale(f,1);drawBodyShadow(14);
 view.ctx.strokeStyle='#7a5230';view.ctx.lineWidth=3;view.ctx.beginPath();view.ctx.moveTo(10,6+b);view.ctx.lineTo(13,-28+b);view.ctx.stroke();
 view.ctx.fillStyle='rgba(143,243,255,.25)';fillWorldCircle(13,-31+b,9);view.ctx.fillStyle='#8ff3ff';fillWorldCircle(13,-31+b,4.5);
 view.ctx.fillStyle='#5b3a9e';view.ctx.beginPath();view.ctx.moveTo(-12,13);view.ctx.lineTo(12,13);view.ctx.lineTo(7,-7+b);view.ctx.lineTo(-7,-7+b);view.ctx.closePath();view.ctx.fill();
 view.ctx.fillStyle='#43297a';view.ctx.fillRect(-12,10,24,3);view.ctx.fillStyle='#f5b83d';view.ctx.fillRect(-7,1+b,14,3);
 view.ctx.fillStyle='#f1c9a0';fillWorldCircle(9,1+b,3);fillWorldCircle(0,-12+b,6.5);view.ctx.fillStyle='#e8e2d8';view.ctx.beginPath();view.ctx.moveTo(-4,-9+b);view.ctx.lineTo(6,-9+b);view.ctx.lineTo(2,-1+b);view.ctx.closePath();view.ctx.fill();
 view.ctx.fillStyle='#2a1a10';fillWorldCircle(3,-13+b,1.2);
 view.ctx.fillStyle='#3f2775';view.ctx.beginPath();view.ctx.ellipse(0,-16+b,11,3.6,0,0,TAU);view.ctx.fill();view.ctx.beginPath();view.ctx.moveTo(-7,-17+b);view.ctx.lineTo(-1,-37+b);view.ctx.lineTo(7,-17+b);view.ctx.closePath();view.ctx.fill();
 view.ctx.fillStyle='#f5b83d';fillWorldCircle(1,-26+b,1.8);view.ctx.restore()}

export function drawWarrior(f: number, mov: boolean, t: number){const b=mov?Math.sin(t*14)*1.6:0,st=mov?Math.sin(t*14)*3:0;view.ctx.save();view.ctx.scale(f,1);drawBodyShadow(15);
 view.ctx.fillStyle='#8f1d25';view.ctx.beginPath();view.ctx.moveTo(-8,-6+b);view.ctx.lineTo(6,-6+b);view.ctx.lineTo(4-st*.4,14);view.ctx.lineTo(-14-st*.4,13);view.ctx.closePath();view.ctx.fill();
 view.ctx.fillStyle='#2b2421';view.ctx.fillRect(-7,8+st*.5,5,6);view.ctx.fillRect(2,8-st*.5,5,6);
 view.ctx.fillStyle='#8d99a6';view.ctx.beginPath();view.ctx.roundRect(-9,-8+b,18,18,5);view.ctx.fill();view.ctx.fillStyle='#c9d2db';view.ctx.fillRect(-5,-5+b,9,4);view.ctx.fillStyle='#5a3a22';view.ctx.fillRect(-9,5+b,18,3);
 view.ctx.fillStyle='#6b4423';fillWorldCircle(-10,1+b,6.5);view.ctx.strokeStyle='#f5b83d';view.ctx.lineWidth=1.6;view.ctx.beginPath();view.ctx.arc(-10,1+b,6.5,0,TAU);view.ctx.stroke();
 view.ctx.fillStyle='#e6edf3';view.ctx.fillRect(10,-27+b,3.5,25);view.ctx.fillStyle='#f5b83d';view.ctx.fillRect(6,-3+b,11,3);view.ctx.fillStyle='#5a3a22';view.ctx.fillRect(10.2,0+b,3,6);
 view.ctx.fillStyle='#aab4bf';fillWorldCircle(0,-14+b,7.5);view.ctx.fillStyle='#1a1d22';view.ctx.fillRect(0,-15.5+b,7.5,2.4);view.ctx.fillStyle='#c0262f';view.ctx.beginPath();view.ctx.moveTo(-3,-21+b);view.ctx.quadraticCurveTo(-9,-27+b,-13,-20+b);view.ctx.lineTo(-4,-18+b);view.ctx.fill();
 view.ctx.restore()}

export function drawAssassin(f: number, mov: boolean, t: number){const b=mov?Math.sin(t*16)*1.6:Math.sin(t*3)*.6,st=mov?Math.sin(t*16)*3:0;view.ctx.save();view.ctx.scale(f,1);drawBodyShadow(13);
 view.ctx.fillStyle='#c2364a';view.ctx.beginPath();view.ctx.moveTo(-3,-9+b);view.ctx.quadraticCurveTo(-12,-8+b,-18-st,-3+Math.sin(t*9)*2);view.ctx.lineTo(-16-st,0);view.ctx.quadraticCurveTo(-10,-5+b,-2,-6+b);view.ctx.fill();
 view.ctx.fillStyle='#1b1c2a';view.ctx.fillRect(-6,8+st*.5,4,6);view.ctx.fillRect(2,8-st*.5,4,6);
 view.ctx.fillStyle='#24263a';view.ctx.beginPath();view.ctx.moveTo(-10,12);view.ctx.lineTo(10,12);view.ctx.lineTo(7,-7+b);view.ctx.lineTo(-7,-7+b);view.ctx.closePath();view.ctx.fill();
 view.ctx.fillStyle='#3a3d5c';view.ctx.fillRect(-6,-5+b,12,10);view.ctx.fillStyle='#5a3a22';view.ctx.fillRect(-7,3+b,14,2.5);
 view.ctx.fillStyle='#d9e0e8';view.ctx.beginPath();view.ctx.moveTo(9,1+b);view.ctx.lineTo(17,-6+b);view.ctx.lineTo(11,3+b);view.ctx.fill();view.ctx.beginPath();view.ctx.moveTo(-9,3+b);view.ctx.lineTo(-15,-3+b);view.ctx.lineTo(-10,5+b);view.ctx.fill();
 view.ctx.fillStyle='#24263a';view.ctx.beginPath();view.ctx.arc(0,-13+b,8,0,TAU);view.ctx.fill();view.ctx.beginPath();view.ctx.moveTo(-6,-18+b);view.ctx.lineTo(-5,-25+b);view.ctx.lineTo(3,-19+b);view.ctx.fill();
 view.ctx.fillStyle='#0d0d14';view.ctx.beginPath();view.ctx.ellipse(2.5,-12+b,4.5,3.5,0,0,TAU);view.ctx.fill();view.ctx.fillStyle='#ff4d6d';fillWorldCircle(1.5,-12.5+b,1.1);fillWorldCircle(4.5,-12.5+b,1.1);view.ctx.restore()}

export function drawArcher(f: number, mov: boolean, t: number){const b=mov?Math.sin(t*14)*1.6:0,st=mov?Math.sin(t*14)*3:0;view.ctx.save();view.ctx.scale(f,1);drawBodyShadow(14);
 view.ctx.fillStyle='#6b4423';view.ctx.save();view.ctx.translate(-7,-4+b);view.ctx.rotate(-.35);view.ctx.fillRect(-3,-12,6,16);view.ctx.fillStyle='#c2364a';view.ctx.fillRect(-3,-15,2,4);view.ctx.fillRect(1,-16,2,5);view.ctx.restore();
 view.ctx.fillStyle='#2f5a2b';view.ctx.beginPath();view.ctx.moveTo(-10,12);view.ctx.lineTo(9,12);view.ctx.lineTo(7,-7+b);view.ctx.lineTo(-7,-7+b);view.ctx.closePath();view.ctx.fill();
 view.ctx.fillStyle='#3a2a20';view.ctx.fillRect(-6,9+st*.5,4,5);view.ctx.fillRect(2,9-st*.5,4,5);
 view.ctx.fillStyle='#7a5230';view.ctx.fillRect(-6,-5+b,12,11);view.ctx.fillStyle='#4a2f1c';view.ctx.fillRect(-6,2+b,12,2.5);
 view.ctx.fillStyle='#f1c9a0';fillWorldCircle(0,-12+b,6.3);view.ctx.fillStyle='#2a1a10';fillWorldCircle(3,-12.5+b,1.1);
 view.ctx.fillStyle='#3f7d3a';view.ctx.beginPath();view.ctx.arc(0,-13+b,7.5,Math.PI*.95,Math.PI*2.05);view.ctx.fill();view.ctx.beginPath();view.ctx.moveTo(-6,-16+b);view.ctx.lineTo(-13,-10+b);view.ctx.lineTo(-5,-11+b);view.ctx.fill();
 view.ctx.strokeStyle='#8a5a2e';view.ctx.lineWidth=2.5;view.ctx.beginPath();view.ctx.arc(8,-1+b,12,-1.25,1.25);view.ctx.stroke();view.ctx.strokeStyle='#eee';view.ctx.lineWidth=.8;view.ctx.beginPath();view.ctx.moveTo(11.7,-12.4+b);view.ctx.lineTo(11.7,10.4+b);view.ctx.stroke();view.ctx.restore()}

export function drawHealer(f: number, mov: boolean, t: number){const b=mov?Math.sin(t*14)*1.6:Math.sin(t*3)*.8;view.ctx.save();view.ctx.scale(f,1);drawBodyShadow(14);
 view.ctx.strokeStyle='#d9a066';view.ctx.lineWidth=3;view.ctx.beginPath();view.ctx.moveTo(11,8+b);view.ctx.lineTo(12,-26+b);view.ctx.stroke();view.ctx.fillStyle='rgba(255,224,138,.35)';fillWorldCircle(12,-29+b,9);view.ctx.fillStyle='#ffe08a';fillWorldCircle(12,-29+b,4.5);view.ctx.strokeStyle='#ffe08a';view.ctx.lineWidth=1.5;for(let i=0;i<6;i++){const a=i/6*TAU+t;view.ctx.beginPath();view.ctx.moveTo(12+Math.cos(a)*6,-29+b+Math.sin(a)*6);view.ctx.lineTo(12+Math.cos(a)*9,-29+b+Math.sin(a)*9);view.ctx.stroke()}
 view.ctx.fillStyle='#efe9dc';view.ctx.beginPath();view.ctx.moveTo(-12,13);view.ctx.lineTo(12,13);view.ctx.lineTo(7,-7+b);view.ctx.lineTo(-7,-7+b);view.ctx.closePath();view.ctx.fill();
 view.ctx.fillStyle='#f5b83d';view.ctx.fillRect(-12,10,24,3);view.ctx.fillStyle='#4fb3ff';view.ctx.fillRect(-7,0+b,14,3);view.ctx.fillRect(-1.5,-6+b,3,8);
 view.ctx.fillStyle='#f1c9a0';fillWorldCircle(9,2+b,3);fillWorldCircle(0,-12+b,6.5);view.ctx.fillStyle='#8a5a2e';view.ctx.beginPath();view.ctx.arc(0,-13+b,7,Math.PI,TAU);view.ctx.fill();view.ctx.fillRect(-7,-13+b,3,7);
 view.ctx.fillStyle='#2a1a10';fillWorldCircle(3,-12+b,1.1);view.ctx.strokeStyle='#f5b83d';view.ctx.lineWidth=2;view.ctx.beginPath();view.ctx.ellipse(0,-23+b,7,2.4,0,0,TAU);view.ctx.stroke();view.ctx.restore()}

export function drawNecro(f: number, mov: boolean, t: number){const b=mov?Math.sin(t*14)*1.6:Math.sin(t*3)*.8;view.ctx.save();view.ctx.scale(f,1);drawBodyShadow(14);
 view.ctx.strokeStyle='#3a2a20';view.ctx.lineWidth=3;view.ctx.beginPath();view.ctx.moveTo(11,8+b);view.ctx.lineTo(12,-26+b);view.ctx.stroke();view.ctx.fillStyle='rgba(155,224,122,.35)';fillWorldCircle(12,-30+b,9);view.ctx.fillStyle='#e9e3cf';fillWorldCircle(12,-30+b,5);view.ctx.fillStyle='#1a1210';fillWorldCircle(10.5,-30.5+b,1.2);fillWorldCircle(13.5,-30.5+b,1.2);
 view.ctx.fillStyle='#1f2a22';view.ctx.beginPath();view.ctx.moveTo(-12,13);view.ctx.lineTo(12,13);view.ctx.lineTo(7,-7+b);view.ctx.lineTo(-7,-7+b);view.ctx.closePath();view.ctx.fill();view.ctx.fillStyle='#4a7a3a';view.ctx.fillRect(-12,10,24,3);view.ctx.fillStyle='#2e3d31';view.ctx.fillRect(-6,-4+b,12,9);
 view.ctx.fillStyle='#d8d0c0';fillWorldCircle(0,-12+b,6.3);view.ctx.fillStyle='#111';fillWorldCircle(-2,-12.5+b,1.8);fillWorldCircle(2.5,-12.5+b,1.8);view.ctx.fillStyle='#9be07a';fillWorldCircle(-2,-12.5+b,.9);fillWorldCircle(2.5,-12.5+b,.9);
 view.ctx.fillStyle='#16201a';view.ctx.beginPath();view.ctx.arc(0,-13+b,8,Math.PI*1.02,Math.PI*1.98);view.ctx.lineTo(4,-22+b);view.ctx.closePath();view.ctx.fill();view.ctx.beginPath();view.ctx.moveTo(-8,-13+b);view.ctx.lineTo(-9,-4+b);view.ctx.lineTo(-5,-9+b);view.ctx.fill();view.ctx.restore()}

export const PROCEDURAL_HERO_DRAWERS: Record<string, HeroDrawer> = {necromante:drawNecro,mago:drawMage,guerreiro:drawWarrior,assassino:drawAssassin,arqueiro:drawArcher,curandeiro:drawHealer};

/** Hero drawers in use; sprite-sheet heroes register here and override PROCEDURAL_HERO_DRAWERS. */
export const heroDrawers: Record<string, HeroDrawer> = {};

export function drawSkeleton(e: SpriteBody, hood: boolean){const b=Math.sin(clock.time*10+e.id)*1.2;drawBodyShadow(e.r);const s=e.r/12;view.ctx.save();view.ctx.scale(s,s);
 view.ctx.strokeStyle='#cfc6ad';view.ctx.lineWidth=2.2;view.ctx.beginPath();view.ctx.moveTo(-3,6);view.ctx.lineTo(-5,13);view.ctx.moveTo(3,6);view.ctx.lineTo(5,13);view.ctx.moveTo(-5,-2+b);view.ctx.lineTo(-10,5+b);view.ctx.moveTo(5,-2+b);view.ctx.lineTo(10,4+b);view.ctx.stroke();
 view.ctx.fillStyle='#d8d0b8';view.ctx.fillRect(-4,-4+b,8,11);view.ctx.fillStyle='#3a3028';view.ctx.fillRect(-4,-1+b,8,1.3);view.ctx.fillRect(-4,2+b,8,1.3);
 if(hood){view.ctx.fillStyle='#8c1c2b';view.ctx.beginPath();view.ctx.moveTo(-9,-4+b);view.ctx.lineTo(0,-22+b);view.ctx.lineTo(9,-4+b);view.ctx.closePath();view.ctx.fill();view.ctx.strokeStyle='#7a5230';view.ctx.lineWidth=2;view.ctx.beginPath();view.ctx.arc(10,0+b,9,-1.2,1.2);view.ctx.stroke();view.ctx.strokeStyle='#ddd';view.ctx.lineWidth=.8;view.ctx.beginPath();view.ctx.moveTo(13.3,-8.4+b);view.ctx.lineTo(13.3,8.4+b);view.ctx.stroke()}
 view.ctx.fillStyle='#ece6d2';fillWorldCircle(0,-10+b,7);view.ctx.fillRect(-4,-6+b,8,4);view.ctx.fillStyle='#1a1210';fillWorldCircle(-2.6,-10+b,2);fillWorldCircle(2.6,-10+b,2);view.ctx.fillStyle='#ff4d4d';fillWorldCircle(-2.6,-10+b,.8);fillWorldCircle(2.6,-10+b,.8);view.ctx.restore()}

export function drawBat(e: SpriteBody){const fl=Math.sin(clock.time*22+e.id)*6;drawBodyShadow(e.r*.7);view.ctx.save();view.ctx.translate(0,-8);view.ctx.fillStyle='#3d2b56';
 view.ctx.beginPath();view.ctx.moveTo(-3,0);view.ctx.lineTo(-15,-6+fl);view.ctx.lineTo(-11,3);view.ctx.lineTo(-7,1);view.ctx.closePath();view.ctx.fill();view.ctx.beginPath();view.ctx.moveTo(3,0);view.ctx.lineTo(15,-6+fl);view.ctx.lineTo(11,3);view.ctx.lineTo(7,1);view.ctx.closePath();view.ctx.fill();
 view.ctx.fillStyle='#5a4280';view.ctx.beginPath();view.ctx.ellipse(0,0,5,6,0,0,TAU);view.ctx.fill();view.ctx.fillStyle='#ffd23f';fillWorldCircle(-2,-1,1.3);fillWorldCircle(2,-1,1.3);view.ctx.restore()}

export function drawOgre(e: SpriteBody){const s=e.r/20,b=Math.sin(clock.time*6+e.id)*1.5;drawBodyShadow(e.r);view.ctx.save();view.ctx.scale(s,s);
 view.ctx.strokeStyle='#5a3a22';view.ctx.lineWidth=5;view.ctx.beginPath();view.ctx.moveTo(14,4+b);view.ctx.lineTo(24,-14+b);view.ctx.stroke();view.ctx.fillStyle='#4a2f1c';fillWorldCircle(24,-15+b,6);
 view.ctx.fillStyle='#55762f';view.ctx.beginPath();view.ctx.ellipse(0,0+b,19,18,0,0,TAU);view.ctx.fill();view.ctx.fillStyle='#86a85a';view.ctx.beginPath();view.ctx.ellipse(0,5+b,11,9,0,0,TAU);view.ctx.fill();
 view.ctx.fillStyle='#6b4a2a';view.ctx.fillRect(-16,8+b,32,6);
 view.ctx.fillStyle='#55762f';fillWorldCircle(0,-15+b,10);view.ctx.fillStyle='#111';fillWorldCircle(-4,-17+b,1.8);fillWorldCircle(4,-17+b,1.8);view.ctx.fillStyle='#f3ead0';view.ctx.beginPath();view.ctx.moveTo(-5,-11+b);view.ctx.lineTo(-3,-16+b);view.ctx.lineTo(-1,-11+b);view.ctx.fill();view.ctx.beginPath();view.ctx.moveTo(5,-11+b);view.ctx.lineTo(3,-16+b);view.ctx.lineTo(1,-11+b);view.ctx.fill();view.ctx.restore()}

export function drawGolem(e: SpriteBody){const b=Math.sin(clock.time*4)*2,s=e.r/40;drawBodyShadow(e.r);view.ctx.save();view.ctx.scale(s,s);
 view.ctx.fillStyle='#57524d';view.ctx.beginPath();view.ctx.ellipse(-30,4+b,13,16,.3,0,TAU);view.ctx.fill();view.ctx.beginPath();view.ctx.ellipse(30,4+b,13,16,-.3,0,TAU);view.ctx.fill();
 view.ctx.fillStyle='#6e6a66';view.ctx.beginPath();view.ctx.moveTo(-26,-22+b);view.ctx.lineTo(26,-24+b);view.ctx.lineTo(32,14);view.ctx.lineTo(14,32);view.ctx.lineTo(-16,32);view.ctx.lineTo(-32,12);view.ctx.closePath();view.ctx.fill();
 view.ctx.fillStyle='#837e78';view.ctx.beginPath();view.ctx.moveTo(-18,-20+b);view.ctx.lineTo(10,-22+b);view.ctx.lineTo(4,-4+b);view.ctx.lineTo(-20,-6+b);view.ctx.closePath();view.ctx.fill();
 view.ctx.strokeStyle='#ff8a2a';view.ctx.lineWidth=3;view.ctx.shadowColor='#ff8a2a';view.ctx.shadowBlur=10;view.ctx.beginPath();view.ctx.moveTo(-10,0+b);view.ctx.lineTo(-2,10+b);view.ctx.lineTo(8,6+b);view.ctx.lineTo(14,20+b);view.ctx.moveTo(-20,14);view.ctx.lineTo(-10,22);view.ctx.stroke();
 view.ctx.fillStyle='#5f5a55';view.ctx.beginPath();view.ctx.roundRect(-12,-40+b,24,20,6);view.ctx.fill();view.ctx.fillStyle='#ffb347';view.ctx.fillRect(-8,-33+b,5,3);view.ctx.fillRect(3,-33+b,5,3);view.ctx.shadowBlur=0;view.ctx.restore()}

export function drawLich(e: SpriteBody){const b=Math.sin(clock.time*2.5)*4,s=e.r/38;view.ctx.save();view.ctx.scale(s,s);view.ctx.fillStyle='rgba(0,0,0,.35)';view.ctx.beginPath();view.ctx.ellipse(0,36,30,10,0,0,TAU);view.ctx.fill();
 view.ctx.strokeStyle='#3a2a20';view.ctx.lineWidth=4;view.ctx.beginPath();view.ctx.moveTo(26,20+b);view.ctx.lineTo(30,-46+b);view.ctx.stroke();view.ctx.shadowColor='#7dff6a';view.ctx.shadowBlur=18;view.ctx.fillStyle='#7dff6a';fillWorldCircle(30,-50+b,7);
 view.ctx.shadowBlur=0;view.ctx.fillStyle='#2a1840';view.ctx.beginPath();view.ctx.moveTo(-30,30+b);view.ctx.quadraticCurveTo(0,40+b,30,30+b);view.ctx.lineTo(14,-22+b);view.ctx.lineTo(-14,-22+b);view.ctx.closePath();view.ctx.fill();
 view.ctx.fillStyle='#4a2a6e';view.ctx.beginPath();view.ctx.moveTo(-18,-14+b);view.ctx.lineTo(0,-46+b);view.ctx.lineTo(18,-14+b);view.ctx.closePath();view.ctx.fill();
 view.ctx.fillStyle='#d8d0c0';fillWorldCircle(0,-24+b,10);view.ctx.fillStyle='#111';fillWorldCircle(-4,-25+b,3);fillWorldCircle(4,-25+b,3);view.ctx.shadowColor='#7dff6a';view.ctx.shadowBlur=10;view.ctx.fillStyle='#7dff6a';fillWorldCircle(-4,-25+b,1.6);fillWorldCircle(4,-25+b,1.6);view.ctx.shadowBlur=0;
 view.ctx.fillStyle='#f5b83d';view.ctx.beginPath();view.ctx.moveTo(-10,-34+b);view.ctx.lineTo(-10,-44+b);view.ctx.lineTo(-5,-38+b);view.ctx.lineTo(0,-46+b);view.ctx.lineTo(5,-38+b);view.ctx.lineTo(10,-44+b);view.ctx.lineTo(10,-34+b);view.ctx.closePath();view.ctx.fill();
 view.ctx.fillStyle='#7a3ea8';view.ctx.fillRect(-14,0+b,28,4);view.ctx.restore()}
