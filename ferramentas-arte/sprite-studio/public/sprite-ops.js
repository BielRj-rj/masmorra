/**
 * Algoritmos puros do Masmorra Sprite Studio (isomórficos: funcionam no navegador e no Vitest/Node).
 * - Remoção de fundo por BFS Flood-Fill + cor customizada (eyedropper)
 * - Defringe (descontaminação de halo colorido nas bordas semitransparentes)
 * - Limpeza de vazamento entre células (mantém ilhas conectadas centrais e descarta pontas vazadas na borda)
 * - Contorno limpo 1-2px opcional
 * - Fatiamento multi-direção (1 ou 4 linhas × N colunas) com escala global consistente e alinhamento de pés
 * - Gerador PBR Sobel multi-escala (Normal, Depth, Roughness)
 * - Exportadores nativos Godot 4.8: SpriteFrames (.tres multi-direção), StandardMaterial3D (.tres),
 *   Paper-Doll Rig (.tscn) e Scene Y-Sort Layout (.tscn)
 */

function makeImageData(data, width, height) {
  if (typeof ImageData !== 'undefined') return new ImageData(data, width, height);
  return { data, width, height };
}

function borderPixelIndices({ width: w, height: h }) {
  const indices = [];
  for (let x = 0; x < w; x++) indices.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) indices.push(y * w, y * w + w - 1);
  return indices;
}

/** The picked key colour, or the median border colour (corner pixels alone are skewed by JPEG noise). */
function resolveBackgroundRgb(imgData, keyRgb) {
  if (Array.isArray(keyRgb) && keyRgb.length >= 3) return keyRgb;
  const border = borderPixelIndices(imgData);
  return [0, 1, 2].map((ch) => {
    const values = border.map((p) => imgData.data[p * 4 + ch]).sort((a, b) => a - b);
    return values[values.length >> 1];
  });
}

function colorDistance(data, p, [r, g, b]) {
  const i = p * 4;
  return Math.hypot(data[i] - r, data[i + 1] - g, data[i + 2] - b);
}

/**
 * Picks the tolerance from the noise actually present along the image border. A fixed value
 * eats dark clothes on a dark backdrop; the 99th percentile ignores the few sprite pixels
 * that touch the border.
 */
export function estimateBackgroundTolerance(imgData, keyRgb = null) {
  const bg = resolveBackgroundRgb(imgData, keyRgb);
  const distances = borderPixelIndices(imgData)
    .map((p) => colorDistance(imgData.data, p, bg))
    .sort((a, b) => a - b);
  const noise = distances[Math.floor((distances.length - 1) * 0.99)];
  return Math.round(Math.max(8, Math.min(60, noise * 1.6 + 4)));
}

/** Share of the sprite lost to the cut-out: erased pixels whose colour was clearly not background. */
export function measureOvercut(source, cleaned, keyRgb = null) {
  const bg = resolveBackgroundRgb(source, keyRgb);
  const safeDistance = estimateBackgroundTolerance(source, keyRgb) + 4;
  let kept = 0, lost = 0;
  for (let p = 0; p < source.width * source.height; p++) {
    if (cleaned.data[p * 4 + 3] > 0) kept++;
    else if (source.data[p * 4 + 3] > 20 && colorDistance(source.data, p, bg) > safeDistance) lost++;
  }
  return kept + lost > 0 ? lost / (kept + lost) : 0;
}

/**
 * Remove o fundo a partir das bordas usando BFS 4-conectado (protege cores escuras dentro do personagem).
 * Se `keyRgb` ([r,g,b]) for informado, usa essa cor; senão usa a mediana da borda da imagem.
 * `pocketMinArea` > 0 também apaga bolsões de fundo cercados pelo sprite (ex: dentro do arco da espada).
 */
export function removeBackgroundBFS(imgData, tolerance = 34, feather = 16, keyRgb = null, defringePasses = 2, pocketMinArea = 0) {
  const { width: w, height: h, data } = imgData;
  const out = new Uint8ClampedArray(data);

  const bg = resolveBackgroundRgb(imgData, keyRgb);

  const isBg = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let qh = 0, qt = 0;

  const distAt = (p) => colorDistance(data, p, bg);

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

  const flood = () => {
    while (qh < qt) {
      const cur = queue[qh++];
      const cx = cur % w;
      const cy = (cur / w) | 0;
      if (cx > 0) trySeed(cx - 1, cy);
      if (cx + 1 < w) trySeed(cx + 1, cy);
      if (cy > 0) trySeed(cx, cy - 1);
      if (cy + 1 < h) trySeed(cx, cy + 1);
    }
  };
  flood();

  if (pocketMinArea > 0) {
    for (let p = 0; p < w * h; p++) {
      if (isBg[p] || distAt(p) > tolerance) continue;
      const start = qt;
      trySeed(p % w, (p / w) | 0);
      flood();
      let distanceSum = 0;
      for (let q = start; q < qt; q++) distanceSum += distAt(queue[q]);
      const isFlatBackdrop = distanceSum / (qt - start) <= tolerance * 0.5;
      // Small or off-colour regions are sprite shading, not gaps in the pose. 2 = visited, kept.
      if (qt - start < pocketMinArea || !isFlatBackdrop) for (let q = start; q < qt; q++) isBg[queue[q]] = 2;
    }
    for (let p = 0; p < w * h; p++) if (isBg[p] === 2) isBg[p] = 0;
  }

  for (let p = 0; p < w * h; p++) {
    if (isBg[p]) out[p * 4 + 3] = 0;
  }

  // Suavização de borda 1px (anti-aliasing suave)
  if (feather > 0) {
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (isBg[p]) continue;
        if (isBg[p - 1] || isBg[p + 1] || isBg[p - w] || isBg[p + w]) {
          const d = distAt(p);
          if (d < tolerance + feather) {
            const a = Math.max(0, Math.min(1, (d - tolerance * 0.72) / Math.max(1, feather)));
            out[p * 4 + 3] = Math.round(out[p * 4 + 3] * a);
          }
        }
      }
    }
  }

  const base = makeImageData(out, w, h);
  return defringePasses > 0 ? defringeAlpha(base, defringePasses) : base;
}

/**
 * Turns the murky rim where a cool glow (blade, slash arc) fades into the backdrop into real
 * transparency. Walks inward from the cut edge only through pixels that gained more blue/green
 * than red over the backdrop, so black outlines and clothes stop it.
 */
export function dissolveGlowFringe(source, cleaned, keyRgb = null, reach = 10, fullOpacityDistance = 120) {
  const { width: w, height: h, data } = source;
  const bg = resolveBackgroundRgb(source, keyRgb);
  const out = new Uint8ClampedArray(cleaned.data);
  const visited = new Uint8Array(w * h);
  let front = [];
  for (let p = 0; p < w * h; p++) if (out[p * 4 + 3] === 0) { visited[p] = 1; front.push(p); }

  const isFadingGlow = (p) => {
    const i = p * 4;
    const coolGain = Math.min(data[i + 1] - bg[1], data[i + 2] - bg[2]);
    return coolGain > 2 && coolGain > (data[i] - bg[0]) * 1.3 && colorDistance(data, p, bg) < fullOpacityDistance;
  };

  for (let step = 0; step < reach && front.length; step++) {
    const next = [];
    for (const p of front) {
      const x = p % w;
      const neighbors = [x > 0 ? p - 1 : -1, x + 1 < w ? p + 1 : -1, p - w, p + w];
      for (const n of neighbors) {
        if (n < 0 || n >= w * h || visited[n] || !isFadingGlow(n)) continue;
        visited[n] = 1;
        next.push(n);
        const alpha = colorDistance(data, n, bg) / fullOpacityDistance;
        for (let ch = 0; ch < 3; ch++) out[n * 4 + ch] = bg[ch] + (data[n * 4 + ch] - bg[ch]) / alpha;
        out[n * 4 + 3] = Math.round(255 * alpha);
      }
    }
    front = next;
  }
  return makeImageData(out, w, h);
}

/**
 * Descontaminação de borda (Defringe / Anti-Halo):
 * Pixels de borda (próximos ao transparente) costumam misturar a cor do fundo antigo.
 * Esta passada substitui o RGB de pixels semitransparentes ou de franja pela média dos vizinhos
 * opacos internos — eliminando halos escuros/verdes/brancos em armas e armaduras.
 */
export function defringeAlpha(imgData, passes = 2) {
  const { width: w, height: h, data } = imgData;
  let cur = new Uint8ClampedArray(data);
  let next = new Uint8ClampedArray(data);

  for (let pass = 0; pass < passes; pass++) {
    next.set(cur);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        const i = p * 4;
        const a = cur[i + 3];
        if (a === 0 || a >= 245) continue;

        let sr = 0, sg = 0, sb = 0, sw = 0;
        for (let oy = -1; oy <= 1; oy++) {
          for (let ox = -1; ox <= 1; ox++) {
            if (ox === 0 && oy === 0) continue;
            const ni = ((y + oy) * w + (x + ox)) * 4;
            const na = cur[ni + 3];
            if (na >= 200) {
              sr += cur[ni] * na;
              sg += cur[ni + 1] * na;
              sb += cur[ni + 2] * na;
              sw += na;
            }
          }
        }
        if (sw > 0) {
          next[i] = Math.round(sr / sw);
          next[i + 1] = Math.round(sg / sw);
          next[i + 2] = Math.round(sb / sw);
        }
      }
    }
    const tmp = cur;
    cur = next;
    next = tmp;
  }
  return makeImageData(cur, w, h);
}

/**
 * Limpa fragmentos vazados de células vizinhas numa célula fatiada:
 * Encontra todos os componentes conectados (ilhas de pixels opacos).
 * Qualquer ilha pequena (< minRatio da maior ilha) que esteja encostada na borda da célula
 * (ex: ponta de espada da linha de baixo vazando no peitoral!) é apagada automaticamente.
 */
export function cleanCellSpillover(imgData, minRatio = 0.08, alphaThreshold = 30) {
  const { width: w, height: h, data } = imgData;
  const out = new Uint8ClampedArray(data);
  const labels = new Int32Array(w * h);
  const queue = new Int32Array(w * h);
  const comps = [];
  let compId = 0;

  for (let p = 0; p < w * h; p++) {
    if (labels[p] !== 0 || data[p * 4 + 3] <= alphaThreshold) continue;
    compId++;
    let qh = 0, qt = 0;
    labels[p] = compId;
    queue[qt++] = p;
    let count = 0;
    let touchesEdge = false;

    while (qh < qt) {
      const cur = queue[qh++];
      count++;
      const cx = cur % w;
      const cy = (cur / w) | 0;
      if (cx === 0 || cy === 0 || cx === w - 1 || cy === h - 1) touchesEdge = true;

      if (cx > 0) {
        const n = cur - 1;
        if (labels[n] === 0 && data[n * 4 + 3] > alphaThreshold) { labels[n] = compId; queue[qt++] = n; }
      }
      if (cx + 1 < w) {
        const n = cur + 1;
        if (labels[n] === 0 && data[n * 4 + 3] > alphaThreshold) { labels[n] = compId; queue[qt++] = n; }
      }
      if (cy > 0) {
        const n = cur - w;
        if (labels[n] === 0 && data[n * 4 + 3] > alphaThreshold) { labels[n] = compId; queue[qt++] = n; }
      }
      if (cy + 1 < h) {
        const n = cur + w;
        if (labels[n] === 0 && data[n * 4 + 3] > alphaThreshold) { labels[n] = compId; queue[qt++] = n; }
      }
    }
    comps.push({ id: compId, count, touchesEdge });
  }

  if (comps.length <= 1) return makeImageData(out, w, h);
  let maxCount = 0;
  for (const c of comps) if (c.count > maxCount) maxCount = c.count;

  const dropIds = new Set();
  for (const c of comps) {
    if (c.touchesEdge && c.count < maxCount * minRatio) {
      dropIds.add(c.id);
    }
  }
  if (dropIds.size > 0) {
    for (let p = 0; p < w * h; p++) {
      if (dropIds.has(labels[p])) {
        out[p * 4 + 3] = 0;
      }
    }
  }
  return makeImageData(out, w, h);
}

/**
 * Adiciona um contorno nítido (ink outline) de 1px ou 2px ao redor da silhueta transparente.
 * Útil para sprites pixel art HD-2D ou Hades para melhorar leitura contra o cenário.
 */
export function addCrispOutline(imgData, rgb = [20, 16, 28], thickness = 1) {
  const { width: w, height: h, data } = imgData;
  let cur = new Uint8ClampedArray(data);

  for (let t = 0; t < thickness; t++) {
    const next = new Uint8ClampedArray(cur);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (cur[i + 3] > 80) continue;
        let hasOpaqueNeighbor = false;
        if (x > 0 && cur[i - 4 + 3] > 160) hasOpaqueNeighbor = true;
        else if (x + 1 < w && cur[i + 4 + 3] > 160) hasOpaqueNeighbor = true;
        else if (y > 0 && cur[i - w * 4 + 3] > 160) hasOpaqueNeighbor = true;
        else if (y + 1 < h && cur[i + w * 4 + 3] > 160) hasOpaqueNeighbor = true;
        if (hasOpaqueNeighbor) {
          next[i] = rgb[0];
          next[i + 1] = rgb[1];
          next[i + 2] = rgb[2];
          next[i + 3] = 255;
        }
      }
    }
    cur = next;
  }
  return makeImageData(cur, w, h);
}

/**
 * Analisa qualidade de um spritesheet já processado (QC Gate do estúdio).
 */
export function analyzeSpriteQuality(frames, cellSize, rows, cols, overcut = 0) {
  const issues = [];
  let emptyCount = 0;
  let haloSuspects = 0;
  let minH = Infinity, maxH = 0;

  for (const f of frames) {
    const ctx = f.canvas.getContext('2d');
    const img = ctx.getImageData(0, 0, f.canvas.width, f.canvas.height);
    const { width: w, height: h, data } = img;
    let y0 = h, y1 = -1, opaque = 0, semiEdge = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const a = data[(y * w + x) * 4 + 3];
        if (a > 180) {
          opaque++;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        } else if (a > 12 && a < 140) {
          semiEdge++;
        }
      }
    }
    if (opaque < 16) {
      emptyCount++;
    } else {
      const bh = y1 - y0 + 1;
      if (bh < minH) minH = bh;
      if (bh > maxH) maxH = bh;
      if (semiEdge > opaque * 0.25) haloSuspects++;
    }
  }

  if (overcut > 0.01) issues.push(`O recorte comeu ${(overcut * 100).toFixed(1)}% do sprite — baixe a Tolerância ou ligue o modo automático.`);
  if (emptyCount > 0) issues.push(`${emptyCount} quadro(s) vazio(s) detectado(s).`);
  if (haloSuspects > 0) issues.push(`Possível halo residual em ${haloSuspects} quadro(s) — aumente Tolerância ou Defringe.`);
  if (maxH > 0 && minH < maxH * 0.72) issues.push(`Altura oscila muito entre quadros (${minH}px → ${maxH}px).`);
  if (rows === 1 && cols < 4) issues.push('Menos de 4 quadros — para andar/atacar fluido use 4 a 8 quadros por direção.');

  const score = Math.max(0, 100 - issues.length * 22);
  return {
    score,
    grade: score >= 90 ? 'A (Pronto pro Jogo)' : score >= 70 ? 'B (Bom, confira avisos)' : 'C (Precisa ajuste)',
    cellSize,
    rows,
    cols,
    totalFrames: frames.length,
    issues,
  };
}

/**
 * Fatia uma folha em grade (cols × rows), aplica limpeza de vazamento de célula opcional,
 * calcula escala GLOBAL única para manter a altura idêntica em todas as direções/quadros,
 * e alinha os pés na mesma linha de base.
 */
export function sliceToAlignedFrames(srcCanvas, cols, rows, cellSize = 256, alignBottom = true, pixelArt = false, opts = {}) {
  // keepCellAnchor: trust the sheet's own grid, so a swinging sword never shifts or rescales the body.
  const { cleanSpill = true, outlinePx = 0, keepCellAnchor = false } = opts;
  const ctx = srcCanvas.getContext('2d');
  const cw = Math.floor(srcCanvas.width / cols);
  const ch = Math.floor(srcCanvas.height / rows);

  // Extrai e limpa cada célula individualmente
  const cells = [];
  let maxDim = 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cellCv = document.createElement('canvas');
      cellCv.width = cw;
      cellCv.height = ch;
      const cctx = cellCv.getContext('2d');
      cctx.drawImage(srcCanvas, c * cw, r * ch, cw, ch, 0, 0, cw, ch);
      if (cleanSpill) {
        const cleaned = cleanCellSpillover(cctx.getImageData(0, 0, cw, ch));
        cctx.putImageData(cleaned, 0, 0);
      }
      const idata = cctx.getImageData(0, 0, cw, ch);
      let x0 = cw, x1 = -1, y0 = ch, y1 = -1;
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          if (idata.data[(y * cw + x) * 4 + 3] > 30) {
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
      }
      if (x1 < x0 || y1 < y0) {
        cells.push({ canvas: cellCv, box: null, row: r, col: c });
      } else {
        const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
        cells.push({ canvas: cellCv, box: { x: x0, y: y0, w: bw, h: bh }, row: r, col: c });
        if (bw > maxDim) maxDim = bw;
        if (bh > maxDim) maxDim = bh;
      }
    }
  }

  const pad = Math.max(4, Math.round(cellSize * 0.06));
  const scale = keepCellAnchor ? cellSize / Math.max(cw, ch) : (cellSize - pad * 2) / maxDim;
  const frames = [];
  for (const item of cells) {
    const fc = document.createElement('canvas');
    fc.width = cellSize;
    fc.height = cellSize;
    const fctx = fc.getContext('2d');
    fctx.imageSmoothingEnabled = !pixelArt;
    if (item.box) {
      const b = item.box;
      const nw = Math.max(1, Math.round(b.w * scale));
      const nh = Math.max(1, Math.round(b.h * scale));
      const dx = keepCellAnchor ? Math.round((cellSize - cw * scale) / 2 + b.x * scale) : Math.floor((cellSize - nw) / 2);
      const dy = alignBottom ? (cellSize - Math.max(2, Math.round(pad * 0.6)) - nh) : Math.floor((cellSize - nh) / 2);
      fctx.drawImage(item.canvas, b.x, b.y, b.w, b.h, dx, dy, nw, nh);
      if (outlinePx > 0) {
        const outlined = addCrispOutline(fctx.getImageData(0, 0, cellSize, cellSize), [18, 14, 26], outlinePx);
        fctx.putImageData(outlined, 0, 0);
      }
    }
    frames.push({ canvas: fc, dx: 0, dy: 0, row: item.row, col: item.col, flipH: false });
  }
  return frames;
}

/**
 * Empacota os frames em uma folha 1 linha (se rows=1) ou grade multi-direção (cols × rows).
 */
export function packFramesToSheet(frames, cellSize = 256, cols = null, rows = 1) {
  const actualCols = cols || frames.length;
  const actualRows = Math.max(1, rows);
  const sheet = document.createElement('canvas');
  sheet.width = cellSize * actualCols;
  sheet.height = cellSize * actualRows;
  const ctx = sheet.getContext('2d');
  frames.forEach((f, i) => {
    const c = i % actualCols;
    const r = Math.floor(i / actualCols);
    if (r >= actualRows) return;
    ctx.save();
    const ox = c * cellSize + (f.dx || 0);
    const oy = r * cellSize + (f.dy || 0);
    if (f.flipH) {
      ctx.translate(ox + cellSize, oy);
      ctx.scale(-1, 1);
      ctx.drawImage(f.canvas, 0, 0);
    } else {
      ctx.drawImage(f.canvas, ox, oy);
    }
    ctx.restore();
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

  // Depth suavizado multi-passada (box blur 3x3 em 3 passadas para volume mais orgânico)
  const depth = new Float32Array(lum);
  const tmp = new Float32Array(w * h);
  for (let pass = 0; pass < 3; pass++) {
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
    return lum[cy * w + cx] * 0.58 + depth[cy * w + cx] * 0.42;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const i = p * 4;
      const alpha = data[i + 3];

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

      const dv = Math.max(0, Math.min(255, Math.round(depth[p] * 255)));
      depthOut[i] = dv; depthOut[i + 1] = dv; depthOut[i + 2] = dv; depthOut[i + 3] = alpha;

      const sat = (Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2])) / 255;
      const rough = Math.max(0.14, Math.min(1.0, roughnessBias + (1 - lum[p]) * 0.35 - (1 - sat) * 0.16));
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

/**
 * Gera SpriteFrames (.tres) para Godot 4.8 — suporta 1 linha simples OU 4 linhas direcionais (up, left, down, right).
 */
export function buildGodotSpriteFramesTres(animName, frameCount, cellSize, fps, texResPath, rows = 1) {
  const dirNames = rows === 4 ? [`${animName}_up`, `${animName}_left`, `${animName}_down`, `${animName}_right`] : [animName];
  const cols = rows === 4 ? Math.max(1, Math.floor(frameCount / 4)) : frameCount;
  const totalAtlases = cols * dirNames.length;

  const lines = [
    `[gd_resource type="SpriteFrames" load_steps=${totalAtlases + 2} format=3]`,
    '',
    `[ext_resource type="Texture2D" path="${texResPath}" id="1_sheet"]`,
    '',
  ];

  for (let r = 0; r < dirNames.length; r++) {
    for (let c = 0; c < cols; c++) {
      lines.push(`[sub_resource type="AtlasTexture" id="Atlas_${r}_${c}"]`);
      lines.push('atlas = ExtResource("1_sheet")');
      lines.push(`region = Rect2(${c * cellSize}, ${r * cellSize}, ${cellSize}, ${cellSize})`);
      lines.push('');
    }
  }

  const animBlocks = dirNames.map((name, r) => {
    const entries = Array.from({ length: cols }, (_, c) =>
      `{\n"duration": 1.0,\n"texture": SubResource("Atlas_${r}_${c}")\n}`,
    ).join(', ');
    return `{\n"frames": [${entries}],\n"loop": true,\n"name": &"${name}",\n"speed": ${Number(fps).toFixed(1)}\n}`;
  });

  lines.push('[resource]');
  lines.push(`animations = [${animBlocks.join(', ')}]`);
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

/**
 * Gera uma cena Godot 4 (.tscn) pronta para o Paper-Doll Rig 2D com cada camada em seu pivô/Z.
 */
export function buildGodotPaperDollTscn(baseResDir, layers) {
  const visibleLayers = layers.filter((l) => l.visible !== false);
  const lines = [
    `[gd_scene load_steps=${visibleLayers.length + 1} format=3]`,
    '',
  ];
  visibleLayers.forEach((l, idx) => {
    lines.push(`[ext_resource type="Texture2D" path="${baseResDir}/${l.name}.png" id="${idx + 1}_tex"]`);
  });
  lines.push('');
  lines.push('[node name="PaperDollRig" type="Node2D"]');
  lines.push('');
  visibleLayers.forEach((l, idx) => {
    const nodeName = l.name.replace(/[^a-zA-Z0-9_]/g, '_');
    const sc = Number(l.scale ?? 1).toFixed(3);
    lines.push(`[node name="${nodeName}" type="Sprite2D" parent="."]`);
    lines.push(`z_index = ${Math.round(l.z ?? idx)}`);
    lines.push(`position = Vector2(${Math.round(l.dx || 0)}, ${Math.round(l.dy || 0)})`);
    if (Math.abs((l.scale ?? 1) - 1) > 0.001) {
      lines.push(`scale = Vector2(${sc}, ${sc})`);
    }
    lines.push(`texture = ExtResource("${idx + 1}_tex")`);
    lines.push('');
  });
  return lines.join('\n');
}

/**
 * Gera uma cena Godot 4 (.tscn) com Y-Sort ativado para a Aba 3 (Cena -> Assets Jogáveis).
 */
export function buildGodotSceneLayoutTscn(baseResDir, hasGround, props, mapWidth = 1280, mapHeight = 720) {
  const extCount = (hasGround ? 1 : 0) + props.length;
  const lines = [
    `[gd_scene load_steps=${extCount + 1} format=3]`,
    '',
  ];
  let nextId = 1;
  let groundId = 0;
  if (hasGround) {
    groundId = nextId++;
    lines.push(`[ext_resource type="Texture2D" path="${baseResDir}/ground_clean.png" id="${groundId}_ground"]`);
  }
  const propIds = props.map((p) => {
    const id = nextId++;
    lines.push(`[ext_resource type="Texture2D" path="${baseResDir}/${p.file}" id="${id}_prop"]`);
    return id;
  });
  lines.push('');
  lines.push('[node name="ExtractedScene" type="Node2D"]');
  lines.push('y_sort_enabled = true');
  lines.push('');
  if (hasGround) {
    lines.push('[node name="Ground" type="Sprite2D" parent="."]');
    lines.push('z_index = -10');
    lines.push(`position = Vector2(${Math.round(mapWidth / 2)}, ${Math.round(mapHeight / 2)})`);
    lines.push(`texture = ExtResource("${groundId}_ground")`);
    lines.push('');
  }
  props.forEach((p, idx) => {
    const nodeName = `${p.label.replace(/[^a-zA-Z0-9_]/g, '_')}_${idx}`;
    const px = Math.round(p.x * mapWidth);
    const py = Math.round(p.y * mapHeight);
    lines.push(`[node name="${nodeName}" type="Sprite2D" parent="."]`);
    lines.push(`position = Vector2(${px}, ${py})`);
    lines.push(`offset = Vector2(0, ${-Math.round((p.h || 64) / 2)})`);
    lines.push(`texture = ExtResource("${propIds[idx]}_prop")`);
    lines.push('');
  });
  return lines.join('\n');
}
