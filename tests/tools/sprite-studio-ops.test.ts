import { describe, expect, it } from 'vitest';
// @ts-expect-error ESM plain JS module from Sprite Studio
import { buildGodotPbrMaterialTres, buildGodotSpriteFramesTres, generatePbrMaps, removeBackgroundBFS } from '../../ferramentas-arte/sprite-studio/public/sprite-ops.js';

function createSolidImage(w: number, h: number, rgba: [number, number, number, number]) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let p = 0; p < w * h; p++) {
    data[p * 4] = rgba[0];
    data[p * 4 + 1] = rgba[1];
    data[p * 4 + 2] = rgba[2];
    data[p * 4 + 3] = rgba[3];
  }
  return { width: w, height: h, data };
}

function setPixel(
  img: { width: number; data: Uint8ClampedArray },
  x: number,
  y: number,
  rgba: [number, number, number, number],
) {
  const i = (y * img.width + x) * 4;
  img.data[i] = rgba[0];
  img.data[i + 1] = rgba[1];
  img.data[i + 2] = rgba[2];
  img.data[i + 3] = rgba[3];
}

describe('Masmorra Sprite Studio — sprite-ops', () => {
  it('removeBackgroundBFS removes outer background while preserving enclosed dark-same-color interior', () => {
    // 7x7 green background (20, 220, 20)
    const img = createSolidImage(7, 7, [20, 220, 20, 255]);
    // Draw opaque red ring at x,y in [2..4]
    for (let y = 2; y <= 4; y++) {
      for (let x = 2; x <= 4; x++) {
        setPixel(img, x, y, [200, 30, 30, 255]);
      }
    }
    // Put a green pixel strictly INSIDE the ring (3,3) — must NOT be punched by border-only BFS
    setPixel(img, 3, 3, [20, 220, 20, 255]);

    const res = removeBackgroundBFS(img, 30, 0);
    // Corner pixel (0,0) must become transparent
    expect(res.data[3]).toBe(0);
    // Ring pixel (2,2) remains opaque
    expect(res.data[(2 * 7 + 2) * 4 + 3]).toBe(255);
    // Enclosed interior pixel (3,3) remains opaque!
    expect(res.data[(3 * 7 + 3) * 4 + 3]).toBe(255);
  });

  it('generatePbrMaps produces valid Sobel normal, depth, and roughness maps preserving alpha', () => {
    const img = createSolidImage(8, 8, [0, 0, 0, 0]);
    for (let y = 2; y < 6; y++) {
      for (let x = 2; x < 6; x++) {
        const lum = x * 35;
        setPixel(img, x, y, [lum, lum, lum, 255]);
      }
    }

    const { normal, depth, roughness } = generatePbrMaps(img, 3.0, false, 0.6);
    expect(normal.width).toBe(8);
    expect(depth.height).toBe(8);
    expect(roughness.data.length).toBe(8 * 8 * 4);

    // Transparent border stays transparent across all maps
    expect(normal.data[3]).toBe(0);
    expect(depth.data[3]).toBe(0);
    expect(roughness.data[3]).toBe(0);

    // Center pixel has positive Z normal (>128) and non-zero depth/roughness
    const center = (4 * 8 + 4) * 4;
    expect(normal.data[center + 2]).toBeGreaterThan(128);
    expect(normal.data[center + 3]).toBe(255);
    expect(depth.data[center]).toBeGreaterThan(0);
    expect(roughness.data[center]).toBeGreaterThan(30);
  });

  it('buildGodotSpriteFramesTres outputs valid Godot 4 SpriteFrames resource', () => {
    const tres = buildGodotSpriteFramesTres('walk', 4, 256, 10, 'res://assets/studio/hero/walk.png');
    expect(tres).toContain('[gd_resource type="SpriteFrames" load_steps=6 format=3]');
    expect(tres).toContain('path="res://assets/studio/hero/walk.png"');
    expect(tres).toContain('region = Rect2(0, 0, 256, 256)');
    expect(tres).toContain('region = Rect2(768, 0, 256, 256)');
    expect(tres).toContain('"name": &"walk"');
    expect(tres).toContain('"speed": 10.0');
  });

  it('buildGodotPbrMaterialTres outputs valid Godot 4 StandardMaterial3D resource', () => {
    const tres = buildGodotPbrMaterialTres('res://assets/studio/hero_pbr', 1.5);
    expect(tres).toContain('[gd_resource type="StandardMaterial3D" load_steps=5 format=3]');
    expect(tres).toContain('albedo_texture = ExtResource("1_albedo")');
    expect(tres).toContain('normal_enabled = true');
    expect(tres).toContain('normal_scale = 1.50');
    expect(tres).toContain('heightmap_enabled = true');
  });
});
