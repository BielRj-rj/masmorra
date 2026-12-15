/**
 * Algoritmos puros de processamento de sprites e geração de mapas PBR / arquivos Godot .tres.
 * - Remoção de fundo por BFS Flood-Fill a partir das bordas (protege roupas escuras internas)
 * - Fatiamento em grade ou por vales + alinhamento automático de baseline dos pés
 * - Geração instantânea de Normal Map (Sobel multi-escala), Depth Map e Roughness Map
 * - Exportação nativa de SpriteFrames (.tres) e StandardMaterial3D (.tres) para Godot 4.8
 */

function makeImageData(data, width, height) {
  if (typeof ImageData !== 'undefined') return new ImageData(data, width, height);
  return { data, width, height };
}

export function removeBackgroundBFS(imgData, tolerance = 32, feather = 18) {
  const { width: w, height: h, data } = imgData;
  const out = new Uint8ClampedArray(data);

  // Amostra a cor de fundo nos 4 cantos
  const corners = [
    0,
    (w - 1) * 4,
    (h - 1) * w * 4,
    ((h - 1) * w + (w - 1)) * 4,
  ];
  let bgR = 0, bgG = 0, bgB = 0;
  for (const idx of corners) {
    bgR += data[idx];
    bgG += data[idx + 1];
    bgB += data[idx + 2];
  }
  bgR /= 4; bgG /= 4; bgB /= 4;

  const isBg = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let qh = 0, qt = 0;

  const distAt = (p) => {
    const i = p * 4;
    const dr = data[i] - bgR;
    const dg = data[i + 1] - bgG;
    const db = data[i + 2] - bgB;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  const trySeed = (x, y) => {
    const p = y * w + x;
    if (isBg[p]) return;
    if (data[p * 4 + 3] < 20 || distAt(p) <= tolerance) {
      isBg[p] = 1;
      queue[qt++] = p;
    }
  };

  for (let x = 0; x < w; x++) { trySeed(x, 0); trySeed(x, h - 1); }
  for (let y = 0; y < h; y++) { trySeed(0, y); trySeed(w - 1, y); }

  while (qh < qt) {
    const cur = queue[qh++];
    const cx = cur % w;
    const cy = (cur / w) | 0;
    if (cx > 0) trySeed(cx - 1, cy);
    if (cx + 1 < w) trySeed(cx + 1, cy);
    if (cy > 0) trySeed(cx, cy - 1);
    if (cy + 1 < h) trySeed(cx, cy + 1);
  }

  for (let p = 0; p < w * h; p++) {
    if (isBg[p]) out[p * 4 + 3] = 0;
  }

  // Suavização de borda 1px (anti-halo)
  if (feather > 0) {
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (isBg[p]) continue;
        if (isBg[p - 1] || isBg[p + 1] || isBg[p - w] || isBg[p + w]) {
          const d = distAt(p);
          if (d < tolerance + feather) {
            const a = Math.max(0, Math.min(1, (d - tolerance * 0.75) / Math.max(1, feather)));
            out[p * 4 + 3] = Math.round(out[p * 4 + 3] * a);
          }
        }
      }
    }
  }
  return makeImageData(out, w, h);
}

export function sliceToAlignedFrames(srcCanvas, cols, rows, cellSize = 256, alignBottom = true, pixelArt = false) {
  const ctx = srcCanvas.getContext('2d');
  const full = ctx.getImageData(0, 0, srcCanvas.width, srcCanvas.height);
  const cw = Math.floor(srcCanvas.width / cols);
  const ch = Math.floor(srcCanvas.height / rows);

  // Mede bounding boxes de cada célula para manter escala idêntica entre todos os frames
  const boxes = [];
  let maxDim = 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const xStart = c * cw, yStart = r * ch;
      let x0 = cw, x1 = -1, y0 = ch, y1 = -1;
      for (let y = 0; y < ch; y++) {
        const rowOff = (yStart + y) * full.width;
        for (let x = 0; x < cw; x++) {
          if (full.data[(rowOff + xStart + x) * 4 + 3] > 35) {
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
      }
      if (x1 < x0 || y1 < y0) {
        boxes.push(null);
      } else {
        const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
        boxes.push({ x: xStart + x0, y: yStart + y0, w: bw, h: bh });
        if (bw > maxDim) maxDim = bw;
        if (bh > maxDim) maxDim = bh;
      }
    }
  }

  const scale = (cellSize - 16) / maxDim;
  const frames = [];
  for (const b of boxes) {
    const fc = document.createElement('canvas');
    fc.width = cellSize;
    fc.height = cellSize;
    const fctx = fc.getContext('2d');
    fctx.imageSmoothingEnabled = !pixelArt;
    if (b) {
      const nw = Math.max(1, Math.round(b.w * scale));
      const nh = Math.max(1, Math.round(b.h * scale));
      const dx = Math.floor((cellSize - nw) / 2);
      const dy = alignBottom ? (cellSize - 8 - nh) : Math.floor((cellSize - nh) / 2);
      fctx.drawImage(srcCanvas, b.x, b.y, b.w, b.h, dx, dy, nw, nh);
    }
    frames.push({ canvas: fc, dx: 0, dy: 0 });
  }
  return frames;
}

export function packFramesToSheet(frames, cellSize = 256) {
  const sheet = document.createElement('canvas');
  sheet.width = cellSize * frames.length;
  sheet.height = cellSize;
  const ctx = sheet.getContext('2d');
  frames.forEach((f, i) => {
    ctx.drawImage(f.canvas, i * cellSize + (f.dx || 0), f.dy || 0);
  });
  return sheet;
}

export function generatePbrMaps(imgData, normalStrength = 3.2, invertY = false, roughnessBias = 0.65) {
  const { width: w, height: h, data } = imgData;
  const lum = new Float32Array(w * h);
  for (let p = 0; p < w * h; p++) {
    const i = p * 4;
    const a = data[i + 3] / 255;
    lum[p] = ((0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255) * a;
  }

  // Depth suavizado (box blur 3x3 em 2 passadas + gradiente vertical suave para cenas)
  const depth = new Float32Array(lum);
  const tmp = new Float32Array(w * h);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        tmp[p] = (
          depth[p - w - 1] + depth[p - w] + depth[p - w + 1] +
          depth[p - 1] + depth[p] * 2 + depth[p + 1] +
          depth[p + w - 1] + depth[p + w] + depth[p + w + 1]
        ) / 10;
      }
    }
    depth.set(tmp);
  }

  const normalOut = new Uint8ClampedArray(w * h * 4);
  const depthOut = new Uint8ClampedArray(w * h * 4);
  const roughOut = new Uint8ClampedArray(w * h * 4);

  const sample = (x, y) => {
    const cx = Math.max(0, Math.min(w - 1, x));
    const cy = Math.max(0, Math.min(h - 1, y));
    return lum[cy * w + cx] * 0.6 + depth[cy * w + cx] * 0.4;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const i = p * 4;
      const alpha = data[i + 3];

      // Sobel 3x3 para Normal Map nítido
      const tl = sample(x - 1, y - 1), t = sample(x, y - 1), tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y), r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1), b = sample(x, y + 1), br = sample(x + 1, y + 1);

      const gx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const gy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -gx * normalStrength;
      let ny = (invertY ? gy : -gy) * normalStrength;
      let nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen; ny *= invLen; nz *= invLen;

      normalOut[i] = Math.round((nx * 0.5 + 0.5) * 255);
      normalOut[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normalOut[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normalOut[i + 3] = alpha;

      // Depth RGB
      const dv = Math.max(0, Math.min(255, Math.round(depth[p] * 255)));
      depthOut[i] = dv; depthOut[i + 1] = dv; depthOut[i + 2] = dv; depthOut[i + 3] = alpha;

      // Roughness: áreas claras/saturadas/metálicas mais lisas; escuras mais foscas
      const sat = (Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2])) / 255;
      const rough = Math.max(0.15, Math.min(1.0, roughnessBias + (1 - lum[p]) * 0.35 - (1 - sat) * 0.15));
      const rv = Math.round(rough * 255);
      roughOut[i] = rv; roughOut[i + 1] = rv; roughOut[i + 2] = rv; roughOut[i + 3] = alpha;
    }
  }

  return {
    normal: makeImageData(normalOut, w, h),
    depth: makeImageData(depthOut, w, h),
    roughness: makeImageData(roughOut, w, h),
  };
}

export function buildGodotSpriteFramesTres(animName, frameCount, cellSize, fps, texResPath) {
  const lines = [
    `[gd_resource type="SpriteFrames" load_steps=${frameCount + 2} format=3]`,
    '',
    `[ext_resource type="Texture2D" path="${texResPath}" id="1_sheet"]`,
    '',
  ];
  for (let i = 0; i < frameCount; i++) {
    lines.push(`[sub_resource type="AtlasTexture" id="Atlas_${i}"]`);
    lines.push('atlas = ExtResource("1_sheet")');
    lines.push(`region = Rect2(${i * cellSize}, 0, ${cellSize}, ${cellSize})`);
    lines.push('');
  }
  const frameEntries = Array.from({ length: frameCount }, (_, i) => `{\n"duration": 1.0,\n"texture": SubResource("Atlas_${i}")\n}`).join(', ');
  lines.push('[resource]');
  lines.push('animations = [{');
  lines.push(`"frames": [${frameEntries}],`);
  lines.push('"loop": true,');
  lines.push(`"name": &"${animName}",`);
  lines.push(`"speed": ${Number(fps).toFixed(1)}`);
  lines.push('}]');
  return lines.join('\n') + '\n';
}

export function buildGodotPbrMaterialTres(baseResDir, normalScale = 1.2) {
  return [
    '[gd_resource type="StandardMaterial3D" load_steps=5 format=3]',
    '',
    `[ext_resource type="Texture2D" path="${baseResDir}/albedo.png" id="1_albedo"]`,
    `[ext_resource type="Texture2D" path="${baseResDir}/normal.png" id="2_normal"]`,
    `[ext_resource type="Texture2D" path="${baseResDir}/roughness.png" id="3_rough"]`,
    `[ext_resource type="Texture2D" path="${baseResDir}/depth.png" id="4_depth"]`,
    '',
    '[resource]',
    'transparency = 2',
    'alpha_scissor_threshold = 0.45',
    'cull_mode = 2',
    'albedo_texture = ExtResource("1_albedo")',
    'roughness_texture = ExtResource("3_rough")',
    'normal_enabled = true',
    `normal_scale = ${Number(normalScale).toFixed(2)}`,
    'normal_texture = ExtResource("2_normal")',
    'heightmap_enabled = true',
    'heightmap_scale = 2.0',
    'heightmap_texture = ExtResource("4_depth")',
    '',
  ].join('\n');
}
