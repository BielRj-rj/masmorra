// 3D viewport shared by every Model Studio module: fluid crossfades, camera presets, wireframe/skeleton QA,
// modular slot inspection, real-time morph targets (shape keys), wearable attachment, and art styles.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';

const loader = new GLTFLoader();
const gltfCache = new Map();

export function loadGltf(url, bypassCache = false) {
  if (bypassCache) return loader.loadAsync(url);
  if (!gltfCache.has(url)) gltfCache.set(url, loader.loadAsync(url));
  return gltfCache.get(url);
}

/** Bones every character built on the standard (UAL) skeleton has; library clips play on any of them. */
const STANDARD_BONES = ['pelvis', 'spine_01', 'Head', 'hand_l', 'hand_r', 'foot_l', 'foot_r'];

export const STYLES = {
  realistic: { label: 'Realista', description: 'Materiais originais do modelo, luz e sombra reais (Bíblia 3D).' },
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
    this.renderer.toneMappingExposure = 1.05;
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
    this.controls.dampingFactor = 0.08;

    this.hemi = new THREE.HemisphereLight('#d6e2ff', '#3a2c22', 1.15);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#fff3e0', 2.4);
    this.sun.position.set(3, 6, 4);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 });
    this.scene.add(this.sun);
    this.rim = new THREE.DirectionalLight('#93c5fd', 0.85);
    this.rim.position.set(-3, 3.5, -4);
    this.scene.add(this.rim);

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(4.5, 64),
      new THREE.MeshStandardMaterial({ color: '#1f2638', roughness: 0.95 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.ground = ground;
    this.scene.add(ground);

    const grid = new THREE.GridHelper(8, 16, '#3b4766', '#2a3349');
    grid.position.y = 0.002;
    this.grid = grid;
    this.scene.add(grid);

    this.blobShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.45, 40),
      new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.45, depthWrite: false }),
    );
    this.blobShadow.rotation.x = -Math.PI / 2;
    this.blobShadow.position.y = 0.004;
    this.blobShadow.visible = false;
    this.scene.add(this.blobShadow);

    this.model = null;
    this.skeletonHelper = null;
    this.attachedWearables = new Map(); // slot -> { meshes, key }
    this.mixer = null;
    this.action = null;
    this.paused = false;
    this.clipRange = null; // { from, to, loop }
    this.ownClips = [];
    this.style = 'realistic';
    this.styleOptions = { outline: STYLES.toon.outline, chibiHead: CHIBI_BONE_SCALES.Head };
    this.wireframe = false;
    this.showSkeleton = false;
    this.turntable = false;
    this.clock = new THREE.Clock();
    this.listeners = new Set();
    this.tickListeners = new Set();

    // Smooth camera lerp target
    this.camAnim = null;

    new ResizeObserver(() => this.resize()).observe(container);
    this.resize();
    this.renderer.setAnimationLoop(() => this.frame());
  }

  onChange(listener) {
    this.listeners.add(listener);
  }

  onTick(listener) {
    this.tickListeners.add(listener);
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
    if (this.skeletonHelper) {
      this.scene.remove(this.skeletonHelper);
      this.skeletonHelper = null;
    }
    this.attachedWearables.clear();
    this.model = object;
    this.ownClips = clips;
    this.mixer = new THREE.AnimationMixer(object);
    this.action = null;
    this.paused = false;
    object.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
        node.frustumCulled = !node.isSkinnedMesh;
        node.userData.originalMaterial ??= node.material;
      }
    });
    this.scene.add(object);
    if (this.showSkeleton) this.rebuildSkeletonHelper();
    this.frameModel(false);
    this.applyStyle(this.style);
    this.emit();
  }

  rebuildSkeletonHelper() {
    if (this.skeletonHelper) {
      this.scene.remove(this.skeletonHelper);
      this.skeletonHelper = null;
    }
    if (!this.model || !this.showSkeleton) return;
    const hasBones = this.hasAnyBone();
    if (!hasBones) return;
    this.skeletonHelper = new THREE.SkeletonHelper(this.model);
    this.skeletonHelper.material.linewidth = 2;
    this.scene.add(this.skeletonHelper);
  }

  hasAnyBone() {
    let found = false;
    this.model?.traverse((n) => { if (n.isBone) found = true; });
    return found;
  }

  setShowSkeleton(enabled) {
    this.showSkeleton = Boolean(enabled);
    this.rebuildSkeletonHelper();
  }

  setWireframe(enabled) {
    this.wireframe = Boolean(enabled);
    this.applyWireframe();
  }

  applyWireframe() {
    if (!this.model) return;
    this.model.traverse((node) => {
      if (!node.isMesh) return;
      [].concat(node.material).forEach((mat) => {
        if (mat && 'wireframe' in mat) mat.wireframe = this.wireframe;
      });
    });
  }

  measureBounds() {
    this.model.updateMatrixWorld(true);
    const box = new THREE.Box3();
    this.model.traverse((node) => {
      if (!node.isMesh || !node.visible) return;
      if (node.isSkinnedMesh) node.computeBoundingBox();
      else node.geometry.computeBoundingBox();
      const local = (node.isSkinnedMesh ? node.boundingBox : node.geometry.boundingBox).clone();
      box.union(local.applyMatrix4(node.matrixWorld));
    });
    if (box.isEmpty()) {
      box.min.set(-0.4, 0, -0.4);
      box.max.set(0.4, 1.75, 0.4);
    }
    return box;
  }

  moveCamera(position, target, smooth = true) {
    if (!smooth) {
      this.camAnim = null;
      this.camera.position.copy(position);
      this.controls.target.copy(target);
      this.controls.update();
      return;
    }
    this.camAnim = {
      startPos: this.camera.position.clone(),
      endPos: position.clone(),
      startTarget: this.controls.target.clone(),
      endTarget: target.clone(),
      t: 0,
      duration: 0.28,
    };
  }

  /** Points the camera at the model, whatever its size (classic 3/4 view). */
  frameModel(smooth = true) {
    if (!this.model) return;
    const box = this.measureBounds();
    const height = Math.max(box.max.y - box.min.y, 0.2);
    const target = new THREE.Vector3(0, box.min.y + height * 0.5, 0);
    const pos = new THREE.Vector3(height * 1.05, box.min.y + height * 0.78, height * 2.1);
    this.blobShadow.scale.setScalar(Math.max(box.max.x - box.min.x, box.max.z - box.min.z, 0.4) / 0.9);
    this.moveCamera(pos, target, smooth);
  }

  framePreset(preset) {
    if (!this.model) return;
    const box = this.measureBounds();
    const height = Math.max(box.max.y - box.min.y, 0.2);
    const midY = box.min.y + height * 0.5;
    if (preset === 'front') {
      this.moveCamera(new THREE.Vector3(0, midY + height * 0.08, height * 2.35), new THREE.Vector3(0, midY, 0));
    } else if (preset === 'side') {
      this.moveCamera(new THREE.Vector3(height * 2.35, midY + height * 0.08, 0), new THREE.Vector3(0, midY, 0));
    } else if (preset === 'back') {
      this.moveCamera(new THREE.Vector3(0, midY + height * 0.08, -height * 2.35), new THREE.Vector3(0, midY, 0));
    } else if (preset === 'face') {
      const headY = box.min.y + height * 0.88;
      this.moveCamera(new THREE.Vector3(height * 0.14, headY + height * 0.03, height * 0.52), new THREE.Vector3(0, headY, 0));
    } else if (preset === 'iso50') {
      this.frameIsometric50();
    } else {
      this.frameModel(true);
    }
  }

  /** Positions camera at 50° isometric elevation (Style Bible QA Checklist Rule 5: Top-Down Readability). */
  frameIsometric50() {
    if (!this.model) return;
    const box = this.measureBounds();
    const height = Math.max(box.max.y - box.min.y, 0.2);
    const dist = Math.max(height * 3.8, 4.5);
    const elev = THREE.MathUtils.degToRad(50);
    const azim = THREE.MathUtils.degToRad(35);
    const targetY = box.min.y + height * 0.48;
    const pos = new THREE.Vector3(
      Math.sin(azim) * Math.cos(elev) * dist,
      targetY + Math.sin(elev) * dist,
      Math.cos(azim) * Math.cos(elev) * dist,
    );
    this.moveCamera(pos, new THREE.Vector3(0, targetY, 0), true);
  }

  /** Switches between studio dark backdrop and bright modern-fantasy daylight ground (Style Bible QA). */
  setBrightStage(bright) {
    this.scene.background = new THREE.Color(bright ? '#cfd9e8' : '#141a29');
    this.ground.material.color.set(bright ? '#b7c4b0' : '#1f2638');
    this.sun.intensity = bright ? 2.9 : 2.4;
    this.hemi.intensity = bright ? 1.35 : 1.15;
  }

  usesStandardSkeleton() {
    if (!this.model) return false;
    const names = new Set();
    this.model.traverse((node) => { if (node.isBone) names.add(node.name); });
    return STANDARD_BONES.every((bone) => names.has(bone));
  }

  /** Plays a clip with a smooth 0.18s crossfade from the previous clip for fluid motion. */
  play(clip, { from = 0, to = clip.duration, speed = 1, loop = true, fade = 0.18 } = {}) {
    if (!this.mixer) return;
    const prev = this.action;
    const next = this.mixer.clipAction(clip);
    next.enabled = true;
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    next.clampWhenFinished = !loop;
    next.timeScale = speed;
    next.reset();
    next.time = from;
    if (prev && prev !== next && fade > 0) {
      next.play();
      prev.crossFadeTo(next, fade, false);
    } else {
      this.mixer.stopAllAction();
      next.play();
    }
    this.action = next;
    this.paused = false;
    this.clipRange = { from, to, loop };
    this.emit();
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (this.action) this.action.paused = this.paused;
    this.emit();
  }

  togglePause() {
    this.setPaused(!this.paused);
  }

  seek(timeSeconds) {
    if (!this.action || !this.mixer) return;
    const from = this.clipRange?.from ?? 0;
    const to = this.clipRange?.to ?? this.action.getClip().duration;
    this.action.time = Math.max(from, Math.min(to, timeSeconds));
    this.mixer.update(0);
    this.emit();
  }

  setSpeed(speed) {
    if (this.action) this.action.timeScale = speed;
  }

  setRange(from, to, speed, loop) {
    if (!this.action) return;
    this.clipRange = { from, to, loop };
    this.action.timeScale = speed;
    this.action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    this.action.clampWhenFinished = !loop;
    if (this.action.time < from || this.action.time > to) this.action.time = from;
  }

  stop() {
    this.mixer?.stopAllAction();
    this.action = null;
    this.paused = false;
    this.clipRange = null;
    this.emit();
  }

  // ---------- modular slots, morph targets (shape keys) & wearables ----------

  /** Returns all `Slot_*` meshes on the loaded model grouped by slot name (Head, Hair, Torso, Hands, Legs, Feet). */
  getModularSlots() {
    const slots = new Map();
    if (!this.model) return slots;
    this.model.traverse((node) => {
      if (!node.isMesh || node.userData.isWearable) return;
      const rawName = node.name.startsWith('Slot_') ? node.name : (node.parent?.name?.startsWith('Slot_') ? node.parent.name : '');
      if (!rawName) return;
      const slot = rawName.replace(/^Slot_/, '').replace(/\.\d+$/, '').replace(/_\d+$/, '');
      if (!slots.has(slot)) slots.set(slot, []);
      slots.get(slot).push(node);
    });
    return slots;
  }

  setSlotVisible(slotName, visible) {
    const meshes = this.getModularSlots().get(slotName) ?? [];
    for (const mesh of meshes) mesh.visible = visible;
  }

  setSlotTint(slotName, hex) {
    const meshes = this.getModularSlots().get(slotName) ?? [];
    for (const mesh of meshes) {
      [].concat(mesh.userData.originalMaterial ?? mesh.material).forEach((m) => m?.color?.set(hex));
    }
    this.applyStyle(this.style);
  }

  /** Collects every unique glTF morph target (shape key) name across the model's meshes. */
  getShapeKeys() {
    const keys = new Map(); // name -> value
    if (!this.model) return keys;
    this.model.traverse((node) => {
      if (!node.isMesh || !node.morphTargetDictionary || !node.morphTargetInfluences) return;
      for (const [name, index] of Object.entries(node.morphTargetDictionary)) {
        if (!keys.has(name)) keys.set(name, node.morphTargetInfluences[index] ?? 0);
      }
    });
    return keys;
  }

  setShapeKey(name, value) {
    if (!this.model) return;
    const clamped = Math.max(0, Math.min(1.5, Number(value) || 0));
    this.model.traverse((node) => {
      if (!node.isMesh || !node.morphTargetDictionary || !node.morphTargetInfluences) return;
      const index = node.morphTargetDictionary[name];
      if (index !== undefined) node.morphTargetInfluences[index] = clamped;
    });
  }

  /** Binds a rigged wearable .glb scene onto the current model's UAL skeleton. */
  attachWearable(slot, key, pieceScene, tint = '#ffffff') {
    this.detachWearable(slot);
    if (!this.model) return [];
    const bones = new Map();
    this.model.traverse((node) => { if (node.isBone) bones.set(node.name, node); });
    const meshes = [];
    pieceScene.traverse((node) => {
      if (!node.isSkinnedMesh && !node.isMesh) return;
      const materials = [].concat(node.material).map((m) => {
        const cloned = m.clone();
        cloned.color?.set(tint);
        return cloned;
      });
      const mat = Array.isArray(node.material) ? materials : materials[0];
      let mesh;
      if (node.isSkinnedMesh && bones.size) {
        const mappedBones = node.skeleton.bones.map((b) => bones.get(b.name) || b);
        const skeleton = new THREE.Skeleton(mappedBones, node.skeleton.boneInverses.map((m) => m.clone()));
        mesh = new THREE.SkinnedMesh(node.geometry, mat);
        mesh.bind(skeleton, node.bindMatrix.clone());
        mesh.frustumCulled = false;
      } else {
        mesh = new THREE.Mesh(node.geometry, mat);
      }
      mesh.name = `Wearable_${slot}_${key}`;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.isWearable = true;
      mesh.userData.originalMaterial = mat;
      this.model.add(mesh);
      meshes.push(mesh);
    });
    this.attachedWearables.set(slot, { key, meshes });
    this.applyStyle(this.style);
    return meshes;
  }

  detachWearable(slot) {
    const existing = this.attachedWearables.get(slot);
    if (!existing) return;
    for (const mesh of existing.meshes) mesh.parent?.remove(mesh);
    this.attachedWearables.delete(slot);
  }

  setWearableTint(slot, hex) {
    const existing = this.attachedWearables.get(slot);
    if (!existing) return;
    for (const mesh of existing.meshes) {
      [].concat(mesh.userData.originalMaterial ?? mesh.material).forEach((m) => m?.color?.set(hex));
    }
    this.applyStyle(this.style);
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
    this.applyWireframe();
    this.sun.castShadow = !style.blobShadow;
    this.blobShadow.visible = Boolean(style.blobShadow);
    this.renderer.setPixelRatio(style.pixelRatio ?? Math.min(window.devicePixelRatio, 2));
    this.renderer.domElement.style.imageRendering = style.pixelRatio ? 'pixelated' : 'auto';
    this.resize();
    this.emit();
  }

  frame() {
    const delta = Math.min(this.clock.getDelta(), 0.1);
    if (this.camAnim) {
      this.camAnim.t = Math.min(1, this.camAnim.t + delta / this.camAnim.duration);
      const ease = 1 - Math.pow(1 - this.camAnim.t, 3);
      this.camera.position.lerpVectors(this.camAnim.startPos, this.camAnim.endPos, ease);
      this.controls.target.lerpVectors(this.camAnim.startTarget, this.camAnim.endTarget, ease);
      if (this.camAnim.t >= 1) this.camAnim = null;
    }
    if (this.mixer && !this.paused) {
      this.mixer.update(delta);
      if (this.action && this.clipRange) {
        const { from, to, loop } = this.clipRange;
        if (this.action.time > to) this.action.time = loop ? from : to;
      }
    }
    if (this.model) {
      this.applyBoneScales();
      if (this.turntable) this.model.rotation.y += delta * 0.75;
    }
    this.controls.update();
    if (STYLES[this.style].outline) this.outline.render(this.scene, this.camera);
    else this.renderer.render(this.scene, this.camera);

    if (this.tickListeners.size && this.action) {
      const from = this.clipRange?.from ?? 0;
      const to = this.clipRange?.to ?? this.action.getClip().duration;
      for (const listener of this.tickListeners) {
        listener({ time: this.action.time, from, to, paused: this.paused });
      }
    }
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
