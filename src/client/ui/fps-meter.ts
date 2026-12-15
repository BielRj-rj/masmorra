/**
 * Lightweight frame-rate and stutter monitor overlay (`F2` to toggle).
 * Uses a fixed 60-sample ring buffer (zero per-frame allocations) and refreshes
 * the DOM at 4 Hz (or immediately on a >50 ms stutter spike).
 */

export const FPS_RING_SIZE = 60;
export const STUTTER_THRESHOLD_MS = 50; // < 20 FPS
const MAX_TRACKED_DT_MS = 2000; // ignore long background-tab sleeps
const UI_REFRESH_INTERVAL_MS = 250;
const STUTTER_FLASH_MS = 3000;
const STORAGE_KEY = 'masmorra_fps';

export interface FpsSnapshot {
  fps: number;
  avgMs: number;
  minFps: number;
  maxMs: number;
  stutters: number;
  lastStutterMs: number;
  lastStutterAt: number;
  sampleCount: number;
  head: number;
}

export interface FpsTracker {
  readonly samples: Float32Array;
  push(ts: number): number;
  snapshot(): FpsSnapshot;
  reset(): void;
}

/** Pure, zero-allocation frame-time ring buffer + stutter counter (unit-testable). */
export function createFpsTracker(size = FPS_RING_SIZE): FpsTracker {
  const samples = new Float32Array(size);
  let lastTs = -1;
  let head = 0;
  let sampleCount = 0;
  let stutters = 0;
  let lastStutterMs = 0;
  let lastStutterAt = -Infinity;

  return {
    samples,
    push(ts: number): number {
      if (lastTs < 0) {
        lastTs = ts;
        return 0;
      }
      const dt = ts - lastTs;
      lastTs = ts;
      if (dt <= 0 || dt > MAX_TRACKED_DT_MS) return 0;

      samples[head] = dt;
      head = (head + 1) % size;
      if (sampleCount < size) sampleCount++;

      if (dt >= STUTTER_THRESHOLD_MS) {
        stutters++;
        lastStutterMs = dt;
        lastStutterAt = ts;
      }
      return dt;
    },
    snapshot(): FpsSnapshot {
      if (sampleCount === 0) {
        return { fps: 0, avgMs: 0, minFps: 0, maxMs: 0, stutters, lastStutterMs, lastStutterAt, sampleCount: 0, head };
      }
      let sum = 0;
      let maxMs = 0;
      for (let i = 0; i < sampleCount; i++) {
        const v = samples[i];
        sum += v;
        if (v > maxMs) maxMs = v;
      }
      const avgMs = sum / sampleCount;
      return {
        fps: avgMs > 0 ? Math.round(1000 / avgMs) : 0,
        avgMs,
        minFps: maxMs > 0 ? Math.max(1, Math.round(1000 / maxMs)) : 0,
        maxMs,
        stutters,
        lastStutterMs,
        lastStutterAt,
        sampleCount,
        head,
      };
    },
    reset(): void {
      samples.fill(0);
      head = 0;
      sampleCount = 0;
      stutters = 0;
      lastStutterMs = 0;
      lastStutterAt = -Infinity;
    },
  };
}

interface Town3DDebugHandle {
  info: () => { calls: number; triangles: number; geometries: number; textures: number; camMode: string } | null;
  setCamera: (mode: 'persp34' | 'persp26' | 'ortho') => void;
}

const tracker = createFpsTracker();
let visible = readInitialVisibility();
let expanded = false;
let lastUiUpdate = -Infinity;

let rootEl: HTMLDivElement | null = null;
let dotEl: HTMLSpanElement | null = null;
let fpsTextEl: HTMLSpanElement | null = null;
let alertEl: HTMLSpanElement | null = null;
let detailsEl: HTMLDivElement | null = null;
let statsLineEl: HTMLDivElement | null = null;
let gpuLineEl: HTMLDivElement | null = null;
let camBarEl: HTMLDivElement | null = null;
let sparkCtx: CanvasRenderingContext2D | null = null;

function readInitialVisibility(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return localStorage.getItem(STORAGE_KEY) !== '0';
  } catch {
    return true;
  }
}

function getTown3DHandle(): Town3DDebugHandle | null {
  if (typeof window === 'undefined') return null;
  const h = (window as unknown as { __town3d?: Town3DDebugHandle }).__town3d;
  return h && typeof h.info === 'function' ? h : null;
}

function fpsColor(fps: number): string {
  if (fps >= 50) return '#6ee7b7';
  if (fps >= 30) return '#fbbf24';
  return '#f87171';
}

function ensureOverlay(): void {
  if (rootEl || typeof document === 'undefined' || !document.body) return;

  const root = document.createElement('div');
  root.id = 'fps-meter';
  root.style.cssText = [
    'position:fixed',
    'top:6px',
    'left:50%',
    'transform:translateX(-50%)',
    'z-index:9500',
    'font:700 11px/1.25 ui-monospace,SFMono-Regular,Menlo,monospace',
    'font-variant-numeric:tabular-nums',
    'color:#eef4ff',
    'background:rgba(12,16,26,0.82)',
    'border:1px solid rgba(255,255,255,0.16)',
    'border-radius:10px',
    'padding:4px 8px',
    'backdrop-filter:blur(6px)',
    'box-shadow:0 4px 14px rgba(0,0,0,0.4)',
    'user-select:none',
    'pointer-events:auto',
    'display:' + (visible ? 'flex' : 'none'),
    'flex-direction:column',
    'gap:4px',
  ].join(';');

  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;align-items:center;gap:6px;cursor:pointer;white-space:nowrap';
  bar.title = 'Clique para expandir gráfico e câmera · F2 oculta/mostra';

  const dot = document.createElement('span');
  dot.style.cssText = 'width:7px;height:7px;border-radius:50%;background:#6ee7b7;flex:0 0 auto';

  const fpsText = document.createElement('span');
  fpsText.textContent = '-- FPS';

  const alert = document.createElement('span');
  alert.style.cssText = 'display:none;background:#dc2626;color:#fff;padding:1px 5px;border-radius:5px;font-size:10px';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = '×';
  closeBtn.title = 'Ocultar contador (F2)';
  closeBtn.style.cssText = 'background:none;border:none;color:rgba(255,255,255,0.6);cursor:pointer;padding:0 2px;font:700 13px/1 sans-serif';
  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setFpsMeterVisible(false);
  });

  bar.append(dot, fpsText, alert, closeBtn);
  bar.addEventListener('click', () => {
    expanded = !expanded;
    if (detailsEl) detailsEl.style.display = expanded ? 'flex' : 'none';
    lastUiUpdate = -Infinity;
  });

  const details = document.createElement('div');
  details.style.cssText = 'display:none;flex-direction:column;gap:4px;border-top:1px solid rgba(255,255,255,0.12);padding-top:4px;min-width:196px';

  const sparkRow = document.createElement('div');
  sparkRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px';

  const spark = document.createElement('canvas');
  spark.width = 120;
  spark.height = 28;
  spark.style.cssText = 'width:120px;height:28px;border-radius:4px;background:rgba(0,0,0,0.45);display:block';
  sparkCtx = spark.getContext('2d');

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.textContent = 'Zerar';
  resetBtn.style.cssText = 'background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:#e2e8f0;border-radius:5px;padding:2px 6px;font:700 10px/1.2 sans-serif;cursor:pointer';
  resetBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    tracker.reset();
    lastUiUpdate = -Infinity;
  });

  sparkRow.append(spark, resetBtn);

  const statsLine = document.createElement('div');
  statsLine.style.cssText = 'color:#cbd5e1;font-size:10px;white-space:nowrap';

  const gpuLine = document.createElement('div');
  gpuLine.style.cssText = 'color:#94a3b8;font-size:10px;white-space:nowrap;display:none';

  const camBar = document.createElement('div');
  camBar.style.cssText = 'display:none;align-items:center;gap:4px;padding-top:2px';
  const camLabel = document.createElement('span');
  camLabel.textContent = 'Câm:';
  camLabel.style.cssText = 'color:#94a3b8;font-size:10px';
  camBar.appendChild(camLabel);

  const camModes: Array<{ id: 'persp34' | 'persp26' | 'ortho'; label: string }> = [
    { id: 'persp34', label: '34°' },
    { id: 'persp26', label: '26°' },
    { id: 'ortho', label: 'Ortho' },
  ];
  for (const m of camModes) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.cam = m.id;
    b.textContent = m.label;
    b.style.cssText = 'background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:#e2e8f0;border-radius:4px;padding:1px 6px;font:700 10px/1.3 sans-serif;cursor:pointer';
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      getTown3DHandle()?.setCamera(m.id);
      lastUiUpdate = -Infinity;
    });
    camBar.appendChild(b);
  }

  details.append(sparkRow, statsLine, gpuLine, camBar);
  root.append(bar, details);
  document.body.appendChild(root);

  rootEl = root;
  dotEl = dot;
  fpsTextEl = fpsText;
  alertEl = alert;
  detailsEl = details;
  statsLineEl = statsLine;
  gpuLineEl = gpuLine;
  camBarEl = camBar;
}

function drawSparkline(snap: FpsSnapshot): void {
  if (!sparkCtx) return;
  const ctx = sparkCtx;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.clearRect(0, 0, W, H);

  // Reference lines: 16.7ms (60 FPS) & 33.3ms (30 FPS) on a 0..66ms scale
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, Math.round(H - (16.7 / 66) * H), W, 1);
  ctx.fillRect(0, Math.round(H - (33.3 / 66) * H), W, 1);

  const count = snap.sampleCount;
  if (count === 0) return;
  const n = tracker.samples.length;
  const start = count < n ? 0 : snap.head;
  const barW = W / n;

  for (let i = 0; i < count; i++) {
    const ms = tracker.samples[(start + i) % n];
    const clamped = Math.min(66, ms);
    const barH = Math.max(1, Math.round((clamped / 66) * H));
    ctx.fillStyle = ms <= 20 ? '#6ee7b7' : ms <= 34 ? '#fbbf24' : '#f87171';
    ctx.fillRect(Math.floor(i * barW), H - barH, Math.max(1, Math.ceil(barW) - 1), barH);
  }
}

function refreshOverlay(ts: number): void {
  if (!visible || !rootEl || !fpsTextEl || !dotEl || !alertEl) return;
  const snap = tracker.snapshot();
  if (snap.sampleCount === 0) return;

  const col = fpsColor(snap.fps);
  dotEl.style.background = col;
  fpsTextEl.style.color = col;
  fpsTextEl.textContent = `${snap.fps} FPS · ${snap.avgMs.toFixed(0)}ms` + (snap.stutters > 0 ? ` · ${snap.stutters}⚠` : '');

  const recentStutter = ts - snap.lastStutterAt <= STUTTER_FLASH_MS;
  if (recentStutter) {
    alertEl.style.display = '';
    alertEl.textContent = `TRAVOU ${Math.round(snap.lastStutterMs)}ms`;
  } else if (alertEl.style.display !== 'none') {
    alertEl.style.display = 'none';
  }

  if (expanded && statsLineEl && gpuLineEl && camBarEl) {
    drawSparkline(snap);
    statsLineEl.textContent = `min ${snap.minFps} FPS · pico ${Math.round(snap.maxMs)}ms · travadas ${snap.stutters}`;
    const info = getTown3DHandle()?.info() ?? null;
    if (info) {
      gpuLineEl.style.display = '';
      gpuLineEl.textContent = `3D: ${info.calls} calls · ${(info.triangles / 1000).toFixed(1)}k tris · ${info.textures} tex`;
      camBarEl.style.display = 'flex';
      for (const btn of camBarEl.querySelectorAll<HTMLButtonElement>('button[data-cam]')) {
        const active = btn.dataset.cam === info.camMode;
        btn.style.background = active ? '#2563eb' : 'rgba(255,255,255,0.1)';
        btn.style.borderColor = active ? '#60a5fa' : 'rgba(255,255,255,0.2)';
      }
    } else {
      gpuLineEl.style.display = 'none';
      camBarEl.style.display = 'none';
    }
  }
}

/** Records one requestAnimationFrame timestamp and updates the HUD pill at 4 Hz. */
export function recordFpsFrame(ts: number): void {
  const dt = tracker.push(ts);
  if (!visible) return;
  ensureOverlay();
  if (dt >= STUTTER_THRESHOLD_MS || ts - lastUiUpdate >= UI_REFRESH_INTERVAL_MS) {
    lastUiUpdate = ts;
    refreshOverlay(ts);
  }
}

export function isFpsMeterVisible(): boolean {
  return visible;
}

export function setFpsMeterVisible(next: boolean): void {
  visible = next;
  try {
    localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
  } catch {
    // ignore storage errors
  }
  if (next) ensureOverlay();
  if (rootEl) rootEl.style.display = next ? 'flex' : 'none';
  lastUiUpdate = -Infinity;
}

export function toggleFpsMeter(): boolean {
  setFpsMeterVisible(!visible);
  return visible;
}
