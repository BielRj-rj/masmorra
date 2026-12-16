import {
  analyzeSpriteQuality,
  buildGodotPaperDollTscn,
  buildGodotPbrMaterialTres,
  buildGodotSceneLayoutTscn,
  buildGodotSpriteFramesTres,
  generatePbrMaps,
  packFramesToSheet,
  removeBackgroundBFS,
  dissolveGlowFringe,
  estimateBackgroundTolerance,
  measureOvercut,
  sliceToAlignedFrames,
} from './sprite-ops.js';
import { RelightRenderer } from './pbr-relight.js';

const $ = (id) => document.getElementById(id);

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.hidden = true; }, 3400);
}

function loadImageFromUrl(url) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('Falha ao carregar imagem: ' + url));
    im.src = url;
  });
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });
}

function downloadDataUrl(dataUrl, filename) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

function downloadText(text, filename) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  downloadDataUrl(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function switchTab(tabId) {
  document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === 'tab-' + tabId));
  if (tabId === 'bible') refreshStudioPacks();
}

function getApiSettings() {
  return {
    apiKey: $('apiKeyInput').value.trim(),
    model: $('modelSelect').value,
  };
}

// Salva/carrega chave localmente (nunca enviada pro Git)
$('apiKeyInput').value = localStorage.getItem('masmorra_gemini_key') || '';
$('apiKeyInput').addEventListener('change', () => {
  localStorage.setItem('masmorra_gemini_key', $('apiKeyInput').value.trim());
});

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

function wireDropzone(dropId, fileInputId, onDataUrl) {
  const dz = $(dropId), fi = $(fileInputId);
  dz.addEventListener('click', () => fi.click());
  dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.style.borderColor = '#3b82f6'; });
  dz.addEventListener('dragleave', () => { dz.style.borderColor = ''; });
  dz.addEventListener('drop', async (e) => {
    e.preventDefault(); dz.style.borderColor = '';
    const f = e.dataTransfer?.files?.[0];
    if (f) onDataUrl(await fileToDataUrl(f), f.name);
  });
  fi.addEventListener('change', async () => {
    const f = fi.files?.[0];
    if (f) onDataUrl(await fileToDataUrl(f), f.name);
  });
}

/* =========================================================================
 * STYLE BIBLE GLOBAL (Aba 5 — garante coerência de estilo em todas as abas)
 * ========================================================================= */
const BIBLE_PRESETS = {
  hd2d_drakantos: {
    camera: '2.5D top-down 3/4 RPG perspective (26-degree elevation, slightly looking down at shoulders and top of head)',
    proportions: 'compact heroic pixel-art RPG proportions (3.5 to 4 heads tall, readable silhouette matching Tiny Tileset / Drakantos)',
    rules: 'Crisp HD-2D pixel art with selective dark outline (#1a1626), 3-tone shading, rich saturated fantasy palette, ZERO blur, ZERO anti-aliasing halo, consistent top-left sunlight.',
  },
  hades_34: {
    camera: '2.5D top-down 3/4 RPG perspective (26-degree elevation, slightly looking down so character fits naturally on an isometric floor)',
    proportions: 'compact heroic stylized proportions (4.5 heads tall, expressive silhouette readable at game scale, sturdy boots)',
    rules: 'Hades / Wakfu stylized 2D action-fantasy, bold clean ink outlines (#15121d), crisp 2-tone graphic cel-shading, subtle cool rim light, NO pixelation, NO muddy gradients, NO ground shadow baked in.',
  },
  chibi_top: {
    camera: '2.5D angled 3/4 MMORPG perspective (Tales of Pirates / Ragnarok angle)',
    proportions: 'charming 3-head chibi heroic proportions, large expressive head and clear weapon silhouette',
    rules: 'Hand-painted vibrant 2D anime MMORPG style, clean dark-brown/navy lineart, bright cel-shading, warm fantasy colors, NO photorealism, NO ground shadow.',
  },
};

function loadStyleBible() {
  try {
    const saved = JSON.parse(localStorage.getItem('masmorra_style_bible') || 'null');
    if (saved) {
      $('biblePreset').value = saved.preset || 'hades_34';
      $('bibleCamera').value = saved.camera || BIBLE_PRESETS.hades_34.camera;
      $('bibleProportions').value = saved.proportions || BIBLE_PRESETS.hades_34.proportions;
      $('bibleRules').value = saved.rules || BIBLE_PRESETS.hades_34.rules;
      return;
    }
  } catch { /* ignore */ }
  applyBiblePreset('hd2d_drakantos');
}

function applyBiblePreset(key) {
  const p = BIBLE_PRESETS[key] || BIBLE_PRESETS.hd2d_drakantos;
  $('biblePreset').value = key;
  $('bibleCamera').value = p.camera;
  $('bibleProportions').value = p.proportions;
  $('bibleRules').value = p.rules;
}

function getStyleBiblePromptBlock() {
  return [
    `Art direction: ${$('bibleRules').value.trim()}`,
    `Camera perspective: ${$('bibleCamera').value.trim()}`,
    `Character proportions: ${$('bibleProportions').value.trim()}`,
  ].join('\n');
}

$('biblePreset').addEventListener('change', () => applyBiblePreset($('biblePreset').value));
$('bibleSaveBtn').addEventListener('click', () => {
  localStorage.setItem('masmorra_style_bible', JSON.stringify({
    preset: $('biblePreset').value,
    camera: $('bibleCamera').value.trim(),
    proportions: $('bibleProportions').value.trim(),
    rules: $('bibleRules').value.trim(),
  }));
  $('bibleStatus').textContent = 'Style Bible salva! Todos os prompts das Abas 1, 2 e 3 já usam estas regras.';
  toast('Style Bible salva!');
});
loadStyleBible();

// Boot: config, biblioteca de assets da Godot e fantasma LPC de referência
let lpcRefImg = null;
async function bootStudio() {
  try {
    const cfg = await fetch('/api/config').then((r) => r.json());
    if (cfg.hasEnvKey) {
      $('envBadge').textContent = '● GEMINI_API_KEY ativa (.env)';
      $('envBadge').className = 'pill ok';
    }
    const lib = await fetch('/api/library').then((r) => r.json());
    for (const selId of ['animLibrarySelect', 'rlLibrarySelect']) {
      const sel = $(selId);
      sel.innerHTML = '<option value="">Ou puxar da biblioteca Godot…</option>';
      for (const f of lib.files || []) {
        const opt = document.createElement('option');
        opt.value = '/godot-assets/' + encodeURI(f);
        opt.textContent = f;
        sel.appendChild(opt);
      }
    }
    lpcRefImg = await loadImageFromUrl('/godot-assets/sprites/guerreiro_walk.png').catch(() => null);
  } catch { /* ignore */ }
}
bootStudio();

/* =========================================================================
 * ABA 1: SPRITE ANIMATOR PRO (4 Direções + WASD + Comparador LPC + QC)
 * ========================================================================= */
const animState = {
  refDataUrl: null,
  rawSheetImg: null,
  frames: [],
  cols: 4,
  rows: 1,
  cellSize: 256,
  activeRow: -1, // -1 = todas, 0=up, 1=left, 2=down, 3=right
  activeIdx: 0,
  playing: true,
  lastTick: 0,
};

$('animPreset').addEventListener('change', () => {
  const [c, r] = $('animPreset').value.split('x').map(Number);
  $('animCols').value = String(c);
  $('animRows').value = String(r);
  if (r === 4) $('animDir').value = '4dir';
  if (animState.rawSheetImg) reprocessAnimSheet();
});

$('animCellSize').addEventListener('change', () => {
  $('animPixelArt').checked = Number($('animCellSize').value) <= 64;
  if (animState.rawSheetImg) reprocessAnimSheet();
});

function buildAnimatorPrompt() {
  const cols = Number($('animCols').value) || 4;
  const rows = Number($('animRows').value) || 1;
  const action = $('animAction').value;
  const dir = $('animDir').value;
  const bald = $('animBaldBase').checked;
  const extra = $('animExtra').value.trim();

  const actionDesc = {
    walk: `smooth looping ${cols}-frame RUN/WALK cycle with REAL alternating leg stride (contact -> down -> passing -> up) and opposite arm swing on every frame — NEVER static bouncing pose`,
    idle: `smooth looping ${cols}-frame IDLE breathing animation with subtle chest rise, slight weapon/cape sway and steady planted feet`,
    attack: `snappy ${cols}-frame ARPG ATTACK cycle (anticipation wind-up -> wide dynamic slash/cast with motion smear arc -> impact follow-through -> recovery)`,
    dash: `dynamic ${cols}-frame FORWARD DASH / DODGE animation leaning low with directional motion energy streak`,
    cast: `expressive ${cols}-frame MAGICAL AURA CAST animation (gather aura -> raise weapon/hands -> energy burst -> recover)`,
  }[action];

  const rowDesc = rows === 4
    ? `4 rows for all 4 RPG directions in EXACT row order: Row 1 = BACK (facing UP), Row 2 = LEFT profile, Row 3 = FRONT (facing DOWN), Row 4 = RIGHT profile. Each row has ${cols} sequential animation frames.`
    : `1 horizontal row of ${cols} sequential animation frames facing ${dir === 'front' ? 'front 3/4' : dir === 'back' ? 'back view' : 'right side profile'}.`;

  return [
    `Generate a production-ready game sprite sheet matching the exact character identity and palette of the reference image.`,
    getStyleBiblePromptBlock(),
    bald ? 'MODULAR BASE REQUIREMENT: Draw the character completely BALD (no hair) wearing only a simple neutral fitted undergarment/tunic so modular hair, helms and armor layers can be fitted cleanly on top.' : '',
    `Animation: ${actionDesc}.`,
    `Layout: ${rowDesc}`,
    extra ? `Extra details: ${extra}.` : '',
    `CRITICAL TECHNICAL RULES: Evenly spaced ${cols}x${rows} grid on a solid flat dark-slate background (#1e2433), generous margin inside every cell so limbs/weapons NEVER cross into neighboring cells, identical character height across ALL frames and directions, feet aligned on the same horizontal baseline, NO text, NO numbers, NO grid borders, NO baked ground shadow.`,
  ].filter(Boolean).join('\n');
}

wireDropzone('animRefDrop', 'animRefFile', (url, name) => {
  animState.refDataUrl = url;
  $('animRefPreview').src = url;
  $('animRefPreview').hidden = false;
  $('animRefLabel').textContent = name || 'Referência carregada';
});

async function loadImageIntoAnimator(url, label) {
  const im = await loadImageFromUrl(url);
  const c = document.createElement('canvas');
  c.width = im.width; c.height = im.height;
  c.getContext('2d').drawImage(im, 0, 0);
  const dataUrl = c.toDataURL('image/png');
  animState.refDataUrl = dataUrl;
  $('animRefPreview').src = dataUrl;
  $('animRefPreview').hidden = false;
  $('animRefLabel').textContent = label || url.split('/').pop();
  animState.rawSheetImg = im;

  // Auto-detecta padrão 4 direções (como guerreiro_walk.png 576×256 = 9×4 ou guerreiro_atk.png 384×256 = 6×4)
  if (im.height === 256 && im.width % 64 === 0 && im.width >= 256 && url.includes('/sprites/')) {
    $('animRows').value = '4';
    $('animCols').value = String(im.width / 64);
    $('animCellSize').value = '64';
    $('animPixelArt').checked = true;
    $('animRemoveBg').checked = false; // já é PNG transparente!
    setActiveRow(2); // começa olhando pra frente
  } else {
    $('animRows').value = '1';
    $('animCols').value = String(im.width >= im.height * 3 ? Math.round(im.width / im.height) : 4);
    $('animRemoveBg').checked = true;
    setActiveRow(-1);
  }
  reprocessAnimSheet();
}

$('animLoadLibBtn').addEventListener('click', async () => {
  const url = $('animLibrarySelect').value;
  if (!url) return;
  await loadImageIntoAnimator(url, url.split('/').pop());
});

$('animSheetFile').addEventListener('change', async () => {
  const f = $('animSheetFile').files?.[0];
  if (!f) return;
  animState.rawSheetImg = await loadImageFromUrl(await fileToDataUrl(f));
  reprocessAnimSheet();
});

$('animCopyPromptBtn').addEventListener('click', async () => {
  await navigator.clipboard.writeText(buildAnimatorPrompt());
  toast('Prompt calibrado com a Style Bible copiado!');
});

$('animGenerateBtn').addEventListener('click', async () => {
  const btn = $('animGenerateBtn');
  btn.disabled = true;
  $('animStatus').textContent = 'Gerando spritesheet com Nano Banana…';
  try {
    const { apiKey, model } = getApiSettings();
    const res = await fetch('/api/gemini-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey, model, prompt: buildAnimatorPrompt(), referenceBase64: animState.refDataUrl }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erro ao gerar');
    animState.rawSheetImg = await loadImageFromUrl(data.imageDataUrl);
    reprocessAnimSheet();
    $('animStatus').textContent = `Gerado com ${data.model}! Confira o QC e as 4 direções antes de exportar.`;
    toast('Spritesheet gerado com Nano Banana!');
  } catch (err) {
    $('animStatus').textContent = 'Erro: ' + err.message;
    toast(err.message);
  } finally {
    btn.disabled = false;
  }
});

function setActiveRow(row) {
  animState.activeRow = row;
  document.querySelectorAll('.dir-btn').forEach((b) => {
    b.classList.toggle('active-toggle', Number(b.dataset.row) === row);
  });
  const indices = getPlayableIndices();
  if (indices.length && !indices.includes(animState.activeIdx)) {
    animState.activeIdx = indices[0];
  }
}

document.querySelectorAll('.dir-btn').forEach((b) => {
  b.addEventListener('click', () => setActiveRow(Number(b.dataset.row)));
});

// Controle WASD ao vivo para testar direções no palco da Aba 1!
window.addEventListener('keydown', (e) => {
  if (!$('tab-animator').classList.contains('active')) return;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
  if (animState.rows < 4) return;
  const k = e.key.toLowerCase();
  if (k === 'w' || k === 'arrowup') setActiveRow(0);
  else if (k === 'a' || k === 'arrowleft') setActiveRow(1);
  else if (k === 's' || k === 'arrowdown') setActiveRow(2);
  else if (k === 'd' || k === 'arrowright') setActiveRow(3);
});

function getPlayableIndices() {
  if (!animState.frames.length) return [];
  if (animState.activeRow < 0 || animState.rows <= 1) {
    return animState.frames.map((_, i) => i);
  }
  const r = Math.min(animState.activeRow, animState.rows - 1);
  const out = [];
  for (let c = 0; c < animState.cols; c++) {
    const idx = r * animState.cols + c;
    if (idx < animState.frames.length) out.push(idx);
  }
  return out.length ? out : [0];
}

/** Backdrop trapped inside a pose (px²); smaller patches are treated as sprite shading. */
const ENCLOSED_BACKGROUND_MIN_AREA = 60;

function reprocessAnimSheet() {
  if (!animState.rawSheetImg) return;
  const im = animState.rawSheetImg;
  const work = document.createElement('canvas');
  work.width = im.width; work.height = im.height;
  const wctx = work.getContext('2d');
  wctx.drawImage(im, 0, 0);

  let overcut = 0;
  if ($('animRemoveBg').checked) {
    const source = wctx.getImageData(0, 0, work.width, work.height);
    if ($('animAutoTol').checked) {
      $('animTol').value = String(estimateBackgroundTolerance(source));
      $('animTolVal').textContent = $('animTol').value;
    }
    const tol = Number($('animTol').value);
    const feather = Number($('animFeather').value);
    const defringe = Number($('animDefringe').value);
    const cut = removeBackgroundBFS(source, tol, feather, null, defringe, ENCLOSED_BACKGROUND_MIN_AREA);
    overcut = measureOvercut(source, cut);
    const cleaned = $('animGlow').checked ? dissolveGlowFringe(source, cut) : cut;
    wctx.putImageData(cleaned, 0, 0);
  }

  const cols = Math.max(1, Number($('animCols').value) || 4);
  const rows = Math.max(1, Number($('animRows').value) || 1);
  const cellSize = Number($('animCellSize').value) || 256;
  animState.cols = cols;
  animState.rows = rows;
  animState.cellSize = cellSize;
  animState.frames = sliceToAlignedFrames(
    work, cols, rows, cellSize,
    $('animAlignFeet').checked,
    $('animPixelArt').checked,
    { cleanSpill: $('animCleanSpill').checked, outlinePx: Number($('animOutline').value) || 0, keepCellAnchor: $('animKeepAnchor').checked },
  );
  animState.activeIdx = getPlayableIndices()[0] || 0;
  renderAnimStrip();

  const qc = analyzeSpriteQuality(animState.frames, cellSize, rows, cols, overcut);
  const gradeLetter = qc.grade[0];
  $('animQcGrade').textContent = `QC ${qc.score}/100 · ${qc.grade}`;
  $('animQcGrade').className = `qc-badge qc-${gradeLetter}`;
  $('animQcText').textContent = qc.issues.length ? qc.issues.join(' • ') : `${cols}×${rows} (${cellSize}px) · Zero halos, sem vazamento, altura uniforme!`;
  $('animStatus').textContent = `${animState.frames.length} quadros prontos (${cols} col × ${rows} lin, ${cellSize}×${cellSize}px).`;
}

function renderAnimStrip() {
  const strip = $('animFrameStrip');
  strip.innerHTML = '';
  const dirLabels = ['↑', '←', '↓', '→'];
  animState.frames.forEach((f, idx) => {
    const wrap = document.createElement('div');
    wrap.className = 'frame-thumb' + (idx === animState.activeIdx ? ' active' : '');
    const mini = document.createElement('canvas');
    mini.width = 86; mini.height = 86;
    const mctx = mini.getContext('2d');
    mctx.imageSmoothingEnabled = !$('animPixelArt').checked;
    if (f.flipH) { mctx.translate(86, 0); mctx.scale(-1, 1); }
    mctx.drawImage(f.canvas, 0, 0, 86, 86);
    const sm = document.createElement('small');
    const tag = animState.rows === 4 ? `${dirLabels[f.row] || ''}#${f.col + 1}` : `#${idx + 1}`;
    sm.textContent = tag;
    wrap.append(mini, sm);
    wrap.addEventListener('click', () => {
      animState.activeIdx = idx;
      $('animActiveIdx').textContent = tag;
      $('animOffX').value = String(f.dx || 0);
      $('animOffY').value = String(f.dy || 0);
      renderAnimStrip();
    });
    strip.appendChild(wrap);
  });
}

for (const [id, valId] of [
  ['animTol', 'animTolVal'],
  ['animFeather', 'animFeatherVal'],
  ['animDefringe', 'animDefringeVal'],
  ['animOutline', 'animOutlineVal'],
  ['animFps', 'animFpsVal'],
]) {
  $(id).addEventListener('input', () => { $(valId).textContent = $(id).value; });
}
// Moving the slider by hand means the user wants that exact value.
$('animTol').addEventListener('input', () => { $('animAutoTol').checked = false; });
$('animReprocessBtn').addEventListener('click', reprocessAnimSheet);
$('animPlayBtn').addEventListener('click', () => {
  animState.playing = !animState.playing;
  $('animPlayBtn').textContent = animState.playing ? '⏸ Pausar' : '▶ Tocar';
});
$('animOffX').addEventListener('input', () => {
  const f = animState.frames[animState.activeIdx];
  if (f) f.dx = Number($('animOffX').value) || 0;
});
$('animOffY').addEventListener('input', () => {
  const f = animState.frames[animState.activeIdx];
  if (f) f.dy = Number($('animOffY').value) || 0;
});
$('animFlipFrameBtn').addEventListener('click', () => {
  const f = animState.frames[animState.activeIdx];
  if (!f) return;
  f.flipH = !f.flipH;
  renderAnimStrip();
});
$('animDupFrameBtn').addEventListener('click', () => {
  const f = animState.frames[animState.activeIdx];
  if (!f) return;
  const copy = document.createElement('canvas');
  copy.width = f.canvas.width; copy.height = f.canvas.height;
  copy.getContext('2d').drawImage(f.canvas, 0, 0);
  animState.frames.splice(animState.activeIdx + 1, 0, { ...f, canvas: copy });
  renderAnimStrip();
});
$('animDelFrameBtn').addEventListener('click', () => {
  if (animState.frames.length <= 1) return toast('Precisa sobrar ao menos 1 quadro.');
  animState.frames.splice(animState.activeIdx, 1);
  animState.activeIdx = Math.max(0, animState.activeIdx - 1);
  renderAnimStrip();
});
document.querySelectorAll('.bg-sw').forEach((b) => {
  b.addEventListener('click', () => {
    document.querySelectorAll('.bg-sw').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    $('animStageWrap').className = 'canvas-stage bg-' + b.dataset.bg;
  });
});

function buildCurrentAnimExports() {
  const name = ($('animPackName').value || 'sprite_pack').trim();
  const folder = name.toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
  const rows = animState.rows === 4 && animState.frames.length >= 4 ? 4 : 1;
  const cols = rows === 4 ? Math.ceil(animState.frames.length / 4) : animState.frames.length;
  const sheet = packFramesToSheet(animState.frames, animState.cellSize, cols, rows);
  const fps = Number($('animFps').value);
  const tres = buildGodotSpriteFramesTres(
    $('animAction').value,
    animState.frames.length,
    animState.cellSize,
    fps,
    `res://assets/studio/${folder}/sheet.png`,
    rows,
  );
  const meta = JSON.stringify({
    name, action: $('animAction').value, cellSize: animState.cellSize, cols, rows, frameCount: animState.frames.length, fps,
  }, null, 2);
  return { name, folder, sheet, tres, meta };
}

$('animDownloadPngBtn').addEventListener('click', () => {
  if (!animState.frames.length) return toast('Processe os frames primeiro.');
  const { name, sheet } = buildCurrentAnimExports();
  downloadDataUrl(sheet.toDataURL('image/png'), name + '.png');
});
$('animDownloadJsonBtn').addEventListener('click', () => {
  if (!animState.frames.length) return toast('Processe os frames primeiro.');
  const { name, meta } = buildCurrentAnimExports();
  downloadText(meta, name + '.json');
});
$('animDownloadTresBtn').addEventListener('click', () => {
  if (!animState.frames.length) return toast('Processe os frames primeiro.');
  const { name, tres } = buildCurrentAnimExports();
  downloadText(tres, name + '.tres');
});
$('animSendToPbrBtn').addEventListener('click', async () => {
  if (!animState.frames.length) return toast('Processe os frames primeiro.');
  const cur = animState.frames[animState.activeIdx] || animState.frames[0];
  rlState.srcImg = await loadImageFromUrl(cur.canvas.toDataURL('image/png'));
  $('rlRefLabel').textContent = ($('animPackName').value || 'sprite') + ' (da Aba 1)';
  switchTab('relight');
  rebuildPbrMaps();
  toast('Sprite enviado para o Relight 3D PBR!');
});
$('animExportGodotBtn').addEventListener('click', async () => {
  if (!animState.frames.length) return toast('Processe os frames primeiro.');
  const { folder, sheet, tres, meta } = buildCurrentAnimExports();
  const res = await fetch('/api/export-godot', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      folder,
      files: [
        { name: 'sheet.png', dataUrl: sheet.toDataURL('image/png') },
        { name: 'frames.tres', text: tres },
        { name: 'manifest.json', text: meta },
      ],
    }),
  });
  const data = await res.json();
  if (!res.ok) return toast(data.error || 'Erro ao exportar');
  toast(`Salvo na Godot: client-godot/assets/studio/${folder}/`);
  $('animStatus').textContent = 'Exportado: ' + data.files.join(', ');
});

/* =========================================================================
 * ABA 2: PAPER-DOLL & RIG 2D MODULAR (Vídeo 1 — Corpo Careca + Ossos 60 FPS)
 * ========================================================================= */
const pdState = {
  refDataUrl: null,
  layers: [], // { name, canvas, visible, dx, dy, scale, z, bone }
  selectedIdx: 0,
  animMode: 'idle', // idle | run | attack
  dragging: false,
  dragLast: null,
};

const PD_BODY_SPEC = [
  { name: '1_cape_back', bone: 'cape', dy: 6, z: 1 },
  { name: '2_leg_back', bone: 'legL', dy: 72, z: 2 },
  { name: '3_leg_front', bone: 'legR', dy: 72, z: 3 },
  { name: '4_torso_neutral', bone: 'torso', dy: 0, z: 4 },
  { name: '5_arm_back', bone: 'armL', dy: 2, z: 5 },
  { name: '6_arm_front', bone: 'armR', dy: 2, z: 7 },
];
const PD_FACE_SPEC = [
  { name: '7_head_bald', bone: 'head', dy: -66, z: 6 },
  { name: '8_eyes_open', bone: 'eyes', dy: -66, z: 8 },
  { name: '9_hair_or_helm', bone: 'head', dy: -74, z: 9 },
  { name: '10_armor_chest', bone: 'torso', dy: -2, z: 6 },
  { name: '11_weapon_hand', bone: 'weapon', dy: 12, z: 10 },
  { name: '12_shoulder_pad', bone: 'armR', dy: -16, z: 11 },
];

function buildPdBodyPrompt() {
  return [
    `Decompose the reference character into 6 cleanly separated 2D SKELETAL RIG body parts arranged in a 3-column x 2-row grid on a plain solid dark-slate background (#1e2433), NO text labels, NO grid lines, generous margin around every part:`,
    getStyleBiblePromptBlock(),
    `Top row: (1) back cape/cloak only, (2) left leg + boot detached at hip, (3) right leg + boot detached at hip.`,
    `Bottom row: (4) neutral fitted torso + pelvis WITHOUT arms and WITHOUT head, (5) left arm detached at shoulder, (6) right arm detached at shoulder.`,
    `Each part must be 100% isolated inside its cell so nothing overlaps neighboring cells.`,
  ].join('\n');
}

function buildPdFacePrompt() {
  return [
    `Decompose the character's modular HEAD & GEAR slots into 6 cleanly separated 2D SKELETAL RIG parts arranged in a 3-column x 2-row grid on a plain solid dark-slate background (#1e2433), NO text labels, NO grid lines, generous margin around every part:`,
    getStyleBiblePromptBlock(),
    `Top row: (1) COMPLETELY BALD empty head without hair and without eyes, (2) pair of expressive eyes only, (3) interchangeable hair OR helmet piece fitted to the head angle.`,
    `Bottom row: (4) interchangeable chest armor/tunic piece fitted to the torso angle, (5) main weapon held upright/angled cleanly with ZERO background halo, (6) matching shoulder pauldron.`,
  ].join('\n');
}

wireDropzone('pdRefDrop', 'pdRefFile', (url, name) => {
  pdState.refDataUrl = url;
  $('pdRefPreview').src = url;
  $('pdRefPreview').hidden = false;
  $('pdRefLabel').textContent = name || 'Personagem carregado';
});

$('pdCopyBodyBtn').addEventListener('click', async () => { await navigator.clipboard.writeText(buildPdBodyPrompt()); toast('Prompt 1 (Corpo Careca Articulado) copiado!'); });
$('pdCopyFaceBtn').addEventListener('click', async () => { await navigator.clipboard.writeText(buildPdFacePrompt()); toast('Prompt 2 (Cabeça Careca + Gear) copiado!'); });
$('pdTol').addEventListener('input', () => { $('pdTolVal').textContent = $('pdTol').value; });

document.querySelectorAll('.pd-anim-btn').forEach((b) => {
  b.addEventListener('click', () => {
    pdState.animMode = b.dataset.anim;
    document.querySelectorAll('.pd-anim-btn').forEach((x) => x.classList.toggle('active-toggle', x === b));
  });
});

async function ingestPaperDollSheet(img, spec) {
  const work = document.createElement('canvas');
  work.width = img.width; work.height = img.height;
  const ctx = work.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const cleaned = removeBackgroundBFS(ctx.getImageData(0, 0, work.width, work.height), Number($('pdTol').value), 14, null, 2);
  ctx.putImageData(cleaned, 0, 0);
  const sliced = sliceToAlignedFrames(work, 3, 2, 220, false, false, { cleanSpill: true });
  const names = spec.map((s) => s.name);
  pdState.layers = pdState.layers.filter((l) => !names.includes(l.name));
  sliced.forEach((f, i) => {
    const s = spec[i] || { name: `layer_${i}`, bone: 'torso', dy: 0, z: i };
    pdState.layers.push({
      name: s.name,
      bone: s.bone,
      canvas: f.canvas,
      visible: true,
      dx: 0,
      dy: s.dy,
      scale: 1,
      z: s.z,
    });
  });
  pdState.layers.sort((a, b) => a.z - b.z);
  pdState.selectedIdx = 0;
  renderPdLayerRows();
  $('pdStatus').textContent = `${pdState.layers.length} partes articuladas prontas! Teste Idle / Correndo / Ataque ou arraste no palco.`;
}

async function generatePaperDoll(prompt, spec, btn) {
  if (!pdState.refDataUrl) return toast('Envie o personagem de referência primeiro.');
  btn.disabled = true;
  $('pdStatus').textContent = 'Decompondo partes articuladas com Nano Banana…';
  try {
    const { apiKey, model } = getApiSettings();
    const res = await fetch('/api/gemini-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey, model, prompt, referenceBase64: pdState.refDataUrl }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erro ao decompor');
    await ingestPaperDollSheet(await loadImageFromUrl(data.imageDataUrl), spec);
    toast('Partes do Rig extraídas com anti-halo!');
  } catch (err) {
    $('pdStatus').textContent = 'Erro: ' + err.message;
    toast(err.message);
  } finally {
    btn.disabled = false;
  }
}

$('pdGenBodyBtn').addEventListener('click', () => generatePaperDoll(buildPdBodyPrompt(), PD_BODY_SPEC, $('pdGenBodyBtn')));
$('pdGenFaceBtn').addEventListener('click', () => generatePaperDoll(buildPdFacePrompt(), PD_FACE_SPEC, $('pdGenFaceBtn')));
$('pdBodySheetFile').addEventListener('change', async () => {
  const f = $('pdBodySheetFile').files?.[0];
  if (f) await ingestPaperDollSheet(await loadImageFromUrl(await fileToDataUrl(f)), PD_BODY_SPEC);
});
$('pdFaceSheetFile').addEventListener('change', async () => {
  const f = $('pdFaceSheetFile').files?.[0];
  if (f) await ingestPaperDollSheet(await loadImageFromUrl(await fileToDataUrl(f)), PD_FACE_SPEC);
});

function renderPdLayerRows() {
  const box = $('pdLayerRows');
  box.innerHTML = '';
  pdState.layers.forEach((l, idx) => {
    const row = document.createElement('div');
    row.className = 'pd-row';
    if (idx === pdState.selectedIdx) row.style.border = '1px solid #fbbf24';
    row.addEventListener('click', () => { pdState.selectedIdx = idx; renderPdLayerRows(); });

    const chk = document.createElement('input');
    chk.type = 'checkbox'; chk.checked = l.visible;
    chk.addEventListener('click', (e) => e.stopPropagation());
    chk.addEventListener('change', () => { l.visible = chk.checked; });

    const img = document.createElement('img');
    img.src = l.canvas.toDataURL('image/png');

    const lbl = document.createElement('span');
    lbl.className = 'grow';
    lbl.textContent = l.name;

    const dxIn = document.createElement('input');
    dxIn.type = 'number'; dxIn.value = String(l.dx); dxIn.style.width = '48px'; dxIn.title = 'Offset X';
    dxIn.addEventListener('click', (e) => e.stopPropagation());
    dxIn.addEventListener('input', () => { l.dx = Number(dxIn.value) || 0; });

    const dyIn = document.createElement('input');
    dyIn.type = 'number'; dyIn.value = String(l.dy); dyIn.style.width = '48px'; dyIn.title = 'Offset Y';
    dyIn.addEventListener('click', (e) => e.stopPropagation());
    dyIn.addEventListener('input', () => { l.dy = Number(dyIn.value) || 0; });

    const scIn = document.createElement('input');
    scIn.type = 'number'; scIn.step = '0.05'; scIn.value = String(l.scale); scIn.style.width = '52px'; scIn.title = 'Escala';
    scIn.addEventListener('click', (e) => e.stopPropagation());
    scIn.addEventListener('input', () => { l.scale = Math.max(0.1, Number(scIn.value) || 1); });

    const swapLbl = document.createElement('label');
    swapLbl.className = 'btn sm';
    swapLbl.textContent = '📁';
    swapLbl.title = 'Trocar PNG desta camada (testar outro cabelo/armadura/arma!)';
    const swapIn = document.createElement('input');
    swapIn.type = 'file'; swapIn.accept = 'image/*'; swapIn.hidden = true;
    swapLbl.appendChild(swapIn);
    swapLbl.addEventListener('click', (e) => e.stopPropagation());
    swapIn.addEventListener('change', async () => {
      const f = swapIn.files?.[0];
      if (!f) return;
      const im = await loadImageFromUrl(await fileToDataUrl(f));
      const cv = document.createElement('canvas');
      cv.width = 220; cv.height = 220;
      const cctx = cv.getContext('2d');
      const sc = Math.min(200 / im.width, 200 / im.height);
      const nw = im.width * sc, nh = im.height * sc;
      cctx.drawImage(im, (220 - nw) / 2, (220 - nh) / 2, nw, nh);
      l.canvas = cv;
      renderPdLayerRows();
      toast(`Camada ${l.name} trocada!`);
    });

    row.append(chk, img, lbl, dxIn, dyIn, scIn, swapLbl);
    box.appendChild(row);
  });
}

// Arrastar camada selecionada direto no palco do Paper-Doll
$('pdCanvas').addEventListener('pointerdown', (e) => {
  if (!pdState.layers.length) return;
  pdState.dragging = true;
  pdState.dragLast = { x: e.clientX, y: e.clientY };
});
window.addEventListener('pointermove', (e) => {
  if (!pdState.dragging) return;
  const l = pdState.layers[pdState.selectedIdx];
  if (!l) return;
  l.dx = Math.round(l.dx + (e.clientX - pdState.dragLast.x));
  l.dy = Math.round(l.dy + (e.clientY - pdState.dragLast.y));
  pdState.dragLast = { x: e.clientX, y: e.clientY };
});
window.addEventListener('pointerup', () => {
  if (pdState.dragging) {
    pdState.dragging = false;
    renderPdLayerRows();
  }
});

$('pdExportGodotBtn').addEventListener('click', async () => {
  if (!pdState.layers.length) return toast('Decomponha ou importe as camadas primeiro.');
  const folder = ($('pdPackName').value || 'hero_paperdoll_rig').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
  const files = pdState.layers.map((l) => ({ name: `${l.name}.png`, dataUrl: l.canvas.toDataURL('image/png') }));
  files.push({
    name: 'layers.json',
    text: JSON.stringify(pdState.layers.map(({ name, bone, dx, dy, scale, z, visible }) => ({ name, bone, dx, dy, scale, z, visible })), null, 2),
  });
  files.push({
    name: 'paperdoll.tscn',
    text: buildGodotPaperDollTscn(`res://assets/studio/${folder}`, pdState.layers),
  });
  const res = await fetch('/api/export-godot', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ folder, files }),
  });
  const data = await res.json();
  if (!res.ok) return toast(data.error || 'Erro');
  toast(`Rig + paperdoll.tscn salvo em client-godot/assets/studio/${folder}/`);
  $('pdStatus').textContent = `${data.files.length} arquivos salvos (inclui paperdoll.tscn pronta!).`;
});

/* =========================================================================
 * ABA 3: SCENE-TO-GAME EXTRACTOR (Vídeo 2 + Godot Y-Sort .tscn)
 * ========================================================================= */
const scState = {
  img: null,
  dataUrl: null,
  cleanGroundUrl: null,
  boxes: [], // { label, kind, x0, y0, x1, y1 }
  extractedProps: [],
  dragStart: null,
};

$('scTol').addEventListener('input', () => { $('scTolVal').textContent = $('scTol').value; });

wireDropzone('scRefDrop', 'scRefFile', async (url, name) => {
  scState.dataUrl = url;
  scState.img = await loadImageFromUrl(url);
  scState.boxes = [];
  scState.extractedProps = [];
  $('scRefLabel').textContent = name || 'Cena carregada';
  renderScBoxList();
  drawSceneCanvas();
});

function renderScBoxList() {
  $('scBoxCount').textContent = String(scState.boxes.length);
  const box = $('scBoxList');
  box.innerHTML = '';
  scState.boxes.forEach((b, idx) => {
    const row = document.createElement('div');
    row.className = 'sc-box-row';
    const inp = document.createElement('input');
    inp.value = b.label;
    inp.addEventListener('input', () => { b.label = inp.value; drawSceneCanvas(); });
    const sel = document.createElement('select');
    for (const k of ['prop', 'building', 'tree', 'monster', 'character']) {
      const o = document.createElement('option');
      o.value = k; o.textContent = k;
      if (k === b.kind) o.selected = true;
      sel.appendChild(o);
    }
    sel.addEventListener('change', () => { b.kind = sel.value; });
    const del = document.createElement('button');
    del.className = 'btn sm danger'; del.textContent = '×';
    del.addEventListener('click', () => { scState.boxes.splice(idx, 1); renderScBoxList(); drawSceneCanvas(); });
    row.append(inp, sel, del);
    box.appendChild(row);
  });
}

function drawSceneCanvas(previewRect = null) {
  const cv = $('scCanvas');
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);
  if (!scState.img) return;
  ctx.drawImage(scState.img, 0, 0, cv.width, cv.height);

  for (const b of scState.boxes) {
    const x = b.x0 * cv.width, y = b.y0 * cv.height;
    const w = (b.x1 - b.x0) * cv.width, h = (b.y1 - b.y0) * cv.height;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = 'rgba(11,14,23,0.82)';
    ctx.fillRect(x, Math.max(0, y - 16), Math.max(66, b.label.length * 7), 16);
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 11px Inter, sans-serif';
    ctx.fillText(b.label, x + 4, Math.max(12, y - 4));
  }
  if (previewRect) {
    ctx.strokeStyle = '#38bdf8';
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(previewRect.x, previewRect.y, previewRect.w, previewRect.h);
    ctx.setLineDash([]);
  }
}

$('scCanvas').addEventListener('mousedown', (e) => {
  if (!scState.img) return;
  const r = $('scCanvas').getBoundingClientRect();
  scState.dragStart = { x: (e.clientX - r.left) * ($('scCanvas').width / r.width), y: (e.clientY - r.top) * ($('scCanvas').height / r.height) };
});
$('scCanvas').addEventListener('mousemove', (e) => {
  if (!scState.dragStart) return;
  const r = $('scCanvas').getBoundingClientRect();
  const cx = (e.clientX - r.left) * ($('scCanvas').width / r.width);
  const cy = (e.clientY - r.top) * ($('scCanvas').height / r.height);
  drawSceneCanvas({
    x: Math.min(scState.dragStart.x, cx), y: Math.min(scState.dragStart.y, cy),
    w: Math.abs(cx - scState.dragStart.x), h: Math.abs(cy - scState.dragStart.y),
  });
});
$('scCanvas').addEventListener('mouseup', (e) => {
  if (!scState.dragStart) return;
  const r = $('scCanvas').getBoundingClientRect();
  const cv = $('scCanvas');
  const cx = (e.clientX - r.left) * (cv.width / r.width);
  const cy = (e.clientY - r.top) * (cv.height / r.height);
  const x0 = Math.min(scState.dragStart.x, cx) / cv.width;
  const y0 = Math.min(scState.dragStart.y, cy) / cv.height;
  const x1 = Math.max(scState.dragStart.x, cx) / cv.width;
  const y1 = Math.max(scState.dragStart.y, cy) / cv.height;
  scState.dragStart = null;
  if (x1 - x0 > 0.02 && y1 - y0 > 0.02) {
    scState.boxes.push({ label: `prop_${scState.boxes.length + 1}`, kind: 'prop', x0, y0, x1, y1 });
    renderScBoxList();
  }
  drawSceneCanvas();
});

$('scClearBoxesBtn').addEventListener('click', () => { scState.boxes = []; renderScBoxList(); drawSceneCanvas(); });

$('scDetectBtn').addEventListener('click', async () => {
  if (!scState.dataUrl) return toast('Suba uma cena primeiro.');
  $('scDetectBtn').disabled = true;
  $('scStatus').textContent = 'Detectando objetos na cena com Gemini Vision…';
  try {
    const { apiKey } = getApiSettings();
    const res = await fetch('/api/gemini-vision', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey, imageBase64: scState.dataUrl }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erro na detecção');
    scState.boxes = (data.objects || []).map((o, idx) => ({
      label: String(o.label || `obj_${idx + 1}`),
      kind: String(o.kind || 'prop'),
      y0: (o.box?.[0] ?? 0) / 1000,
      x0: (o.box?.[1] ?? 0) / 1000,
      y1: (o.box?.[2] ?? 0) / 1000,
      x1: (o.box?.[3] ?? 0) / 1000,
    }));
    renderScBoxList();
    drawSceneCanvas();
    $('scStatus').textContent = `${scState.boxes.length} objetos detectados! Edite os nomes ou clique em Extrair Props.`;
  } catch (err) {
    $('scStatus').textContent = 'Erro: ' + err.message;
    toast(err.message);
  } finally {
    $('scDetectBtn').disabled = false;
  }
});

$('scCleanGroundBtn').addEventListener('click', async () => {
  if (!scState.dataUrl) return toast('Suba uma cena primeiro.');
  $('scCleanGroundBtn').disabled = true;
  $('scStatus').textContent = 'Reconstruindo chão limpo…';
  try {
    const { apiKey, model } = getApiSettings();
    const prompt = `Remove ALL characters, monsters, houses, trees, lamps, chests, rocks and props from this 2D game map scene, keeping ONLY the clean walkable terrain, grass, dirt paths, water and ground texture.\n${getStyleBiblePromptBlock()}`;
    const res = await fetch('/api/gemini-image', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey, model, prompt, referenceBase64: scState.dataUrl }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erro');
    scState.cleanGroundUrl = data.imageDataUrl;
    renderScenePropStrip();
    $('scStatus').textContent = 'Terreno base limpo reconstruído!';
    toast('Chão limpo gerado!');
  } catch (err) {
    $('scStatus').textContent = 'Erro: ' + err.message;
    toast(err.message);
  } finally {
    $('scCleanGroundBtn').disabled = false;
  }
});

$('scExtractBtn').addEventListener('click', () => {
  if (!scState.img || !scState.boxes.length) return toast('Detecte ou marque pelo menos 1 caixa na cena.');
  scState.extractedProps = [];
  const im = scState.img;
  const tol = Number($('scTol').value);
  for (const b of scState.boxes) {
    const sx = Math.floor(b.x0 * im.width), sy = Math.floor(b.y0 * im.height);
    const sw = Math.max(4, Math.floor((b.x1 - b.x0) * im.width));
    const sh = Math.max(4, Math.floor((b.y1 - b.y0) * im.height));
    const c = document.createElement('canvas');
    c.width = sw; c.height = sh;
    const ctx = c.getContext('2d');
    ctx.drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh);
    const cleaned = removeBackgroundBFS(ctx.getImageData(0, 0, sw, sh), tol, 12, null, 2);
    ctx.putImageData(cleaned, 0, 0);
    scState.extractedProps.push({
      label: b.label, kind: b.kind,
      dataUrl: c.toDataURL('image/png'),
      x: Number(((b.x0 + b.x1) / 2).toFixed(3)),
      y: Number(b.y1.toFixed(3)),
      w: sw, h: sh,
    });
  }
  renderScenePropStrip();
  $('scStatus').textContent = `${scState.extractedProps.length} props extraídos com anti-halo!`;
});

function renderScenePropStrip() {
  const strip = $('scPropStrip');
  strip.innerHTML = '';
  if (scState.cleanGroundUrl) {
    const d = document.createElement('div'); d.className = 'frame-thumb';
    d.innerHTML = `<img src="${scState.cleanGroundUrl}"><small>ground_clean.png</small>`;
    strip.appendChild(d);
  }
  for (const p of scState.extractedProps) {
    const d = document.createElement('div'); d.className = 'frame-thumb';
    d.innerHTML = `<img src="${p.dataUrl}"><small>${p.label}</small>`;
    strip.appendChild(d);
  }
}

$('scExportGodotBtn').addEventListener('click', async () => {
  if (!scState.extractedProps.length && !scState.cleanGroundUrl) return toast('Extraia props ou gere o chão limpo primeiro.');
  const folder = ($('scPackName').value || 'valdoria_scene').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
  const files = [];
  if (scState.cleanGroundUrl) files.push({ name: 'ground_clean.png', dataUrl: scState.cleanGroundUrl });
  const propMeta = scState.extractedProps.map((p, idx) => {
    const file = `${p.label.replace(/[^a-z0-9_-]+/gi, '_')}_${idx}.png`;
    files.push({ name: file, dataUrl: p.dataUrl });
    return { file, label: p.label, kind: p.kind, x: p.x, y: p.y, w: p.w, h: p.h };
  });
  files.push({
    name: 'scene_layout.json',
    text: JSON.stringify({ ground: scState.cleanGroundUrl ? 'ground_clean.png' : null, props: propMeta }, null, 2),
  });
  files.push({
    name: 'scene.tscn',
    text: buildGodotSceneLayoutTscn(`res://assets/studio/${folder}`, Boolean(scState.cleanGroundUrl), propMeta),
  });
  const res = await fetch('/api/export-godot', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ folder, files }),
  });
  const data = await res.json();
  if (!res.ok) return toast(data.error || 'Erro');
  toast(`Cena + scene.tscn (Y-Sort) salva em client-godot/assets/studio/${folder}/`);
  $('scStatus').textContent = `${data.files.length} arquivos salvos na Godot.`;
});

/* =========================================================================
 * ABA 4: 2D -> 3D PBR & RELIGHT PRO (Vídeo 4 — WebGL + Split + Rim + Parallax)
 * ========================================================================= */
const rlRenderer = new RelightRenderer($('rlGlCanvas'));
const rlState = {
  srcImg: null,
  albedoCanvas: null,
  normalCanvas: null,
  depthCanvas: null,
  roughCanvas: null,
  lx: 0.58,
  ly: 0.34,
  viewMode: 0,
  dragging: false,
};

function hexToRgb01(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}

function rebuildPbrMaps() {
  if (!rlState.srcImg) return;
  const im = rlState.srcImg;
  const maxSide = 640;
  const sc = Math.min(1, maxSide / Math.max(im.width, im.height));
  const w = Math.max(16, Math.round(im.width * sc));
  const h = Math.max(16, Math.round(im.height * sc));

  const alb = document.createElement('canvas');
  alb.width = w; alb.height = h;
  const actx = alb.getContext('2d');
  actx.drawImage(im, 0, 0, w, h);

  const maps = generatePbrMaps(
    actx.getImageData(0, 0, w, h),
    Number($('rlNormStr').value),
    $('rlInvertY').checked,
    Number($('rlRough').value),
  );

  const makeCv = (imgData) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d').putImageData(imgData, 0, 0);
    return c;
  };
  rlState.albedoCanvas = alb;
  rlState.normalCanvas = makeCv(maps.normal);
  rlState.depthCanvas = makeCv(maps.depth);
  rlState.roughCanvas = makeCv(maps.roughness);

  for (const [id, src] of [
    ['rlMapAlbedo', rlState.albedoCanvas],
    ['rlMapNormal', rlState.normalCanvas],
    ['rlMapDepth', rlState.depthCanvas],
    ['rlMapRough', rlState.roughCanvas],
  ]) {
    const mc = $(id);
    const mctx = mc.getContext('2d');
    mctx.clearRect(0, 0, mc.width, mc.height);
    mctx.drawImage(src, 0, 0, mc.width, mc.height);
  }

  const glCv = $('rlGlCanvas');
  glCv.width = w;
  glCv.height = h;
  rlRenderer.uploadMaps(rlState.albedoCanvas, rlState.normalCanvas, rlState.depthCanvas, rlState.roughCanvas);
  renderRelightFrame();
}

function renderRelightFrame() {
  if (!rlRenderer.ready) return;
  const rgb = hexToRgb01($('rlColor').value);
  const rim = hexToRgb01($('rlRimColor').value);
  rlRenderer.render({
    lx: rlState.lx,
    ly: rlState.ly,
    lz: Number($('rlZ').value),
    r: rgb.r, g: rgb.g, b: rgb.b,
    rimR: rim.r, rimG: rim.g, rimB: rim.b,
    energy: Number($('rlEnergy').value),
    range: Number($('rlRange').value),
    ambient: Number($('rlAmb').value),
    spec: Number($('rlSpec').value),
    rim: Number($('rlRim').value),
    parallax: Number($('rlPar').value),
    viewMode: rlState.viewMode,
  });
  const glCv = $('rlGlCanvas');
  const gizmo = $('rlLightGizmo');
  const rect = glCv.getBoundingClientRect();
  const wrapRect = glCv.parentElement.getBoundingClientRect();
  gizmo.style.left = (rect.left - wrapRect.left + rlState.lx * rect.width) + 'px';
  gizmo.style.top = (rect.top - wrapRect.top + rlState.ly * rect.height) + 'px';
  gizmo.style.boxShadow = `0 0 18px 5px ${$('rlColor').value}`;
}

wireDropzone('rlRefDrop', 'rlRefFile', async (url, name) => {
  rlState.srcImg = await loadImageFromUrl(url);
  $('rlRefLabel').textContent = name || 'Imagem carregada';
  rebuildPbrMaps();
});
$('rlLoadLibBtn').addEventListener('click', async () => {
  const url = $('rlLibrarySelect').value;
  if (!url) return;
  rlState.srcImg = await loadImageFromUrl(url);
  $('rlRefLabel').textContent = url.split('/').pop();
  rebuildPbrMaps();
});

document.querySelectorAll('.rl-view-btn').forEach((b) => {
  b.addEventListener('click', () => {
    rlState.viewMode = Number(b.dataset.mode);
    document.querySelectorAll('.rl-view-btn').forEach((x) => x.classList.toggle('active-toggle', x === b));
    renderRelightFrame();
  });
});

for (const [id, valId, rebuild] of [
  ['rlNormStr', 'rlNormStrVal', true],
  ['rlRough', 'rlRoughVal', true],
  ['rlZ', 'rlZVal', false],
  ['rlPar', 'rlParVal', false],
  ['rlEnergy', 'rlEnergyVal', false],
  ['rlRange', 'rlRangeVal', false],
  ['rlAmb', 'rlAmbVal', false],
  ['rlSpec', 'rlSpecVal', false],
  ['rlRim', 'rlRimVal', false],
]) {
  $(id).addEventListener('input', () => {
    $(valId).textContent = $(id).value;
    if (rebuild) rebuildPbrMaps(); else renderRelightFrame();
  });
}
$('rlInvertY').addEventListener('change', rebuildPbrMaps);
$('rlColor').addEventListener('input', renderRelightFrame);
$('rlRimColor').addEventListener('input', renderRelightFrame);
document.querySelectorAll('.rl-preset').forEach((b) => {
  b.addEventListener('click', () => {
    $('rlColor').value = b.dataset.color;
    $('rlRimColor').value = b.dataset.rim;
    $('rlAmb').value = b.dataset.amb;
    $('rlAmbVal').textContent = b.dataset.amb;
    renderRelightFrame();
  });
});

function updateLightFromPointer(e) {
  const r = $('rlGlCanvas').getBoundingClientRect();
  rlState.lx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  rlState.ly = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
  renderRelightFrame();
}
$('rlGlCanvas').addEventListener('pointerdown', (e) => { rlState.dragging = true; updateLightFromPointer(e); });
window.addEventListener('pointermove', (e) => { if (rlState.dragging) updateLightFromPointer(e); });
window.addEventListener('pointerup', () => { rlState.dragging = false; });

$('rlExportGodotBtn').addEventListener('click', async () => {
  if (!rlState.albedoCanvas) return toast('Carregue uma imagem primeiro.');
  const folder = ($('rlPackName').value || 'pbr_material').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
  const tres = buildGodotPbrMaterialTres(`res://assets/studio/${folder}`, Number($('rlNormStr').value) * 0.35);
  const res = await fetch('/api/export-godot', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      folder,
      files: [
        { name: 'albedo.png', dataUrl: rlState.albedoCanvas.toDataURL('image/png') },
        { name: 'normal.png', dataUrl: rlState.normalCanvas.toDataURL('image/png') },
        { name: 'depth.png', dataUrl: rlState.depthCanvas.toDataURL('image/png') },
        { name: 'roughness.png', dataUrl: rlState.roughCanvas.toDataURL('image/png') },
        { name: 'material.tres', text: tres },
      ],
    }),
  });
  const data = await res.json();
  if (!res.ok) return toast(data.error || 'Erro ao exportar');
  toast(`Kit PBR + material.tres salvo em client-godot/assets/studio/${folder}/`);
  $('rlStatus').textContent = 'Exportado: ' + data.files.join(', ');
});

/* =========================================================================
 * ABA 5: BIBLIOTECA DE PACKS EXPORTADOS PARA A GODOT
 * ========================================================================= */
async function refreshStudioPacks() {
  const grid = $('packsGrid');
  grid.innerHTML = '<span class="hint">Carregando packs…</span>';
  try {
    const data = await fetch('/api/studio-packs').then((r) => r.json());
    grid.innerHTML = '';
    if (!data.packs?.length) {
      grid.innerHTML = '<span class="hint">Nenhum pack exportado ainda em client-godot/assets/studio/. Use as Abas 1–4 para gerar e exportar!</span>';
      return;
    }
    for (const p of data.packs) {
      const card = document.createElement('div');
      card.className = 'pack-card';
      card.innerHTML = `
        ${p.previewUrl ? `<img src="${p.previewUrl}" alt="">` : ''}
        <strong>${p.folder}</strong>
        <span class="hint">${p.files.length} arquivos · ${p.totalKB} KB ${p.hasTres ? '· .tres' : ''} ${p.hasTscn ? '· .tscn' : ''}</span>
      `;
      const row = document.createElement('div');
      row.className = 'row';
      if (p.previewUrl) {
        const b1 = document.createElement('button');
        b1.className = 'btn sm grow'; b1.textContent = '🎬 Animator';
        b1.addEventListener('click', async () => { switchTab('animator'); await loadImageIntoAnimator(p.previewUrl, p.folder); });
        const b2 = document.createElement('button');
        b2.className = 'btn sm'; b2.textContent = '💡 3D';
        b2.addEventListener('click', async () => {
          rlState.srcImg = await loadImageFromUrl(p.previewUrl);
          $('rlRefLabel').textContent = p.folder;
          switchTab('relight'); rebuildPbrMaps();
        });
        row.append(b1, b2);
      }
      const del = document.createElement('button');
      del.className = 'btn sm danger'; del.textContent = '🗑';
      del.addEventListener('click', async () => {
        await fetch(`/api/studio-packs?folder=${encodeURIComponent(p.folder)}`, { method: 'DELETE' });
        toast(`Pack ${p.folder} apagado.`);
        refreshStudioPacks();
      });
      row.appendChild(del);
      card.appendChild(row);
      grid.appendChild(card);
    }
  } catch (err) {
    grid.innerHTML = `<span class="hint">Erro: ${err.message}</span>`;
  }
}
$('packsRefreshBtn').addEventListener('click', refreshStudioPacks);

/* =========================================================================
 * LOOP DE ANIMAÇÃO 60 FPS (Aba 1 Player 4-Dir + LPC Ghost & Aba 2 Rig 2D)
 * ========================================================================= */
function tick(now) {
  // Aba 1: Sprite Player PRO
  const cv = $('animPreviewCanvas');
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);

  if ($('animShowGrid').checked) {
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(20, 280);
    ctx.lineTo(cv.width - 20, 280);
    ctx.stroke();
    ctx.restore();
  }

  const playable = getPlayableIndices();
  if (playable.length > 0) {
    const fps = Math.max(1, Number($('animFps').value) || 10);
    if (animState.playing && now - animState.lastTick >= 1000 / fps) {
      animState.lastTick = now;
      const pos = playable.indexOf(animState.activeIdx);
      animState.activeIdx = playable[(pos + 1) % playable.length];
      $('animActiveIdx').textContent = `#${(animState.activeIdx % animState.cols) + 1}`;
    }

    const compare = $('animCompareLpc').checked && lpcRefImg;
    const drawSize = 236;
    const baseX = compare ? 145 : cv.width / 2;
    const baseY = 280;
    const cur = animState.frames[animState.activeIdx];

    if (cur) {
      ctx.imageSmoothingEnabled = !$('animPixelArt').checked;
      if ($('animOnion').checked && playable.length > 1) {
        const pos = playable.indexOf(animState.activeIdx);
        const prevIdx = playable[(pos - 1 + playable.length) % playable.length];
        const prev = animState.frames[prevIdx];
        if (prev) {
          ctx.save();
          ctx.globalAlpha = 0.28;
          ctx.drawImage(prev.canvas, baseX - drawSize / 2 + (prev.dx || 0), baseY - drawSize + (prev.dy || 0), drawSize, drawSize);
          ctx.restore();
        }
      }

      ctx.save();
      const ox = baseX - drawSize / 2 + (cur.dx || 0);
      const oy = baseY - drawSize + (cur.dy || 0);
      if (cur.flipH) {
        ctx.translate(ox + drawSize, oy);
        ctx.scale(-1, 1);
        ctx.drawImage(cur.canvas, 0, 0, drawSize, drawSize);
      } else {
        ctx.drawImage(cur.canvas, ox, oy, drawSize, drawSize);
      }
      ctx.restore();
    }

    // Fantasma comparador do Guerreiro Antigo (LPC 9×4) na mesma linha dos pés!
    if (compare) {
      const lpcRow = animState.activeRow >= 0 ? Math.min(3, animState.activeRow) : 2;
      const lpcCol = Math.floor((now / 110) % 9);
      const refX = 340;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 0.92;
      ctx.drawImage(lpcRefImg, lpcCol * 64, lpcRow * 64, 64, 64, refX - 96, baseY - 186, 192, 192);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Ref. Antiga (LPC 9×4)', refX, 306);
      ctx.fillText('Seu Sprite Novo', baseX, 306);
      ctx.restore();
    }
  }

  // Aba 2: Paper-Doll Rig 2D Animado (simulação real de ossos: Idle / Run / Attack)
  if (pdState.layers.length > 0) {
    const pcv = $('pdCanvas');
    const pctx = pcv.getContext('2d');
    pctx.clearRect(0, 0, pcv.width, pcv.height);

    const t = now * 0.001;
    const mode = pdState.animMode;
    const blink = $('pdBlink').checked && ((now % 3400) > 3260);
    const cx = 190, cy = 205;

    for (const l of pdState.layers) {
      if (!l.visible) continue;
      if (blink && l.bone === 'eyes') continue;

      let rot = 0, ox = 0, oy = 0;
      if (mode === 'idle') {
        const b = Math.sin(t * 2.8);
        if (l.bone === 'torso' || l.bone === 'head' || l.bone === 'eyes') oy = b * 3.0;
        else if (l.bone === 'armL') rot = b * 0.06;
        else if (l.bone === 'armR' || l.bone === 'weapon') rot = -b * 0.06;
        else if (l.bone === 'cape') rot = Math.sin(t * 2.2) * 0.08;
      } else if (mode === 'run') {
        const s = Math.sin(t * 10.5);
        const bounce = -Math.abs(s) * 8.0;
        if (l.bone === 'legL') { rot = s * 0.55; oy = bounce * 0.4; }
        else if (l.bone === 'legR') { rot = -s * 0.55; oy = bounce * 0.4; }
        else if (l.bone === 'armL') { rot = -s * 0.48; oy = bounce; }
        else if (l.bone === 'armR' || l.bone === 'weapon') { rot = s * 0.48; oy = bounce; }
        else if (l.bone === 'cape') { rot = 0.25 + Math.sin(t * 10.5 + 1) * 0.14; oy = bounce; }
        else { oy = bounce; rot = 0.06; }
      } else if (mode === 'attack') {
        const phase = (t * 2.2) % 1.0;
        const swing = phase < 0.3 ? -phase * 2.2 : phase < 0.55 ? -0.66 + (phase - 0.3) * 8.4 : 1.44 * (1 - (phase - 0.55) / 0.45);
        if (l.bone === 'armR' || l.bone === 'weapon') { rot = swing; ox = Math.max(0, swing) * 14; }
        else if (l.bone === 'torso') { rot = swing * 0.14; }
        else if (l.bone === 'cape') { rot = -swing * 0.18; }
      }

      pctx.save();
      pctx.translate(cx + l.dx + ox, cy + l.dy + oy);
      pctx.rotate(rot);
      pctx.scale(l.scale, l.scale);
      pctx.drawImage(l.canvas, -l.canvas.width / 2, -l.canvas.height / 2);
      pctx.restore();
    }
  }

  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
