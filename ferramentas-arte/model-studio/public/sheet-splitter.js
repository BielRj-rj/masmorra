/**
 * Turnaround Sheet Splitter + Anti-Halo Background Cleaner + Zero-Dependency ZIP builder
 * for the R$ 0 Gemini/Nano Banana -> Hunyuan3D-2mv (HF / Google Colab) pipeline.
 *
 * Pure pixel helpers are exported so Node/Vitest tests can verify them without a browser DOM.
 */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Builds a valid uncompressed (STORE) ZIP archive in memory from `[{ name, bytes: Uint8Array }]`.
 * Used to export `front.png`, `left.png`, `right.png`, `back.png` in one click for Google Colab.
 */
export function buildZipArchive(files) {
  const encoder = new TextEncoder();
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const data = file.bytes instanceof Uint8Array ? file.bytes : new Uint8Array(file.bytes);
    const crc = crc32(data);

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 flag
    lv.setUint16(8, 0, true); // method: STORE
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);

    localChunks.push(local, data);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    centralChunks.push(central);

    offset += local.length + data.length;
  }

  const centralSize = centralChunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  const totalSize = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalSize);
  let cursor = 0;
  for (const chunk of [...localChunks, ...centralChunks, eocd]) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  return out;
}

/**
 * Estimates solid backdrop RGB color from the image's four corners + edge midpoints (median).
 */
export function estimateBackgroundColor(rgba, width, height) {
  const pts = [
    [0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1],
    [Math.floor(width / 2), 0], [Math.floor(width / 2), height - 1],
    [0, Math.floor(height / 2)], [width - 1, Math.floor(height / 2)],
  ];
  const rs = [];
  const gs = [];
  const bs = [];
  for (const [x, y] of pts) {
    const idx = (y * width + x) * 4;
    if (rgba[idx + 3] < 16) continue;
    rs.push(rgba[idx]);
    gs.push(rgba[idx + 1]);
    bs.push(rgba[idx + 2]);
  }
  if (!rs.length) return [240, 240, 240];
  const median = (arr) => {
    const sorted = [...arr].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  };
  return [median(rs), median(gs), median(bs)];
}

/**
 * Removes solid backdrop using edge-seeded BFS flood-fill + 1px anti-halo edge feathering.
 * Works cleanly on light gray / white / dark neutral studio sheets without punching holes inside the character.
 */
export function removeBackdropBfs(rgba, width, height, tolerance = 32, feather = 14) {
  const out = new Uint8ClampedArray(rgba);
  if (tolerance <= 0) return out;
  const [br, bg, bb] = estimateBackgroundColor(out, width, height);
  const total = width * height;
  const visited = new Uint8Array(total);
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  const maxDistSq = tolerance * tolerance * 3;
  const featherDistSq = (tolerance + feather) * (tolerance + feather) * 3;

  const isBg = (p) => {
    const i = p * 4;
    if (out[i + 3] < 24) return true;
    const dr = out[i] - br;
    const dg = out[i + 1] - bg;
    const db = out[i + 2] - bb;
    return dr * dr + dg * dg + db * db <= maxDistSq;
  };

  const enqueue = (x, y) => {
    const p = y * width + x;
    if (visited[p] || !isBg(p)) return;
    visited[p] = 1;
    bgMask[p] = 1;
    queue[tail++] = p;
  };

  for (let x = 0; x < width; x += 1) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }
  for (let y = 1; y < height - 1; y += 1) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % width;
    const y = (p - x) / width;
    if (x > 0) enqueue(x - 1, y);
    if (x + 1 < width) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y + 1 < height) enqueue(x, y + 1);
  }

  for (let p = 0; p < total; p += 1) {
    if (bgMask[p]) {
      out[p * 4 + 3] = 0;
    } else if (feather > 0) {
      const x = p % width;
      const y = (p - x) / width;
      const touchesBg = (x > 0 && bgMask[p - 1])
        || (x + 1 < width && bgMask[p + 1])
        || (y > 0 && bgMask[p - width])
        || (y + 1 < height && bgMask[p + width]);
      if (touchesBg) {
        const i = p * 4;
        const dr = out[i] - br;
        const dg = out[i + 1] - bg;
        const db = out[i + 2] - bb;
        const distSq = dr * dr + dg * dg + db * db;
        if (distSq <= featherDistSq) {
          const t = Math.max(0, Math.min(1, (Math.sqrt(distSq / 3) - tolerance) / Math.max(feather, 1)));
          out[i + 3] = Math.round(out[i + 3] * t);
        }
      }
    }
  }
  return out;
}

/**
 * Finds horizontal view panels (e.g. 3-view or 4-view turnaround sheet) from an RGBA buffer.
 * Detects vertical gutters of empty space between characters; falls back to uniform slicing when panels touch.
 */
export function detectTurnaroundPanels(rgba, width, height, expectedCount = 0) {
  const colInk = new Uint32Array(width);
  for (let y = 0; y < height; y += 1) {
    const rowOff = y * width * 4;
    for (let x = 0; x < width; x += 1) {
      if (rgba[rowOff + x * 4 + 3] > 28) colInk[x] += 1;
    }
  }

  const threshold = Math.max(2, Math.floor(height * 0.012));
  const rawSpans = [];
  let inSpan = false;
  let start = 0;
  for (let x = 0; x < width; x += 1) {
    const hasInk = colInk[x] >= threshold;
    if (hasInk && !inSpan) {
      inSpan = true;
      start = x;
    } else if (!hasInk && inSpan) {
      rawSpans.push([start, x - 1]);
      inSpan = false;
    }
  }
  if (inSpan) rawSpans.push([start, width - 1]);

  // Merge spans separated by tiny gaps (e.g. finger separated slightly from body)
  const minGap = Math.max(4, Math.floor(width * 0.012));
  const merged = [];
  for (const span of rawSpans) {
    if (merged.length && span[0] - merged[merged.length - 1][1] <= minGap) {
      merged[merged.length - 1][1] = span[1];
    } else {
      merged.push([...span]);
    }
  }

  // Filter out tiny stray specks/text noise narrower than 4% of total width
  const minSpanWidth = Math.max(8, Math.floor(width * 0.04));
  let spans = merged.filter(([a, b]) => b - a + 1 >= minSpanWidth);

  // If expectedCount is forced (e.g., 3 or 4) and auto-detection didn't match, slice evenly
  const count = expectedCount > 0 ? expectedCount : (spans.length >= 2 && spans.length <= 6 ? spans.length : 3);
  if (expectedCount > 0 && spans.length !== expectedCount) {
    spans = Array.from({ length: count }, (_, idx) => [
      Math.floor((idx * width) / count),
      Math.floor(((idx + 1) * width) / count) - 1,
    ]);
  } else if (spans.length < 2) {
    spans = Array.from({ length: count }, (_, idx) => [
      Math.floor((idx * width) / count),
      Math.floor(((idx + 1) * width) / count) - 1,
    ]);
  }

  // Compute tight vertical bounds inside each span (ignoring tiny bottom label text if separated)
  return spans.map(([x0, x1]) => {
    let minX = x1;
    let maxX = x0;
    let minY = height - 1;
    let maxY = 0;
    let found = false;
    for (let y = 0; y < height; y += 1) {
      const rowOff = y * width * 4;
      for (let x = x0; x <= x1; x += 1) {
        if (rgba[rowOff + x * 4 + 3] > 28) {
          found = true;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (!found) return { x: x0, y: 0, width: Math.max(1, x1 - x0 + 1), height };
    return { x: minX, y: minY, width: Math.max(1, maxX - minX + 1), height: Math.max(1, maxY - minY + 1) };
  });
}

export function defaultAngleOrder(panelCount) {
  if (panelCount === 4) return ['front', 'left', 'right', 'back'];
  if (panelCount === 3) return ['front', 'left', 'back'];
  if (panelCount === 2) return ['front', 'back'];
  return Array.from({ length: panelCount }, (_, i) => (i === 0 ? 'front' : i === panelCount - 1 ? 'back' : `left`));
}

/**
 * Browser helper: splits a turnaround sheet dataUrl into centered square PNG dataUrls ready for 3D generation.
 */
export async function splitTurnaroundSheet(dataUrl, {
  expectedCount = 0,
  tolerance = 32,
  feather = 14,
  outputSize = 1024,
  paddingRatio = 0.08,
  keepBackground = false,
} = {}) {
  const image = new Image();
  image.src = dataUrl;
  await image.decode();

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = image.naturalWidth;
  srcCanvas.height = image.naturalHeight;
  const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
  sctx.drawImage(image, 0, 0);
  const srcData = sctx.getImageData(0, 0, srcCanvas.width, srcCanvas.height);

  const cleaned = removeBackdropBfs(srcData.data, srcCanvas.width, srcCanvas.height, tolerance, feather);
  const panels = detectTurnaroundPanels(cleaned, srcCanvas.width, srcCanvas.height, expectedCount);

  if (!keepBackground) {
    srcData.data.set(cleaned);
    sctx.putImageData(srcData, 0, 0);
  }

  const angles = defaultAngleOrder(panels.length);
  const labels = { front: 'Frente', left: 'Lado esquerdo', right: 'Lado direito', back: 'Costas' };

  return panels.map((box, index) => {
    const outCanvas = document.createElement('canvas');
    outCanvas.width = outputSize;
    outCanvas.height = outputSize;
    const octx = outCanvas.getContext('2d');
    const usable = outputSize * (1 - paddingRatio * 2);
    const scale = Math.min(usable / Math.max(box.width, 1), usable / Math.max(box.height, 1));
    const drawW = Math.round(box.width * scale);
    const drawH = Math.round(box.height * scale);
    const dx = Math.round((outputSize - drawW) / 2);
    const dy = Math.round((outputSize - drawH) / 2);
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
    octx.drawImage(srcCanvas, box.x, box.y, box.width, box.height, dx, dy, drawW, drawH);
    const angle = angles[index] || 'left';
    return {
      angle,
      label: labels[angle] || `Vista ${index + 1}`,
      image: outCanvas.toDataURL('image/png'),
      picked: true,
    };
  });
}

export function dataUrlToBytes(dataUrl) {
  const base64 = String(dataUrl).split(',')[1] || '';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
