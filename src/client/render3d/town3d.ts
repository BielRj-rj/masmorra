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
  drawDockFront,
  drawGuildHallFront,
  drawHomeGarden,
  drawLake,
  drawPlazaFloor,
  drawScarecrow,
  drawShip,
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

export type TownCameraMode = 'persp34' | 'persp26' | 'ortho';

function getTownCameraMode(): TownCameraMode {
  try {
    const v = localStorage.getItem('masmorra_cam');
    if (v === 'persp26' || v === 'ortho') return v;
  } catch {
    // ignore storage errors
  }
  return 'persp34';
}

/** True when the 2.5D town canvas is built and actively covering the legacy 2D town canvas. */
export function isTown3DReady(): boolean {
  return isVisual3D() && !!T && T.ready && T.canvas.style.display !== 'none';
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
  orthoCamera: THREE.OrthographicCamera;
  camMode: TownCameraMode;
  sun: THREE.DirectionalLight;
  billboards: THREE.Mesh[];
  actors: Map<string, Billboard>;
  labels: Map<string, HTMLDivElement>;
  labelLayer: HTMLDivElement;
  limboPortal?: THREE.Mesh;
  ready: boolean;
  camDist: number;
  lastBox: string;
}

let T: Town3D | null = null;
let assembling = false;
let animFrame = 0;
const texCache = new Map<string, Promise<THREE.Texture>>();
const UNIT_SPRITE_GEO = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
const CAM_DIR_UNIT = new THREE.Vector3(0, 21, 23).normalize();
const SCRATCH_CAM_OFFSET = new THREE.Vector3();
const SCRATCH_LABEL_POS = new THREE.Vector3();
const PICK_RAY = new THREE.Raycaster();
const PICK_NDC = new THREE.Vector2();
const PICK_HIT = new THREE.Vector3();
const GROUND_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

/**
 * Collapses hundreds of cloned static meshes (castle wall, houses, landmarks) into
 * spatially-chunked `THREE.InstancedMesh` batches grouped by (cellX, cellZ, geometry,
 * material, shadow flags) with computed bounding spheres so Three.js frustum-culls
 * offscreen chunks on BOTH the main camera and the sun shadow camera.
 */
function batchStaticMeshes(target: THREE.Scene, root: THREE.Group, cellSize = 32): void {
  root.updateMatrixWorld(true);
  type Bucket = {
    geo: THREE.BufferGeometry;
    mat: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    matrices: THREE.Matrix4[];
  };
  const buckets = new Map<string, Bucket>();
  const singletons: THREE.Mesh[] = [];
  const geoIds = new WeakMap<THREE.BufferGeometry, number>();
  const matIds = new WeakMap<THREE.Material, number>();
  const pos = new THREE.Vector3();
  let nextId = 1;
  const idOf = <K extends object>(map: WeakMap<K, number>, obj: K): number => {
    let id = map.get(obj);
    if (!id) { id = nextId++; map.set(obj, id); }
    return id;
  };

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    if (Array.isArray(mesh.material)) {
      singletons.push(mesh);
      return;
    }
    pos.setFromMatrixPosition(mesh.matrixWorld);
    const cx = Math.floor(pos.x / cellSize);
    const cz = Math.floor(pos.z / cellSize);
    const key = `${cx},${cz}:${idOf(geoIds, mesh.geometry)}:${idOf(matIds, mesh.material)}:${mesh.castShadow ? 1 : 0}:${mesh.receiveShadow ? 1 : 0}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        geo: mesh.geometry,
        mat: mesh.material,
        castShadow: mesh.castShadow,
        receiveShadow: mesh.receiveShadow,
        matrices: [],
      };
      buckets.set(key, bucket);
    }
    bucket.matrices.push(mesh.matrixWorld.clone());
  });

  for (const b of buckets.values()) {
    if (b.matrices.length === 1) {
      const m = new THREE.Mesh(b.geo, b.mat);
      m.applyMatrix4(b.matrices[0]);
      m.castShadow = b.castShadow;
      m.receiveShadow = b.receiveShadow;
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      target.add(m);
      continue;
    }
    const im = new THREE.InstancedMesh(b.geo, b.mat, b.matrices.length);
    for (let i = 0; i < b.matrices.length; i++) im.setMatrixAt(i, b.matrices[i]);
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = b.castShadow;
    im.receiveShadow = b.receiveShadow;
    im.computeBoundingSphere();
    im.frustumCulled = true;
    im.matrixAutoUpdate = false;
    im.updateMatrix();
    target.add(im);
  }

  for (const mesh of singletons) {
    const clone = new THREE.Mesh(mesh.geometry, mesh.material);
    clone.applyMatrix4(mesh.matrixWorld);
    clone.castShadow = mesh.castShadow;
    clone.receiveShadow = mesh.receiveShadow;
    clone.matrixAutoUpdate = false;
    clone.updateMatrix();
    target.add(clone);
  }
}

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
  const chunkGeo = new THREE.PlaneGeometry(CH * U, CH * U);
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
      const m = new THREE.Mesh(chunkGeo, new THREE.MeshLambertMaterial({ map: t }));
      m.rotation.x = -Math.PI / 2;
      m.position.set((cx + CH / 2) * U, 0, (cy + CH / 2) * U);
      m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      m.updateMatrix();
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

/** Re-draws animated billboards (portals) near the hero at ~10 Hz to avoid GPU upload stalls. */
function tickAnimated(hx: number, hy: number, frame: number): void {
  if (frame % 6) return;
  for (const b of animated) {
    if (!b.mesh.visible || Math.abs(b.x0 + b.w / 2 - hx) > 760 || Math.abs(b.y0 + b.h / 2 - hy) > 620) continue;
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

function toSharedLambert(
  src: THREE.Material,
  side: THREE.Side,
  cache: Map<string, THREE.MeshLambertMaterial>,
): THREE.MeshLambertMaterial {
  const std = src as THREE.MeshStandardMaterial;
  const key = `${src.name || 'anon'}:${side}`;
  const existing = cache.get(key);
  if (existing) {
    // Release duplicate embedded textures from repeated GLB pieces
    std.map?.dispose();
    std.normalMap?.dispose();
    std.roughnessMap?.dispose();
    std.metalnessMap?.dispose();
    src.dispose();
    return existing;
  }
  const lambert = new THREE.MeshLambertMaterial({
    name: src.name,
    color: std.color ? std.color.clone() : new THREE.Color('#ffffff'),
    map: std.map ?? null,
    transparent: std.transparent,
    opacity: std.opacity,
    alphaTest: std.alphaTest,
    side,
  });
  std.normalMap?.dispose();
  std.roughnessMap?.dispose();
  std.metalnessMap?.dispose();
  src.dispose();
  cache.set(key, lambert);
  return lambert;
}

async function loadKit(): Promise<void> {
  const res = await fetch(BASE + 'kit.json');
  const js = (await res.json()) as Record<string, string>;
  const gl = new GLTFLoader();
  const matCache = new Map<string, THREE.MeshLambertMaterial>();
  const lowPolyBrickCornerGeo = new THREE.BoxGeometry(0.46, 3.02, 0.46).translate(0, 1.51, 0);

  await Promise.all(Object.entries(js).map(([k, b64]) => new Promise<void>((ok) => {
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    gl.parse(bin.buffer, '', (g) => {
      // Only walls are single-sided planes; closed roofs and props stay FrontSide.
      const side = k.startsWith('Wall_') ? THREE.DoubleSide : THREE.FrontSide;
      g.scene.traverse((c) => {
        const mesh = c as THREE.Mesh;
        if (!mesh.isMesh) return;
        const m = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (m) {
          mesh.material = Array.isArray(m)
            ? m.map((x) => toSharedLambert(x, side, matCache))
            : toSharedLambert(m, side, matCache);
        }
        // Corner_Exterior_Brick has 3,102 tris per corner (~165 instances = ~511K tris).
        // Replace with a 12-tri pillar reusing the exact same MI_RockTrim texture.
        if (k === 'Corner_Exterior_Brick') {
          mesh.geometry.dispose();
          mesh.geometry = lowPolyBrickCornerGeo;
        }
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
function building(scene: THREE.Object3D, box: readonly number[], spec: BuildingSpec = {}): THREE.Group {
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
function castle(scene: THREE.Object3D): void {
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

// ---------- 3D landmarks built from simple shapes + kit pieces ----------
const M = {
  wood: new THREE.MeshLambertMaterial({ color: '#7a5230' }),
  darkWood: new THREE.MeshLambertMaterial({ color: '#4a3020' }),
  stone: new THREE.MeshLambertMaterial({ color: '#9a958c' }),
  darkStone: new THREE.MeshLambertMaterial({ color: '#5d5a62' }),
  sand: new THREE.MeshLambertMaterial({ color: '#d8b98a' }),
  water: new THREE.MeshPhongMaterial({ color: '#3f8fd0', shininess: 90, specular: '#cfefff', transparent: true, opacity: 0.85 }),
  iron: new THREE.MeshLambertMaterial({ color: '#2c2c34' }),
  glow: new THREE.MeshBasicMaterial({ color: '#ffd56a' }),
  red: new THREE.MeshLambertMaterial({ color: '#b0302a' }),
  canvas: new THREE.MeshLambertMaterial({ color: '#e8dcc0' }),
  crystal: new THREE.MeshPhongMaterial({ color: '#8a5cff', emissive: '#3a1a8a', shininess: 80 }),
};

/** Adds a mesh at world px coords (x, y), height h in metres, to the scene. */
function put(scene: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, h = 0, ry = 0): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x * U, h, y * U);
  m.rotation.y = ry;
  m.castShadow = true; m.receiveShadow = true;
  scene.add(m);
  return m;
}

function stripes(a: string, b: string, n = 8): THREE.MeshLambertMaterial {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 16;
  const g = cv.getContext('2d')!;
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect((i * 128) / n, 0, 128 / n + 1, 16); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide });
}

function signAt(scene: THREE.Object3D, text: string, x: number, y: number, h: number, w = 4.2): void {
  const b = signBoard(text);
  b.scale.setScalar(w / 4.2);
  b.position.set(x * U, h, y * U);
  scene.add(b);
}

/** Zara's market stall: posts, counter with goods, striped awning, crates and barrels. */
function marketStall(scene: THREE.Object3D, b: number[]): void {
  const x0 = b[0] + 10, x1 = b[2] - 10, y0 = b[1] + 20, y1 = b[3] - 40;
  const cx = (x0 + x1) / 2, w = (x1 - x0) * U, d = (y1 - y0) * U;
  const postGeo = new THREE.BoxGeometry(0.25, 3, 0.25);
  for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) put(scene, postGeo, M.wood, x, y, 1.5);
  put(scene, new THREE.BoxGeometry(w, 1.1, 0.8), M.wood, cx, y1 - 10, 0.55);
  put(scene, new THREE.BoxGeometry(w + 0.2, 0.12, 1), M.darkWood, cx, y1 - 10, 1.15);
  put(scene, new THREE.BoxGeometry(w, 2.4, 0.2), M.darkWood, cx, y0, 1.2);
  const fruit = ['#d8402a', '#f0a030', '#7ac040', '#ffd040', '#a040c0'];
  const fruitGeo = new THREE.SphereGeometry(0.16, 8, 6);
  const fruitMats = fruit.map((c) => new THREE.MeshLambertMaterial({ color: c }));
  for (let i = 0; i < 10; i++) {
    put(scene, fruitGeo, fruitMats[i % fruitMats.length], x0 + 14 + i * ((x1 - x0 - 28) / 9), y1 - 12, 1.32);
  }
  const awning = put(scene, new THREE.BoxGeometry(w + 0.8, 0.08, d + 1.2), stripes('#c8302a', '#f4ecd8', 10), cx, (y0 + y1) / 2 + 6, 3.15);
  awning.rotation.x = 0.22;
  const cr = kit['Prop_Crate'];
  for (const [x, y] of [[b[0] + 6, b[3] - 10], [b[2] - 4, b[3] - 16]]) { if (cr) piece('Prop_Crate', scene, x * U, 0, y * U); }
  const barrelGeo = new THREE.CylinderGeometry(0.42, 0.42, 1, 12);
  for (const [x, y] of [[b[0] - 6, y1 - 30], [b[2] + 8, y1 - 40]]) put(scene, barrelGeo, M.darkWood, x, y, 0.5);
  signAt(scene, 'Mercado da Zara', cx, y0 - 4, 3.9);
}

/** Gruk's arena: stone gatehouse with towers and banners in front of the sand ring. */
function arena(scene: THREE.Object3D, b: number[]): void {
  const gate = [b[0] + 30, b[1], b[2] - 30, b[1] + 80];
  building(scene, gate, { floors: 1, plaster: false, tall: 1.25, sign: 'Arena do Gruk' });
  for (const x of [b[0] + 14, b[2] - 14]) building(scene, [x - 24, b[1] + 10, x + 24, b[1] + 70], { floors: 2, plaster: false, tower: true });
  const bannerGeo = new THREE.BoxGeometry(0.9, 2.2, 0.05);
  for (const x of [gate[0] + 22, gate[2] - 22]) put(scene, bannerGeo, M.red, x, gate[3] + 3, 2.2);
  // low wall around the ring
  const rcx = (b[0] + b[2]) / 2, rcy = b[3] + 58;
  const ringStoneGeo = new THREE.BoxGeometry(0.7, 0.6, 0.7);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    if (Math.abs(Math.sin(a) - 1) < 0.08 || Math.abs(Math.sin(a) + 1) < 0.25) continue;
    put(scene, ringStoneGeo, M.stone, rcx + Math.cos(a) * 150, rcy + Math.sin(a) * 66, 0.3, -a);
  }
  // training dummies
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.6, 6);
  const torsoGeo = new THREE.CylinderGeometry(0.32, 0.3, 0.8, 8);
  const headGeo = new THREE.SphereGeometry(0.22, 8, 6);
  const armGeo = new THREE.BoxGeometry(1.1, 0.12, 0.12);
  for (const dx of [-48, 48]) {
    const x = (b[0] + b[2]) / 2 + dx, y = b[1] + 110;
    put(scene, poleGeo, M.wood, x, y, 0.8);
    put(scene, torsoGeo, M.canvas, x, y, 1.35);
    put(scene, headGeo, M.canvas, x, y, 1.95);
    put(scene, armGeo, M.wood, x, y, 1.45);
  }
}

/** Kiro's scout camp: tent, map table, campfire. */
function kiroCamp(scene: THREE.Object3D, b: number[]): void {
  const t = put(scene, new THREE.ConeGeometry(2.2, 2.6, 4), new THREE.MeshLambertMaterial({ color: '#2f5fb0' }), b[0] - 40, b[1] + 6, 1.3, Math.PI / 4);
  t.scale.set(1.2, 1, 0.9);
  put(scene, new THREE.BoxGeometry(1.4, 0.1, 0.8), M.wood, b[2] - 16, b[3] - 10, 0.85);
  const legGeo = new THREE.BoxGeometry(0.1, 0.85, 0.6);
  for (const dx of [-0.6, 0.6]) put(scene, legGeo, M.darkWood, b[2] - 16 + dx / U, b[3] - 10, 0.42);
  const map = put(scene, new THREE.BoxGeometry(1, 0.02, 0.6), M.canvas, b[2] - 16, b[3] - 10, 0.92);
  map.rotation.y = 0.2;
  const fx = b[0] + 20, fy = b[3] - 12;
  const rockGeo = new THREE.SphereGeometry(0.16, 6, 5);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; put(scene, rockGeo, M.darkStone, fx + Math.cos(a) * 12, fy + Math.sin(a) * 12, 0.1); }
  put(scene, new THREE.ConeGeometry(0.35, 0.8, 6), M.glow, fx, fy, 0.4);
}

function questBoard(scene: THREE.Object3D, x: number, y: number): void {
  const postGeo = new THREE.BoxGeometry(0.18, 2.4, 0.18);
  for (const dx of [-22, 22]) put(scene, postGeo, M.darkWood, x + dx, y, 1.2);
  put(scene, new THREE.BoxGeometry(2.4, 1.4, 0.12), M.wood, x, y - 2, 1.7);
  const paperGeo = new THREE.BoxGeometry(0.42, 0.52, 0.02);
  for (let i = 0; i < 4; i++) put(scene, paperGeo, M.canvas, x - 18 + i * 12, y + 1, 1.7 + (i % 2) * 0.12);
  signAt(scene, 'Missões', x, y + 2, 2.7, 2.4);
}

function fountain(scene: THREE.Object3D, x: number, y: number): void {
  put(scene, new THREE.CylinderGeometry(4.2, 4.4, 0.8, 32), M.stone, x, y, 0.4);
  put(scene, new THREE.CylinderGeometry(3.8, 3.8, 0.1, 32), M.water, x, y, 0.75);
  put(scene, new THREE.CylinderGeometry(0.45, 0.6, 2.2, 12), M.stone, x, y, 1.6);
  put(scene, new THREE.CylinderGeometry(1.4, 0.5, 0.4, 20), M.stone, x, y, 2.6);
  put(scene, new THREE.CylinderGeometry(1.2, 1.2, 0.06, 20), M.water, x, y, 2.78);
  put(scene, new THREE.SphereGeometry(0.35, 10, 8), M.water, x, y, 3.05);
}

function plazaArch(scene: THREE.Object3D, x: number, y: number): void {
  const pillarGeo = new THREE.BoxGeometry(1.4, 5, 1.2);
  for (const dx of [-58, 58]) put(scene, pillarGeo, M.stone, x + dx, y - 6, 2.5);
  put(scene, new THREE.BoxGeometry(7.6, 0.9, 1.4), M.stone, x, y - 6, 5.2);
  const bannerGeo = new THREE.BoxGeometry(0.8, 2, 0.05);
  const bannerMat = new THREE.MeshLambertMaterial({ color: '#5a2a8a' });
  for (const dx of [-30, 30]) put(scene, bannerGeo, bannerMat, x + dx, y + 8, 3.8);
  signAt(scene, 'Praça dos Portais', x, y + 10, 5.2, 5.4);
}

function obelisk(scene: THREE.Object3D, x: number, y: number): void {
  put(scene, new THREE.BoxGeometry(3.2, 0.6, 1.6), M.darkStone, x, y, 0.3);
  const o = put(scene, new THREE.CylinderGeometry(0.35, 1, 7, 4), M.iron, x, y, 4, Math.PI / 4);
  o.scale.z = 0.7;
  put(scene, new THREE.OctahedronGeometry(0.5), M.crystal, x, y, 8);
}

function windmill(staticTarget: THREE.Object3D, dynamicTarget: THREE.Scene, x: number, y: number): void {
  put(staticTarget, new THREE.CylinderGeometry(1.6, 2.3, 6.5, 10), M.stone, x, y - 30, 3.25);
  put(staticTarget, new THREE.ConeGeometry(2.1, 2, 10), M.red, x, y - 30, 7.5);
  const hub = new THREE.Group();
  hub.position.set(x * U, 5.4, (y - 30) * U + 2.2);
  dynamicTarget.add(hub);
  const bladeGeo = new THREE.BoxGeometry(0.5, 3.6, 0.06);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(bladeGeo, M.canvas);
    blade.position.y = 1.9; blade.castShadow = true;
    const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI) / 2; arm.add(blade); hub.add(arm);
  }
  spinners.push(hub);
}

function well(scene: THREE.Object3D, x: number, y: number): void {
  put(scene, new THREE.CylinderGeometry(1.1, 1.2, 0.9, 16), M.stone, x, y - 10, 0.45);
  put(scene, new THREE.CylinderGeometry(0.9, 0.9, 0.05, 16), M.water, x, y - 10, 0.8);
  const postGeo = new THREE.BoxGeometry(0.15, 2.2, 0.15);
  for (const dx of [-20, 20]) put(scene, postGeo, M.darkWood, x + dx, y - 10, 1.4);
  const r = put(scene, new THREE.ConeGeometry(1.7, 0.9, 4), M.red, x, y - 10, 2.7, Math.PI / 4);
  r.scale.z = 0.7;
}

const LAMP_POLE_GEO = new THREE.CylinderGeometry(0.08, 0.12, 3, 6);
const LAMP_HEAD_GEO = new THREE.BoxGeometry(0.42, 0.5, 0.42);
const LAMP_CAP_GEO = new THREE.ConeGeometry(0.38, 0.3, 4);

function streetLamp(scene: THREE.Object3D, x: number, y: number): void {
  put(scene, LAMP_POLE_GEO, M.iron, x, y, 1.5);
  put(scene, LAMP_HEAD_GEO, M.glow, x, y, 3.1);
  put(scene, LAMP_CAP_GEO, M.iron, x, y, 3.5, Math.PI / 4);
}

const spinners: THREE.Object3D[] = [];

// ---------- standing sprites ----------
const SPRITE_TILT = new THREE.Euler(-0.35, 0, 0);
const spriteMats = new Map<string, THREE.MeshLambertMaterial>();

/**
 * Batches all standing tree billboards into spatially-chunked `InstancedMesh`es
 * grouped by `(treeType, spatialCell)` so ~180 trees become ~8-16 visible draw calls
 * and offscreen trees are frustum-culled by both main and shadow cameras.
 */
function buildTrees(scene: THREE.Scene, trees: readonly (readonly [number, number, boolean])[], scale = 0.95, cellSize = 32): void {
  const TREES = ['tree_oak', 'tree_oak_2', 'tree_birch', 'tree_apple', 'tree_cherry', 'tree_big', 'tree_willow'];
  const byType = new Map<string, Array<[number, number]>>();
  for (const [x, y, pine] of trees) {
    const name = pine ? 'tree_pine' : TREES[(hash(x, y) * TREES.length) | 0];
    let list = byType.get(name);
    if (!list) { list = []; byType.set(name, list); }
    list.push([x, y + 6]);
  }
  const quat = new THREE.Quaternion().setFromEuler(SPRITE_TILT);
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const mat4 = new THREE.Matrix4();

  for (const [name, coords] of byType) {
    void loadTex(BASE + 'o_' + name + '.png').then((t) => {
      if (!t.image) return;
      let mat = spriteMats.get(name);
      if (!mat) {
        mat = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide });
        spriteMats.set(name, mat);
      }
      const im = t.image as HTMLImageElement;
      scl.set(im.width * U * scale, im.height * U * scale, 1);

      const cells = new Map<string, Array<[number, number]>>();
      for (const pt of coords) {
        const key = `${Math.floor((pt[0] * U) / cellSize)},${Math.floor((pt[1] * U) / cellSize)}`;
        let c = cells.get(key);
        if (!c) { c = []; cells.set(key, c); }
        c.push(pt);
      }
      for (const pts of cells.values()) {
        const inst = new THREE.InstancedMesh(UNIT_SPRITE_GEO, mat, pts.length);
        for (let i = 0; i < pts.length; i++) {
          pos.set(pts[i][0] * U, 0, pts[i][1] * U);
          mat4.compose(pos, quat, scl);
          inst.setMatrixAt(i, mat4);
        }
        inst.instanceMatrix.needsUpdate = true;
        inst.castShadow = true;
        inst.computeBoundingSphere();
        inst.frustumCulled = true;
        inst.matrixAutoUpdate = false;
        inst.updateMatrix();
        scene.add(inst);
      }
    });
  }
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

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9fd3ea');
  scene.fog = new THREE.Fog('#9fd3ea', 45, 100);
  const camMode = getTownCameraMode();
  const camera = new THREE.PerspectiveCamera(camMode === 'persp26' ? 26 : 34, 1, 0.5, 220);
  const orthoCamera = new THREE.OrthographicCamera(-20, 20, 15, -15, 0.5, 240);
  scene.add(new THREE.HemisphereLight('#fff1d8', '#3c5a3a', 1.15));
  const sun = new THREE.DirectionalLight('#ffe2b0', 2.4);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 120 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.025;
  scene.add(sun, sun.target);

  T = { renderer, canvas, scene, camera, orthoCamera, camMode, sun, billboards: [], actors: new Map(), labels: new Map(), labelLayer, ready: false, camDist: 40, lastBox: '' };

  buildGround(scene);
  await loadKit().catch(() => undefined);
  const box = (k: RelocatedBuildingId, b: number[]) => relocateBox(k, b);
  const moved = (k: RelocatedBuildingId, fn: (g: CanvasRenderingContext2D) => void) => (g: CanvasRenderingContext2D) => {
    const [dx, dy] = relocationOffset(k); g.save(); g.translate(dx, dy); fn(g); g.restore();
  };
  const around = (x: number, y: number, rx = 340, up = 520, down = 140): [number, number, number, number] => [x - rx, y - up, x + rx, y + down];
  const mid = (b: number[]): [number, number] => [(b[0] + b[2]) / 2, b[3]];

  // Collect repeated static GLTF buildings, castle, landmarks & lamps into one group and batch into spatially-culled InstancedMeshes
  const staticRoot = new THREE.Group();
  // castle
  castle(staticRoot);
  // houses on exactly the 2D collider boxes; the tavern and the hero's house have doors you can enter
  const hb = (H: { x: number; y: number; w: number; h: number }) => [H.x - H.w / 2 - 4, H.y - H.h - 20, H.x + H.w / 2 + 4, H.y + 4];
  building(staticRoot, hb(TOWN_HOUSES[0]), { floors: 2, plaster: true, chimney: true, balcony: true, vines: true, sign: 'Taverna do Javali' });
  building(staticRoot, hb(TOWN_HOUSES[1]), { floors: 1, plaster: true, chimney: true, sign: 'Sua Casa' });
  try { bake(scene, (g) => drawHomeGarden(g, TOWN_HOUSES[1]), around(TOWN_HOUSES[1].x, TOWN_HOUSES[1].y, 260, 260, 160)); } catch { /* optional */ }
  TOWN_EAST_HOUSES.forEach((H, i) => building(staticRoot, hb(H), { floors: 1, plaster: i % 2 === 0, chimney: true, vines: i % 2 === 1 }));
  building(staticRoot, [TOWN_GUILD_HALL.x - 85, TOWN_GUILD_HALL.y - 85, TOWN_GUILD_HALL.x + 85, TOWN_GUILD_HALL.y + 25], { floors: 2, plaster: false, chimney: true, sign: 'Guilda' });
  bake(scene, drawGuildHallFront, around(TOWN_GUILD_HALL.x, TOWN_GUILD_HALL.y + 50, 260, 160, 120));
  building(staticRoot, [TOWN_PET_SHOP.x - 75, TOWN_PET_SHOP.y - 85, TOWN_PET_SHOP.x + 75, TOWN_PET_SHOP.y + 5], { floors: 1, plaster: true, vines: true, sign: 'Pet Shop' });
  // forge: Borin works inside (enter through the door)
  const fb = box('forge', [66, 560, 234, 728]);
  building(staticRoot, fb, { floors: 1, plaster: false, chimney: true, sign: 'Ferraria do Borin' });
  // arcane tower, workshop, guard post, barn
  const mb = box('magic', [90, 880, 250, 1016]);
  building(staticRoot, [mb[0] + 20, mb[1], mb[2] - 20, mb[3] - 40], { floors: 4, plaster: true, tower: true, vines: true, sign: 'Torre Arcana' });
  bake(scene, moved('magic', drawArcaneTowerFront), around(...mid(mb), 260, 200, 120));
  const wb = box('work', [566, 505, 694, 572]);
  building(staticRoot, wb, { floors: 1, plaster: false, chimney: true, sign: 'Marcenaria' });
  bake(scene, moved('work', drawWorkshopFront), around(...mid(wb), 260, 200, 140));
  building(staticRoot, [TOWN_GUARD_POST.x - 48, TOWN_GUARD_POST.y - 46, TOWN_GUARD_POST.x + 48, TOWN_GUARD_POST.y + 2], { floors: 2, plaster: false, tower: true });
  building(staticRoot, [TOWN_BARN.x - 90, TOWN_BARN.y - 70, TOWN_BARN.x + 90, TOWN_BARN.y + 4], { floors: 1, plaster: true, tall: 1.4, sign: 'Celeiro' });
  for (const [x, y] of TOWN_STREET_LAMPS) streetLamp(staticRoot, x, y);
  // landmarks rebuilt in 3D on the same spots/colliders as the 2D art
  const sb = box('stall', [724, 570, 896, 694]);
  marketStall(staticRoot, sb);
  const rb = box('rack', [690, 860, 890, 1014]);
  arena(staticRoot, rb);
  const kb = box('kiro', [160, 1218, 272, 1292]);
  kiroCamp(staticRoot, kb);
  questBoard(staticRoot, TOWN_QUEST_BOARD.x, TOWN_QUEST_BOARD.y);
  fountain(staticRoot, 480, 660);
  plazaArch(staticRoot, TOWN_ARCH.x, TOWN_ARCH.y);
  obelisk(staticRoot, TOWN_OBELISK.x, TOWN_OBELISK.y);
  windmill(staticRoot, scene, TOWN_WINDMILL.x, TOWN_WINDMILL.y);
  if (TOWN_WELL.x > -900) well(staticRoot, TOWN_WELL.x, TOWN_WELL.y);
  batchStaticMeshes(scene, staticRoot);
  bake(scene, drawScarecrow, [TOWN_FARM.x0, TOWN_FARM.y0, TOWN_FARM.x1, TOWN_FARM.y1 + 100]);
  bake(scene, drawShip, [1300, 1900, 2400, 2700]);
  bake(scene, drawDockFront, [1300, 1900, 2400, 2700]);
  // world portals with their real art (animated)
  for (const P of WORLD_PORTALS) bake(scene, (g) => drawWorldPortal(g, P), around(P.x, P.y, 160, 260, 90), true);
  T.limboPortal = bake(scene, drawLimboTownPortal, around(LIMBO_TOWN_PORTAL.x, LIMBO_TOWN_PORTAL.y, 170, 260, 90), true) ?? undefined;
  if (T.limboPortal) T.limboPortal.visible = canSeeLimboPortal();
  // same tree trunks the 2D collision uses (spatially-chunked instanced billboards)
  buildTrees(scene, townScene.trees, 0.95);
  T.ready = true;
  (window as unknown as Record<string, unknown>).__town3d = {
    info: () => T ? { calls: T.renderer.info.render.calls, triangles: T.renderer.info.render.triangles, geometries: T.renderer.info.memory.geometries, textures: T.renderer.info.memory.textures, camMode: T.camMode } : null,
    setCamera: (mode: TownCameraMode) => {
      try { localStorage.setItem('masmorra_cam', mode); } catch { /* ignore */ }
      if (!T) return;
      T.camMode = mode;
      if (mode !== 'ortho') {
        T.camera.fov = mode === 'persp26' ? 26 : 34;
        T.camera.updateProjectionMatrix();
      }
      // force projection recalc next frame
      T.canvas.width = 0;
    },
  };
}

// ---------- actors (hero, NPCs, townsfolk, remote players) ----------
function actor(key: string, sheet: string): Billboard | null {
  if (!T) return null;
  let a = T.actors.get(key);
  if (a) return a;
  const mat = new THREE.MeshLambertMaterial({ alphaTest: 0.5, side: THREE.DoubleSide, transparent: false });
  const mesh = new THREE.Mesh(UNIT_SPRITE_GEO, mat);
  mesh.castShadow = true; mesh.rotation.copy(SPRITE_TILT);
  const sz = 64 * U * 0.5 * 2.5;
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

function activeCamera(t3: Town3D): THREE.Camera {
  return t3.camMode === 'ortho' ? t3.orthoCamera : t3.camera;
}

function label(id: string, text: string, color: string, x: number, y: number, w: number, h: number): void {
  if (!T) return;
  let d = T.labels.get(id);
  if (!d) {
    d = document.createElement('div');
    d.style.cssText = 'position:absolute;transform:translate(-50%,-100%);font:700 11px Fredoka,system-ui,sans-serif;text-shadow:0 1px 0 #000,0 0 3px #000;white-space:nowrap;text-align:center';
    T.labelLayer.appendChild(d); T.labels.set(id, d);
  }
  SCRATCH_LABEL_POS.set(x * U, 4.3, y * U).project(activeCamera(T));
  const vis = SCRATCH_LABEL_POS.z < 1 && Math.abs(SCRATCH_LABEL_POS.x) < 1.1 && Math.abs(SCRATCH_LABEL_POS.y) < 1.1;
  if (!vis) {
    if (d.style.display !== 'none') d.style.display = 'none';
    return;
  }
  if (d.style.display === 'none') d.style.display = '';
  if (d.textContent !== text) d.textContent = text;
  if (d.style.color !== color) d.style.color = color;
  d.style.left = (((SCRATCH_LABEL_POS.x + 1) / 2) * w | 0) + 'px';
  d.style.top = (((1 - SCRATCH_LABEL_POS.y) / 2) * h | 0) + 'px';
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
  const { renderer, canvas, scene, camera, orthoCamera, sun, labelLayer } = T;
  if (canvas.style.display === 'none') { canvas.style.display = ''; labelLayer.style.display = ''; }
  const l = host.offsetLeft, t = host.offsetTop, w = host.clientWidth, h = host.clientHeight;
  const boxKey = `${l},${t},${w},${h}`;
  if (T.lastBox !== boxKey) {
    T.lastBox = boxKey;
    for (const el of [canvas, labelLayer]) {
      el.style.left = l + 'px'; el.style.top = t + 'px';
      el.style.width = w + 'px'; el.style.height = h + 'px';
    }
  }
  const dpr = Math.min(1.25, devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.fov = T.camMode === 'persp26' ? 26 : 34;
    camera.aspect = aspect; camera.updateProjectionMatrix();
    T.camDist = Math.min(80, Math.max(50, 20 / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect)));
    const halfH = Math.tan(THREE.MathUtils.degToRad(17)) * 56;
    orthoCamera.left = -halfH * aspect;
    orthoCamera.right = halfH * aspect;
    orthoCamera.top = halfH;
    orthoCamera.bottom = -halfH;
    orthoCamera.updateProjectionMatrix();
    (scene.fog as THREE.Fog).near = T.camDist + 14; (scene.fog as THREE.Fog).far = T.camDist + 76;
  }
  // hero + camera position first so labels project with current-frame matrices
  const hx = townHero.x, hy = townHero.y;
  const cam = activeCamera(T);
  SCRATCH_CAM_OFFSET.copy(CAM_DIR_UNIT).multiplyScalar(T.camMode === 'ortho' ? 62 : T.camDist);
  cam.position.set(hx * U + SCRATCH_CAM_OFFSET.x, SCRATCH_CAM_OFFSET.y, hy * U + SCRATCH_CAM_OFFSET.z);
  cam.lookAt(hx * U, 0.8, hy * U);
  cam.updateMatrixWorld();

  const cls = session.heroClass || 'guerreiro';
  for (const [k, a] of T.actors) if (k.startsWith('hero:') && k !== 'hero:' + cls) a.mesh.visible = false;
  placeActor('hero:' + cls, cls, hx, hy, townHero.dir, townHero.mv ? 1 + ((townHero.wt * 11) | 0) % 8 : 0);
  // static NPCs
  for (const id in TOWN_NPCS) {
    const N = TOWN_NPCS[id];
    const near = Math.hypot(hx - N.x, hy - N.y) < 110;
    const dir = near ? (Math.abs(hx - N.x) > Math.abs(hy - N.y) ? (hx > N.x ? 3 : 1) : (hy > N.y ? 2 : 0)) : N.dir;
    placeActor('npc:' + id, N.spr, N.x, N.y, dir, 0);
    label('npc:' + id, N.n, '#ffe9a8', N.x, N.y, w, h);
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
      label('p:' + u, (q.tag ? `[${q.tag}] ` : '') + q.n + ' · Nv ' + q.l, netSession.party.includes(u) ? '#7dffb0' : '#9ad5ff', x, y, w, h);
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
  for (const sp of spinners) sp.rotation.z += 0.01;
  sun.position.set(hx * U - 14, 26, hy * U + 10); sun.target.position.set(hx * U, 0, hy * U);
  renderer.render(scene, cam);
  // click/tap on the 3D ground becomes a 2D world coordinate
  host._pick = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    PICK_NDC.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    PICK_RAY.setFromCamera(PICK_NDC, activeCamera(T!));
    if (!PICK_RAY.ray.intersectPlane(GROUND_PLANE, PICK_HIT)) return null;
    return { x: PICK_HIT.x / U, y: PICK_HIT.z / U };
  };
}
