/**
 * v2 hybrid 2.5D view for the world zone maps reached from the town portals (Issue #23).
 * Same idea as combat3d: the prebaked zone background becomes the ground texture and every
 * depth-sorted draw that knows its x (trees, caves, camp, monsters, scout, hero) is rendered by its
 * normal 2D routine into its own canvas and stood up as a billboard.
 */

import * as THREE from 'three';
import type { DepthSortedDraw } from '../render/top-layer';
import type { ViewportCanvas } from '../render/lighting';
import { townHero } from '../world/town-state';
import type { ZoneMap } from '../world/zone-map';

const U = 0.05;
const SPRITE_TILT = new THREE.Euler(-0.35, 0, 0);
const W = 220, H = 260, OX = 110, OY = 226;

interface Slot { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; mesh: THREE.Mesh; frame: number; drawn: boolean; stat: boolean }

interface Hub3D {
  renderer: THREE.WebGLRenderer;
  canvas: HTMLCanvasElement;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  sun: THREE.DirectionalLight;
  ground: THREE.Mesh | null;
  zone: ZoneMap | null;
  slots: Map<string, Slot>;
  frame: number;
  anon: number;
}

let H3: Hub3D | null = null;

function ensure(host: HTMLCanvasElement): Hub3D {
  if (H3) return H3;
  const canvas = document.createElement('canvas');
  canvas.id = 'hub3d';
  canvas.style.cssText = 'position:absolute;pointer-events:none;display:none;z-index:1';
  host.insertAdjacentElement('afterend', canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9fd3ea');
  scene.fog = new THREE.Fog('#9fd3ea', 60, 125);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 220);
  scene.add(new THREE.HemisphereLight('#fff1d8', '#3c5a3a', 1.6));
  const sun = new THREE.DirectionalLight('#ffe2b0', 1.8);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 140 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  // forest floor around the zone so the map edge never shows the sky
  const base = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshLambertMaterial({ color: '#35592d' }));
  base.rotation.x = -Math.PI / 2; base.position.y = -0.03; base.receiveShadow = true; scene.add(base);
  H3 = { renderer, canvas, scene, camera, sun, ground: null, zone: null, slots: new Map(), frame: 0, anon: 0 };
  return H3;
}

/** Marks a new frame so draws not seen this frame are hidden afterwards. */
export function beginHub3DFrame(): void {
  if (!H3) return;
  H3.frame++;
  H3.anon = 0;
}

/** Renders one depth-sorted draw into its own canvas; `run` swaps the scene's 2D context for ours. */
export function captureHubDraw(o: DepthSortedDraw, run: (ctx: CanvasRenderingContext2D) => void): void {
  if (!H3) return;
  const x = o[2]!, y = o[0];
  const key = o[3] ?? 'dyn' + H3.anon++;
  let s = H3.slots.get(key);
  if (!s) {
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
    const geo = new THREE.PlaneGeometry(W * U, H * U);
    geo.translate((W / 2 - OX) * U, (OY - H / 2) * U, 0);
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.35, side: THREE.DoubleSide }));
    mesh.rotation.copy(SPRITE_TILT); mesh.castShadow = true;
    H3.scene.add(mesh);
    s = { canvas, ctx, tex, mesh, frame: 0, drawn: false, stat: o[3] !== undefined };
    H3.slots.set(key, s);
  }
  s.frame = H3.frame;
  s.mesh.position.set(x * U, 0, y * U);
  s.mesh.visible = true;
  if (s.stat && s.drawn) return;
  const g = s.ctx;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, W, H);
  g.save();
  g.translate(OX - x, OY - y);
  try { run(g); } finally { g.restore(); }
  s.tex.needsUpdate = true;
  s.drawn = true;
}

export function hideHub3D(): void {
  if (H3) H3.canvas.style.display = 'none';
}

function buildZone(h: Hub3D, Z: ZoneMap): void {
  for (const [, s] of h.slots) { h.scene.remove(s.mesh); s.tex.dispose(); }
  h.slots.clear();
  if (h.ground) { h.scene.remove(h.ground); h.ground = null; }
  h.zone = Z;
  if (!Z.bg) return;
  const t = new THREE.CanvasTexture(Z.bg);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  const g = new THREE.Mesh(new THREE.PlaneGeometry(Z.ZW * U, Z.ZH * U), new THREE.MeshLambertMaterial({ map: t }));
  g.rotation.x = -Math.PI / 2; g.position.set((Z.ZW / 2) * U, 0, (Z.ZH / 2) * U); g.receiveShadow = true;
  h.scene.add(g); h.ground = g;
}

/** Composes the zone map in 2.5D over the town canvas and maps clicks on the ground. */
export function renderZone3D(host: ViewportCanvas, Z: ZoneMap): void {
  const h = ensure(host);
  if (h.zone !== Z || !h.ground) buildZone(h, Z);
  for (const [k, s] of h.slots) if (s.frame !== h.frame) { s.mesh.visible = false; if (!s.stat && k.startsWith('dyn')) { /* reused next frame */ } }
  const c = h.canvas;
  c.style.display = '';
  c.style.left = host.offsetLeft + 'px'; c.style.top = host.offsetTop + 'px';
  c.style.width = host.clientWidth + 'px'; c.style.height = host.clientHeight + 'px';
  const w = host.clientWidth, hh = host.clientHeight, dpr = Math.min(1.5, devicePixelRatio || 1);
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(hh * dpr)) {
    h.renderer.setPixelRatio(dpr); h.renderer.setSize(w, hh, false);
    h.camera.aspect = w / hh; h.camera.updateProjectionMatrix();
  }
  const dist = Math.min(76, Math.max(46, 18 / (Math.tan(THREE.MathUtils.degToRad(h.camera.fov / 2)) * h.camera.aspect)));
  const dir = new THREE.Vector3(0, 21, 23).normalize().multiplyScalar(dist);
  const x = townHero.x * U, z = townHero.y * U;
  h.camera.position.set(x + dir.x, dir.y, z + dir.z); h.camera.lookAt(x, 0.8, z);
  h.sun.position.set(x - 14, 26, z + 10); h.sun.target.position.set(x, 0, z);
  h.renderer.render(h.scene, h.camera);
  host._pick = (cx, cy) => {
    const r = c.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), h.camera);
    const p = new THREE.Vector3();
    if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p)) return null;
    return { x: p.x / U, y: p.z / U };
  };
}
