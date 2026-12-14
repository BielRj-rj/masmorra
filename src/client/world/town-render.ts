/** Draws the kingdom town: buildings, props, lake, portals, lights and ambient life. */

import { EFFECT_FRAME_COUNTS } from '../data/assets';
import { WORLD_THEMES } from '../data/story';
import { clock } from '../game/clock';
import { session } from '../game/session';
import { bestPhaseReached, phasesInWorld } from '../game/world-progress';
import { fillRadialGlow, hexToRgb, drawOutlinedLabel, drawGroundShadow } from '../render/canvas-shapes';
import { dirOfA } from '../render/glow';
import { drawEffectFrameOn, loadedImages, drawPropSpriteOn } from '../render/sprites';
import {
  relocationOffset,
  TOWN_ARCH,
  TOWN_BARN,
  TOWN_DOCK,
  TOWN_EAST_HOUSES,
  TOWN_FARM,
  TOWN_GUARD_POST,
  TOWN_GUILD_HALL,
  TOWN_HOUSES,
  TOWN_LAKE,
  TOWN_OBELISK,
  TOWN_PET_SHOP,
  TOWN_QUICK_TRAVEL_SPOT,
  TOWN_SEA_POLYGON,
  TOWN_STREET_LAMPS,
  TOWN_WAYPOINT_GRAPH,
  TOWN_WELL,
  TOWN_WIDTH,
  TOWN_WINDMILL,
  WORLD_PORTALS,
  type RelocatedBuildingId,
  type TownHouse,
  type WorldPortal,
} from './town-layout';
import { driftingClouds, fireflies, townHero, townWalkers, type TownWalker } from './town-state';
import type { LightSource } from '../render/lighting';
import type { WorldObject } from '../game/legacy-types';
import { TAU } from '@shared/math';

export function drawGuildHall(g: CanvasRenderingContext2D) {
  const x = TOWN_GUILD_HALL.x,
    y = TOWN_GUILD_HALL.y;
  drawHouse(g, x, y, 150, 70, '#4a4652', '#8a8792');
  g.fillStyle = '#2a2430';
  g.fillRect(x - 28, y - 52, 56, 52);
  g.fillStyle = 'rgba(255,180,80,.22)';
  g.fillRect(x - 24, y - 48, 48, 44);
  // picaretas cruzadas na fachada
  g.strokeStyle = '#c9ccd6';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x - 16, y - 112);
  g.lineTo(x + 16, y - 84);
  g.moveTo(x + 16, y - 112);
  g.lineTo(x - 16, y - 84);
  g.stroke();
  g.fillStyle = '#6a4428';
  g.fillRect(x - 20, y - 116, 8, 4);
  g.fillRect(x + 12, y - 116, 8, 4);
  // carrinho com minério
  g.fillStyle = '#4a4652';
  g.fillRect(x + 82, y - 18, 34, 18);
  g.fillStyle = '#e8b04a';
  g.fillRect(x + 86, y - 24, 8, 6);
  g.fillRect(x + 98, y - 22, 9, 5);
  g.fillStyle = '#5ad1ff';
  g.fillRect(x + 106, y - 25, 5, 6);
  g.fillStyle = '#222';
  g.beginPath();
  g.arc(x + 88, y + 2, 4, 0, TAU);
  g.arc(x + 110, y + 2, 4, 0, TAU);
  g.fill();
  drawOutlinedLabel(g, x, y - 140, 'GUILDA DOS MINERADORES', '#e8b04a', 10);
}

export function drawGuildHallFront(g: CanvasRenderingContext2D) {
  const x = TOWN_GUILD_HALL.x,
    y = TOWN_GUILD_HALL.y + 50;
  g.fillStyle = '#7a5232';
  g.fillRect(x - 50, y - 26, 100, 26);
  g.fillStyle = '#5a3a22';
  g.fillRect(x - 54, y - 30, 108, 6);
  g.fillStyle = '#e8b04a';
  g.fillRect(x - 36, y - 36, 8, 6);
  g.fillRect(x - 26, y - 34, 7, 4);
  g.fillStyle = '#5ad1ff';
  g.beginPath();
  g.moveTo(x + 22, y - 44);
  g.lineTo(x + 28, y - 36);
  g.lineTo(x + 22, y - 30);
  g.lineTo(x + 16, y - 36);
  g.fill();
  drawPropSpriteOn(g, 'barrel', x - 70, y, 0.8);
}

export function drawPetShop(g: CanvasRenderingContext2D) {
  const x = TOWN_PET_SHOP.x,
    y = TOWN_PET_SHOP.y;
  drawHouse(g, x, y, 140, 64, '#3f8a4a', '#e8d8b0');
  g.fillStyle = '#4a2c18';
  g.fillRect(x - 10, y - 34, 20, 34);
  // patinhas
  for (const [px, py] of [
    [x - 46, y - 44],
    [x + 40, y - 44],
  ]) {
    g.fillStyle = '#8a5a32';
    g.beginPath();
    g.arc(px, py, 6, 0, TAU);
    g.fill();
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.arc(px - 5 + k * 5, py - 8, 2.5, 0, TAU);
      g.fill();
    }
  }
  g.fillStyle = '#9a6a3e';
  g.fillRect(x - 50, y + 6, 100, 20);
  g.strokeStyle = '#5a3a22';
  g.lineWidth = 2;
  g.strokeRect(x - 50, y + 6, 100, 20);
  drawOutlinedLabel(g, x, y + 20, 'PETS · EM BREVE', '#ffd76b', 9);
  drawOutlinedLabel(g, x, y - 130, 'CANIL DA VILA', '#7dffb0', 10);
}

export function drawFountain(g: CanvasRenderingContext2D) {
  const x = 480,
    y = 660;
  drawGroundShadow(g, x, y + 8, 82, 30, 0.3);
  g.fillStyle = '#8f8a96';
  g.beginPath();
  g.ellipse(x, y, 78, 34, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#b7b2be';
  g.beginPath();
  g.ellipse(x, y - 6, 78, 34, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#3d8fe0';
  g.beginPath();
  g.ellipse(x, y - 6, 66, 26, 0, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.35)';
  for (let i = 0; i < 6; i++) {
    const a = clock.time * 0.8 + i;
    g.fillRect((x + Math.cos(a) * 44) | 0, (y - 6 + Math.sin(a) * 16) | 0, 8, 2);
  }
  g.fillStyle = '#b7b2be';
  g.fillRect(x - 7, y - 48, 14, 42);
  g.fillStyle = '#d4d0da';
  g.beginPath();
  g.ellipse(x, y - 48, 24, 9, 0, 0, TAU);
  g.fill();
  for (let i = 0; i < 14; i++) {
    const q = (clock.time * 1.4 + i / 14) % 1,
      a = (i / 14) * TAU;
    g.fillStyle = `rgba(150,210,255,${1 - q})`;
    g.fillRect(
      x + Math.cos(a) * q * 40,
      y - 56 - Math.sin(q * Math.PI) * 24 + q * 40 * 0 + Math.sin(a) * q * 12,
      3,
      3,
    );
  }
}

export function drawWorkshop(g: CanvasRenderingContext2D) {
  const x = 630,
    y = 570;
  drawHouse(g, x, y, 124, 62, '#6a4a2a', '#b98b5a');
  g.fillStyle = '#3a2414';
  g.fillRect(x - 40, y - 50, 80, 50);
  g.fillStyle = 'rgba(255,200,120,.25)';
  g.fillRect(x - 36, y - 46, 72, 42);
  // prateleira com cadeiras/mesas de exposição
  drawPropSpriteOn(g, 'chair', x - 22, y - 4, 0.9);
  drawPropSpriteOn(g, 'table', x + 12, y - 2, 0.9);
  drawPropSpriteOn(g, 'shelf', x - 2, y - 50, 0.5);
  // placa
  g.fillStyle = '#6a4428';
  g.fillRect(x + 66, y - 82, 3, 40);
  g.fillStyle = '#9a6a3e';
  g.fillRect(x + 56, y - 92, 48, 22);
  g.strokeStyle = '#5a3a22';
  g.lineWidth = 2;
  g.strokeRect(x + 56, y - 92, 48, 22);
  drawOutlinedLabel(g, x + 80, y - 77, 'MÓVEIS', '#ffd76b', 9);
  drawOutlinedLabel(g, x, y - 118, 'MARCENARIA DO TIÃO', '#ffd76b', 10);
}

export function drawWorkshopFront(g: CanvasRenderingContext2D) {
  const x = 630,
    y = 600;
  // cavalete com tábua
  drawGroundShadow(g, x - 58, y, 20, 5);
  g.fillStyle = '#6a4428';
  g.fillRect(x - 74, y - 16, 3, 16);
  g.fillRect(x - 46, y - 16, 3, 16);
  g.fillStyle = '#c9a06a';
  g.fillRect(x - 80, y - 20, 40, 6);
  g.fillStyle = '#a8804a';
  g.fillRect(x - 80, y - 16, 40, 2);
  // pilha de tábuas
  drawGroundShadow(g, x + 58, y, 22, 5);
  for (let k = 0; k < 4; k++) {
    g.fillStyle = k % 2 ? '#c9a06a' : '#b8904a';
    g.fillRect(x + 38, y - 6 - k * 5, 42, 5);
  }
  g.fillStyle = '#8a6a3a';
  for (let k = 0; k < 4; k++) g.fillRect(x + 38, y - 6 - k * 5, 2, 5);
}

export function drawHouse(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  roof: string,
  wall: string,
) {
  drawGroundShadow(g, x, y + 2, w / 2 + 12, 12, 0.35);
  g.fillStyle = wall || '#b98b5a';
  g.fillRect(x - w / 2, y - h, w, h);
  g.fillStyle = 'rgba(0,0,0,.14)';
  for (let yy = y - h + 10; yy < y; yy += 10) g.fillRect(x - w / 2, yy, w, 2);
  g.fillStyle = '#5a3a22';
  g.fillRect(x - w / 2, y - h, 6, h);
  g.fillRect(x + w / 2 - 6, y - h, 6, h);
  g.fillStyle = roof;
  g.beginPath();
  g.moveTo(x - w / 2 - 16, y - h + 6);
  g.lineTo(x - w / 2 + 14, y - h - 44);
  g.lineTo(x + w / 2 - 14, y - h - 44);
  g.lineTo(x + w / 2 + 16, y - h + 6);
  g.fill();
  g.fillStyle = 'rgba(0,0,0,.2)';
  for (let k = 0; k < 4; k++) {
    const yy = y - h - 36 + k * 11;
    g.fillRect(x - w / 2 - 10 + k * -1, yy, w + 20, 2);
  }
  g.fillStyle = 'rgba(255,255,255,.12)';
  g.fillRect(x - w / 2 + 14, y - h - 44, w - 28, 4);
}

export function drawForge(g: CanvasRenderingContext2D) {
  const x = 150,
    y = 690;
  // estrutura de fundo
  drawGroundShadow(g, x, y + 4, 92, 12, 0.35);
  g.fillStyle = '#6d6a73';
  g.fillRect(x - 78, y - 60, 156, 60);
  g.fillStyle = '#5a5662';
  for (let yy = y - 58; yy < y; yy += 12)
    for (let xx = x - 78 + ((yy / 12) % 2) * 12; xx < x + 78; xx += 24) g.fillRect(xx, yy, 22, 2);
  g.fillStyle = '#8a5a32';
  g.fillRect(x - 78, y - 118, 156, 60);
  g.fillStyle = 'rgba(0,0,0,.18)';
  for (let yy = y - 114; yy < y - 58; yy += 10) g.fillRect(x - 78, yy, 156, 2);
  g.fillStyle = '#5a3a22';
  g.fillRect(x - 82, y - 120, 8, 120);
  g.fillRect(x + 74, y - 120, 8, 120);
  g.fillStyle = '#4a2a22';
  g.beginPath();
  g.moveTo(x - 96, y - 112);
  g.lineTo(x - 70, y - 150);
  g.lineTo(x + 70, y - 150);
  g.lineTo(x + 96, y - 112);
  g.fill();
  g.fillStyle = 'rgba(0,0,0,.25)';
  for (let k = 0; k < 3; k++) g.fillRect(x - 90 + k * 3, y - 140 + k * 10, 180 - k * 6, 2);
  // chaminé + fumaça
  g.fillStyle = '#6d6a73';
  g.fillRect(x - 56, y - 182, 24, 40);
  g.fillStyle = '#8a8792';
  g.fillRect(x - 59, y - 186, 30, 7);
  for (let i = 0; i < 5; i++) {
    const q = (clock.time * 0.4 + i / 5) % 1;
    g.fillStyle = `rgba(90,90,100,${0.5 * (1 - q)})`;
    g.beginPath();
    g.arc(x - 44 + Math.sin(q * 6 + i) * 8, y - 192 - q * 70, 6 + q * 12, 0, TAU);
    g.fill();
  }
  // fornalha
  g.fillStyle = '#57525e';
  g.fillRect(x - 74, y - 56, 46, 56);
  g.fillStyle = '#2a1a12';
  g.beginPath();
  g.arc(x - 51, y - 24, 15, Math.PI, 0);
  g.lineTo(x - 36, y - 4);
  g.lineTo(x - 66, y - 4);
  g.fill();
  g.save();
  g.globalCompositeOperation = 'lighter';
  fillRadialGlow(g, x - 51, y - 16, 46, '255,140,40', 0.55 + Math.sin(clock.time * 9) * 0.1);
  g.restore();
  drawEffectFrameOn(g, 'fire', ((clock.time * 10) | 0) % (EFFECT_FRAME_COUNTS.fire || 4), x - 51, y - 12, 0.9);
  // ferramentas penduradas
  g.fillStyle = '#3a3a44';
  g.fillRect(x - 10, y - 104, 3, 22);
  g.fillRect(x - 15, y - 106, 13, 7);
  g.fillRect(x + 4, y - 104, 2, 24);
  g.fillRect(x + 9, y - 104, 2, 24);
  g.fillRect(x + 4, y - 106, 7, 3);
  for (let k = 0; k < 3; k++) {
    g.fillStyle = '#c9ccd6';
    g.fillRect(x + 30 + k * 14, y - 108, 4, 40);
    g.fillStyle = '#ffd76b';
    g.fillRect(x + 27 + k * 14, y - 72, 10, 3);
    g.fillStyle = '#6a4428';
    g.fillRect(x + 31 + k * 14, y - 69, 2, 8);
  }
  // placa
  g.fillStyle = '#6a4428';
  g.fillRect(x + 86, y - 110, 3, 40);
  g.fillStyle = '#9a6a3e';
  g.fillRect(x + 80, y - 104, 34, 22);
  g.strokeStyle = '#5a3a22';
  g.lineWidth = 2;
  g.strokeRect(x + 80, y - 104, 34, 22);
  g.fillStyle = '#3a3a44';
  g.fillRect(x + 89, y - 96, 16, 4);
  g.fillRect(x + 94, y - 92, 6, 6);
  drawOutlinedLabel(g, x, y - 160, 'FERRARIA DO BORIN', '#ffd76b', 11);
}

export function drawForgeFront(g: CanvasRenderingContext2D) {
  const x = 150,
    y = 690,
    ax = 160,
    ay = 722;
  drawGroundShadow(g, ax, ay, 24, 6);
  g.fillStyle = '#3a3a44';
  g.fillRect(ax - 8, ay - 18, 16, 18);
  g.fillStyle = '#5a5a66';
  g.beginPath();
  g.moveTo(ax - 26, ay - 26);
  g.lineTo(ax + 20, ay - 26);
  g.lineTo(ax + 28, ay - 20);
  g.lineTo(ax - 18, ay - 16);
  g.fill();
  g.fillStyle = '#8a8a96';
  g.fillRect(ax - 26, ay - 28, 46, 3);
  const hit = (clock.time * 1.6) % 1;
  if (hit < 0.12) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) {
      g.fillStyle = '#ffd76b';
      g.fillRect(ax + Math.cos(i) * hit * 120, ay - 30 - Math.abs(Math.sin(i * 2)) * hit * 90, 2, 2);
    }
    fillRadialGlow(g, ax, ay - 28, 24, '255,200,80', 0.6);
    g.restore();
  }
  g.fillStyle = '#ff9a3a';
  g.fillRect(ax - 6, ay - 31, 14, 3);
  drawPropSpriteOn(g, 'bucketw', x + 40, y + 38, 0.9);
  // pedra de amolar
  const gx = x + 76,
    gy = y + 36;
  drawGroundShadow(g, gx, gy, 16, 5);
  g.fillStyle = '#6a4428';
  g.fillRect(gx - 14, gy - 12, 4, 12);
  g.fillRect(gx + 10, gy - 12, 4, 12);
  g.save();
  g.translate(gx, gy - 18);
  g.rotate(clock.time * 4);
  g.fillStyle = '#9a96a4';
  g.beginPath();
  g.arc(0, 0, 11, 0, TAU);
  g.fill();
  g.fillStyle = '#7d7888';
  g.fillRect(-11, -1, 22, 2);
  g.restore();
  drawPropSpriteOn(g, 'barrel', x - 62, y + 36, 0.85);
}

export function drawMarketStall(g: CanvasRenderingContext2D) {
  const x = 810,
    y = 690;
  drawGroundShadow(g, x, y, 90, 12, 0.35);
  // fundo: parede de tecido e prateleiras
  g.fillStyle = '#7a5232';
  g.fillRect(x - 74, y - 100, 7, 100);
  g.fillRect(x + 67, y - 100, 7, 100);
  g.fillStyle = '#2f9a5e';
  g.fillRect(x - 67, y - 86, 134, 46);
  g.fillStyle = 'rgba(0,0,0,.18)';
  for (let k = 0; k < 6; k++) g.fillRect(x - 67 + k * 24, y - 86, 2, 46);
  g.fillStyle = '#9a6a3e';
  g.fillRect(x - 62, y - 60, 124, 4);
  const PC = ['#e5484d', '#3b8cf0', '#22c55e', '#b07cff', '#ffd76b', '#ff9a3a'];
  for (let k = 0; k < 8; k++) {
    g.fillStyle = PC[k % 6];
    g.fillRect(x - 56 + k * 15, y - 72, 7, 11);
    g.fillStyle = '#fff8';
    g.fillRect(x - 55 + k * 15, y - 70, 2, 4);
    g.fillStyle = '#d4d0da';
    g.fillRect(x - 55 + k * 15, y - 75, 5, 3);
  }
  // toldo
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? '#f4efe6' : '#2f9a5e';
    g.beginPath();
    const x0 = x - 84 + i * 21;
    g.moveTo(x0, y - 118);
    g.lineTo(x0 + 21, y - 118);
    g.lineTo(x0 + 21, y - 90);
    g.arc(x0 + 10.5, y - 90, 10.5, 0, Math.PI);
    g.fill();
  }
  g.fillStyle = '#1f6a40';
  g.fillRect(x - 86, y - 124, 172, 8);
  // lanternas
  for (const s of [-1, 1]) {
    const lx = x + s * 60,
      ly = y - 80 + Math.sin(clock.time * 2 + s) * 1.5;
    g.fillStyle = '#3a2a20';
    g.fillRect(lx, y - 90, 1, 8);
    g.fillStyle = '#ffb347';
    g.fillRect(lx - 4, ly, 9, 10);
    g.save();
    g.globalCompositeOperation = 'lighter';
    fillRadialGlow(g, lx, ly + 5, 26, '255,190,90', 0.35);
    g.restore();
  }
  // placa
  g.fillStyle = '#9a6a3e';
  g.fillRect(x - 44, y - 146, 88, 20);
  g.strokeStyle = '#5a3a22';
  g.lineWidth = 2;
  g.strokeRect(x - 44, y - 146, 88, 20);
  g.fillStyle = '#5a3a22';
  g.fillRect(x - 30, y - 126, 2, 8);
  g.fillRect(x + 28, y - 126, 2, 8);
  drawOutlinedLabel(g, x, y - 132, 'MERCADO DA ZARA', '#ffd76b', 9);
}

export function drawMarketStallFront(g: CanvasRenderingContext2D) {
  const x = 810,
    y = 690;
  g.fillStyle = '#9a6a3e';
  g.fillRect(x - 78, y - 32, 156, 32);
  for (let k = 0; k < 7; k++) {
    g.fillStyle = k % 2 ? '#c0303a' : '#ffd76b';
    g.fillRect(x - 78 + k * 22.3, y - 24, 22.3, 14);
  }
  g.fillStyle = '#7a5232';
  g.fillRect(x - 82, y - 36, 164, 7);
  g.fillStyle = 'rgba(0,0,0,.2)';
  g.fillRect(x - 78, y - 4, 156, 4);
  // mercadorias no balcão
  g.fillStyle = '#7a5232';
  g.fillRect(x - 70, y - 48, 30, 13);
  for (let k = 0; k < 6; k++) {
    g.fillStyle = k % 2 ? '#e5484d' : '#ff9a3a';
    g.beginPath();
    g.arc(x - 64 + k * 4.5, y - 50, 3, 0, TAU);
    g.fill();
  }
  drawPropSpriteOn(g, 'chest', x + 48, y - 34, 0.7);
  for (let k = 0; k < 3; k++) {
    g.fillStyle = ['#e5484d', '#3b8cf0', '#22c55e'][k];
    g.fillRect(x + 6 + k * 10, y - 48, 7, 12);
    g.fillStyle = '#d4d0da';
    g.fillRect(x + 7 + k * 10, y - 51, 5, 3);
  }
  drawPropSpriteOn(g, 'barrels', x + 92, y + 40, 0.75);
  drawPropSpriteOn(g, 'vase', x - 96, y + 30, 0.8);
}

export function drawArcaneTower(g: CanvasRenderingContext2D) {
  const x = 170,
    y = 985;
  drawGroundShadow(g, x, y + 4, 84, 12, 0.35);
  // alcova de pedra com estantes
  g.fillStyle = '#4a4652';
  g.fillRect(x - 76, y - 100, 152, 100);
  g.fillStyle = '#3a3642';
  for (let yy = y - 96; yy < y; yy += 14)
    for (let xx = x - 76 + ((yy / 14) % 2) * 14; xx < x + 76; xx += 28) g.fillRect(xx, yy, 26, 2);
  for (const s of [-1, 1]) {
    const bx = x + s * 48 - 18;
    g.fillStyle = '#5a3a22';
    g.fillRect(bx, y - 92, 36, 80);
    for (let k = 0; k < 3; k++) {
      g.fillStyle = '#3a2a20';
      g.fillRect(bx + 2, y - 90 + k * 26, 32, 22);
      const BC = ['#c0303a', '#3b8cf0', '#b07cff', '#22c55e', '#ffd76b'];
      for (let b = 0; b < 5; b++) {
        g.fillStyle = BC[(b + k) % 5];
        g.fillRect(bx + 4 + b * 6, y - 86 + k * 26, 5, 18);
      }
    }
  }
  // arco + telhado roxo
  g.fillStyle = '#5a2aa0';
  g.beginPath();
  g.moveTo(x - 92, y - 96);
  g.lineTo(x, y - 160);
  g.lineTo(x + 92, y - 96);
  g.fill();
  g.fillStyle = '#4a1f88';
  g.beginPath();
  g.moveTo(x, y - 160);
  g.lineTo(x + 92, y - 96);
  g.lineTo(x + 20, y - 96);
  g.fill();
  g.fillStyle = '#ffd76b';
  g.beginPath();
  g.arc(x, y - 164, 5, 0, TAU);
  g.fill();
  // cristal flutuante
  const cy = y - 120 + Math.sin(clock.time * 2) * 4;
  g.save();
  g.globalCompositeOperation = 'lighter';
  fillRadialGlow(g, x, cy, 40, '170,120,255', 0.55);
  g.restore();
  g.fillStyle = '#c9a7ff';
  g.beginPath();
  g.moveTo(x, cy - 12);
  g.lineTo(x + 7, cy);
  g.lineTo(x, cy + 12);
  g.lineTo(x - 7, cy);
  g.fill();
  g.fillStyle = '#fff';
  g.fillRect(x - 2, cy - 6, 2, 6);
  // círculo mágico no chão
  g.save();
  g.translate(x, y + 4);
  g.scale(1, 0.38);
  g.globalCompositeOperation = 'lighter';
  g.strokeStyle = `rgba(150,110,255,${0.5 + Math.sin(clock.time * 2) * 0.15})`;
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, 0, 50, 0, TAU);
  g.stroke();
  g.rotate(clock.time * 0.5);
  for (let i = 0; i < 6; i++) {
    g.rotate(TAU / 6);
    g.fillStyle = 'rgba(190,160,255,.8)';
    g.fillRect(42, -3, 7, 6);
  }
  g.restore();
  drawOutlinedLabel(g, x, y - 176, 'TORRE ARCANA', '#c9b6ff', 11);
}

export function drawArcaneTowerFront(g: CanvasRenderingContext2D) {
  const x = 170,
    y = 1012;
  drawGroundShadow(g, x, y, 18, 5);
  g.fillStyle = '#5a3a22';
  g.fillRect(x - 4, y - 22, 8, 22);
  g.fillStyle = '#7a5232';
  g.beginPath();
  g.moveTo(x - 18, y - 30);
  g.lineTo(x + 18, y - 26);
  g.lineTo(x + 16, y - 20);
  g.lineTo(x - 16, y - 24);
  g.fill();
  g.fillStyle = '#f4efe6';
  g.fillRect(x - 13, y - 31, 12, 6);
  g.fillRect(x + 1, y - 30, 12, 6);
  g.fillStyle = '#b07cff';
  g.fillRect(x - 10, y - 29, 6, 1);
  g.fillRect(x + 4, y - 28, 6, 1);
  for (let i = 0; i < 6; i++) {
    const q = (clock.time * 0.5 + i / 6) % 1;
    g.fillStyle = `rgba(200,170,255,${1 - q})`;
    g.fillRect(x - 60 + i * 24, y - 12 - q * 50, 3, 3);
  }
}

export function drawArenaFloor(g: CanvasRenderingContext2D) {
  const x = 790,
    y = 1040;
  g.fillStyle = 'rgba(0,0,0,.25)';
  g.beginPath();
  g.ellipse(x, y + 4, 112, 36, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#8a8792';
  g.beginPath();
  g.ellipse(x, y, 108, 34, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#d8b878';
  g.beginPath();
  g.ellipse(x, y, 98, 28, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#c9a86a';
  g.beginPath();
  g.ellipse(x + 10, y + 4, 60, 14, 0, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(140,30,30,.35)';
  g.save();
  g.translate(x, y);
  g.scale(1, 0.3);
  g.strokeStyle = 'rgba(160,40,40,.5)';
  g.lineWidth = 5;
  g.beginPath();
  g.arc(0, 0, 48, 0, TAU);
  g.stroke();
  g.beginPath();
  g.moveTo(-20, -20);
  g.lineTo(20, 20);
  g.moveTo(20, -20);
  g.lineTo(-20, 20);
  g.stroke();
  g.restore();
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * TAU;
    g.fillStyle = '#6d6a73';
    g.fillRect(x + Math.cos(a) * 104 - 3, y + Math.sin(a) * 32 - 3, 6, 5);
  }
}

export function drawArenaWall(g: CanvasRenderingContext2D) {
  const x = 790,
    y = 982;
  drawGroundShadow(g, x, y + 4, 96, 12, 0.35);
  // muralha estilo coliseu
  g.fillStyle = '#7d6a5a';
  g.fillRect(x - 92, y - 104, 184, 104);
  g.fillStyle = '#6a5848';
  for (let yy = y - 100; yy < y; yy += 14)
    for (let xx = x - 92 + ((yy / 14) % 2) * 16; xx < x + 92; xx += 32) g.fillRect(xx, yy, 30, 2);
  g.fillStyle = '#8f7a68';
  for (let k = 0; k < 10; k++) g.fillRect(x - 92 + k * 19, y - 116, 12, 14);
  g.fillStyle = '#5a4838';
  g.fillRect(x - 92, y - 104, 184, 4);
  // arcos
  for (const ax of [-62, 62]) {
    g.fillStyle = '#2a1a14';
    g.beginPath();
    g.arc(x + ax, y - 58, 14, Math.PI, 0);
    g.lineTo(x + ax + 14, y - 30);
    g.lineTo(x + ax - 14, y - 30);
    g.fill();
    g.fillStyle = 'rgba(255,160,60,.25)';
    g.fillRect(x + ax - 10, y - 52, 20, 20);
  }
  // portão com grade atrás do Gruk
  g.fillStyle = '#1a0e0a';
  g.beginPath();
  g.arc(x, y - 60, 28, Math.PI, 0);
  g.lineTo(x + 28, y);
  g.lineTo(x - 28, y);
  g.fill();
  g.fillStyle = '#4a4652';
  for (let k = 0; k < 6; k++) g.fillRect(x - 24 + k * 9, y - 84, 3, 84);
  g.fillRect(x - 28, y - 70, 56, 3);
  g.fillRect(x - 28, y - 40, 56, 3);
  g.fillStyle = '#a89888';
  g.beginPath();
  g.arc(x, y - 60, 32, Math.PI, 0);
  g.arc(x, y - 60, 28, 0, Math.PI, true);
  g.fill();
  g.fillStyle = '#ffd76b';
  g.fillRect(x - 4, y - 96, 8, 8);
  // estandartes
  for (const bx of [-34, 34]) {
    const w = Math.sin(clock.time * 2 + bx) * 1.5;
    g.fillStyle = '#a8202a';
    g.beginPath();
    g.moveTo(x + bx - 10, y - 104);
    g.lineTo(x + bx + 10, y - 104);
    g.lineTo(x + bx + 10 + w, y - 50);
    g.lineTo(x + bx + w, y - 58);
    g.lineTo(x + bx - 10 + w, y - 50);
    g.fill();
    g.fillStyle = '#e8e0d0';
    g.beginPath();
    g.arc(x + bx + w / 2, y - 86, 5, 0, TAU);
    g.fill();
    g.fillStyle = '#1a0a0a';
    g.fillRect(x + bx - 3 + w / 2, y - 88, 2, 2);
    g.fillRect(x + bx + 1 + w / 2, y - 88, 2, 2);
    g.fillStyle = '#e8e0d0';
    g.fillRect(x + bx - 7 + w / 2, y - 78, 14, 2);
    g.save();
    g.translate(x + bx + w / 2, y - 74);
    g.rotate(0.7);
    g.fillRect(-6, -1, 12, 2);
    g.restore();
  }
  // tochas
  for (const tx of [-96, 96]) {
    g.fillStyle = '#3a2a20';
    g.fillRect(x + tx - 2, y - 126, 4, 22);
    drawEffectFrameOn(g, 'fire', ((clock.time * 10 + tx) | 0) % (EFFECT_FRAME_COUNTS.fire || 4), x + tx, y - 130, 0.8);
    g.save();
    g.globalCompositeOperation = 'lighter';
    fillRadialGlow(g, x + tx, y - 136, 46, '255,150,50', 0.45);
    g.restore();
  }
  // placa
  g.fillStyle = '#5a3a22';
  g.fillRect(x - 58, y - 150, 116, 24);
  g.fillStyle = '#8a5a32';
  g.fillRect(x - 55, y - 147, 110, 18);
  g.strokeStyle = '#c9ccd6';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x - 50, y - 146);
  g.lineTo(x - 38, y - 130);
  g.moveTo(x - 38, y - 146);
  g.lineTo(x - 50, y - 130);
  g.moveTo(x + 38, y - 146);
  g.lineTo(x + 50, y - 130);
  g.moveTo(x + 50, y - 146);
  g.lineTo(x + 38, y - 130);
  g.stroke();
  drawOutlinedLabel(g, x, y - 134, 'ARENA DO GRUK', '#ffd76b', 11);
}

export function drawArenaWallFront(g: CanvasRenderingContext2D) {
  const x = 790,
    y = 1012;
  // suportes de armas nas laterais
  for (const s of [-1, 1]) {
    const rx = x + s * 74;
    drawGroundShadow(g, rx, y, 22, 5);
    g.fillStyle = '#6a4428';
    g.fillRect(rx - 18, y - 44, 4, 44);
    g.fillRect(rx + 14, y - 44, 4, 44);
    g.fillRect(rx - 20, y - 40, 40, 4);
    g.fillRect(rx - 20, y - 16, 40, 4);
    const W2: readonly (readonly [color: string, slot: number])[] =
      s < 0
        ? [
            ['#c9ccd6', 0],
            ['#a77a4a', 1],
            ['#c9ccd6', 2],
          ]
        : [
            ['#7a5a3a', 0],
            ['#c9ccd6', 1],
            ['#a77a4a', 2],
          ];
    W2.forEach(([c, k]) => {
      g.fillStyle = c;
      g.fillRect(rx - 12 + k * 10, y - 56, 3, 48);
      g.fillStyle = '#ffd76b';
      g.fillRect(rx - 14 + k * 10, y - 26, 7, 2);
    });
    // escudo redondo
    g.fillStyle = s < 0 ? '#a8202a' : '#2f5fa8';
    g.beginPath();
    g.arc(rx + s * 26, y - 24, 11, 0, TAU);
    g.fill();
    g.strokeStyle = '#c9a640';
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = '#c9a640';
    g.beginPath();
    g.arc(rx + s * 26, y - 24, 3, 0, TAU);
    g.fill();
  }
  // bonecos de treino
  for (const dx of [-40, 44]) {
    const bx = x + dx,
      by = y + 44;
    drawGroundShadow(g, bx, by, 12, 4);
    g.fillStyle = '#6a4428';
    g.fillRect(bx - 2, by - 40, 4, 40);
    g.fillStyle = '#d8b878';
    g.fillRect(bx - 9, by - 36, 18, 20);
    g.fillRect(bx - 15, by - 32, 30, 4);
    g.beginPath();
    g.arc(bx, by - 43, 7, 0, TAU);
    g.fill();
    g.fillStyle = '#a8202a';
    g.beginPath();
    g.arc(bx, by - 28, 4, 0, TAU);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(bx, by - 28, 1.5, 0, TAU);
    g.fill();
  }
  drawPropSpriteOn(g, 'chest', x + 28, y + 6, 0.7);
}

export function drawKiroCamp(g: CanvasRenderingContext2D) {
  const x = 217,
    y = 1262;
  // chão de terra
  g.fillStyle = 'rgba(110,80,45,.35)';
  g.beginPath();
  g.ellipse(x, y + 6, 62, 22, 0, 0, TAU);
  g.fill();
  // barraca atrás
  const tx = x - 4,
    ty = y - 30;
  drawGroundShadow(g, tx, ty + 2, 34, 8, 0.3);
  g.fillStyle = '#3f7a3a';
  g.beginPath();
  g.moveTo(tx - 32, ty);
  g.lineTo(tx, ty - 44);
  g.lineTo(tx + 32, ty);
  g.fill();
  g.fillStyle = '#2f5a2c';
  g.beginPath();
  g.moveTo(tx, ty - 44);
  g.lineTo(tx + 32, ty);
  g.lineTo(tx + 8, ty);
  g.fill();
  g.fillStyle = '#16240e';
  g.beginPath();
  g.moveTo(tx - 8, ty);
  g.lineTo(tx, ty - 22);
  g.lineTo(tx + 8, ty);
  g.fill();
  g.fillStyle = '#6a4428';
  g.fillRect(tx - 1, ty - 52, 2, 10);
  g.fillStyle = '#ffd76b';
  g.fillRect(tx + 1, ty - 52, 8, 5);
}

export function drawKiroFront(g: CanvasRenderingContext2D) {
  const x = 217,
    y = 1262;
  // fogueira
  const fx = x + 34,
    fy = y + 16;
  drawGroundShadow(g, fx, fy, 14, 4);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU;
    g.fillStyle = '#6d6a73';
    g.beginPath();
    g.arc(fx + Math.cos(a) * 12, fy + Math.sin(a) * 5, 3.5, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#5a3a22';
  g.fillRect(fx - 9, fy - 3, 18, 4);
  drawEffectFrameOn(g, 'fire', ((clock.time * 10) | 0) % (EFFECT_FRAME_COUNTS.fire || 4), fx, fy - 4, 0.6);
  g.save();
  g.globalCompositeOperation = 'lighter';
  fillRadialGlow(g, fx, fy - 10, 44, '255,150,50', 0.4 + Math.sin(clock.time * 9) * 0.06);
  g.restore();
  // tronco pra sentar
  g.fillStyle = '#6a4428';
  g.fillRect(fx - 14, fy + 12, 30, 8);
  g.fillStyle = '#c9a06a';
  g.beginPath();
  g.ellipse(fx + 16, fy + 16, 3, 4, 0, 0, TAU);
  g.fill();
  // mesa com mapa
  const mx = x - 36,
    my = y + 14;
  drawGroundShadow(g, mx, my, 16, 4);
  g.fillStyle = '#6a4428';
  g.fillRect(mx - 12, my - 12, 3, 12);
  g.fillRect(mx + 9, my - 12, 3, 12);
  g.fillStyle = '#8a5a32';
  g.fillRect(mx - 15, my - 16, 30, 5);
  g.fillStyle = '#f0e0b0';
  g.fillRect(mx - 11, my - 22, 22, 8);
  g.fillStyle = '#c0303a';
  g.fillRect(mx - 2, my - 20, 3, 3);
  g.strokeStyle = '#8a6a3a';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(mx - 9, my - 16);
  g.lineTo(mx + 7, my - 19);
  g.stroke();
  // placa
  g.fillStyle = '#6a4428';
  g.fillRect(x - 58, y - 22, 3, 30);
  g.fillStyle = '#9a6a3e';
  g.fillRect(x - 74, y - 30, 34, 14);
  drawOutlinedLabel(g, x - 57, y - 20, 'MAPAS', '#ffd76b', 7);
}

export function drawQuestBoard(g: CanvasRenderingContext2D) {
  const x = 310,
    y = 812;
  drawGroundShadow(g, x, y, 30, 7);
  g.fillStyle = '#6a4428';
  g.fillRect(x - 26, y - 56, 5, 56);
  g.fillRect(x + 21, y - 56, 5, 56);
  g.fillStyle = '#9a6a3e';
  g.fillRect(x - 30, y - 66, 60, 40);
  g.fillStyle = '#5a3a22';
  g.strokeStyle = '#5a3a22';
  g.lineWidth = 3;
  g.strokeRect(x - 30, y - 66, 60, 40);
  const P = ['#f4efe6', '#ffe9a8', '#f4efe6'];
  P.forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect(x - 24 + i * 17, y - 60 + (i % 2) * 4, 14, 18);
    g.fillStyle = '#c0303a';
    g.fillRect(x - 18 + i * 17, y - 61 + (i % 2) * 4, 3, 3);
  });
  drawOutlinedLabel(g, x, y - 72, 'MISSÕES', '#ffd76b', 11);
}

export function drawQuickTravelCircle(g: CanvasRenderingContext2D) {
  const x = TOWN_QUICK_TRAVEL_SPOT.x,
    y = TOWN_QUICK_TRAVEL_SPOT.y;
  drawGroundShadow(g, x, y + 2, 34, 10);
  g.save();
  g.globalCompositeOperation = 'lighter';
  fillRadialGlow(g, x, y - 30, 56, '255,200,80', 0.45 + Math.sin(clock.time * 4) * 0.12);
  g.restore();
  g.fillStyle = '#ffd76b';
  g.save();
  g.translate(x, y - 30);
  g.scale(1, 1.3);
  g.globalAlpha = 0.9;
  g.lineWidth = 4;
  g.strokeStyle = '#ffd76b';
  g.beginPath();
  g.arc(0, 0, 22, 0, TAU);
  g.stroke();
  g.rotate(clock.time * 2);
  g.strokeStyle = '#fff6';
  g.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    g.rotate(TAU / 3);
    g.beginPath();
    g.arc(0, 0, 14, 0, 2);
    g.stroke();
  }
  g.restore();
  drawOutlinedLabel(g, x, y + 16, 'ATALHO', '#ffd76b', 10);
}

export function drawTree(g: CanvasRenderingContext2D, x: number, y: number, pine?: boolean) {
  drawGroundShadow(g, x, y, 26, 9, 0.3);
  if (pine) g.drawImage(loadedImages.m_tree, 4, 101, 85, 91, x - 43, y - 86, 85, 91);
  else g.drawImage(loadedImages.m_tree, 1, 0, 94, 80, x - 47, y - 76, 94, 80);
}

export function townLightSources(): LightSource[] {
  const L: LightSource[] = [];
  for (const l of TOWN_STREET_LAMPS) L.push([l[0], l[1] - 51, 80, '255,190,90', 0.4]);
  for (const H of [...TOWN_HOUSES, ...TOWN_EAST_HOUSES])
    for (const sd of [-1, 1]) L.push([H.x + (sd * H.w) / 4, H.y - H.h + 24, 46, '255,200,110', 0.35]);
  const off = (k: RelocatedBuildingId, x: number, y: number): [number, number] => {
    const [dx, dy] = relocationOffset(k);
    return [x + dx, y + dy];
  };
  L.push(
    [...off('forge', 150, 650), 110, '255,130,40', 0.45],
    [...off('kiro', 251, 1268), 80, '255,140,40', 0.45],
    [...off('rack', 694, 860), 60, '255,150,50', 0.4],
    [...off('rack', 886, 860), 60, '255,150,50', 0.4],
    [...off('work', 630, 530), 60, '255,200,110', 0.35],
    [TOWN_GUILD_HALL.x, TOWN_GUILD_HALL.y - 26, 70, '255,180,80', 0.4],
    [TOWN_PET_SHOP.x, TOWN_PET_SHOP.y - 30, 50, '255,210,120', 0.3],
    [480, 640, 90, '120,180,255', 0.18],
    [TOWN_GUARD_POST.x, TOWN_GUARD_POST.y - 30, 60, '255,200,110', 0.3],
    [TOWN_ARCH.x - 58, TOWN_ARCH.y - 114, 80, '255,140,40', 0.45],
    [TOWN_ARCH.x + 58, TOWN_ARCH.y - 114, 80, '255,140,40', 0.45],
    [TOWN_OBELISK.x, TOWN_OBELISK.y - 160, 120, '170,120,255', 0.4],
    [1640, 2100, 70, '255,190,90', 0.35],
    [TOWN_BARN.x, TOWN_BARN.y - 40, 60, '255,200,110', 0.3],
    [townHero.x, townHero.y - 20, 110, '255,240,210', 0.16],
  );
  const mx = Math.max(1, session.save.mundo || 1);
  for (const P of WORLD_PORTALS)
    if (P.w <= mx) L.push([P.x, P.y - 50, 110, hexToRgb(WORLD_THEMES[P.w][3]), 0.35]);
  for (const w of townWalkers) if (w.g) L.push([w.x, w.y - 30, 60, '255,180,80', 0.3]);
  return L;
}

export function zoneLightSources(Z: WorldObject): LightSource[] {
  const L: LightSource[] = [
    [Z.camp.x + 30, Z.camp.y + 18, 190, '255,140,40', 0.5],
    [Z.back.x, Z.back.y - 30, 90, '110,170,255', 0.4],
    [townHero.x, townHero.y - 20, 120, '255,240,210', 0.18],
  ];
  const b = bestPhaseReached(Z.w);
  for (const q of Z.nodes)
    if (q.n <= b + 1)
      L.push([q.x, q.y - 20, 90, q.n % 5 === 0 || q.n === Z.n ? '255,60,40' : '255,200,80', 0.3]);
  return L;
}

export function drawFlyingCarpet(g: CanvasRenderingContext2D, x: number, y: number, dir: number) {
  const b = Math.sin(clock.time * 3) * 2,
    side = dir === 1 || dir === 3,
    w = side ? 50 : 36,
    h = side ? 14 : 22;
  g.save();
  g.translate(x, y - 8 + b);
  g.fillStyle = 'rgba(0,0,0,.25)';
  g.beginPath();
  g.ellipse(0, 14 - b, w * 0.5, 5, 0, 0, TAU);
  g.fill();
  const N = 8;
  for (let i = 0; i < N; i++) {
    const x0 = -w / 2 + (i * w) / N,
      wy = Math.sin(clock.time * 6 + i * 0.9) * 1.6;
    g.fillStyle = '#b8323a';
    g.fillRect(x0, -h / 2 + wy, w / N + 0.6, h);
    g.fillStyle = '#ffd76b';
    g.fillRect(x0, -h / 2 + wy, w / N + 0.6, 2);
    g.fillRect(x0, h / 2 - 2 + wy, w / N + 0.6, 2);
    if (i % 2) ((g.fillStyle = '#6a1a40'), g.fillRect(x0 + 1, -2 + wy, w / N - 1, 4));
  }
  g.fillStyle = '#ffd76b';
  for (const s of [-1, 1])
    for (let k = 0; k < 3; k++) g.fillRect(s * (w / 2 + 1) - (s < 0 ? 3 : 0), -h / 2 + 2 + k * (h / 3), 3, 2);
  g.restore();
}

export function drawCastle(g: CanvasRenderingContext2D) {
  const cx = 480,
    by = 420,
    s = 1.25,
    WW = 96 * s,
    GW = 64 * s,
    TWd = 96 * s,
    left0 = cx - GW - 2 * WW;
  drawGroundShadow(g, cx, by, 470, 22, 0.35);
  for (let k = 0; k < 2; k++)
    g.drawImage(loadedImages.m_castle, 160, 32, 96, 224, left0 + k * WW, by - 224 * s, WW, 224 * s);
  for (let k = 0; k < 2; k++) {
    g.save();
    g.translate(cx + GW + (k + 1) * WW, 0);
    g.scale(-1, 1);
    g.drawImage(loadedImages.m_castle, 160, 32, 96, 224, 0, by - 224 * s, WW, 224 * s);
    g.restore();
  }
  g.fillStyle = '#bdc6a8';
  g.fillRect(cx - GW, by - 232 * s, GW * 2, 232 * s - 6);
  g.drawImage(loadedImages.m_castle, 256, 0, 64, 256, cx - GW, by - 256 * s, GW, 256 * s);
  g.save();
  g.translate(cx + GW, 0);
  g.scale(-1, 1);
  g.drawImage(loadedImages.m_castle, 256, 0, 64, 256, 0, by - 256 * s, GW, 256 * s);
  g.restore();
  const tl = left0 - TWd;
  g.drawImage(loadedImages.m_castle, 32, 0, 96, 352, tl, by - 352 * s, TWd, 352 * s);
  g.save();
  g.translate(cx + GW + 2 * WW + TWd, 0);
  g.scale(-1, 1);
  g.drawImage(loadedImages.m_castle, 32, 0, 96, 352, 0, by - 352 * s, TWd, 352 * s);
  g.restore();
  // tapete vermelho na porta
  g.fillStyle = '#8a1f2a';
  g.fillRect(cx - 22, by - 8, 44, 14);
  g.fillStyle = '#ffd76b';
  g.fillRect(cx - 22, by - 8, 44, 2);
  for (const sd of [-1, 1]) {
    const x = cx + sd * (GW + 2 * WW + TWd / 2),
      y = by - 352 * s + 4;
    g.fillStyle = '#3a2a20';
    g.fillRect(x - 1, y - 40, 3, 40);
    const w = Math.sin(clock.time * 3 + sd) * 3;
    g.fillStyle = '#c0303a';
    g.beginPath();
    g.moveTo(x + 2, y - 40);
    g.quadraticCurveTo(x + 14, y - 36 + w, x + 26, y - 32);
    g.lineTo(x + 2, y - 22);
    g.fill();
    g.fillStyle = '#ffd76b';
    g.fillRect(x + 8, y - 34, 4, 4);
  }
  // estandartes na fachada
  for (const sd of [-1, 1]) {
    const x = cx + sd * (GW + WW),
      y = by - 224 * s + 30,
      w = Math.sin(clock.time * 2 + sd) * 1.5;
    g.fillStyle = '#a8202a';
    g.beginPath();
    g.moveTo(x - 12, y);
    g.lineTo(x + 12, y);
    g.lineTo(x + 12 + w, y + 70);
    g.lineTo(x + w, y + 60);
    g.lineTo(x - 12 + w, y + 70);
    g.fill();
    g.fillStyle = '#ffd76b';
    g.beginPath();
    g.arc(x + w / 2, y + 24, 6, 0, TAU);
    g.fill();
    g.fillStyle = '#3a2a20';
    g.fillRect(x - 14, y - 3, 28, 4);
  }
  drawOutlinedLabel(g, cx, by - 256 * s - 14, 'CASTELO DE VALDORIA', '#ffd76b', 12);
}

export function traceLakeOutline(g: CanvasRenderingContext2D, k: number, dx?: number, dy?: number) {
  const L = TOWN_LAKE;
  g.beginPath();
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * TAU,
      r = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5 + 2);
    const px = L.x + (dx || 0) + Math.cos(a) * L.rx * r * k,
      py = L.y + (dy || 0) + Math.sin(a) * L.ry * r * k;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.closePath();
}

export function drawLake(g: CanvasRenderingContext2D) {
  const L = TOWN_LAKE,
    x = L.x,
    y = L.y;
  traceLakeOutline(g, 1.13, 0, 4);
  g.fillStyle = 'rgba(0,0,0,.18)';
  g.fill();
  traceLakeOutline(g, 1.1);
  g.fillStyle = '#cdb27a';
  g.fill();
  traceLakeOutline(g, 1.04);
  g.fillStyle = '#a8925e';
  g.fill();
  const gr = g.createRadialGradient(x - 30, y - 10, 10, x, y, L.rx);
  gr.addColorStop(0, '#174a86');
  gr.addColorStop(0.6, '#2a6fb4');
  gr.addColorStop(1, '#4aa6dc');
  traceLakeOutline(g, 1);
  g.fillStyle = gr;
  g.fill();
  g.save();
  traceLakeOutline(g, 1);
  g.clip();
  traceLakeOutline(g, 0.96);
  g.strokeStyle = 'rgba(170,230,255,.45)';
  g.lineWidth = 5;
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,.08)';
  g.beginPath();
  g.ellipse(x - 60, y - 30, L.rx * 0.5, L.ry * 0.25, -0.1, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.4)';
  for (let k = 0; k < 14; k++) {
    const a = k * 2.4,
      ph = (clock.time * 0.25 + k * 0.13) % 1,
      px = x + Math.cos(a) * L.rx * 0.75 * ((k % 5) / 5 + 0.15),
      py = y + Math.sin(a * 1.3) * L.ry * 0.7 * ((k % 4) / 4 + 0.2);
    g.globalAlpha = Math.sin(ph * Math.PI) * 0.8;
    g.fillRect(px - 7 + ph * 10, py, 14, 2);
  }
  g.globalAlpha = 1;
  for (let k = 0; k < 3; k++) {
    const ph = (clock.time * 0.4 + k / 3) % 1,
      px = x - 120 + k * 110,
      py = y - 20 + k * 22;
    g.strokeStyle = `rgba(220,245,255,${0.5 * (1 - ph)})`;
    g.lineWidth = 1.5;
    g.beginPath();
    g.ellipse(px, py, 6 + ph * 30, 2 + ph * 10, 0, 0, TAU);
    g.stroke();
  }
  g.restore();
  // pedras na margem
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * TAU + 0.2;
    if (Math.abs(Math.sin(a) - 1) < 0.15 && Math.cos(a) > -0.2 && Math.cos(a) < 0.2) continue;
    const px = x + Math.cos(a) * L.rx * 1.06,
      py = y + Math.sin(a) * L.ry * 1.08;
    g.fillStyle = '#7d7888';
    g.beginPath();
    g.ellipse(px, py, 7 + (k % 3) * 2, 5, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#a8a3b3';
    g.beginPath();
    g.ellipse(px - 1, py - 2, 4 + (k % 3), 2.5, 0, 0, TAU);
    g.fill();
  }
  // vitórias-régias
  const LP = [
    [-150, -30],
    [-110, 20],
    [130, -40],
    [170, 10],
    [60, 40],
    [-40, -55],
    [200, -15],
  ];
  LP.forEach(([dx, dy], i) => {
    const px = x + dx,
      py = y + dy + Math.sin(clock.time + i) * 1;
    g.fillStyle = '#3f8a4a';
    g.beginPath();
    g.ellipse(px, py, 11, 6, 0, 0.3, TAU - 0.3 + 0.3);
    g.lineTo(px, py);
    g.fill();
    g.fillStyle = '#57a85e';
    g.beginPath();
    g.ellipse(px - 2, py - 1, 6, 3, 0, 0, TAU);
    g.fill();
    if (i % 2 === 0) {
      g.fillStyle = '#ff9ad5';
      g.beginPath();
      g.arc(px + 3, py - 3, 3, 0, TAU);
      g.fill();
      g.fillStyle = '#fff';
      g.fillRect(px + 2, py - 4, 2, 2);
    }
  });
  // juncos
  for (const [dx, dy] of [
    [-215, 10],
    [-200, 40],
    [205, 30],
    [190, -50],
    [-180, -55],
    [120, 80],
  ]) {
    for (let k = 0; k < 5; k++) {
      const bx = x + dx + k * 4 - 8,
        by = y + dy,
        sw = Math.sin(clock.time * 1.5 + k + dx) * 2.5;
      g.strokeStyle = k % 2 ? '#4a7a2a' : '#5a8f34';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(bx, by);
      g.quadraticCurveTo(bx + sw * 0.5, by - 12, bx + sw, by - 22 - (k % 3) * 4);
      g.stroke();
      if (k === 2) {
        g.fillStyle = '#6a4428';
        g.fillRect(bx + sw - 2, by - 30, 4, 9);
      }
    }
  }
  // patos
  for (let k = 0; k < 2; k++) {
    const a = clock.time * 0.12 * (k ? -1 : 1) + k * 3,
      px = x + Math.cos(a) * L.rx * 0.55,
      py = y + Math.sin(a) * L.ry * 0.45,
      f = Math.sin(a) * (k ? -1 : 1) > 0 ? -1 : 1;
    g.save();
    g.translate(px, py);
    g.scale(f, 1);
    g.fillStyle = 'rgba(255,255,255,.3)';
    g.beginPath();
    g.ellipse(0, 4, 12, 3, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#f4efe6';
    g.beginPath();
    g.ellipse(0, 0, 9, 5, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#2f7a3a';
    g.beginPath();
    g.arc(7, -5, 4, 0, TAU);
    g.fill();
    g.fillStyle = '#ffb347';
    g.fillRect(10, -5, 4, 2);
    g.restore();
  }
  // peixe pulando
  {
    const ph = (clock.time / 5) % 1;
    if (ph < 0.18) {
      const q = ph / 0.18,
        fx = x + 90 - q * 40,
        fy = y + 30 - Math.sin(q * Math.PI) * 28;
      g.fillStyle = '#ffb347';
      g.save();
      g.translate(fx, fy);
      g.rotate(-1 + q * 2);
      g.beginPath();
      g.ellipse(0, 0, 7, 3, 0, 0, TAU);
      g.fill();
      g.beginPath();
      g.moveTo(6, 0);
      g.lineTo(11, -4);
      g.lineTo(11, 4);
      g.fill();
      g.restore();
      if (q > 0.85) {
        g.strokeStyle = 'rgba(255,255,255,.7)';
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(x + 50, y + 30, 10, 3, 0, 0, TAU);
        g.stroke();
      }
    }
  }
  // píer
  const py0 = y + L.ry * 0.2,
    py1 = y + L.ry + 14;
  g.fillStyle = 'rgba(0,0,0,.25)';
  g.fillRect(x - 24, py0 + 6, 52, py1 - py0);
  g.fillStyle = '#5a3a22';
  for (let k = 0; k < 4; k++) {
    g.fillRect(x - 26, py0 + 8 + k * 20, 5, 16);
    g.fillRect(x + 21, py0 + 8 + k * 20, 5, 16);
  }
  g.fillStyle = '#9a6a3e';
  g.fillRect(x - 24, py0, 48, py1 - py0);
  g.fillStyle = 'rgba(0,0,0,.22)';
  for (let yy = py0 + 8; yy < py1; yy += 9) g.fillRect(x - 24, yy, 48, 2);
  g.fillStyle = '#b8834a';
  g.fillRect(x - 24, py0, 48, 3);
  g.fillStyle = '#3a2a20';
  g.fillRect(x + 20, py0 - 26, 3, 26);
  g.fillStyle = '#ffb347';
  g.fillRect(x + 16, py0 - 34, 10, 9);
  // barco
  const bx = x + 100,
    bb = y - 14 + Math.sin(clock.time * 1.5) * 2;
  g.fillStyle = 'rgba(0,0,0,.2)';
  g.beginPath();
  g.ellipse(bx, bb + 12, 30, 5, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#6a3a1e';
  g.beginPath();
  g.moveTo(bx - 30, bb);
  g.lineTo(bx + 30, bb);
  g.lineTo(bx + 20, bb + 12);
  g.lineTo(bx - 20, bb + 12);
  g.fill();
  g.fillStyle = '#a8703a';
  g.fillRect(bx - 28, bb - 2, 56, 4);
  g.fillStyle = '#8a5a32';
  g.fillRect(bx - 4, bb - 1, 8, 5);
  g.strokeStyle = '#5a3a22';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(bx - 10, bb + 2);
  g.lineTo(bx - 34, bb + 14);
  g.stroke();
  drawOutlinedLabel(g, x, y - L.ry - 18, 'LAGO DA LUA', '#9ad5ff', 11);
}

export function drawGuardPost(g: CanvasRenderingContext2D) {
  const x = TOWN_GUARD_POST.x,
    y = TOWN_GUARD_POST.y;
  drawGroundShadow(g, x, y + 2, 56, 10, 0.35);
  g.fillStyle = '#7d7888';
  g.fillRect(x - 46, y - 46, 92, 46);
  g.fillStyle = '#5a5662';
  for (let yy = y - 42; yy < y; yy += 12)
    for (let xx = x - 46 + (((yy / 12) | 0) % 2) * 12; xx < x + 46; xx += 24) g.fillRect(xx, yy, 22, 2);
  g.fillStyle = '#2a1a12';
  g.beginPath();
  g.arc(x, y - 24, 13, Math.PI, 0);
  g.lineTo(x + 13, y);
  g.lineTo(x - 13, y);
  g.fill();
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i % 2 ? '#f4efe6' : '#a8202a';
    g.beginPath();
    const x0 = x - 54 + i * 18;
    g.moveTo(x0, y - 70);
    g.lineTo(x0 + 18, y - 70);
    g.lineTo(x0 + 18, y - 50);
    g.arc(x0 + 9, y - 50, 9, 0, Math.PI);
    g.fill();
  }
  g.fillStyle = '#6a1a1a';
  g.fillRect(x - 56, y - 74, 112, 6);
  g.fillStyle = '#3a2a20';
  g.fillRect(x + 40, y - 110, 3, 40);
  const w = Math.sin(clock.time * 3) * 3;
  g.fillStyle = '#2f5fa8';
  g.beginPath();
  g.moveTo(x + 43, y - 110);
  g.quadraticCurveTo(x + 56, y - 106 + w, x + 68, y - 102);
  g.lineTo(x + 43, y - 92);
  g.fill();
  g.fillStyle = '#ffd76b';
  g.fillRect(x + 50, y - 104, 4, 4);
  // escudos pendurados
  for (const sx of [-30, 30]) {
    g.fillStyle = sx < 0 ? '#a8202a' : '#2f5fa8';
    g.beginPath();
    g.arc(x + sx, y - 30, 8, 0, TAU);
    g.fill();
    g.strokeStyle = '#c9a640';
    g.lineWidth = 2;
    g.stroke();
  }
  // lanças
  for (let k = 0; k < 3; k++) {
    g.fillStyle = '#6a4428';
    g.fillRect(x - 66 + k * 5, y - 56, 2, 56);
    g.fillStyle = '#c9ccd6';
    g.beginPath();
    g.moveTo(x - 67 + k * 5, y - 56);
    g.lineTo(x - 65 + k * 5, y - 64);
    g.lineTo(x - 63 + k * 5, y - 56);
    g.fill();
  }
  drawOutlinedLabel(g, x, y - 86, 'POSTO DA GUARDA', '#9ad5ff', 10);
}

export function drawHomeGarden(g: CanvasRenderingContext2D, H: TownHouse) {
  const x = H.x,
    y = H.y;
  // varanda e jardim da sua casa
  g.fillStyle = '#8a5a32';
  g.fillRect(x - 40, y - 6, 80, 10);
  g.fillStyle = '#6a4428';
  g.fillRect(x - 40, y + 2, 80, 3);
  for (const sd of [-1, 1]) {
    const bx = x + sd * 62;
    g.fillStyle = '#5a3a22';
    g.fillRect(bx - 16, y - 6, 32, 8);
    for (let k = 0; k < 4; k++) {
      g.fillStyle = ['#ff6a8a', '#ffd76b', '#b07cff', '#ff9ad5'][(k + (sd > 0 ? 2 : 0)) % 4];
      g.beginPath();
      g.arc(bx - 11 + k * 7, y - 9, 3.5, 0, TAU);
      g.fill();
    }
    g.fillStyle = '#3f8a4a';
    g.fillRect(bx - 14, y - 7, 28, 2);
  }
  // cerquinha branca
  const fy = y + 30;
  for (let i = 0; i <= 12; i++) {
    const fx = x - H.w / 2 - 14 + i * ((H.w + 28) / 12);
    if (Math.abs(fx - x) < 20) continue;
    g.fillStyle = '#f4efe6';
    g.fillRect(fx - 2, fy - 16, 5, 16);
    g.beginPath();
    g.moveTo(fx - 2, fy - 16);
    g.lineTo(fx + 0.5, fy - 20);
    g.lineTo(fx + 3, fy - 16);
    g.fill();
  }
  g.fillStyle = '#e0d8c8';
  g.fillRect(x - H.w / 2 - 14, fy - 11, H.w / 2 - 6, 3);
  g.fillRect(x + 20, fy - 11, H.w / 2 - 6, 3);
  // caixa de correio
  g.fillStyle = '#6a4428';
  g.fillRect(x + H.w / 2 + 6, fy - 26, 3, 26);
  g.fillStyle = '#2f5fa8';
  g.fillRect(x + H.w / 2, fy - 34, 16, 10);
  g.fillStyle = '#c0303a';
  g.fillRect(x + H.w / 2 + 14, fy - 40, 2, 8);
}

export function drawPlazaArch(g: CanvasRenderingContext2D) {
  const x = TOWN_ARCH.x,
    y = TOWN_ARCH.y;
  for (const sd of [-1, 1]) {
    const px = x + sd * 58;
    drawGroundShadow(g, px, y + 2, 20, 6);
    g.fillStyle = '#8f8a96';
    g.fillRect(px - 16, y - 96, 32, 96);
    g.fillStyle = '#6d6a73';
    for (let yy = y - 90; yy < y; yy += 14) g.fillRect(px - 16, yy, 32, 2);
    g.fillStyle = '#b7b2be';
    g.fillRect(px - 19, y - 104, 38, 10);
    drawEffectFrameOn(g, 'fire', ((clock.time * 10 + sd * 3) | 0) % (EFFECT_FRAME_COUNTS.fire || 4), px, y - 110, 0.7);
    g.save();
    g.globalCompositeOperation = 'lighter';
    fillRadialGlow(g, px, y - 116, 40, '255,150,50', 0.4);
    g.restore();
  }
  g.fillStyle = '#7d7888';
  g.fillRect(x - 76, y - 130, 152, 22);
  g.fillStyle = '#a8a3b3';
  g.fillRect(x - 76, y - 134, 152, 6);
  g.fillStyle = '#5a2aa0';
  g.fillRect(x - 62, y - 126, 124, 14);
  drawOutlinedLabel(g, x, y - 115, 'PRAÇA DOS PORTAIS', '#e6d8ff', 10);
  const w = Math.sin(clock.time * 2) * 2;
  for (const sd of [-1, 1]) {
    g.fillStyle = '#5a2aa0';
    g.beginPath();
    g.moveTo(x + sd * 38 - 8, y - 108);
    g.lineTo(x + sd * 38 + 8, y - 108);
    g.lineTo(x + sd * 38 + 8 + w, y - 70);
    g.lineTo(x + sd * 38 + w, y - 76);
    g.lineTo(x + sd * 38 - 8 + w, y - 70);
    g.fill();
  }
}

export function drawPlazaFloor(g: CanvasRenderingContext2D) {
  const x = TOWN_OBELISK.x,
    y = TOWN_OBELISK.y;
  g.save();
  g.translate(x, y);
  g.scale(1, 0.5);
  g.globalCompositeOperation = 'lighter';
  g.strokeStyle = `rgba(160,120,255,${0.35 + Math.sin(clock.time * 1.5) * 0.1})`;
  g.lineWidth = 4;
  g.beginPath();
  g.arc(0, 0, 170, 0, TAU);
  g.stroke();
  g.lineWidth = 2;
  g.beginPath();
  g.arc(0, 0, 140, 0, TAU);
  g.stroke();
  g.rotate(clock.time * 0.15);
  for (let i = 0; i < 10; i++) {
    g.rotate(TAU / 10);
    g.fillStyle = 'rgba(200,170,255,.55)';
    g.fillRect(148, -5, 14, 10);
  }
  g.rotate(-clock.time * 0.3);
  g.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU * 2) / 5;
    g.lineTo(Math.cos(a) * 130, Math.sin(a) * 130);
  }
  g.closePath();
  g.strokeStyle = 'rgba(160,120,255,.25)';
  g.stroke();
  g.restore();
}

export function drawObelisk(g: CanvasRenderingContext2D) {
  const x = TOWN_OBELISK.x,
    y = TOWN_OBELISK.y;
  drawGroundShadow(g, x, y + 2, 40, 12, 0.35);
  g.fillStyle = '#6d6a73';
  g.fillRect(x - 34, y - 14, 68, 16);
  g.fillStyle = '#8f8a96';
  g.fillRect(x - 30, y - 18, 60, 6);
  g.fillStyle = '#3a3642';
  g.beginPath();
  g.moveTo(x - 18, y - 14);
  g.lineTo(x - 10, y - 120);
  g.lineTo(x, y - 134);
  g.lineTo(x + 10, y - 120);
  g.lineTo(x + 18, y - 14);
  g.fill();
  g.fillStyle = '#4a4652';
  g.beginPath();
  g.moveTo(x, y - 134);
  g.lineTo(x + 10, y - 120);
  g.lineTo(x + 18, y - 14);
  g.lineTo(x + 4, y - 14);
  g.fill();
  const mx = Math.max(1, session.save.mundo || 1);
  for (let k = 0; k < 10; k++) {
    g.fillStyle = k < mx ? WORLD_THEMES[k + 1][3] : '#2a2632';
    g.fillRect(x - 4, y - 28 - k * 9, 8, 5);
  }
  const cy = y - 160 + Math.sin(clock.time * 2) * 5;
  g.save();
  g.globalCompositeOperation = 'lighter';
  fillRadialGlow(g, x, cy, 50, '170,120,255', 0.55);
  g.restore();
  g.fillStyle = '#c9a7ff';
  g.beginPath();
  g.moveTo(x, cy - 16);
  g.lineTo(x + 9, cy);
  g.lineTo(x, cy + 16);
  g.lineTo(x - 9, cy);
  g.fill();
  g.fillStyle = '#fff';
  g.fillRect(x - 2, cy - 8, 2, 8);
}

export function drawPortalOpening(
  g: CanvasRenderingContext2D,
  x: number,
  cy: number,
  rx: number,
  ry: number,
  col: string,
  lock: boolean,
  w: number,
) {
  g.save();
  g.beginPath();
  g.ellipse(x, cy, rx, ry, 0, 0, TAU);
  g.clip();
  if (lock) {
    g.fillStyle = '#120f1a';
    g.fillRect(x - rx, cy - ry, rx * 2, ry * 2);
    g.strokeStyle = '#4a4652';
    g.lineWidth = 3;
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.moveTo(x - rx, cy - ry * 0.6 + k * ry * 0.55);
      g.lineTo(x + rx, cy - ry * 0.3 + k * ry * 0.55);
      g.stroke();
    }
  } else {
    const gr = g.createRadialGradient(x, cy, 3, x, cy, ry * 1.2);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.35, col);
    gr.addColorStop(1, '#140c30');
    g.fillStyle = gr;
    g.fillRect(x - rx, cy - ry, rx * 2, ry * 2);
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(255,255,255,.35)';
    g.lineWidth = 2;
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      g.ellipse(x, cy, 6 + k * 6, 10 + k * 10, 0, clock.time * 2 + k + w, clock.time * 2 + k + w + 3.5);
      g.stroke();
    }
  }
  g.restore();
  if (lock) {
    g.fillStyle = '#c9a640';
    g.fillRect(x - 9, cy - 2, 18, 14);
    g.strokeStyle = '#c9a640';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(x, cy - 2, 6, Math.PI, 0);
    g.stroke();
    g.fillStyle = '#3a2a10';
    g.fillRect(x - 1, cy + 3, 2, 5);
  }
}

export function drawWorldPortal(g: CanvasRenderingContext2D, P: WorldPortal) {
  const w = P.w,
    mx = Math.max(1, session.save.mundo || 1),
    lock = w > mx,
    col = WORLD_THEMES[w][3],
    x = P.x,
    y = P.y,
    cy = y - 52,
    rx = 26,
    ry = 42;
  drawGroundShadow(g, x, y + 2, 54, 13, 0.35);
  g.fillStyle = 'rgba(0,0,0,.18)';
  g.beginPath();
  g.ellipse(x, y, 60, 16, 0, 0, TAU);
  g.fill();
  if (!lock) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    fillRadialGlow(g, x, cy, 80, hexToRgb(col), 0.32 + Math.sin(clock.time * 3 + w) * 0.08);
    g.restore();
  }
  const st = (c1: string, c2 = c1) => {
    g.fillStyle = lock ? '#4a4652' : c1;
    return lock ? '#3a3642' : c2;
  };
  if (w === 1) {
    const d = st('#8f8a96', '#6d6a73');
    g.fillRect(x - 42, cy - 14, 14, y - cy + 14);
    g.fillRect(x + 28, cy - 14, 14, y - cy + 14);
    g.beginPath();
    g.arc(x, cy - 14, 42, Math.PI, 0);
    g.arc(x, cy - 14, 28, 0, Math.PI, true);
    g.fill();
    g.fillStyle = d;
    for (let k = 0; k < 4; k++) {
      g.fillRect(x - 42, cy - 6 + k * 14, 14, 2);
      g.fillRect(x + 28, cy - 6 + k * 14, 14, 2);
    }
    for (const sd of [-1, 1])
      drawEffectFrameOn(
        g,
        'fire',
        ((clock.time * 10 + sd) | 0) % (EFFECT_FRAME_COUNTS.fire || 4),
        x + sd * 35,
        cy - 22,
        0.55,
      );
  } else if (w === 2) {
    st('#3a3a4a');
    g.beginPath();
    g.moveTo(x - 40, y);
    g.lineTo(x - 40, cy - 20);
    g.quadraticCurveTo(x - 40, cy - 64, x, cy - 80);
    g.quadraticCurveTo(x + 40, cy - 64, x + 40, cy - 20);
    g.lineTo(x + 40, y);
    g.lineTo(x + 28, y);
    g.lineTo(x + 28, cy);
    g.lineTo(x - 28, cy);
    g.lineTo(x - 28, y);
    g.fill();
    g.fillStyle = lock ? '#888' : '#e8eef5';
    g.beginPath();
    g.arc(x, cy - 58, 9, 0, TAU);
    g.fill();
    g.fillStyle = '#1a1a2a';
    g.fillRect(x - 5, cy - 60, 3, 3);
    g.fillRect(x + 2, cy - 60, 3, 3);
    for (const sd of [-1, 1]) {
      g.fillStyle = '#e8e0d0';
      g.fillRect(x + sd * 48 - 3, y - 16, 6, 14);
      g.fillStyle = '#9be7ff';
      g.beginPath();
      g.ellipse(x + sd * 48, y - 20 + Math.sin(clock.time * 8 + sd) * 1, 2.5, 4, 0, 0, TAU);
      g.fill();
    }
  } else if (w === 3) {
    g.strokeStyle = lock ? '#4a4652' : '#4a6a2a';
    g.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      g.lineWidth = 9 - k * 2;
      g.beginPath();
      g.moveTo(x - 34 - k * 4, y);
      g.bezierCurveTo(x - 50 + k * 6, cy - 30, x - 20, cy - 60 - k * 6, x + 4 * k, cy - 56);
      g.stroke();
      g.beginPath();
      g.moveTo(x + 34 + k * 4, y);
      g.bezierCurveTo(x + 50 - k * 6, cy - 30, x + 20, cy - 60 - k * 6, x - 4 * k, cy - 56);
      g.stroke();
    }
    g.lineCap = 'butt';
    const flags: readonly (readonly [dx: number, dy: number, color: string])[] = [
      [-44, -6, '#c0303a'],
      [40, -4, '#e8b04a'],
      [-30, -30, '#c0303a'],
    ];
    for (const [dx, dy, c] of flags) {
      g.fillStyle = '#e8e0d0';
      g.fillRect(x + dx - 1, y + dy - 6, 3, 7);
      g.fillStyle = c;
      g.beginPath();
      g.arc(x + dx, y + dy - 7, 6, Math.PI, 0);
      g.fill();
    }
    for (let k = 0; k < 3; k++) {
      const q = (clock.time * 0.7 + k / 3) % 1;
      g.fillStyle = `rgba(157,255,106,${0.6 * (1 - q)})`;
      g.beginPath();
      g.arc(x - 20 + k * 20, cy - 60 + q * 40, 2, 0, TAU);
      g.fill();
    }
  } else if (w === 4) {
    g.strokeStyle = lock ? '#6a6672' : '#efe6d0';
    g.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      const r = 38 - k * 0;
      g.lineWidth = 6;
      g.beginPath();
      g.arc(x, cy - 10 + k * 0, r + k * 3, Math.PI * (1.05 + k * 0.02), Math.PI * (1.95 - k * 0.02));
      g.stroke();
    }
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(x - 40, cy - 10);
    g.lineTo(x - 38, y);
    g.moveTo(x + 40, cy - 10);
    g.lineTo(x + 38, y);
    g.stroke();
    g.lineCap = 'butt';
    g.fillStyle = lock ? '#888' : '#f4ecd8';
    g.beginPath();
    g.arc(x, cy - 54, 12, 0, TAU);
    g.fill();
    g.fillRect(x - 7, cy - 46, 14, 8);
    g.fillStyle = '#2a1a10';
    g.fillRect(x - 6, cy - 57, 4, 5);
    g.fillRect(x + 2, cy - 57, 4, 5);
    g.fillRect(x - 1, cy - 50, 2, 3);
  } else if (w === 5) {
    g.fillStyle = lock ? '#3a3642' : '#2a1a18';
    g.beginPath();
    g.moveTo(x - 48, y);
    g.lineTo(x - 44, cy - 10);
    g.lineTo(x - 52, cy - 34);
    g.lineTo(x - 30, cy - 50);
    g.lineTo(x - 26, cy - 74);
    g.lineTo(x - 8, cy - 58);
    g.lineTo(x + 4, cy - 86);
    g.lineTo(x + 16, cy - 58);
    g.lineTo(x + 34, cy - 70);
    g.lineTo(x + 32, cy - 44);
    g.lineTo(x + 52, cy - 30);
    g.lineTo(x + 44, cy - 6);
    g.lineTo(x + 48, y);
    g.lineTo(x + 28, y);
    g.lineTo(x + 28, cy);
    g.lineTo(x - 28, cy);
    g.lineTo(x - 28, y);
    g.fill();
    if (!lock) {
      g.strokeStyle = `rgba(255,${(120 + Math.sin(clock.time * 5) * 40) | 0},40,.9)`;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x - 40, y - 4);
      g.lineTo(x - 36, cy - 12);
      g.lineTo(x - 42, cy - 30);
      g.moveTo(x + 38, y - 6);
      g.lineTo(x + 40, cy - 20);
      g.lineTo(x + 30, cy - 46);
      g.moveTo(x - 6, cy - 60);
      g.lineTo(x + 4, cy - 78);
      g.stroke();
      for (let k = 0; k < 5; k++) {
        const q = (clock.time * 0.6 + k / 5) % 1;
        g.fillStyle = `rgba(255,150,40,${1 - q})`;
        g.fillRect(x - 30 + k * 15 + Math.sin(q * 6) * 4, cy - 70 - q * 40, 3, 3);
      }
    }
  } else if (w === 6) {
    for (const sd of [-1, 1]) {
      g.fillStyle = lock ? '#3a3642' : '#3a2a1e';
      g.beginPath();
      g.moveTo(x + sd * 44, y);
      g.quadraticCurveTo(x + sd * 30, cy, x + sd * 36, cy - 30);
      g.quadraticCurveTo(x + sd * 14, cy - 64, x, cy - 62);
      g.lineTo(x, cy - 52);
      g.quadraticCurveTo(x + sd * 20, cy - 50, x + sd * 28, cy - 20);
      g.quadraticCurveTo(x + sd * 24, cy + 10, x + sd * 30, y);
      g.fill();
    }
    g.fillStyle = lock ? '#3a3a44' : '#1f4a30';
    for (const [dx, dy, r] of [
      [-34, -70, 20],
      [0, -82, 24],
      [34, -70, 20],
      [-18, -90, 16],
      [18, -92, 16],
    ]) {
      g.beginPath();
      g.arc(x + dx, cy + dy + 20, r, 0, TAU);
      g.fill();
    }
    g.fillStyle = lock ? '#4a4a54' : '#2f6a44';
    for (const [dx, dy] of [
      [-30, -74],
      [6, -88],
      [30, -72],
    ]) {
      g.beginPath();
      g.arc(x + dx, cy + dy + 18, 9, 0, TAU);
      g.fill();
    }
    if (!lock)
      for (let k = 0; k < 4; k++) {
        const q = (clock.time * 0.5 + k / 4) % 1;
        g.fillStyle = `rgba(125,255,176,${0.8 * (1 - q)})`;
        g.fillRect(x - 40 + k * 26 + Math.sin(clock.time * 2 + k) * 6, cy - 40 + q * 30, 3, 3);
      }
  } else if (w === 7) {
    g.fillStyle = lock ? '#3a3642' : '#2a1a4a';
    g.beginPath();
    g.ellipse(x, y - 2, 46, 10, 0, 0, TAU);
    g.fill();
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU + clock.time * 0.5,
        px = x + Math.cos(a) * 44,
        py = cy + Math.sin(a) * 58 + Math.sin(clock.time * 2 + k) * 3;
      g.fillStyle = lock ? '#4a4652' : '#4a3a6a';
      g.beginPath();
      g.moveTo(px, py - 9);
      g.lineTo(px + 7, py);
      g.lineTo(px, py + 9);
      g.lineTo(px - 7, py);
      g.fill();
      if (!lock) {
        g.fillStyle = '#c9a7ff';
        g.fillRect(px - 1, py - 4, 2, 8);
        g.save();
        g.globalCompositeOperation = 'lighter';
        fillRadialGlow(g, px, py, 14, '170,120,255', 0.5);
        g.restore();
      }
    }
  } else if (w === 8) {
    const sh = [
      [-40, 0, 14, 70],
      [-30, 0, 10, 96],
      [-14, -30, 8, 40],
      [40, 0, 14, 74],
      [30, 0, 10, 92],
      [14, -30, 8, 40],
      [0, -60, 10, 40],
    ];
    for (const [dx, oy, ww, hh] of sh) {
      const bx = x + dx,
        by = oy ? cy + oy + 30 : y;
      g.fillStyle = lock ? '#5a5662' : '#bfe8ff';
      g.beginPath();
      g.moveTo(bx - ww / 2, by);
      g.lineTo(bx, by - hh);
      g.lineTo(bx + ww / 2, by);
      g.fill();
      g.fillStyle = lock ? '#6a6672' : '#e6fbff';
      g.beginPath();
      g.moveTo(bx - ww / 2, by);
      g.lineTo(bx, by - hh);
      g.lineTo(bx - 1, by);
      g.fill();
    }
    if (!lock)
      for (let k = 0; k < 5; k++) {
        const q = (clock.time * 0.4 + k / 5) % 1;
        g.fillStyle = `rgba(255,255,255,${1 - q})`;
        g.fillRect(x - 40 + k * 20 + Math.sin(q * 8 + k) * 5, cy - 80 + q * 90, 2, 2);
      }
  } else if (w === 9) {
    for (const sd of [-1, 1]) {
      g.fillStyle = lock ? '#4a4652' : '#9ab8b8';
      g.fillRect(x + sd * 36 - 8, cy - 50 + (sd > 0 ? 14 : 0), 16, y - cy + 50 - (sd > 0 ? 14 : 0));
      g.fillStyle = lock ? '#3a3642' : '#6a8a8a';
      for (let k = 0; k < 3; k++)
        g.fillRect(x + sd * 36 - 4 + k * 4, cy - 46 + (sd > 0 ? 14 : 0), 2, y - cy + 40);
      g.fillStyle = lock ? '#5a5662' : '#c2dede';
      g.fillRect(x + sd * 36 - 11, cy - 54 + (sd > 0 ? 14 : 0), 22, 6);
      g.fillStyle = lock ? '#5a4a5a' : '#ff7a8a';
      g.beginPath();
      g.arc(x + sd * 48, y - 10, 5, 0, TAU);
      g.arc(x + sd * 52, y - 18, 4, 0, TAU);
      g.fill();
      g.fillStyle = lock ? '#5a5a4a' : '#ffb347';
      g.fillRect(x + sd * 44 - 1, y - 26, 3, 20);
    }
    g.fillStyle = lock ? '#4a4652' : '#9ab8b8';
    g.fillRect(x - 44, cy - 60, 60, 8);
    if (!lock)
      for (let k = 0; k < 5; k++) {
        const q = (clock.time * 0.5 + k / 5) % 1;
        g.strokeStyle = `rgba(200,250,255,${1 - q})`;
        g.lineWidth = 1;
        g.beginPath();
        g.arc(x - 20 + k * 10, y - 10 - q * 100, 2 + (k % 2), 0, TAU);
        g.stroke();
      }
  } else {
    for (const sd of [-1, 1]) {
      g.fillStyle = lock ? '#3a3642' : '#1a0a1a';
      g.beginPath();
      g.moveTo(x + sd * 30, y);
      g.lineTo(x + sd * 36, cy - 70);
      g.lineTo(x + sd * 42, y);
      g.fill();
      g.beginPath();
      g.moveTo(x + sd * 42, y);
      g.lineTo(x + sd * 50, cy - 30);
      g.lineTo(x + sd * 56, y);
      g.fill();
      if (!lock) {
        g.fillStyle = `rgba(255,106,208,${0.6 + Math.sin(clock.time * 4 + sd) * 0.3})`;
        for (let k = 0; k < 4; k++) g.fillRect(x + sd * 36 - 1, cy - 50 + k * 16, 3, 6);
      }
    }
    g.fillStyle = lock ? '#4a4652' : '#2a0a2a';
    g.beginPath();
    g.moveTo(x - 34, cy - 62);
    g.lineTo(x - 20, cy - 74);
    g.lineTo(x - 8, cy - 66);
    g.lineTo(x, cy - 84);
    g.lineTo(x + 8, cy - 66);
    g.lineTo(x + 20, cy - 74);
    g.lineTo(x + 34, cy - 62);
    g.lineTo(x + 30, cy - 54);
    g.lineTo(x - 30, cy - 54);
    g.fill();
    if (!lock) {
      g.fillStyle = '#ff6ad0';
      g.beginPath();
      g.arc(x, cy - 66, 3, 0, TAU);
      g.fill();
    }
  }
  drawPortalOpening(g, x, cy, rx, ry, col, lock, w);
  g.fillStyle = '#0c0a2ecc';
  const tw = 96;
  g.fillRect(x - tw / 2, y + 8, tw, 30);
  g.fillStyle = lock ? '#555' : col;
  g.fillRect(x - tw / 2, y + 8, tw, 3);
  drawOutlinedLabel(g, x, y + 22, `MUNDO ${w}`, lock ? '#999' : '#fff', 11);
  const b = bestPhaseReached(w);
  drawOutlinedLabel(
    g,
    x,
    y + 34,
    lock ? '🔒 ' + WORLD_THEMES[w][0] : b >= phasesInWorld(w) ? '✔ libertado' : WORLD_THEMES[w][0],
    lock ? '#888' : b >= phasesInWorld(w) ? '#7dffb0' : '#ffd76b',
    8,
  );
}

export function drawWindmill(g: CanvasRenderingContext2D) {
  const x = TOWN_WINDMILL.x,
    y = TOWN_WINDMILL.y;
  drawGroundShadow(g, x, y + 2, 46, 10, 0.35);
  g.fillStyle = '#c9a273';
  g.beginPath();
  g.moveTo(x - 40, y);
  g.lineTo(x - 26, y - 110);
  g.lineTo(x + 26, y - 110);
  g.lineTo(x + 40, y);
  g.fill();
  g.fillStyle = 'rgba(0,0,0,.12)';
  for (let yy = y - 104; yy < y; yy += 12) g.fillRect(x - 40, yy, 80, 2);
  g.fillStyle = '#8a3a2a';
  g.beginPath();
  g.moveTo(x - 32, y - 108);
  g.lineTo(x, y - 140);
  g.lineTo(x + 32, y - 108);
  g.fill();
  g.fillStyle = '#4a2c18';
  g.fillRect(x - 10, y - 30, 20, 30);
  g.fillStyle = '#ffd76b';
  g.fillRect(x - 6, y - 80, 12, 12);
  g.save();
  g.translate(x, y - 112);
  g.rotate(clock.time * 0.8);
  for (let k = 0; k < 4; k++) {
    g.rotate(TAU / 4);
    g.fillStyle = '#6a4428';
    g.fillRect(-2, 0, 4, 70);
    g.fillStyle = '#f4efe6';
    g.fillRect(3, 14, 16, 54);
    g.strokeStyle = '#8a6a3a';
    g.lineWidth = 1;
    for (let j = 0; j < 4; j++) {
      g.beginPath();
      g.moveTo(3, 18 + j * 13);
      g.lineTo(19, 18 + j * 13);
      g.stroke();
    }
  }
  g.fillStyle = '#3a2a20';
  g.beginPath();
  g.arc(0, 0, 6, 0, TAU);
  g.fill();
  g.restore();
  drawOutlinedLabel(g, x, y - 190, 'MOINHO', '#ffd76b', 10);
}

export function drawBarn(g: CanvasRenderingContext2D) {
  const x = TOWN_BARN.x,
    y = TOWN_BARN.y;
  drawHouse(g, x, y, 170, 70, '#7a2a22', '#a8402f');
  g.fillStyle = '#f4efe6';
  g.fillRect(x - 24, y - 56, 48, 56);
  g.fillStyle = '#7a2a22';
  g.fillRect(x - 20, y - 52, 40, 52);
  g.strokeStyle = '#f4efe6';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x - 20, y - 52);
  g.lineTo(x + 20, y);
  g.moveTo(x + 20, y - 52);
  g.lineTo(x - 20, y);
  g.stroke();
  g.fillStyle = '#e8c060';
  for (let k = 0; k < 3; k++) g.fillRect(x + 60 + k * 6, y - 14 - k * 4, 22, 14);
  drawOutlinedLabel(g, x, y - 130, 'FAZENDA DO TONHO', '#ffd76b', 11);
}

export function drawScarecrow(g: CanvasRenderingContext2D) {
  const x = -380,
    y = 1830,
    s = Math.sin(clock.time * 1.5) * 0.06;
  drawGroundShadow(g, x, y, 12, 4);
  g.save();
  g.translate(x, y);
  g.rotate(s);
  g.fillStyle = '#6a4428';
  g.fillRect(-2, -56, 4, 56);
  g.fillRect(-22, -42, 44, 4);
  g.fillStyle = '#4a6aa8';
  g.fillRect(-12, -44, 24, 24);
  g.fillStyle = '#e8c060';
  g.beginPath();
  g.arc(0, -52, 9, 0, TAU);
  g.fill();
  g.fillStyle = '#8a5a32';
  g.beginPath();
  g.moveTo(-14, -56);
  g.lineTo(14, -56);
  g.lineTo(0, -72);
  g.fill();
  g.restore();
}

export function drawShip(g: CanvasRenderingContext2D) {
  const x = 1800,
    y = 2370 + Math.sin(clock.time * 1.2) * 3,
    r = Math.sin(clock.time * 1.2) * 0.02;
  g.save();
  g.translate(x, y);
  g.rotate(r);
  g.fillStyle = 'rgba(0,0,0,.25)';
  g.beginPath();
  g.ellipse(0, 26, 150, 16, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#5a3418';
  g.beginPath();
  g.moveTo(-150, -20);
  g.lineTo(150, -26);
  g.lineTo(122, 26);
  g.lineTo(-118, 26);
  g.closePath();
  g.fill();
  g.fillStyle = '#7a4a24';
  g.fillRect(-146, -24, 292, 10);
  g.fillStyle = '#3a2010';
  for (let k = 0; k < 6; k++) {
    g.beginPath();
    g.arc(-90 + k * 36, 2, 5, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#c9a640';
  g.fillRect(-140, -12, 280, 3);
  g.fillStyle = '#6a4428';
  g.fillRect(146, -60, 24, 36);
  g.fillStyle = '#8a5a32';
  g.fillRect(-160, -44, 30, 22);
  for (const [mx, h] of [
    [-60, 170],
    [50, 200],
  ]) {
    g.fillStyle = '#4a2c18';
    g.fillRect(mx - 3, -24 - h, 6, h);
    const bw = Math.sin(clock.time * 1.6 + mx) * 4;
    g.fillStyle = '#f4efe6';
    g.beginPath();
    g.moveTo(mx - 52, -24 - h + 20);
    g.quadraticCurveTo(mx + bw, -24 - h + 10, mx + 52, -24 - h + 20);
    g.lineTo(mx + 46, -34 - h * 0.35);
    g.quadraticCurveTo(mx + bw, -24 - h * 0.3, mx - 46, -34 - h * 0.35);
    g.fill();
    g.fillStyle = 'rgba(0,0,0,.08)';
    g.fillRect(mx - 46, -24 - h * 0.6, 92, 3);
    g.fillStyle = '#a8202a';
    g.beginPath();
    g.moveTo(mx + 3, -24 - h);
    g.lineTo(mx + 26 + bw, -24 - h + 6);
    g.lineTo(mx + 3, -24 - h + 12);
    g.fill();
  }
  g.strokeStyle = '#3a2a20';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(-150, -24);
  g.lineTo(-60, -194);
  g.lineTo(50, -224);
  g.lineTo(160, -30);
  g.stroke();
  g.restore();
  for (let k = 0; k < 3; k++) {
    const ph = (clock.time * 0.5 + k / 3) % 1;
    g.strokeStyle = `rgba(255,255,255,${0.4 * (1 - ph)})`;
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(x, 2400, 150 + ph * 40, 18 + ph * 8, 0, 0.2, Math.PI - 0.2);
    g.stroke();
  }
  drawOutlinedLabel(g, x, y - 250, 'NAVIO · VIAGENS EM BREVE', '#9ad5ff', 11);
}

export function drawDockFront(g: CanvasRenderingContext2D) {
  const x = 1590,
    y = 2120;
  g.fillStyle = '#6a4428';
  g.fillRect(x - 60, y - 50, 3, 50);
  g.fillStyle = '#9a6a3e';
  g.fillRect(x - 110, y - 70, 104, 30);
  g.strokeStyle = '#5a3a22';
  g.lineWidth = 2;
  g.strokeRect(x - 110, y - 70, 104, 30);
  drawOutlinedLabel(g, x - 58, y - 58, 'PORTO', '#ffd76b', 10);
  drawOutlinedLabel(g, x - 58, y - 46, 'em breve', '#fff', 8);
  drawPropSpriteOn(g, 'barrels', x + 60, y - 4, 0.8);
  drawPropSpriteOn(g, 'barrel', x + 44, y + 40, 0.8);
  drawPropSpriteOn(g, 'chest', x - 50, y + 30, 0.7);
}

export function drawTownOutskirts(g: CanvasRenderingContext2D, rr: () => number) {
  // mar e praia
  g.save();
  g.beginPath();
  TOWN_SEA_POLYGON.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  g.closePath();
  g.strokeStyle = '#e0cc8e';
  g.lineWidth = 90;
  g.lineJoin = 'round';
  g.stroke();
  g.strokeStyle = '#ead9a0';
  g.lineWidth = 60;
  g.stroke();
  g.fillStyle = '#2a6fb4';
  g.fill();
  g.clip();
  const sg = g.createLinearGradient(1300, 1760, 1700, 2400);
  sg.addColorStop(0, '#4aa6dc');
  sg.addColorStop(1, '#174a86');
  g.fillStyle = sg;
  g.fillRect(1100, 1700, 1000, 900);
  g.fillStyle = 'rgba(255,255,255,.18)';
  for (let i = 0; i < 120; i++) g.fillRect(1200 + rr() * 900, 1760 + rr() * 760, 10 + rr() * 14, 2);
  g.restore();
  g.beginPath();
  TOWN_SEA_POLYGON.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  g.closePath();
  g.strokeStyle = 'rgba(255,255,255,.55)';
  g.lineWidth = 4;
  g.stroke();
  // cais
  const D = TOWN_DOCK;
  g.fillStyle = 'rgba(0,0,0,.25)';
  g.fillRect(D.x0 + 4, D.y0 + 6, D.x1 - D.x0, D.y1 - D.y0);
  g.fillRect(D.x0 - 56, D.y1 - 36, D.x1 - D.x0 + 120, 40);
  g.fillStyle = '#5a3a22';
  for (let y = D.y0 + 20; y < D.y1; y += 40) {
    g.fillRect(D.x0 - 4, y, 6, 18);
    g.fillRect(D.x1 - 2, y, 6, 18);
  }
  g.fillStyle = '#9a6a3e';
  g.fillRect(D.x0, D.y0, D.x1 - D.x0, D.y1 - D.y0);
  g.fillRect(D.x0 - 60, D.y1 - 40, D.x1 - D.x0 + 120, 40);
  g.fillStyle = 'rgba(0,0,0,.2)';
  for (let y = D.y0 + 6; y < D.y1; y += 10) g.fillRect(D.x0, y, D.x1 - D.x0, 2);
  for (let x = D.x0 - 60; x < D.x1 + 60; x += 10) g.fillRect(x, D.y1 - 40, 2, 40);
  // fazenda cercada
  {
    const F = TOWN_FARM;
    g.fillStyle = 'rgba(120,90,50,.35)';
    g.fillRect(F.x0, F.y0, F.x1 - F.x0, F.y1 - F.y0);
    const plot = (x0: number, y0: number, x1: number, y1: number, kind: number) => {
      g.fillStyle = '#5a3c22';
      g.fillRect(x0 - 6, y0 - 6, x1 - x0 + 12, y1 - y0 + 12);
      for (let y = y0; y < y1; y += 22) {
        g.fillStyle = '#7a5432';
        g.fillRect(x0, y, x1 - x0, 14);
        g.fillStyle = '#4a3018';
        g.fillRect(x0, y + 14, x1 - x0, 8);
        for (let x = x0 + 8; x < x1 - 6; x += kind ? 22 : 12) {
          if (kind) {
            g.fillStyle = '#2f7a3a';
            g.beginPath();
            g.ellipse(x + 4, y + 3, 9, 5, 0, 0, TAU);
            g.fill();
            if ((x * 7 + y) % 3) {
              g.fillStyle = '#e8862a';
              g.beginPath();
              g.ellipse(x + 5, y + 8, 8, 6, 0, 0, TAU);
              g.fill();
              g.fillStyle = '#c86a1a';
              g.fillRect(x + 4, y + 3, 2, 10);
              g.fillStyle = '#3f6a2a';
              g.fillRect(x + 4, y + 1, 2, 4);
            }
          } else {
            g.fillStyle = '#c9a640';
            g.fillRect(x, y - 10, 2, 16);
            g.fillStyle = '#e8c860';
            g.fillRect(x - 1, y - 14, 4, 7);
          }
        }
      }
    };
    plot(-480, 1590, -250, 1730, 0);
    plot(-480, 1780, -250, 1920, 1);
    // caminho interno
    g.fillStyle = '#8a6a42';
    g.fillRect(F.gx - 22, F.y0, 44, F.y1 - F.y0 + 50);
    g.fillStyle = 'rgba(255,240,210,.12)';
    for (let y = F.y0; y < F.y1 + 50; y += 14) g.fillRect(F.gx - 16 + (y % 28 ? 8 : 0), y, 10, 5);
    // cerca
    const fence = (x0: number, y0: number, x1: number, y1: number) => {
      const L = Math.hypot(x1 - x0, y1 - y0),
        n = Math.max(1, Math.round(L / 18));
      for (let i = 0; i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n,
          y = y0 + ((y1 - y0) * i) / n;
        g.fillStyle = '#6a4428';
        g.fillRect(x - 2, y - 18, 5, 20);
        g.fillStyle = '#8a5a32';
        g.fillRect(x - 2, y - 18, 5, 3);
      }
      g.strokeStyle = '#9a6a3e';
      g.lineWidth = 3;
      for (const o of [13, 6]) {
        g.beginPath();
        g.moveTo(x0, y0 - o);
        g.lineTo(x1, y1 - o);
        g.stroke();
      }
    };
    fence(F.x0, F.y0, F.x1, F.y0);
    fence(F.x0, F.y0, F.x0, F.y1);
    fence(F.x1, F.y0, F.x1, F.y1);
    fence(F.x0, F.y1, F.gx - 34, F.y1);
    fence(F.gx + 34, F.y1, F.x1, F.y1);
  }
}

export function stepTownWalker(w: TownWalker, dt: number) {
  if (w.sayT > 0 && w.wait > 0) w.sayT -= dt;
  if (w.wait > 0) {
    w.wait -= dt;
    w.mv = false;
    return;
  }
  const dx = w.tx - w.x,
    dy = w.ty - w.y,
    d = Math.hypot(dx, dy);
  if (d < 4) {
    if (w.patrol) {
      w.pi = (w.pi + 1) % w.patrol.length;
      [w.tx, w.ty] = w.patrol[w.pi];
      w.wait = 2 + Math.random() * 2;
    } else {
      const nb = TOWN_WAYPOINT_GRAPH[w.ni];
      w.ni = nb[(Math.random() * nb.length) | 0];
      const p = w.WP[w.ni];
      w.tx = p[0] + Math.random() * 16 - 8;
      w.ty = p[1] + Math.random() * 10 - 5;
      w.wait = Math.random() < 0.4 ? 2 + Math.random() * 5 : 0.3;
    }
    w.mv = false;
    return;
  }
  const sp = Math.min(d, (w.g ? 45 : 62) * dt);
  w.x += (dx / d) * sp;
  w.y += (dy / d) * sp;
  w.mv = true;
  w.dir = dirOfA(Math.atan2(dy, dx));
  w.wt += dt;
  if (w.sayT > 0 && !w.SAY) w.sayT -= dt;
  if (w.SAY) {
    w.nextSay -= dt;
    if (w.nextSay < 0) {
      w.say = w.SAY[(Math.random() * w.SAY.length) | 0];
      w.sayT = 3;
      w.nextSay = 30 + Math.random() * 30;
    }
    if (w.sayT > 0) w.sayT -= dt;
  }
}

export function drawStreetLamp(g: CanvasRenderingContext2D, x: number, y: number) {
  drawGroundShadow(g, x, y, 8, 3);
  g.fillStyle = '#2a2430';
  g.fillRect(x - 2, y - 46, 4, 46);
  g.fillRect(x - 5, y - 4, 10, 4);
  g.fillStyle = '#3a3440';
  g.fillRect(x - 7, y - 58, 14, 13);
  g.fillStyle = `rgba(255,${(200 + Math.sin(clock.time * 7 + x) * 20) | 0},110,.95)`;
  g.fillRect(x - 4, y - 55, 8, 8);
  g.save();
  g.globalCompositeOperation = 'lighter';
  fillRadialGlow(g, x, y - 51, 34, '255,190,90', 0.28 + Math.sin(clock.time * 5 + x) * 0.04);
  g.restore();
}

export function drawWell(g: CanvasRenderingContext2D) {
  const x = TOWN_WELL.x,
    y = TOWN_WELL.y;
  drawGroundShadow(g, x, y + 4, 30, 9);
  g.fillStyle = '#7d7888';
  g.fillRect(x - 24, y - 24, 48, 26);
  g.fillStyle = 'rgba(0,0,0,.25)';
  for (let k = 0; k < 3; k++) g.fillRect(x - 24, y - 18 + k * 8, 48, 2);
  g.fillStyle = '#1b3a6a';
  g.beginPath();
  g.ellipse(x, y - 24, 20, 6, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#5a3a22';
  g.fillRect(x - 22, y - 62, 4, 40);
  g.fillRect(x + 18, y - 62, 4, 40);
  g.fillStyle = '#7a2f2a';
  g.beginPath();
  g.moveTo(x - 30, y - 58);
  g.lineTo(x, y - 76);
  g.lineTo(x + 30, y - 58);
  g.fill();
  drawPropSpriteOn(g, 'bucketw', x + 30, y + 6, 0.9);
}

export function drawFence(g: CanvasRenderingContext2D, x0: number, y: number, n: number) {
  for (let i = 0; i < n; i++) {
    const x = x0 + i * 16;
    g.fillStyle = '#8a5a32';
    g.fillRect(x, y - 18, 4, 18);
    g.fillStyle = '#6a4428';
    g.fillRect(x, y - 18, 4, 2);
  }
  g.fillStyle = '#9a6a3e';
  g.fillRect(x0, y - 14, n * 16 - 12, 3);
  g.fillRect(x0, y - 7, n * 16 - 12, 3);
}

export function drawTownHouse(g: CanvasRenderingContext2D, H: TownHouse) {
  drawHouse(g, H.x, H.y, H.w, H.h, H.roof, H.wall);
  const x = H.x,
    y = H.y;
  if (TOWN_HOUSES.includes(H))
    drawOutlinedLabel(g, x, y - H.h - 50, x < 480 ? 'TAVERNA' : 'SUA CASA', '#ffd76b', 11);
  g.fillStyle = '#4a2c18';
  g.fillRect(x - 10, y - 34, 20, 34);
  g.fillStyle = '#ffd76b';
  g.fillRect(x + 5, y - 18, 3, 3);
  for (const s of [-1, 1]) {
    const wx = x + (s * H.w) / 4 - 9,
      wy = y - H.h + 16;
    g.fillStyle = '#3a2a20';
    g.fillRect(wx - 2, wy - 2, 22, 20);
    g.fillStyle = `rgba(255,${(210 + Math.sin(clock.time * 2 + wx) * 15) | 0},120,.9)`;
    g.fillRect(wx, wy, 18, 16);
    g.fillStyle = '#3a2a20';
    g.fillRect(wx + 8, wy, 2, 16);
    g.fillRect(wx, wy + 7, 18, 2);
  }
  g.fillStyle = '#6d6a73';
  g.fillRect(x - H.w / 4 - 6, y - H.h - 58, 14, 30);
  for (let i = 0; i < 3; i++) {
    const q = (((clock.time * 0.35 + i / 3 + H.x * 0.01) % 1) + 1) % 1;
    g.fillStyle = `rgba(120,120,130,${0.45 * (1 - q)})`;
    g.beginPath();
    g.arc(x - H.w / 4 + 1 + Math.sin(q * 5 + i) * 6, y - H.h - 62 - q * 50, 5 + q * 10, 0, TAU);
    g.fill();
  }
  drawPropSpriteOn(g, 'barrel', x + H.w / 2 + 10, y + 4, 0.8);
  drawPropSpriteOn(g, 'bucket', x - H.w / 2 - 8, y + 4, 0.8);
}

export function drawAmbientLife(
  g: CanvasRenderingContext2D,
  dt: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
) {
  for (const f of fireflies) {
    f.a += dt;
    f.x += Math.cos(f.a * 0.7) * 20 * dt;
    f.y += Math.sin(f.a * 1.1) * 14 * dt;
    if (f.x < x0 - 40 || f.x > x1 + 40 || f.y < y0 - 40 || f.y > y1 + 40) {
      f.x = x0 + Math.random() * (x1 - x0);
      f.y = y0 + Math.random() * (y1 - y0);
    }
    const fl = Math.abs(Math.sin(f.a * 14)) * 3 + 1;
    g.fillStyle = f.c;
    g.fillRect(f.x - fl, f.y, fl, 3);
    g.fillRect(f.x + 1, f.y, fl, 3);
  }
  for (const c of driftingClouds) {
    c.x += c.v * dt;
    if (c.x - c.r > TOWN_WIDTH) c.x = -c.r;
    g.fillStyle = 'rgba(10,20,40,.09)';
    g.beginPath();
    g.ellipse(c.x, c.y, c.r, c.r * 0.5, 0, 0, TAU);
    g.ellipse(c.x + c.r * 0.6, c.y + 10, c.r * 0.6, c.r * 0.35, 0, 0, TAU);
    g.fill();
  }
}
