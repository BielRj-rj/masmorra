import http from 'node:http';
import { describe, expect, it } from 'vitest';
// @ts-expect-error ESM plain JS module from Model Studio
import { ACTION_PRESETS, BIBLE_CATEGORIES, buildAssetManifest, evaluateModelQa, inferCategory } from '../../ferramentas-arte/model-studio/qa.mjs';
// @ts-expect-error ESM plain JS module from Model Studio
import { buildZipArchive, defaultAngleOrder, detectTurnaroundPanels, estimateBackgroundColor, removeBackdropBfs } from '../../ferramentas-arte/model-studio/public/sheet-splitter.js';
// @ts-expect-error ESM plain JS module from Model Studio
import { buildHunyuanMvSlots } from '../../ferramentas-arte/model-studio/hugging_face_providers.mjs';
// @ts-expect-error ESM plain JS module from Model Studio
import { findCloudProvider, mapViewsToDict } from '../../ferramentas-arte/model-studio/cloud_providers.mjs';
// @ts-expect-error ESM plain JS module from Model Studio
import { TRIPO_QUALITY_TIERS, describeTripoPricing, estimateTripoCost, resolveTripoFaceLimit } from '../../ferramentas-arte/model-studio/tripo_pricing.mjs';

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2dIAAAAASUVORK5CYII=';

describe('Model Studio QA & Manifest', () => {
  it('infers Style Bible categories from slug and height', () => {
    expect(inferCategory('heroi_masculino', {}, {})).toBe('player_m');
    expect(inferCategory('heroi_feminino', {}, {})).toBe('player_f');
    expect(inferCategory('dragao_boss', {}, {})).toBe('boss');
    expect(inferCategory('goblin', {}, { height: 1.3 })).toBe('common');
    expect(inferCategory('guarda', { category: 'npc' }, {})).toBe('npc');
  });

  it('passes QA when a playable base meets all Style Bible rules', () => {
    const qa = evaluateModelQa({
      slug: 'heroi_masculino',
      meta: { name: 'Heroi Masculino', height: 1.78, actions: ACTION_PRESETS.hero },
      report: { triangles_after: 18500, skeleton: 'standard', unweighted_vertices: 0, height: 1.78 },
      slots: { slots: { Head: 100, Hair: 50, Torso: 200, Hands: 80, Legs: 150, Feet: 60 } },
      hasCard: true,
      hasManifest: true,
    });
    expect(qa.status).toBe('pass');
    expect(qa.score).toBe(100);
    expect(qa.category).toBe('player_m');
  });

  it('flags triangle over-budget and unweighted vertices as fail', () => {
    const qa = evaluateModelQa({
      slug: 'goblin_comum',
      meta: { category: 'common', height: 1.4, actions: ACTION_PRESETS.monster },
      report: { triangles_after: 14000, skeleton: 'standard', unweighted_vertices: 12, height: 1.4 },
      hasCard: true,
      hasManifest: true,
    });
    expect(qa.status).toBe('fail');
    expect(qa.checks.find((c: { id: string }) => c.id === 'triangles')?.status).toBe('fail');
    expect(qa.checks.find((c: { id: string }) => c.id === 'weights')?.status).toBe('fail');
  });

  it('builds a schemaVersion 1 manifest with required character and monster fields', () => {
    const charManifest = buildAssetManifest({
      slug: 'heroi_masculino',
      meta: { name: 'Heroi Masculino', category: 'player_m', height: 1.78, actions: ACTION_PRESETS.hero },
      report: { triangles_after: 18200, skeleton: 'standard', unweighted_vertices: 0, height: 1.78 },
      slots: { slots: { Head: 100, Hair: 50, Torso: 200, Hands: 80, Legs: 150, Feet: 60 } },
      hasReference: true,
    });
    expect(charManifest.schemaVersion).toBe(1);
    expect(charManifest.kind).toBe('character');
    expect(charManifest.equipment?.slots.length).toBe(8);
    expect(charManifest.rig.sockets.length).toBe(8);
    expect(charManifest.actions.some((a: { role: string }) => a.role === 'dodge')).toBe(true);

    const mobManifest = buildAssetManifest({
      slug: 'goblin_arqueiro',
      meta: { name: 'Goblin Arqueiro', category: 'common', height: 1.35, actions: ACTION_PRESETS.monster },
      report: { triangles_after: 4200, skeleton: 'standard', unweighted_vertices: 0, height: 1.35 },
    });
    expect(mobManifest.kind).toBe('monster');
    expect(mobManifest.rig.sockets.map((s: { role: string }) => s.role)).toEqual(['root', 'center-mass', 'head', 'vfx-origin']);
    expect(mobManifest.actions.some((a: { role: string }) => a.role === 'locomotion')).toBe(true);
    expect(Object.keys(BIBLE_CATEGORIES)).toHaveLength(6);
  });
});

describe('Turnaround Sheet Splitter & Colab ZIP', () => {
  function makeSyntheticSheet(width: number, height: number, rects: Array<[number, number, number, number]>) {
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < width * height; i += 1) {
      rgba[i * 4] = 220;
      rgba[i * 4 + 1] = 224;
      rgba[i * 4 + 2] = 230;
      rgba[i * 4 + 3] = 255;
    }
    for (const [x0, y0, x1, y1] of rects) {
      for (let y = y0; y <= y1; y += 1) {
        for (let x = x0; x <= x1; x += 1) {
          const i = (y * width + x) * 4;
          rgba[i] = 45;
          rgba[i + 1] = 90;
          rgba[i + 2] = 175;
          rgba[i + 3] = 255;
        }
      }
    }
    return rgba;
  }

  it('removes neutral studio background via BFS and detects 4 turnaround views cleanly', () => {
    const w = 400;
    const h = 120;
    const sheet = makeSyntheticSheet(w, h, [
      [20, 15, 75, 105],
      [120, 15, 175, 105],
      [220, 15, 275, 105],
      [320, 15, 375, 105],
    ]);
    expect(estimateBackgroundColor(sheet, w, h)).toEqual([220, 224, 230]);
    const cleaned = removeBackdropBfs(sheet, w, h, 24, 8);
    expect(cleaned[3]).toBe(0); // corner transparent
    expect(cleaned[(50 * w + 50) * 4 + 3]).toBe(255); // character opaque

    const panels = detectTurnaroundPanels(cleaned, w, h, 0);
    expect(panels).toHaveLength(4);
    expect(panels[0].x).toBe(20);
    expect(panels[3].x).toBe(320);
    expect(defaultAngleOrder(4)).toEqual(['front', 'left', 'right', 'back']);
    expect(defaultAngleOrder(3)).toEqual(['front', 'left', 'back']);
  });

  it('builds a valid PKZIP archive with expected headers and file entries', () => {
    const zip = buildZipArchive([
      { name: 'front.png', bytes: new Uint8Array([1, 2, 3, 4]) },
      { name: 'back.png', bytes: new Uint8Array([5, 6, 7]) },
    ]);
    // Local file header signature PK\x03\x04
    expect(zip[0]).toBe(0x50);
    expect(zip[1]).toBe(0x4b);
    expect(zip[2]).toBe(0x03);
    expect(zip[3]).toBe(0x04);
    // End of central directory signature PK\x05\x06 at tail - 22
    const eocd = zip.length - 22;
    expect(zip[eocd]).toBe(0x50);
    expect(zip[eocd + 1]).toBe(0x4b);
    expect(zip[eocd + 2]).toBe(0x05);
    expect(zip[eocd + 3]).toBe(0x06);
  });
});

describe('Hunyuan3D-2mv HF multi-view slot mapping', () => {
  it('maps single image vs explicit multi-view angle tags accurately', () => {
    const single = buildHunyuanMvSlots(TINY_PNG, []);
    expect(single.single).toBe(true);
    expect(single.image).toBeInstanceOf(Blob);
    expect(single.mv_image_front).toBeNull();

    const multi = buildHunyuanMvSlots(TINY_PNG, [
      { angle: 'left', image: TINY_PNG },
      { angle: 'back', image: TINY_PNG },
      { angle: 'right', image: TINY_PNG },
    ]);
    expect(multi.single).toBe(false);
    expect(multi.image).toBeNull();
    expect(multi.mv_image_front).toBeInstanceOf(Blob);
    expect(multi.mv_image_left).toBeInstanceOf(Blob);
    expect(multi.mv_image_back).toBeInstanceOf(Blob);
    expect(multi.mv_image_right).toBeInstanceOf(Blob);
  });
});

describe('Google Colab Direct API Bridge', () => {
  it('maps views and exchanges multi-view JSON for a GLB over HTTP with Bearer token', async () => {
    const views = mapViewsToDict(TINY_PNG, [{ angle: 'back', image: TINY_PNG }, { angle: 'left', image: TINY_PNG }]);
    expect(Object.keys(views).sort()).toEqual(['back', 'front', 'left']);

    const fakeGlb = Buffer.concat([Buffer.from('glTF'), Buffer.alloc(16)]);
    let receivedAuth = '';
    let receivedKeys: string[] = [];
    const srv = http.createServer((req, res) => {
      receivedAuth = String(req.headers.authorization || '');
      const chunks: Buffer[] = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        receivedKeys = Object.keys(body.views || {}).sort();
        res.writeHead(200, { 'Content-Type': 'model/gltf-binary' });
        res.end(fakeGlb);
      });
    });
    await new Promise<void>((resolve) => srv.listen(0, '127.0.0.1', resolve));
    const addr = srv.address() as { port: number };
    try {
      const colab = findCloudProvider('colab-api');
      expect(colab?.free).toBe(true);
      expect(colab?.needsEndpoint).toBe(true);
      const out = await colab.generate(
        TINY_PNG,
        {
          key: 'tok123',
          endpointUrl: `http://127.0.0.1:${addr.port}`,
          extraViewsMeta: [{ angle: 'back', image: TINY_PNG }, { angle: 'right', image: TINY_PNG }],
        },
        () => {},
      );
      expect(receivedAuth).toBe('Bearer tok123');
      expect(receivedKeys).toEqual(['back', 'front', 'right']);
      expect(Buffer.compare(out, fakeGlb)).toBe(0);
    } finally {
      srv.close();
    }
  });
});

describe('Tripo pricing table', () => {
  it('prices the best-quality P2 multi-view generation at US$ 1.30 (HD geometry is free on P2)', () => {
    const cost = estimateTripoCost({ task: 'multiview-to-model', model: 'P2', texture: true, textureQuality: 'extreme', geometryDetailed: true });
    expect(cost).toEqual({ usd: 1.3, credits: 130 });
  });

  it('rejects quad output on models other than P2', () => {
    expect(() => estimateTripoCost({ task: 'image-to-model', model: 'H3_1', quad: true })).toThrow();
  });

  it('offers cheaper quality tiers sized for NPCs and monsters', () => {
    const prices = Object.fromEntries(['tripo-p2-multiview', 'tripo-boss', 'tripo-npc', 'tripo-monster'].map((id) => [id, findCloudProvider(id)?.price]));
    expect(prices).toEqual({ 'tripo-p2-multiview': 'US$ 1,30', 'tripo-boss': 'US$ 1,20', 'tripo-npc': 'US$ 0,60', 'tripo-monster': 'US$ 0,50' });
    expect(findCloudProvider('tripo-monster')?.categories).toEqual(['common']);
    expect(findCloudProvider('tripo-npc')?.categories).toEqual(['npc', 'elite']);
    expect(findCloudProvider('tripo-armor')?.categories).toEqual(['wearable', 'outfit']);
    expect(findCloudProvider('tripo-armor')?.price).toBe('US$ 0,60');
  });

  it('asks the low-poly P series for the category budget instead of a dense mesh', () => {
    const tier = (id: string) => TRIPO_QUALITY_TIERS.find((candidate: { id: string }) => candidate.id === id);
    expect(resolveTripoFaceLimit(tier('tripo-monster'), 4500)).toBe(4500);
    expect(resolveTripoFaceLimit(tier('tripo-p2-multiview'), 18000)).toBe(18000);
    expect(resolveTripoFaceLimit(tier('tripo-npc'), 60000)).toBe(20000);
    expect(resolveTripoFaceLimit(tier('tripo'), 4500)).toBe(20000);
  });

  it('exposes the provider prices and the pricing table to the UI', () => {
    expect(findCloudProvider('tripo-p2-multiview')?.multiView).toBe(true);
    expect(describeTripoPricing().rows.length).toBeGreaterThan(10);
  });
});
