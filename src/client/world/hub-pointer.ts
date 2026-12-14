/** Taps inside zone maps and interiors: walk there or reach for an NPC, node or exit. */


import { showTownToast } from '../ui/notifications';
import { hubLocation } from './hub-location';
import { townHero, townInput } from './town-state';
import type { Vec2 } from '@shared/types';

export function handleZonePointerDown(p2: Vec2){const Z=hubLocation.zone;if(Z.gate&&Math.abs(p2.x-Z.gate.x)<120&&p2.y<Z.gate.y+30&&p2.y>Z.gate.y-180){townHero.tx=Z.gate.x;townHero.ty=Z.gate.y+40;townInput.pendingAction={k:'gate'};return}for(const q of Z.nodes){if(Math.abs(p2.x-q.x)<60&&p2.y<q.y+36&&p2.y>q.y-80){townHero.tx=q.x;townHero.ty=q.y+40;townInput.pendingAction={k:'cave',n:q.n};return}}
 if(Math.abs(p2.x-Z.sc.x)<22&&p2.y<Z.sc.y+8&&p2.y>Z.sc.y-62){townHero.tx=Z.sc.x;townHero.ty=Z.sc.y+36;townInput.pendingAction={k:'sc'};return}
 if(Math.hypot(p2.x-Z.back.x,p2.y-Z.back.y+20)<40){townHero.tx=Z.back.x;townHero.ty=Z.back.y+16;townInput.pendingAction={k:'back'};return}
 for(const m of Z.mobs)if(Math.abs(p2.x-m.x)<20&&p2.y<m.y+6&&p2.y>m.y-56){showTownToast(Z.gate?'Esses monstros vieram do Mundo Aberto. Entre pelo portão pra lutar!':`Esses monstros guardam a fase ${m.node}. Entre na caverna pra lutar!`);break}
 townHero.tx=p2.x;townHero.ty=p2.y}

export function handleRoomPointerDown(p2: Vec2){const R=hubLocation.room;for(const n of R.npc){if(Math.abs(p2.x-n.x)<22&&p2.y<n.y+8&&p2.y>n.y-62){const a=Math.atan2(townHero.y-n.y,townHero.x-n.x);townHero.tx=n.x+Math.cos(a)*40;townHero.ty=n.y+Math.max(14,Math.sin(a)*40);townInput.pendingAction={k:'rn',id:n.id};return}}townHero.tx=p2.x;townHero.ty=p2.y}
