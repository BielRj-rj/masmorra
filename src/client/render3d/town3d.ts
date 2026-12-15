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
import { isInSea, isOnPavement } from '../world/town-collision';
import {
  TOWN_BOX_COLLIDERS,
  TOWN_EAST_HOUSES,
  TOWN_FARM,
  TOWN_GUILD_HALL,
  TOWN_HEIGHT,
  TOWN_HOUSES,
  TOWN_LAKE,
  TOWN_MIN_X,
  TOWN_OBELISK,
  TOWN_PET_SHOP,
  TOWN_QUEST_BOARD,
  TOWN_STREET_LAMPS,
  TOWN_WIDTH,
  TOWN_BARN,
  TOWN_GUARD_POST,
  TOWN_DOCK,
  WORLD_PORTALS,
  relocateBox,
} from '../world/town-layout';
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
  limboPortal?: THREE.Group;
  ready: boolean;
  camDist: number;
}

let T: Town3D | null = null;
let building = false;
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

// ---------- ground: 32px tiles baked into 1024px chunks ----------
const TILE_NAMES = ['grass_1', 'grass_2', 'grass_3', 'grass_4', 'grass_flowers_1', 'grass_flowers_2', 'grass_flowers_3', 'cobble_1', 'cobble_2', 'plaza_mc', 'path_mc', 'dirt_1', 'water_1', 'sand_1', 'tilled_soil', 'forest_floor_1'];

function tileFor(x: number, y: number, h: number): string {
  if (isInSea(x, y)) return 'water_1';
  if (Math.hypot((x - TOWN_LAKE.x) / TOWN_LAKE.rx, (y - TOWN_LAKE.y) / TOWN_LAKE.ry) < 1) return 'water_1';
  if (Math.hypot((x - TOWN_LAKE.x) / (TOWN_LAKE.rx + 22), (y - TOWN_LAKE.y) / (TOWN_LAKE.ry + 16)) < 1) return 'sand_1';
  if (x > TOWN_FARM.x0 && x < TOWN_FARM.x1 && y > TOWN_FARM.y0 && y < TOWN_FARM.y1) return 'tilled_soil';
  if (y < 420 && x > 40 && x < 1320) return h < 0.5 ? 'cobble_1' : 'cobble_2';
  if (isOnPavement(x, y)) return Math.abs(x - 480) < 260 && y < 1050 ? 'plaza_mc' : 'path_mc';
  if (x < TOWN_MIN_X + 30 || x > TOWN_WIDTH - 30 || y > TOWN_HEIGHT - 20) return 'forest_floor_1';
  if (h < 0.05) return 'grass_flowers_' + (1 + ((h * 60) | 0) % 3);
  if (h < 0.08) return 'dirt_1';
  return 'grass_' + (1 + ((h * 400) | 0) % 4);
}

async function buildGround(scene: THREE.Scene): Promise<void> {
  const imgs: Record<string, HTMLImageElement> = {};
  await Promise.all(TILE_NAMES.map(async (n) => {
    const im = await loadImage(BASE + 't_' + n + '.png');
    if (im) imgs[n] = im;
  }));
  const CH = 1024;
  const x0 = TOWN_MIN_X - 200, x1 = TOWN_WIDTH + 200, y0 = 0, y1 = TOWN_HEIGHT + 200;
  for (let cy = y0; cy < y1; cy += CH) {
    for (let cx = x0; cx < x1; cx += CH) {
      const cv = document.createElement('canvas');
      cv.width = CH; cv.height = CH;
      const g = cv.getContext('2d')!;
      g.imageSmoothingEnabled = false;
      for (let ty = 0; ty < CH; ty += 32) {
        for (let tx = 0; tx < CH; tx += 32) {
          const wx = cx + tx + 16, wy = cy + ty + 16;
          const im = imgs[tileFor(wx, wy, hash(wx, wy))];
          if (im) g.drawImage(im, tx, ty, 32, 32);
        }
      }
      const t = new THREE.CanvasTexture(cv);
      t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(CH * U, CH * U), new THREE.MeshLambertMaterial({ map: t }));
      m.rotation.x = -Math.PI / 2;
      m.position.set((cx + CH / 2) * U, 0, (cy + CH / 2) * U);
      m.receiveShadow = true;
      scene.add(m);
    }
  }
  // glossy water sheet over sea and lake
  const water = new THREE.MeshPhongMaterial({ color: '#3d8fc4', transparent: true, opacity: 0.55, shininess: 90, specular: '#cfefff' });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), water);
  sea.rotation.x = -Math.PI / 2; sea.position.set(1900 * U, 0.02, 2600 * U); scene.add(sea);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(1, 40), water);
  lake.rotation.x = -Math.PI / 2; lake.scale.set(TOWN_LAKE.rx * U, TOWN_LAKE.ry * U, 1); lake.position.set(TOWN_LAKE.x * U, 0.02, TOWN_LAKE.y * U); scene.add(lake);
}

// ---------- 3D houses ----------
const kit: Record<string, THREE.Object3D> = {};

async function loadKit(): Promise<void> {
  const res = await fetch(BASE + 'kit.json');
  const js = (await res.json()) as Record<string, string>;
  const gl = new GLTFLoader();
  await Promise.all(Object.entries(js).map(([k, b64]) => new Promise<void>((ok) => {
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    gl.parse(bin.buffer, '', (g) => { kit[k] = g.scene; ok(); }, () => ok());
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

/** 4x4 kit house; (x, y) is the door/front point as used by the 2D layout. */
function house(scene: THREE.Scene, x: number, y: number, w: number, plaster: boolean): void {
  const g = new THREE.Group();
  const sc = Math.max(0.9, (w * U) / 4.2);
  g.position.set(x * U, 0, y * U - 2.1 * sc);
  g.scale.setScalar(sc);
  scene.add(g);
  const p = plaster ? 'Wall_Plaster_' : 'Wall_UnevenBrick_';
  const walls: [number, number, number, string][] = [
    [-1, 2, 0, p + 'Door_Round'], [1, 2, 0, p + 'Window_Wide_Round'], [-1, -2, Math.PI, p + 'Straight'], [1, -2, Math.PI, p + 'Window_Wide_Round'],
    [-2, -1, -Math.PI / 2, p + 'Straight'], [-2, 1, -Math.PI / 2, p + 'Window_Wide_Round'], [2, -1, Math.PI / 2, p + 'Window_Wide_Round'], [2, 1, Math.PI / 2, p + 'Straight'],
  ];
  for (const [a, c, r, n] of walls) piece(n, g, a, 0, c, r);
  const cn = plaster ? 'Corner_Exterior_Wood' : 'Corner_Exterior_Brick';
  for (const [a, c] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) piece(cn, g, a, 0, c);
  piece('Roof_RoundTiles_4x4', g, 0, 3, 0);
  piece('Roof_Front_Brick4', g, 0, 3, 2);
  piece('Roof_Front_Brick4', g, 0, 3, -2, Math.PI);
  if (!plaster) piece('Prop_Chimney', g, 1.2, 3.5, -1);
}

function castleWall(scene: THREE.Scene, x0: number, x1: number, y: number): void {
  const g = new THREE.Group();
  g.position.set(0, 0, y * U);
  g.scale.set(1, 1.6, 1);
  scene.add(g);
  for (let x = x0 + 50; x < x1; x += 2 * 0.95 / U) piece('Wall_UnevenBrick_Straight', g, x * U, 0, 0);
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

function portal(scene: THREE.Scene, x: number, y: number, open: boolean, color = '#b06aff'): THREE.Group {
  const g = new THREE.Group(); g.position.set(x * U, 0, y * U); scene.add(g);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.18, 10, 28), new THREE.MeshLambertMaterial({ color: '#5a4a6a' }));
  ring.position.y = 1.35; ring.castShadow = true; g.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: open ? color : '#4a4a58', transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
  disc.position.y = 1.35; g.add(disc);
  return g;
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
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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

  await Promise.all([buildGround(scene), loadKit().catch(() => undefined)]);
  const B = T.billboards;
  // castle wall to the north
  castleWall(scene, 60, 1300, 410);
  sprite(scene, B, 'castle_gate', 480, 425, 1.2);
  // layout houses
  for (const h of TOWN_HOUSES) house(scene, h.x, h.y, h.w, true);
  for (const h of TOWN_EAST_HOUSES) house(scene, h.x, h.y, h.w, false);
  house(scene, TOWN_GUILD_HALL.x, TOWN_GUILD_HALL.y, 200, false);
  house(scene, TOWN_PET_SHOP.x, TOWN_PET_SHOP.y, 150, true);
  // forge, market, arcane tower, workshop, quest board, guard post
  const forge = relocateBox('forge', [90, 640, 210, 700]);
  sprite(scene, B, 'blacksmith', (forge[0] + forge[2]) / 2, forge[1], 0.9);
  sprite(scene, B, 'anvil', 190, 715);
  const stall = relocateBox('stall', [750, 640, 870, 700]);
  sprite(scene, B, 'market_stall', (stall[0] + stall[2]) / 2, stall[1] + 30);
  sprite(scene, B, 'crate_apples', 760, 690); sprite(scene, B, 'barrel', 880, 690);
  sprite(scene, B, 'mage_tower', -170, 820, 0.9);
  sprite(scene, B, 'woodpile', 220, 1400); sprite(scene, B, 'cart', 120, 1410);
  sprite(scene, B, 'notice_board', TOWN_QUEST_BOARD.x, TOWN_QUEST_BOARD.y);
  sprite(scene, B, 'watchtower', TOWN_GUARD_POST.x - 40, TOWN_GUARD_POST.y - 10, 0.7);
  sprite(scene, B, 'training_dummy', 1100, 830); sprite(scene, B, 'training_dummy', 1160, 840);
  sprite(scene, B, 'tent', 520, 2290); sprite(scene, B, 'campfire_unlit', 440, 2320);
  sprite(scene, B, 'crystal_big', TOWN_OBELISK.x, TOWN_OBELISK.y, 1.4);
  sprite(scene, B, 'barn', TOWN_BARN.x, TOWN_BARN.y, 1);
  for (let i = 0; i < 6; i++) sprite(scene, B, 'haystack', TOWN_FARM.x0 + 120 + i * 110, TOWN_FARM.y0 - 30);
  sprite(scene, B, 'scarecrow', TOWN_FARM.x0 + 400, (TOWN_FARM.y0 + TOWN_FARM.y1) / 2);
  sprite(scene, B, 'rowboat', TOWN_DOCK.x1 + 70, TOWN_DOCK.y1 - 30);
  for (let y = TOWN_DOCK.y0; y < TOWN_DOCK.y1; y += 40) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry((TOWN_DOCK.x1 - TOWN_DOCK.x0) * U, 0.15, 38 * U), new THREE.MeshLambertMaterial({ color: '#8a5a32' }));
    plank.position.set(((TOWN_DOCK.x0 + TOWN_DOCK.x1) / 2) * U, 0.12, (y + 20) * U); plank.receiveShadow = true; plank.castShadow = true; scene.add(plank);
  }
  for (const [x, y] of TOWN_STREET_LAMPS) sprite(scene, B, 'lamp_post', x, y);
  // world portals
  const unlocked = Math.max(1, session.save.mundo || 1);
  for (const P of WORLD_PORTALS) portal(scene, P.x, P.y, P.w <= unlocked);
  T.limboPortal = portal(scene, LIMBO_TOWN_PORTAL.x, LIMBO_TOWN_PORTAL.y, true, '#5ad1ff');
  T.limboPortal.visible = canSeeLimboPortal();
  // same tree trunks the 2D collision uses
  const TREES = ['tree_oak', 'tree_oak_2', 'tree_birch', 'tree_apple', 'tree_cherry', 'tree_big', 'tree_willow'];
  for (const [x, y, pine] of townScene.trees) {
    const h = hash(x, y);
    sprite(scene, B, pine ? 'tree_pine' : TREES[(h * TREES.length) | 0], x, y + 6, 0.95);
  }
  // decorative bushes and rocks
  const deco = townScene.decorations;
  if (deco) {
    for (const [x, y] of deco.rk) sprite(scene, B, hash(x, y) < 0.5 ? 'rock_mossy' : 'bush', x, y);
    deco.tf.forEach(([x, y], i) => { if (i % 3 === 0) sprite(scene, B, ['tall_grass', 'fern', 'bush_flower', 'bush_berry'][i % 4], x, y); });
  }
  void TOWN_BOX_COLLIDERS;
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
    if (!building && townScene.isBackgroundBuilt) { building = true; void build(host); }
    return;
  }
  if (!T.ready) return;
  const { renderer, canvas, scene, camera, sun, labelLayer } = T;
  canvas.style.display = ''; labelLayer.style.display = '';
  for (const el of [canvas, labelLayer]) {
    el.style.left = host.offsetLeft + 'px'; el.style.top = host.offsetTop + 'px';
    el.style.width = host.clientWidth + 'px'; el.style.height = host.clientHeight + 'px';
  }
  const w = host.clientWidth, h = host.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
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
    if (showLimbo) label('portal:limbo', '🌀 M0 · Limbo (Dev)', '#d8b4fe', LIMBO_TOWN_PORTAL.x, LIMBO_TOWN_PORTAL.y);
    else { T.labels.get('portal:limbo')?.remove(); T.labels.delete('portal:limbo'); }
  }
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
