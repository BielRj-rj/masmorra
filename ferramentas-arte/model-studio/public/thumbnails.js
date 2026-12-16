// Library thumbnails rendered in the browser from each .glb, so every asset gets a picture even before
// "Publicar QA" renders its card.png. Results are cached in localStorage keyed by URL + version.
import * as THREE from 'three';
import { loadGltf } from './viewport.js';

const STORAGE_PREFIX = 'modelStudio.thumb.';
const THUMB_SIZE = 192;

export class ThumbnailRenderer {
  constructor() {
    this.queue = [];
    this.pending = new Map(); // cache key -> Promise<dataUrl>
    this.renderer = null;
  }

  ensureRenderer() {
    if (this.renderer) return;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setSize(THUMB_SIZE, THUMB_SIZE, false);
    this.renderer.setPixelRatio(1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.HemisphereLight('#d6e2ff', '#3a2c22', 1.3));
    const key = new THREE.DirectionalLight('#fff3e0', 2.4);
    key.position.set(2, 4, 3);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight('#93c5fd', 0.9);
    rim.position.set(-3, 3, -3);
    this.scene.add(rim);
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
  }

  /** Cached thumbnail or null; never renders. */
  cached(cacheKey) {
    try {
      return localStorage.getItem(STORAGE_PREFIX + cacheKey);
    } catch {
      return null;
    }
  }

  /** Queues a render; renders run one at a time so the main viewport keeps its frame budget. */
  request(url, cacheKey) {
    const hit = this.cached(cacheKey);
    if (hit) return Promise.resolve(hit);
    if (!this.pending.has(cacheKey)) {
      this.pending.set(cacheKey, new Promise((resolve, reject) => {
        this.queue.push({ url, cacheKey, resolve, reject });
        if (this.queue.length === 1) this.drain();
      }));
    }
    return this.pending.get(cacheKey);
  }

  async drain() {
    while (this.queue.length) {
      const job = this.queue[0];
      await new Promise((resolve) => (window.requestIdleCallback ?? setTimeout)(resolve, { timeout: 400 }));
      try {
        job.resolve(await this.render(job.url, job.cacheKey));
      } catch (error) {
        this.pending.delete(job.cacheKey);
        job.reject(error);
      }
      this.queue.shift();
    }
  }

  async render(url, cacheKey) {
    this.ensureRenderer();
    // Bypass the shared cache: thumbnails are disposed right after, the viewport's copies stay intact.
    const gltf = await loadGltf(url, true);
    const root = gltf.scene;
    this.scene.add(root);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    if (box.isEmpty()) box.set(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 1.7, 0.5));
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const radius = Math.max(size.y * 0.62, size.x * 0.7, size.z * 0.7, 0.1);
    const distance = radius / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.camera.position.set(center.x + distance * 0.42, center.y + size.y * 0.12, center.z + distance * 0.9);
    this.camera.lookAt(center);
    this.renderer.render(this.scene, this.camera);
    const dataUrl = this.renderer.domElement.toDataURL('image/webp', 0.82);
    this.scene.remove(root);
    disposeObject(root);
    try {
      localStorage.setItem(STORAGE_PREFIX + cacheKey, dataUrl);
    } catch {
      // Over quota: keep the in-memory promise, skip persistence.
    }
    return dataUrl;
  }
}

function disposeObject(root) {
  root.traverse((node) => {
    if (!node.isMesh) return;
    node.geometry?.dispose();
    for (const material of [].concat(node.material)) {
      if (!material) continue;
      for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
      material.dispose();
    }
  });
}
