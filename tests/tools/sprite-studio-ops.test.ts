import { describe, expect, it } from 'vitest';
// @ts-expect-error ESM plain JS module from Sprite Studio
import { addCrispOutline, buildGodotPaperDollTscn, buildGodotPbrMaterialTres, buildGodotSceneLayoutTscn, buildGodotSpriteFramesTres, cleanCellSpillover, defringeAlpha, generatePbrMaps, removeBackgroundBFS } from '../../ferramentas-arte/sprite-studio/public/sprite-ops.js';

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

describe('Masmorra Sprite Studio PRO — sprite-ops', () => {
  it('removeBackgroundBFS removes outer background while preserving enclosed interior', () => {
    const img = createSolidImage(7, 7, [20, 220, 20, 255]);
    for (let y = 2; y <= 4; y++) {
      for (let x = 2; x <= 4; x++) {
        setPixel(img, x, y, [200, 30, 30, 255]);
      }
    }
    setPixel(img, 3, 3, [20, 220, 20, 255]);

    const res = removeBackgroundBFS(img, 30, 0, null, 0);
    expect(res.data[3]).toBe(0);
    expect(res.data[(2 * 7 + 2) * 4 + 3]).toBe(255);
    expect(res.data[(3 * 7 + 3) * 4 + 3]).toBe(255);
  });

  it('defringeAlpha replaces contaminated edge RGB with opaque interior color', () => {
    const img = createSolidImage(5, 5, [0, 0, 0, 0]);
    // Solid bright gold interior at (2,2)
    setPixel(img, 2, 2, [240, 200, 40, 255]);
    // Semi-transparent halo pixel contaminated with ugly dark green at (2,1)
    setPixel(img, 2, 1, [10, 20, 10, 120]);

    const res = defringeAlpha(img, 1);
    const idx = (1 * 5 + 2) * 4;
    expect(res.data[idx]).toBe(240);
    expect(res.data[idx + 1]).toBe(200);
    expect(res.data[idx + 2]).toBe(40);
    expect(res.data[idx + 3]).toBe(120);
  });

  it('cleanCellSpillover drops tiny leaked tip touching the bottom border while keeping main sprite', () => {
    const img = createSolidImage(10, 10, [0, 0, 0, 0]);
    // Main sprite: 4x4 block in the center (16 px)
    for (let y = 2; y < 6; y++) {
      for (let x = 3; x < 7; x++) {
        setPixel(img, x, y, [180, 180, 200, 255]);
      }
    }
    // Tiny 1px leaked sword tip touching bottom edge at (5,9) (< 8% of 16px = 1.28px)
    setPixel(img, 5, 9, [80, 200, 255, 255]);

    const res = cleanCellSpillover(img, 0.1, 30);
    expect(res.data[(3 * 10 + 4) * 4 + 3]).toBe(255);
    expect(res.data[(9 * 10 + 5) * 4 + 3]).toBe(0);
  });

  it('addCrispOutline adds 1px dark ink outline around opaque sprite', () => {
    const img = createSolidImage(5, 5, [0, 0, 0, 0]);
    setPixel(img, 2, 2, [255, 100, 50, 255]);

    const res = addCrispOutline(img, [18, 14, 26], 1);
    const top = (1 * 5 + 2) * 4;
    expect(res.data[top]).toBe(18);
    expect(res.data[top + 3]).toBe(255);
    // Corner (0,0) remains transparent
    expect(res.data[3]).toBe(0);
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
    expect(normal.data[3]).toBe(0);

    const center = (4 * 8 + 4) * 4;
    expect(normal.data[center + 2]).toBeGreaterThan(128);
    expect(depth.data[center]).toBeGreaterThan(0);
    expect(roughness.data[center]).toBeGreaterThan(30);
  });

  it('buildGodotSpriteFramesTres outputs valid 1-row and 4-direction Godot 4 SpriteFrames', () => {
    const single = buildGodotSpriteFramesTres('walk', 4, 256, 10, 'res://assets/studio/hero/sheet.png', 1);
    expect(single).toContain('[gd_resource type="SpriteFrames" load_steps=6 format=3]');
    expect(single).toContain('"name": &"walk"');

    const fourDir = buildGodotSpriteFramesTres('walk', 24, 64, 12, 'res://assets/studio/hero/sheet.png', 4);
    expect(fourDir).toContain('"name": &"walk_up"');
    expect(fourDir).toContain('"name": &"walk_left"');
    expect(fourDir).toContain('"name": &"walk_down"');
    expect(fourDir).toContain('"name": &"walk_right"');
    expect(fourDir).toContain('region = Rect2(320, 192, 64, 64)');
  });

  it('buildGodotPbrMaterialTres, PaperDollTscn and SceneLayoutTscn output valid Godot 4 resources', () => {
    const mat = buildGodotPbrMaterialTres('res://assets/studio/hero_pbr', 1.5);
    expect(mat).toContain('[gd_resource type="StandardMaterial3D" load_steps=5 format=3]');
    expect(mat).toContain('normal_scale = 1.50');

    const pd = buildGodotPaperDollTscn('res://assets/studio/rig1', [
      { name: '4_torso_neutral', dx: 0, dy: 0, scale: 1, z: 4, visible: true },
      { name: '7_head_bald', dx: 2, dy: -66, scale: 1, z: 6, visible: true },
    ]);
    expect(pd).toContain('[node name="PaperDollRig" type="Node2D"]');
    expect(pd).toContain('[node name="7_head_bald" type="Sprite2D" parent="."]');
    expect(pd).toContain('position = Vector2(2, -66)');

    const sc = buildGodotSceneLayoutTscn('res://assets/studio/town1', true, [
      { file: 'house_0.png', label: 'house', x: 0.5, y: 0.5, h: 120 },
    ]);
    expect(sc).toContain('y_sort_enabled = true');
    expect(sc).toContain('ground_clean.png');
    expect(sc).toContain('[node name="house_0" type="Sprite2D" parent="."]');
  });
});
