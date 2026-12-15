/**
 * v2 hybrid 2.5D town renderer (Issue #23): a Three.js world (Tiny Tileset ground tiles, Medieval
 * Village MegaKit houses, sun + shadows) where characters, trees and props are standing 2D billboards.
 * The simulation stays in town-scene.ts; this module only draws that same state on an overlay canvas.
 * Units: 1 px of the 2D world = U world units (x -> X, y -> Z).
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { session } from '../game/session';
import { netSession } from '../net/net-session';
import {
  TOWN_ARCH,
  TOWN_EAST_HOUSES,
  TOWN_FARM,
  TOWN_GUILD_HALL,
  TOWN_HEIGHT,
  TOWN_HOUSES,
  TOWN_MIN_X,
  TOWN_OBELISK,
  TOWN_PET_SHOP,
  TOWN_QUEST_BOARD,
  TOWN_STREET_LAMPS,
  TOWN_WELL,
  TOWN_WIDTH,
  TOWN_WINDMILL,
  TOWN_BARN,
  TOWN_GUARD_POST,
  WORLD_PORTALS,
  relocateBox,
  relocationOffset,
  type RelocatedBuildingId,
} from '../world/town-layout';
import { renderTownBackgroundArea } from '../world/town-background';
import {
  drawArcaneTowerFront,
  drawArenaFloor,
  drawArenaWall,
  drawArenaWallFront,
  drawDockFront,
  drawFountain,
  drawGuildHallFront,
  drawHomeGarden,
  drawKiroCamp,
  drawKiroFront,
  drawLake,
  drawMarketStall,
  drawMarketStallFront,
  drawObelisk,
  drawPlazaArch,
  drawPlazaFloor,
  drawQuestBoard,
  drawScarecrow,
  drawShip,
  drawStreetLamp,
  drawWell,
  drawWindmill,
  drawWorkshopFront,
  drawWorldPortal,
} from '../world/town-render';
import { drawLimboTownPortal } from '../limbo/limbo-render';
import { LIMBO_TOWN_PORTAL } from '../limbo/limbo-arena';
import { canSeeLimboPortal } from '../limbo/limbo-session';
import { TOWN_NPCS } from '../world/town-npcs';
import { townHero, townScene, townWalkers } from '../world/town-state';

const U = 0.05;
const BASE = '/lpc/v2/';
const SHEETS = '/lpc/';

/** v2 defaults to 2.5D; `localStorage.masmorra_visual = '2d'` falls back to the legacy canvas. */
export function isVisual3D(): boolean {
  try {
    return localStorage.getItem('masmorra_visual') !== '2d';
  } catch {
    return true;
  }
}

interface Billboard {
  mesh: THREE.Mesh;
  tex: THREE.Texture;
  frames: number;
}

interface Town3D {
  renderer: THREE.WebGLRenderer;
  canvas: HTMLCanvasElement;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  sun: THREE.DirectionalLight;
  billboards: THREE.Mesh[];
  actors: Map<string, Billboard>;
  labels: Map<string, HTMLDivElement>;
  labelLayer: HTMLDivElement;
  limboPortal?: THREE.Mesh;
  ready: boolean;
  camDist: number;
}

let T: Town3D | null = null;
let assembling = false;
let animFrame = 0;
const texCache = new Map<string, Promise<THREE.Texture>>();

function loadTex(url: string): Promise<THREE.Texture> {
  let p = texCache.get(url);
  if (!p) {
    p = new Promise((ok) => {
      const im = new Image();
      im.onload = () => {
        const t = new THREE.Texture(im);
        t.magFilter = THREE.NearestFilter;
        t.minFilter = THREE.NearestFilter;
        t.generateMipmaps = false;
        t.colorSpace = THREE.SRGBColorSpace;
        t.needsUpdate = true;
        ok(t);
      };
      im.onerror = () => ok(new THREE.Texture());
      im.src = url;
    });
    texCache.set(url, p);
  }
  return p;
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => ok(null);
    im.src = url;
  });
}

/** Deterministic per-position noise so tile/decor variation is identical for every player. */
function hash(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// ---------- ground: the real 2D town map baked into 1024px chunks ----------
/**
 * The ground is the exact same baked map the 2D view uses (grass, roads, lake, sea, farm, castle band),
 * plus the flat floors (plaza, arena, lake), so nothing in 2.5D differs from the 2D layout and colliders.
 */
function buildGround(scene: THREE.Scene): void {
  const CH = 1024;
  const x0 = TOWN_MIN_X - 512, x1 = TOWN_WIDTH + 512, y0 = 0, y1 = TOWN_HEIGHT + 512;
  const [ax, ay] = relocationOffset('rack');
  for (let cy = y0; cy < y1; cy += CH) {
    for (let cx = x0; cx < x1; cx += CH) {
      const cv = renderTownBackgroundArea(cx, cy, CH, CH);
      const g = cv.getContext('2d')!;
      g.setTransform(1, 0, 0, 1, -cx, -cy);
      try { drawLake(g); } catch { /* keep going */ }
      try { drawPlazaFloor(g); } catch { /* keep going */ }
      g.save(); g.translate(ax, ay);
      try { drawArenaFloor(g); } catch { /* keep going */ }
      g.restore();
      const t = new THREE.CanvasTexture(cv);
      t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(CH * U, CH * U), new THREE.MeshLambertMaterial({ map: t }));
      m.rotation.x = -Math.PI / 2;
      m.position.set((cx + CH / 2) * U, 0, (cy + CH / 2) * U);
      m.receiveShadow = true;
      scene.add(m);
    }
  }
}

// ---------- original 2D art stood up as billboards ----------
interface Baked { mesh: THREE.Mesh; tex: THREE.CanvasTexture; ctx: CanvasRenderingContext2D; x0: number; y0: number; w: number; h: number; draw: (g: CanvasRenderingContext2D) => void }
const animated: Baked[] = [];
let scratch: CanvasRenderingContext2D | null = null;

/**
 * Draws a 2D town routine inside the world window [wx0, wy0, wx1, wy1], trims it to its pixels and
 * stands it up as a billboard whose base is the bottom of the drawing.
 */
function bake(scene: THREE.Scene, draw: (g: CanvasRenderingContext2D) => void, win: [number, number, number, number], anim = false): THREE.Mesh | null {
  const W = Math.ceil(win[2] - win[0]), H = Math.ceil(win[3] - win[1]);
  if (!scratch) scratch = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const sc = scratch.canvas;
  if (sc.width < W) sc.width = W;
  if (sc.height < H) sc.height = H;
  scratch.setTransform(1, 0, 0, 1, 0, 0);
  scratch.clearRect(0, 0, sc.width, sc.height);
  scratch.imageSmoothingEnabled = false;
  scratch.setTransform(1, 0, 0, 1, -win[0], -win[1]);
  try { draw(scratch); } catch { return null; }
  scratch.setTransform(1, 0, 0, 1, 0, 0);
  const px = scratch.getImageData(0, 0, W, H).data;
  let mx = W, my = H, Mx = -1, My = -1;
  for (let y = 0; y < H; y++) {
    const row = y * W * 4;
    for (let x = 0; x < W; x++) {
      if (px[row + x * 4 + 3] > 10) { if (x < mx) mx = x; if (x > Mx) Mx = x; if (y < my) my = y; if (y > My) My = y; }
    }
  }
  if (Mx < 0) return null;
  const pad = anim ? 16 : 2;
  mx = Math.max(0, mx - pad); my = Math.max(0, my - pad); Mx = Math.min(W - 1, Mx + pad); My = Math.min(H - 1, My + pad);
  const w = Mx - mx + 1, h = My - my + 1;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sc, mx, my, w, h, 0, 0, w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const geo = new THREE.PlaneGeometry(w * U, h * U);
  geo.translate((w * U) / 2, (h * U) / 2, 0);
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.4, side: THREE.DoubleSide }));
  const x0 = win[0] + mx, y0 = win[1] + my;
  mesh.position.set(x0 * U, 0, (y0 + h) * U);
  mesh.rotation.copy(SPRITE_TILT);
  mesh.castShadow = true;
  scene.add(mesh);
  if (anim) animated.push({ mesh, tex, ctx, x0, y0, w, h, draw });
  return mesh;
}

/** Re-draws animated billboards (portals, windmill, fountain) near the hero a few times a second. */
function tickAnimated(hx: number, hy: number, frame: number): void {
  if (frame % 3) return;
  for (const b of animated) {
    if (!b.mesh.visible || Math.abs(b.x0 + b.w / 2 - hx) > 1100 || Math.abs(b.y0 + b.h / 2 - hy) > 900) continue;
    const g = b.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, b.w, b.h);
    g.setTransform(1, 0, 0, 1, -b.x0, -b.y0);
    try { b.draw(g); } catch { /* keep the last frame */ }
    b.tex.needsUpdate = true;
  }
}

// ---------- 3D buildings (Medieval Village MegaKit, CC0) ----------
const kit: Record<string, THREE.Object3D> = {};

async function loadKit(): Promise<void> {
  const res = await fetch(BASE + 'kit.json');
  const js = (await res.json()) as Record<string, string>;
  const gl = new GLTFLoader();
  await Promise.all(Object.entries(js).map(([k, b64]) => new Promise<void>((ok) => {
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    gl.parse(bin.buffer, '', (g) => {
      // walls are single faces: draw both sides so no building can be seen through
      g.scene.traverse((c) => {
        const m = (c as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (m) for (const x of Array.isArray(m) ? m : [m]) x.side = THREE.DoubleSide;
      });
      kit[k] = g.scene; ok();
    }, () => ok());
  })));
}

function piece(name: string, parent: THREE.Object3D, x: number, y: number, z: number, ry = 0): void {
  const src = kit[name];
  if (!src) return;
  const o = src.clone(true);
  o.position.set(x, y, z); o.rotation.y = ry;
  o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  parent.add(o);
}

interface BuildingSpec {
  floors?: number;
  plaster?: boolean;
  chimney?: boolean;
  /** Pointed tower roof instead of a gabled one. */
  tower?: boolean;
  /** Wall height multiplier (barn, castle). */
  tall?: number;
  balcony?: boolean;
  vines?: boolean;
  /** Name board above the door. */
  sign?: string;
  /** Leave the front (south) wall out so the people inside can be seen (forge). */
  open?: boolean;
}

const WALL_H = 3.12;
const ROOF_SIZES: [number, number][] = [[4, 4], [4, 6], [4, 8], [6, 4], [6, 6], [6, 8], [8, 8], [8, 12]];
const interiorMat = new THREE.MeshLambertMaterial({ color: '#2a1d14' });
const floorMat = new THREE.MeshLambertMaterial({ color: '#6b4a2e' });

function signBoard(text: string): THREE.Mesh {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 112;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#5a3a1e'; g.fillRect(0, 0, 512, 112);
  g.fillStyle = '#7a5230'; g.fillRect(8, 8, 496, 96);
  g.strokeStyle = '#2c1a0c'; g.lineWidth = 6; g.strokeRect(4, 4, 504, 104);
  g.fillStyle = '#ffe3a0'; g.font = '700 50px Fredoka, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 60, 480);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.9), new THREE.MeshLambertMaterial({ map: t }));
  m.castShadow = true;
  return m;
}

/**
 * Real 3D building that fills a 2D collider box [x0, y0, x1, y1] exactly (so what you see is what blocks you).
 * The door faces south, at the box's horizontal centre like the 2D door.
 */
function building(scene: THREE.Scene, box: readonly number[], spec: BuildingSpec = {}): THREE.Group {
  const { floors = 1, plaster = true, chimney = false, tower = false, tall = 1, balcony = false, vines = false, sign, open = false } = spec;
  const Wm = (box[2] - box[0]) * U, Dm = (box[3] - box[1]) * U;
  let nx = Math.max(1, Math.round(Wm / 2.2)), nz = Math.max(1, Math.round(Dm / 2.2));
  if (nx % 2 === 0) nx += Wm / 2 / nx > 1 ? 1 : -1;
  nx = Math.max(1, nx);
  if (tower) nz = nx;
  const W = nx * 2, D = nz * 2;
  const root = new THREE.Group();
  root.position.set(((box[0] + box[2]) / 2) * U, 0, ((box[1] + box[3]) / 2) * U);
  scene.add(root);
  const g = new THREE.Group();
  g.scale.set(Wm / W, tall, Dm / D);
  root.add(g);
  const p = plaster ? 'Wall_Plaster_' : 'Wall_UnevenBrick_';
  const corner = plaster ? 'Corner_Exterior_Wood' : 'Corner_Exterior_Brick';
  const doorAt = (nx - 1) / 2;
  const H = floors * WALL_H;
  // solid dark interior: windows show a dark room instead of the sky behind
  const inner = new THREE.Mesh(new THREE.BoxGeometry(W - 0.5, H - 0.05, D - 0.5), interiorMat);
  inner.position.y = H / 2;
  if (!open) g.add(inner);
  else {
    const back = new THREE.Mesh(new THREE.BoxGeometry(W - 0.5, H - 0.05, 0.3), interiorMat);
    back.position.set(0, H / 2, -D / 2 + 0.4); g.add(back);
    const fl = new THREE.Mesh(new THREE.BoxGeometry(W - 0.3, 0.06, D - 0.3), floorMat);
    fl.position.y = 0.03; fl.receiveShadow = true; g.add(fl);
  }
  for (let f = 0; f < floors; f++) {
    const fy = f * WALL_H;
    for (let i = 0; i < nx; i++) {
      const wx = -W / 2 + 1 + i * 2;
      if (!(open && f === 0)) {
        const front = f === 0 && i === doorAt ? p + 'Door_Round' : (i + f) % 2 === 0 ? p + 'Window_Wide_Round' : p + 'Straight';
        piece(front, g, wx, fy, D / 2, 0);
        if (f === 0 && i === doorAt) piece('Door_1_Round', g, wx - 0.53, fy, D / 2 - 0.05);
      }
      piece((i + f) % 2 ? p + 'Window_Wide_Round' : p + 'Straight', g, wx, fy, -D / 2, Math.PI);
      if (balcony && f === 1) piece('Balcony_Simple_Straight', g, wx, fy, D / 2 - 0.9);
    }
    for (let k = 0; k < nz; k++) {
      const wz = -D / 2 + 1 + k * 2;
      piece((k + f) % 2 ? p + 'Window_Wide_Round' : p + 'Straight', g, -W / 2, fy, wz, -Math.PI / 2);
      piece((k + f + 1) % 2 ? p + 'Window_Wide_Round' : p + 'Straight', g, W / 2, fy, wz, Math.PI / 2);
    }
    for (const [a, c] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]]) piece(corner, g, a, fy, c);
  }
  if (open) for (const a of [-W / 2, W / 2]) piece('Prop_Support', g, a, 0, D / 2);
  const top = H - 0.12;
  if (tower) {
    const r = new THREE.Group(); r.scale.set(W / 4, 1, D / 4); g.add(r);
    piece('Roof_Tower_RoundTiles', r, 0, top, 0);
  } else {
    // ridge runs along the longer side
    const along = W > D;
    const fw = along ? D : W, fd = along ? W : D;
    let best = ROOF_SIZES[0], bd = 1e9;
    for (const rs of ROOF_SIZES) { const d = Math.abs(rs[0] - fw) * 2 + Math.abs(rs[1] - fd); if (d < bd) { bd = d; best = rs; } }
    const [rw, rd] = best;
    const r = new THREE.Group();
    r.rotation.y = along ? Math.PI / 2 : 0;
    r.scale.set(fw / rw, 1, fd / rd);
    g.add(r);
    piece('Roof_RoundTiles_' + rw + 'x' + rd, r, 0, top, 0);
    piece('Roof_Front_Brick' + rw, r, 0, top, rd / 2);
    piece('Roof_Front_Brick' + rw, r, 0, top, -rd / 2, Math.PI);
  }
  if (chimney) piece('Prop_Chimney', g, W / 2 - 1, top + 0.4, -D / 4);
  if (vines) piece('Prop_Vine2', g, -W / 2 + 0.6, WALL_H - 0.3, D / 2 + 0.12);
  if (sign) {
    const b = signBoard(sign);
    b.position.set(0, Math.min(H, WALL_H) * tall + 0.1, Dm / 2 + 0.25);
    root.add(b);
  }
  return root;
}

/** Castle along the north edge: tall curtain wall with gate and towers, keep rising behind it. */
function castle(scene: THREE.Scene): void {
  const gateX = 480, wallY = 410;
  // keep behind the gate
  building(scene, [gateX - 170, 170, gateX + 170, wallY - 40], { floors: 3, plaster: false, tall: 1.35, vines: true });
  building(scene, [gateX - 330, 230, gateX - 210, wallY - 30], { floors: 4, plaster: false, tower: true, tall: 1.2 });
  building(scene, [gateX + 210, 230, gateX + 330, wallY - 30], { floors: 4, plaster: false, tower: true, tall: 1.2 });
  // curtain wall with the gate in the middle
  const wall = new THREE.Group();
  wall.position.set(0, 0, (wallY - 6) * U);
  wall.scale.set(1, 2, 1.6);
  scene.add(wall);
  for (let x = TOWN_MIN_X + 20; x < TOWN_WIDTH; x += 40) {
    piece(Math.abs(x - gateX) < 20 ? 'Wall_UnevenBrick_Door_Round' : 'Wall_UnevenBrick_Straight', wall, x * U, 0, 0);
  }
  for (const tx of [TOWN_MIN_X + 60, -520, gateX - 560, gateX + 560, 1500, TOWN_WIDTH - 60]) {
    building(scene, [tx - 60, wallY - 120, tx + 60, wallY + 6], { floors: 3, plaster: false, tower: true, tall: 1.1 });
  }
}

// ---------- standing sprites ----------
const SPRITE_TILT = new THREE.Euler(-0.35, 0, 0);
const spriteMats = new Map<string, THREE.MeshLambertMaterial>();

function sprite(scene: THREE.Scene, list: THREE.Mesh[], name: string, x: number, y: number, s = 1): void {
  void loadTex(BASE + 'o_' + name + '.png').then((t) => {
    if (!t.image) return;
    let mat = spriteMats.get(name);
    if (!mat) { mat = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide }); spriteMats.set(name, mat); }
    const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
    const m = new THREE.Mesh(geo, mat);
    const im = t.image as HTMLImageElement;
    m.scale.set(im.width * U * s, im.height * U * s, 1);
    m.position.set(x * U, 0, y * U);
    m.rotation.copy(SPRITE_TILT);
    m.castShadow = true;
    scene.add(m); list.push(m);
  });
}

// ---------- scene assembly ----------
async function build(host: HTMLCanvasElement): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.id = 'town3d';
  canvas.style.cssText = 'position:absolute;pointer-events:none;display:block;z-index:1';
  host.insertAdjacentElement('afterend', canvas);
  const labelLayer = document.createElement('div');
  labelLayer.style.cssText = 'position:absolute;pointer-events:none;overflow:hidden;z-index:1';
  canvas.insertAdjacentElement('afterend', labelLayer);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9fd3ea');
  scene.fog = new THREE.Fog('#9fd3ea', 45, 100);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 220);
  scene.add(new THREE.HemisphereLight('#fff1d8', '#3c5a3a', 1.15));
  const sun = new THREE.DirectionalLight('#ffe2b0', 2.4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 140 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  T = { renderer, canvas, scene, camera, sun, billboards: [], actors: new Map(), labels: new Map(), labelLayer, ready: false, camDist: 40 };

  buildGround(scene);
  await loadKit().catch(() => undefined);
  const B = T.billboards;
  const box = (k: RelocatedBuildingId, b: number[]) => relocateBox(k, b);
  const moved = (k: RelocatedBuildingId, fn: (g: CanvasRenderingContext2D) => void) => (g: CanvasRenderingContext2D) => {
    const [dx, dy] = relocationOffset(k); g.save(); g.translate(dx, dy); fn(g); g.restore();
  };
  const around = (x: number, y: number, rx = 340, up = 520, down = 140): [number, number, number, number] => [x - rx, y - up, x + rx, y + down];
  const mid = (b: number[]): [number, number] => [(b[0] + b[2]) / 2, b[3]];

  // castle
  castle(scene);
  // houses on exactly the 2D collider boxes; the tavern and the hero's house have doors you can enter
  const hb = (H: { x: number; y: number; w: number; h: number }) => [H.x - H.w / 2 - 4, H.y - H.h - 20, H.x + H.w / 2 + 4, H.y + 4];
  building(scene, hb(TOWN_HOUSES[0]), { floors: 2, plaster: true, chimney: true, balcony: true, vines: true, sign: 'Taverna do Javali' });
  building(scene, hb(TOWN_HOUSES[1]), { floors: 1, plaster: true, chimney: true, sign: 'Sua Casa' });
  try { bake(scene, (g) => drawHomeGarden(g, TOWN_HOUSES[1]), around(TOWN_HOUSES[1].x, TOWN_HOUSES[1].y, 260, 260, 160)); } catch { /* optional */ }
  TOWN_EAST_HOUSES.forEach((H, i) => building(scene, hb(H), { floors: 1, plaster: i % 2 === 0, chimney: true, vines: i % 2 === 1 }));
  building(scene, [TOWN_GUILD_HALL.x - 85, TOWN_GUILD_HALL.y - 85, TOWN_GUILD_HALL.x + 85, TOWN_GUILD_HALL.y + 25], { floors: 2, plaster: false, chimney: true, sign: 'Guilda' });
  bake(scene, drawGuildHallFront, around(TOWN_GUILD_HALL.x, TOWN_GUILD_HALL.y + 50, 260, 160, 120));
  building(scene, [TOWN_PET_SHOP.x - 75, TOWN_PET_SHOP.y - 85, TOWN_PET_SHOP.x + 75, TOWN_PET_SHOP.y + 5], { floors: 1, plaster: true, vines: true, sign: 'Pet Shop' });
  // forge: Borin works inside (enter through the door)
  const fb = box('forge', [66, 560, 234, 728]);
  building(scene, fb, { floors: 1, plaster: false, chimney: true, sign: 'Ferraria do Borin' });
  // arcane tower, workshop, guard post, barn
  const mb = box('magic', [90, 880, 250, 1016]);
  building(scene, [mb[0] + 20, mb[1], mb[2] - 20, mb[3] - 40], { floors: 4, plaster: true, tower: true, vines: true, sign: 'Torre Arcana' });
  bake(scene, moved('magic', drawArcaneTowerFront), around(...mid(mb), 260, 200, 120));
  const wb = box('work', [566, 505, 694, 572]);
  building(scene, wb, { floors: 1, plaster: false, chimney: true, sign: 'Marcenaria' });
  bake(scene, moved('work', drawWorkshopFront), around(...mid(wb), 260, 200, 140));
  building(scene, [TOWN_GUARD_POST.x - 48, TOWN_GUARD_POST.y - 46, TOWN_GUARD_POST.x + 48, TOWN_GUARD_POST.y + 2], { floors: 2, plaster: false, tower: true });
  building(scene, [TOWN_BARN.x - 90, TOWN_BARN.y - 70, TOWN_BARN.x + 90, TOWN_BARN.y + 4], { floors: 1, plaster: true, tall: 1.4, sign: 'Celeiro' });
  // everything else keeps its original 2D art, stood up in the world
  const sb = box('stall', [724, 570, 896, 694]);
  bake(scene, moved('stall', drawMarketStall), around(...mid(sb), 320, 360, 60));
  bake(scene, moved('stall', drawMarketStallFront), around(...mid(sb), 320, 200, 140));
  const rb = box('rack', [690, 860, 890, 1014]);
  bake(scene, moved('rack', drawArenaWall), around(...mid(rb), 420, 420, 120));
  bake(scene, moved('rack', drawArenaWallFront), around(...mid(rb), 420, 200, 160));
  const kb = box('kiro', [160, 1218, 272, 1292]);
  bake(scene, moved('kiro', drawKiroCamp), around(...mid(kb), 360, 360, 120));
  bake(scene, moved('kiro', drawKiroFront), around(...mid(kb), 360, 200, 160));
  bake(scene, moved('board', drawQuestBoard), around(TOWN_QUEST_BOARD.x, TOWN_QUEST_BOARD.y, 200, 260, 80));
  bake(scene, drawFountain, [300, 480, 660, 760], true);
  bake(scene, drawPlazaArch, around(TOWN_ARCH.x, TOWN_ARCH.y, 260, 360, 60));
  bake(scene, drawObelisk, around(TOWN_OBELISK.x, TOWN_OBELISK.y, 200, 420, 80), true);
  bake(scene, drawWindmill, around(TOWN_WINDMILL.x, TOWN_WINDMILL.y, 260, 420, 80), true);
  bake(scene, drawScarecrow, [TOWN_FARM.x0, TOWN_FARM.y0, TOWN_FARM.x1, TOWN_FARM.y1 + 100]);
  bake(scene, drawShip, [1300, 1900, 2400, 2700]);
  bake(scene, drawDockFront, [1300, 1900, 2400, 2700]);
  if (TOWN_WELL.x > -900) bake(scene, drawWell, around(TOWN_WELL.x, TOWN_WELL.y, 160, 200, 80));
  for (const [x, y] of TOWN_STREET_LAMPS) bake(scene, (g) => drawStreetLamp(g, x, y), around(x, y, 60, 140, 30));
  // world portals with their real art (animated)
  for (const P of WORLD_PORTALS) bake(scene, (g) => drawWorldPortal(g, P), around(P.x, P.y, 160, 260, 90), true);
  T.limboPortal = bake(scene, drawLimboTownPortal, around(LIMBO_TOWN_PORTAL.x, LIMBO_TOWN_PORTAL.y, 170, 260, 90), true) ?? undefined;
  if (T.limboPortal) T.limboPortal.visible = canSeeLimboPortal();
  // same tree trunks the 2D collision uses
  const TREES = ['tree_oak', 'tree_oak_2', 'tree_birch', 'tree_apple', 'tree_cherry', 'tree_big', 'tree_willow'];
  for (const [x, y, pine] of townScene.trees) {
    const h = hash(x, y);
    sprite(scene, B, pine ? 'tree_pine' : TREES[(h * TREES.length) | 0], x, y + 6, 0.95);
  }
  T.ready = true;
}

// ---------- actors (hero, NPCs, townsfolk, remote players) ----------
function actor(key: string, sheet: string): Billboard | null {
  if (!T) return null;
  let a = T.actors.get(key);
  if (a) return a;
  const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
  const mat = new THREE.MeshLambertMaterial({ alphaTest: 0.5, side: THREE.DoubleSide, transparent: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true; mesh.rotation.copy(SPRITE_TILT);
  const sz = 64 * U * 0.5 * 1.6;
  mesh.scale.set(sz, sz, 1);
  mesh.visible = false;
  T.scene.add(mesh);
  a = { mesh, tex: new THREE.Texture(), frames: 9 };
  T.actors.set(key, a);
  const A = a;
  void loadTex(SHEETS + sheet + '_walk.png?v=4').then((t) => {
    const tc = t.clone(); tc.needsUpdate = true; A.tex = tc;
    const im = t.image as HTMLImageElement;
    A.frames = im && im.height ? im.width / (im.height / 4) : 9;
    tc.repeat.set(1 / A.frames, 1 / 4);
    mat.map = tc; mat.needsUpdate = true; mesh.visible = true;
  });
  return a;
}

function placeActor(key: string, sheet: string, x: number, y: number, dir: number, frame: number): void {
  const a = actor(key, sheet);
  if (!a) return;
  a.tex.offset.set((frame % a.frames) / a.frames, 1 - (((dir % 4) + 4) % 4 + 1) / 4);
  // feet sit 3px above the frame bottom
  a.mesh.position.set(x * U, -a.mesh.scale.y * 3 / 64, y * U);
}

function label(id: string, text: string, color: string, x: number, y: number): void {
  if (!T) return;
  let d = T.labels.get(id);
  if (!d) {
    d = document.createElement('div');
    d.style.cssText = 'position:absolute;transform:translate(-50%,-100%);font:700 11px Fredoka,system-ui,sans-serif;text-shadow:0 1px 0 #000,0 0 3px #000;white-space:nowrap;text-align:center';
    T.labelLayer.appendChild(d); T.labels.set(id, d);
  }
  if (d.textContent !== text) d.textContent = text;
  d.style.color = color;
  const v = new THREE.Vector3(x * U, 2.9, y * U).project(T.camera);
  const w = T.canvas.clientWidth, h = T.canvas.clientHeight;
  d.style.left = ((v.x + 1) / 2) * w + 'px';
  d.style.top = ((1 - v.y) / 2) * h + 'px';
  d.style.display = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 ? '' : 'none';
}

// ---------- API used by the frame loop ----------
export function hideTown3D(): void {
  if (T) { T.canvas.style.display = 'none'; T.labelLayer.style.display = 'none'; }
}

/** Draws the town in 2.5D over the 2D canvas (same box) and maps clicks on the 3D ground to world coords. */
export function renderTown3D(host: HTMLCanvasElement & { _pick?: (cx: number, cy: number) => { x: number; y: number } | null }, inTown: boolean): void {
  if (!isVisual3D() || !inTown || !host.clientWidth) { hideTown3D(); if (!isVisual3D()) host._pick = undefined; return; }
  if (!T) {
    if (!assembling && townScene.isBackgroundBuilt) { assembling = true; void build(host); }
    return;
  }
  if (!T.ready) return;
  const { renderer, canvas, scene, camera, sun, labelLayer } = T;
  canvas.style.display = ''; labelLayer.style.display = '';
  for (const el of [canvas, labelLayer]) {
    el.style.left = host.offsetLeft + 'px'; el.style.top = host.offsetTop + 'px';
    el.style.width = host.clientWidth + 'px'; el.style.height = host.clientHeight + 'px';
  }
  const w = host.clientWidth, h = host.clientHeight, dpr = Math.min(1.5, devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    T.camDist = Math.min(80, Math.max(50, 20 / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect)));
    (scene.fog as THREE.Fog).near = T.camDist + 12; (scene.fog as THREE.Fog).far = T.camDist + 70;
  }
  // hero
  const hx = townHero.x, hy = townHero.y;
  const cls = session.heroClass || 'guerreiro';
  for (const [k, a] of T.actors) if (k.startsWith('hero:') && k !== 'hero:' + cls) a.mesh.visible = false;
  placeActor('hero:' + cls, cls, hx, hy, townHero.dir, townHero.mv ? 1 + ((townHero.wt * 11) | 0) % 8 : 0);
  // static NPCs
  for (const id in TOWN_NPCS) {
    const N = TOWN_NPCS[id];
    const near = Math.hypot(hx - N.x, hy - N.y) < 110;
    const dir = near ? (Math.abs(hx - N.x) > Math.abs(hy - N.y) ? (hx > N.x ? 3 : 1) : (hy > N.y ? 2 : 0)) : N.dir;
    placeActor('npc:' + id, N.spr, N.x, N.y, dir, 0);
    label('npc:' + id, N.n, '#ffe9a8', N.x, N.y);
  }
  // wandering townsfolk
  townWalkers.forEach((wk, i) => placeActor('walker:' + i, wk.spr, wk.x, wk.y, wk.dir, wk.mv ? 1 + ((wk.wt * 10) | 0) % 8 : 0));
  // other players in town
  const seen = new Set<string>();
  if (netSession.ws) {
    for (const u in netSession.P) {
      const q = netSession.P[u];
      if (u === netSession.user || q.wh !== 'town' || !q.c) continue;
      const x = q.lx ?? q.x, y = q.ly ?? q.y;
      placeActor('p:' + u, q.c, x, y, (q.d ?? 0) | 0, q.m ? 1 + ((performance.now() / 90) | 0) % 8 : 0);
      label('p:' + u, (q.tag ? `[${q.tag}] ` : '') + q.n + ' · Nv ' + q.l, netSession.party.includes(u) ? '#7dffb0' : '#9ad5ff', x, y);
      seen.add('p:' + u);
    }
  }
  for (const [k, a] of T.actors) if (k.startsWith('p:') && !seen.has(k)) { a.mesh.visible = false; T.labels.get(k)?.remove(); T.labels.delete(k); }
  // World 0 (Limbo) portal visibility synced with admin role
  if (T.limboPortal) {
    const showLimbo = canSeeLimboPortal();
    T.limboPortal.visible = showLimbo;
  }
  tickAnimated(hx, hy, ++animFrame);
  // camera follows the hero, looking north with a fixed tilt
  const dir = new THREE.Vector3(0, 21, 23).normalize().multiplyScalar(T.camDist);
  camera.position.set(hx * U + dir.x, dir.y, hy * U + dir.z);
  camera.lookAt(hx * U, 0.8, hy * U);
  sun.position.set(hx * U - 14, 26, hy * U + 10); sun.target.position.set(hx * U, 0, hy * U);
  renderer.render(scene, camera);
  // click/tap on the 3D ground becomes a 2D world coordinate
  host._pick = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), camera);
    const p = new THREE.Vector3();
    if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p)) return null;
    return { x: p.x / U, y: p.z / U };
  };
}
