// 3D viewport shared by every Model Studio module: shows one character, plays clips on it and restyles it.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';

const loader = new GLTFLoader();
const gltfCache = new Map();

export function loadGltf(url) {
  if (!gltfCache.has(url)) gltfCache.set(url, loader.loadAsync(url));
  return gltfCache.get(url);
}

/** Bones every character built on the standard (UAL) skeleton has; library clips play on any of them. */
const STANDARD_BONES = ['pelvis', 'spine_01', 'Head', 'hand_l', 'hand_r', 'foot_l', 'foot_r'];

export const STYLES = {
  realistic: { label: 'Realista', description: 'Materiais originais do modelo, luz e sombra reais.' },
  toon: { label: 'Cel / Toon', description: 'Sombra em 3 faixas e contorno escuro, estilo anime.', toonSteps: 3, outline: 0.004 },
  classic_mmo: { label: 'MMO clássico', description: 'Chibi: cabeça e mãos maiores, cor macia sem contorno, sombra redonda.', toonSteps: 2, chibi: true, blobShadow: true },
  flat: { label: 'Low-poly flat', description: 'Faces chapadas, sem textura fina.', flat: true },
  pixel: { label: 'Pixel 3D', description: 'O modelo renderizado em baixa resolução, com pixels duros.', pixelRatio: 0.22, toonSteps: 3 },
};

const CHIBI_BONE_SCALES = { Head: 1.7, hand_l: 1.25, hand_r: 1.25 };

export class Viewport {
  constructor(container) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);
    this.outline = new OutlineEffect(this.renderer, { defaultThickness: 0.004, defaultColor: [0.07, 0.05, 0.1] });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#141a29');
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.05, 200);
    this.camera.position.set(2.2, 1.7, 3.6);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.9, 0);
    this.controls.enableDamping = true;

    this.scene.add(new THREE.HemisphereLight('#c9d6ff', '#3a2c22', 1.1));
    this.sun = new THREE.DirectionalLight('#fff1dc', 2.4);
    this.sun.position.set(3, 6, 4);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 });
    this.scene.add(this.sun);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(4, 64), new THREE.MeshStandardMaterial({ color: '#1f2638', roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.ground = ground;
    this.scene.add(ground);
    const grid = new THREE.GridHelper(8, 16, '#3b4766', '#2a3349');
    grid.position.y = 0.002;
    this.grid = grid;
    this.scene.add(grid);
    this.blobShadow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 40), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.45, depthWrite: false }));
    this.blobShadow.rotation.x = -Math.PI / 2;
    this.blobShadow.position.y = 0.004;
    this.blobShadow.visible = false;
    this.scene.add(this.blobShadow);

    this.model = null; // the Object3D on screen
    this.mixer = null;
    this.action = null;
    this.clipRange = null; // { from, to } in seconds, or null for the whole clip
    this.ownClips = [];
    this.style = 'realistic';
    this.styleOptions = { outline: STYLES.toon.outline, chibiHead: CHIBI_BONE_SCALES.Head };
    this.turntable = false;
    this.clock = new THREE.Clock();
    this.listeners = new Set();

    new ResizeObserver(() => this.resize()).observe(container);
    this.resize();
    this.renderer.setAnimationLoop(() => this.frame());
  }

  onChange(listener) {
    this.listeners.add(listener);
  }

  emit() {
    for (const listener of this.listeners) listener(this);
  }

  resize() {
    const { clientWidth: width, clientHeight: height } = this.container;
    if (!width || !height) return;
    this.renderer.setSize(width, height, false);
    this.renderer.domElement.style.width = `${width}px`;
    this.renderer.domElement.style.height = `${height}px`;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  /** Replaces what is on screen. `clips` are the model's own animations. */
  show(object, clips = []) {
    if (this.model) this.scene.remove(this.model);
    this.model = object;
    this.ownClips = clips;
    this.mixer = new THREE.AnimationMixer(object);
    this.action = null;
    object.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
        node.frustumCulled = !node.isSkinnedMesh; // bind-space bounds would cull an animated mesh by mistake
        node.userData.originalMaterial ??= node.material;
      }
    });
    this.scene.add(object);
    this.frameModel();
    this.applyStyle(this.style);
    this.emit();
  }

  /** Points the camera at the model, whatever its size. */
  frameModel() {
    // skinned meshes are measured as posed by their bones; their stored bounds are in bind space
    this.model.updateMatrixWorld(true);
    const box = new THREE.Box3();
    this.model.traverse((node) => {
      if (!node.isMesh || !node.visible) return;
      if (node.isSkinnedMesh) node.computeBoundingBox();
      else node.geometry.computeBoundingBox();
      const local = (node.isSkinnedMesh ? node.boundingBox : node.geometry.boundingBox).clone();
      box.union(local.applyMatrix4(node.matrixWorld));
    });
    const height = Math.max(box.max.y - box.min.y, 0.2);
    this.controls.target.set(0, box.min.y + height * 0.5, 0);
    this.camera.position.set(height * 1.1, box.min.y + height * 0.85, height * 2.0);
    this.blobShadow.scale.setScalar(Math.max(box.max.x - box.min.x, box.max.z - box.min.z, 0.4) / 0.9);
  }

  /** Positions camera at 50° isometric elevation (Style Bible QA Checklist Rule 5: Top-Down Readability). */
  frameIsometric50() {
    if (!this.model) return;
    this.model.updateMatrixWorld(true);
    const box = new THREE.Box3();
    this.model.traverse((node) => {
      if (!node.isMesh || !node.visible) return;
      if (node.isSkinnedMesh) node.computeBoundingBox();
      else node.geometry.computeBoundingBox();
      const local = (node.isSkinnedMesh ? node.boundingBox : node.geometry.boundingBox).clone();
      box.union(local.applyMatrix4(node.matrixWorld));
    });
    const height = Math.max(box.max.y - box.min.y, 0.2);
    const dist = Math.max(height * 3.8, 4.5);
    const elev = THREE.MathUtils.degToRad(50);
    const azim = THREE.MathUtils.degToRad(35);
    const targetY = box.min.y + height * 0.48;
    this.controls.target.set(0, targetY, 0);
    this.camera.position.set(
      Math.sin(azim) * Math.cos(elev) * dist,
      targetY + Math.sin(elev) * dist,
      Math.cos(azim) * Math.cos(elev) * dist,
    );
    this.controls.update();
  }

  /** Switches between studio dark backdrop and bright modern-fantasy daylight ground (Style Bible QA). */
  setBrightStage(bright) {
    this.scene.background = new THREE.Color(bright ? '#cfd9e8' : '#141a29');
    this.ground.material.color.set(bright ? '#b7c4b0' : '#1f2638');
    this.sun.intensity = bright ? 2.9 : 2.4;
  }

  usesStandardSkeleton() {
    if (!this.model) return false;
    const names = new Set();
    this.model.traverse((node) => { if (node.isBone) names.add(node.name); });
    return STANDARD_BONES.every((bone) => names.has(bone));
  }

  play(clip, { from = 0, to = clip.duration, speed = 1, loop = true } = {}) {
    if (!this.mixer) return;
    this.mixer.stopAllAction();
    this.action = this.mixer.clipAction(clip);
    this.action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    this.action.clampWhenFinished = !loop;
    this.action.timeScale = speed;
    this.action.reset().play();
    this.action.time = from;
    this.clipRange = { from, to, loop };
    this.emit();
  }

  setRange(from, to, speed, loop) {
    if (!this.action) return;
    this.clipRange = { from, to, loop };
    this.action.timeScale = speed;
    if (this.action.time < from || this.action.time > to) this.action.time = from;
  }

  stop() {
    this.mixer?.stopAllAction();
    this.action = null;
    this.emit();
  }

  applyStyle(styleId) {
    this.style = styleId;
    const style = STYLES[styleId];
    if (!this.model) return;
    const gradient = style.toonSteps ? toonGradient(style.toonSteps) : null;
    this.model.traverse((node) => {
      if (!node.isMesh) return;
      const originals = [].concat(node.userData.originalMaterial);
      const restyled = originals.map((original) => restyleMaterial(original, style, gradient, this.styleOptions.outline));
      node.material = Array.isArray(node.userData.originalMaterial) ? restyled : restyled[0];
    });
    this.sun.castShadow = !style.blobShadow;
    this.blobShadow.visible = Boolean(style.blobShadow);
    this.renderer.setPixelRatio(style.pixelRatio ?? Math.min(window.devicePixelRatio, 2));
    this.renderer.domElement.style.imageRendering = style.pixelRatio ? 'pixelated' : 'auto';
    this.resize();
    this.emit();
  }

  frame() {
    const delta = Math.min(this.clock.getDelta(), 0.1);
    if (this.mixer) {
      this.mixer.update(delta);
      if (this.action && this.clipRange) {
        const { from, to, loop } = this.clipRange;
        if (this.action.time > to) this.action.time = loop ? from : to;
      }
    }
    if (this.model) {
      this.applyBoneScales();
      if (this.turntable) this.model.rotation.y += delta * 0.8;
    }
    this.controls.update();
    if (STYLES[this.style].outline) this.outline.render(this.scene, this.camera);
    else this.renderer.render(this.scene, this.camera);
  }

  /** Chibi proportions sit on top of whatever pose the animation produced. */
  applyBoneScales() {
    if (!STYLES[this.style].chibi) return;
    const scales = { ...CHIBI_BONE_SCALES, Head: this.styleOptions.chibiHead };
    this.model.traverse((node) => {
      if (node.isBone && scales[node.name]) node.scale.setScalar(scales[node.name]);
    });
  }

  snapshot() {
    return this.renderer.domElement.toDataURL('image/png');
  }
}

function toonGradient(steps) {
  const data = new Uint8Array(steps * 4);
  for (let i = 0; i < steps; i += 1) {
    const value = Math.round(90 + (165 * i) / Math.max(steps - 1, 1));
    data.set([value, value, value, 255], i * 4);
  }
  const texture = new THREE.DataTexture(data, steps, 1, THREE.RGBAFormat);
  texture.minFilter = texture.magFilter = THREE.NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

function restyleMaterial(original, style, gradient, outline) {
  if (!style.toonSteps && !style.flat) return original;
  const common = {
    map: original.map ?? null,
    color: original.color ? original.color.clone() : new THREE.Color('#ffffff'),
    vertexColors: original.vertexColors,
    transparent: original.transparent,
    alphaTest: original.alphaTest,
    side: original.side,
  };
  if (style.flat) return new THREE.MeshLambertMaterial({ ...common, flatShading: true });
  const material = new THREE.MeshToonMaterial({ ...common, gradientMap: gradient });
  material.userData.outlineParameters = style.outline
    ? { thickness: outline, color: [0.07, 0.05, 0.1], alpha: 1, visible: true }
    : { visible: false };
  return material;
}
