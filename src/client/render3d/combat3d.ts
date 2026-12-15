/**
 * v2 hybrid 2.5D renderer for runs (open world, dungeons, Limbo) — Issue #23.
 *
 * Reuses every existing 2D drawing routine instead of rewriting them:
 * - the world layer (floor, effects, projectiles, damage numbers) is drawn by combat-scene.ts into a
 *   large offscreen "decal" canvas that becomes a texture lying on the 3D ground;
 * - each Y-sorted entity (hero, monsters, trees, props, other players) is drawn by its usual routine
 *   into its own small canvas and shown as a standing billboard;
 * - the screen-space HUD keeps using the visible #cv canvas, now transparent, above the 3D view.
 */

import * as THREE from 'three';
import { currentRun } from '../game/current-run';
import { session } from '../game/session';
import { gameCanvas, gameContext } from '../render/game-canvas';
import { view } from '../render/view';
import { isVisual3D } from './town3d';

const U = 0.05;
/** Decal canvas size in pixels and how many canvas pixels one world pixel takes. */
const DECAL_PX = 1280;
const DECAL_SCALE = 0.62;
const SPRITE_TILT = new THREE.Euler(-0.35, 0, 0);

interface EntitySlot {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  mesh: THREE.Mesh;
  frame: number;
  stat: boolean;
  drawn: boolean;
}

interface Combat3D {
  renderer: THREE.WebGLRenderer;
  canvas: HTMLCanvasElement;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  sun: THREE.DirectionalLight;
  decal: HTMLCanvasElement;
  decalCtx: CanvasRenderingContext2D;
  decalTex: THREE.CanvasTexture;
  decalMesh: THREE.Mesh;
  base: THREE.Mesh;
  slots: Map<object, EntitySlot>;
  frame: number;
}

let C3: Combat3D | null = null;
let stash: { ctx: CanvasRenderingContext2D; width: number; height: number; pixelRatio: number; zoom: number } | null = null;
let decalCenter = { x: 0, y: 0 };

/** True when this frame of the run should be drawn in 2.5D. */
/**
 * The worlds (combat) stay on the fast 2D renderer for now: capturing every entity and the ground into
 * textures each frame was too slow on real PCs. `localStorage.masmorra_combat3d = '1'` turns the 2.5D test back on.
 */
function combat3DOptIn(): boolean {
  try {
    return localStorage.getItem('masmorra_combat3d') === '1';
  } catch {
    return false;
  }
}

export function combat3DActive(): boolean {
  return isVisual3D() && combat3DOptIn() && session.screen !== 'menu' && !!currentRun.player && !!currentRun.levelMap;
}

function ensure(): Combat3D {
  if (C3) return C3;
  const canvas = document.createElement('canvas');
  canvas.id = 'combat3d';
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;display:none';
  gameCanvas.insertAdjacentElement('beforebegin', canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b0807');
  scene.fog = new THREE.Fog('#0b0807', 62, 120);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 220);
  scene.add(new THREE.HemisphereLight('#fff1d8', '#2a2a3a', 1.6));
  const sun = new THREE.DirectionalLight('#ffe8c0', 1.6);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 140 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const decal = document.createElement('canvas');
  decal.width = decal.height = DECAL_PX;
  const decalCtx = decal.getContext('2d', { willReadFrequently: true })!;
  const decalTex = new THREE.CanvasTexture(decal);
  decalTex.colorSpace = THREE.SRGBColorSpace; decalTex.generateMipmaps = false; decalTex.minFilter = THREE.LinearFilter;
  const size = (DECAL_PX / DECAL_SCALE) * U;
  const decalMesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshLambertMaterial({ map: decalTex }));
  decalMesh.rotation.x = -Math.PI / 2; decalMesh.receiveShadow = true; scene.add(decalMesh);
  // dark ground beyond the decal so its edge melts into the fog
  const base = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshLambertMaterial({ color: '#141210' }));
  base.rotation.x = -Math.PI / 2; base.position.y = -0.02; base.receiveShadow = true; scene.add(base);
  C3 = { renderer, canvas, scene, camera, sun, decal, decalCtx, decalTex, decalMesh, base, slots: new Map(), frame: 0 };
  return C3;
}

/** Redirects combat-scene's world-space drawing into the ground decal canvas. */
export function beginCombatWorldLayer(): void {
  const c = ensure();
  stash = { ctx: view.ctx, width: view.width, height: view.height, pixelRatio: view.pixelRatio, zoom: view.zoom };
  view.ctx = c.decalCtx;
  view.width = DECAL_PX; view.height = DECAL_PX; view.pixelRatio = 1; view.zoom = DECAL_SCALE;
  c.frame++;
}

/** Back to the visible canvas (now transparent) for the screen-space HUD. */
export function endCombatWorldLayer(): void {
  if (!stash || !C3) return;
  decalCenter = { x: view.camera.x, y: view.camera.y };
  view.ctx = stash.ctx; view.width = stash.width; view.height = stash.height; view.pixelRatio = stash.pixelRatio; view.zoom = stash.zoom;
  stash = null;
  gameContext.setTransform(1, 0, 0, 1, 0, 0);
  gameContext.clearRect(0, 0, gameCanvas.width, gameCanvas.height);
}

type AnyEntity = Record<string, any>;

function entityAnchor(e: AnyEntity): { key: object; x: number; y: number; stat: boolean; big: boolean } {
  const inner = e.tr || e.tm || e.hu || e.ru || e.lg || e.lp || e.pr || e.cp;
  if (inner) return { key: inner, x: inner.x, y: inner.y, stat: !e.hu, big: !!e.ru };
  if (e.op) return { key: e.op, x: e.op.lx, y: e.op.ly, stat: false, big: false };
  return { key: e, x: e.x, y: e.y, stat: false, big: !!e.boss };
}

function slotFor(key: object, big: boolean, stat: boolean): EntitySlot {
  const c = C3!;
  let s = c.slots.get(key);
  if (s) return s;
  const W = big ? 420 : 200, H = big ? 440 : 240, OX = W / 2, OY = H - (big ? 50 : 34);
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const geo = new THREE.PlaneGeometry(W * U, H * U);
  geo.translate((W / 2 - OX) * U, (OY - H / 2) * U, 0);
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.35, side: THREE.DoubleSide }));
  mesh.rotation.copy(SPRITE_TILT);
  mesh.castShadow = true;
  c.scene.add(mesh);
  s = { canvas, ctx, tex, mesh, frame: 0, stat, drawn: false };
  (s as EntitySlot & { ox: number; oy: number }).ox = OX;
  (s as EntitySlot & { ox: number; oy: number }).oy = OY;
  c.slots.set(key, s);
  return s;
}

/** Draws one Y-sorted entity with its normal 2D routine into its own billboard canvas. */
export function captureCombatEntity(e: AnyEntity, draw: (e: AnyEntity) => void): void {
  if (!C3) return;
  const a = entityAnchor(e);
  const s = slotFor(a.key, a.big, a.stat) as EntitySlot & { ox: number; oy: number };
  s.frame = C3.frame;
  s.mesh.position.set(a.x * U, 0, a.y * U);
  s.mesh.visible = true;
  if (s.stat && s.drawn) return;
  const prev = view.ctx;
  const g = s.ctx;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, s.canvas.width, s.canvas.height);
  g.save();
  g.translate(s.ox - a.x, s.oy - a.y);
  view.ctx = g;
  try { draw(e); } finally { view.ctx = prev; g.restore(); }
  s.tex.needsUpdate = true;
  s.drawn = true;
}

export function hideCombat3D(): void {
  if (C3) C3.canvas.style.display = 'none';
  view.pick = undefined;
}

/** Composes the frame: decal ground + billboards, camera on the hero. */
export function renderCombat3D(): void {
  if (!C3 || !combat3DActive()) { hideCombat3D(); return; }
  const c = C3;
  c.canvas.style.display = '';
  const w = innerWidth, h = innerHeight, dpr = Math.min(1.5, devicePixelRatio || 1);
  if (c.canvas.width !== Math.round(w * dpr) || c.canvas.height !== Math.round(h * dpr)) {
    c.renderer.setPixelRatio(dpr); c.renderer.setSize(w, h, false);
    c.camera.aspect = w / h; c.camera.updateProjectionMatrix();
  }
  for (const [k, s] of c.slots) {
    if (s.frame !== c.frame) {
      s.mesh.visible = false;
      // forget off-screen monsters/players so the pool does not grow forever
      if (!s.stat && c.frame - s.frame > 120) { c.scene.remove(s.mesh); s.tex.dispose(); c.slots.delete(k); }
    }
  }
  c.decalTex.needsUpdate = true;
  const span = DECAL_PX / DECAL_SCALE;
  c.decalMesh.position.set(decalCenter.x * U, 0, decalCenter.y * U);
  void span;
  const p = currentRun.player;
  const camDist = Math.min(76, Math.max(46, 18 / (Math.tan(THREE.MathUtils.degToRad(c.camera.fov / 2)) * c.camera.aspect)));
  const dir = new THREE.Vector3(0, 21, 23).normalize().multiplyScalar(camDist);
  c.camera.position.set(p.x * U + dir.x, dir.y, p.y * U + dir.z);
  c.camera.lookAt(p.x * U, 0.8, p.y * U);
  c.sun.position.set(p.x * U - 14, 26, p.y * U + 10); c.sun.target.position.set(p.x * U, 0, p.y * U);
  c.renderer.render(c.scene, c.camera);
  // mouse aim: screen point -> ground point
  view.pick = (sx: number, sy: number) => {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((sx / w) * 2 - 1, -(sy / h) * 2 + 1), c.camera);
    const hit = new THREE.Vector3();
    if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit)) return null;
    return { x: hit.x / U, y: hit.z / U };
  };
}
