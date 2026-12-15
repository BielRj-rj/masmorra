import {
  buildGodotPbrMaterialTres,
  buildGodotSpriteFramesTres,
  generatePbrMaps,
  packFramesToSheet,
  removeBackgroundBFS,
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
    im.onerror = () => reject(new Error('Falha ao carregar imagem'));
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

// Abas principais
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    $('tab-' + btn.dataset.tab).classList.add('active');
  });
});

// Boot: config & biblioteca de assets da Godot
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
      for (const f of lib.files || []) {
        const opt = document.createElement('option');
        opt.value = '/godot-assets/' + encodeURI(f);
        opt.textContent = f;
        sel.appendChild(opt);
      }
    }
  } catch { /* ignore */ }
}
bootStudio();

/* =========================================================================
 * ABA 1: SPRITE ANIMATOR (Vídeo 3 — Sprite Hop + Onion Skin + Godot .tres)
 * ========================================================================= */
const animState = {
  refDataUrl: null,
  rawSheetImg: null,
  frames: [],
  activeIdx: 0,
  playing: true,
  lastTick: 0,
};

function buildAnimatorPrompt() {
  const styleMap = {
    hades: 'Hades / Wakfu stylized 2D action-fantasy (bold crisp ink outlines, graphic cel-shading, cool rim lighting, NO pixelation)',
    hd2d: 'Crisp HD-2D pixel art (Octopath Traveler / modern Ragnarok style, clean selective outline, zero blur)',
    chibi: 'Hand-painted 2D chibi anime MMORPG style (vibrant cel-shading, clean lineart, NO pixelation)',
  };
  const actionMap = {
    idle: '4-frame smooth looping idle breathing stance (subtle chest rise, cape/hair sway)',
    walk: '4-frame smooth looping run/walk cycle (contact -> down -> passing -> up) with clear leg/arm swing',
    attack: '4-frame snappy action RPG attack animation (anticipation -> wide smear-frame swing -> impact -> recovery)',
    dash: '4-frame forward dash / dodge roll with motion energy streak',
    cast: '4-frame magical hexagon aura cast (gather energy -> lift weapon -> release burst -> settle)',
    turnaround: '4-view character turnaround (front idle, side run, back view, dynamic attack pose)',
  };
  const cols = Number($('animCols').value) || 4;
  const rows = Number($('animRows').value) || 1;
  const extra = $('animExtra').value.trim();
  return [
    `Generate a clean game sprite sheet matching the exact character identity, colors, silhouette and proportions of the reference image.`,
    `Art style: ${styleMap[$('animStyle').value]}.`,
    `Camera angle: ${$('animView').value}. Facing: ${$('animDir').value}.`,
    `Animation: ${actionMap[$('animAction').value]}.`,
    extra ? `Additional details: ${extra}.` : '',
    `Layout: exactly ${cols} columns x ${rows} row(s) arranged in an evenly spaced grid on a plain solid dark-slate background (#1e2433) with generous padding around every frame, feet aligned horizontally on the same baseline, NO text, NO labels, NO grid lines, NO ground shadow.`,
  ].filter(Boolean).join('\n');
}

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

wireDropzone('animRefDrop', 'animRefFile', (url, name) => {
  animState.refDataUrl = url;
  $('animRefPreview').src = url;
  $('animRefPreview').hidden = false;
  $('animRefLabel').textContent = name || 'Referência carregada';
});

$('animLoadLibBtn').addEventListener('click', async () => {
  const url = $('animLibrarySelect').value;
  if (!url) return;
  const im = await loadImageFromUrl(url);
  const c = document.createElement('canvas');
  c.width = im.width; c.height = im.height;
  c.getContext('2d').drawImage(im, 0, 0);
  const dataUrl = c.toDataURL('image/png');
  animState.refDataUrl = dataUrl;
  $('animRefPreview').src = dataUrl;
  $('animRefPreview').hidden = false;
  $('animRefLabel').textContent = url.split('/').pop();
  // Também já carrega no processador pra testar offline na hora!
  animState.rawSheetImg = im;
  $('animCols').value = im.width >= im.height * 3 ? Math.round(im.width / im.height) : 4;
  $('animRows').value = 1;
  reprocessAnimSheet();
});

$('animSheetFile').addEventListener('change', async () => {
  const f = $('animSheetFile').files?.[0];
  if (!f) return;
  animState.rawSheetImg = await loadImageFromUrl(await fileToDataUrl(f));
  reprocessAnimSheet();
});

$('animCopyPromptBtn').addEventListener('click', async () => {
  await navigator.clipboard.writeText(buildAnimatorPrompt());
  toast('Prompt profissional copiado!');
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
    $('animStatus').textContent = `Gerado com ${data.model}! Ajuste tolerância/offset e exporte para a Godot.`;
    toast('Spritesheet gerado com Nano Banana!');
  } catch (err) {
    $('animStatus').textContent = 'Erro: ' + err.message;
    toast(err.message);
  } finally {
    btn.disabled = false;
  }
});

function reprocessAnimSheet() {
  if (!animState.rawSheetImg) return;
  const im = animState.rawSheetImg;
  const work = document.createElement('canvas');
  work.width = im.width; work.height = im.height;
  const wctx = work.getContext('2d');
  wctx.drawImage(im, 0, 0);

  if ($('animRemoveBg').checked) {
    const tol = Number($('animTol').value);
    const feather = Number($('animFeather').value);
    const cleaned = removeBackgroundBFS(wctx.getImageData(0, 0, work.width, work.height), tol, feather);
    wctx.putImageData(cleaned, 0, 0);
  }

  const cols = Math.max(1, Number($('animCols').value) || 4);
  const rows = Math.max(1, Number($('animRows').value) || 1);
  animState.frames = sliceToAlignedFrames(work, cols, rows, 256, $('animAlignFeet').checked, $('animPixelArt').checked);
  animState.activeIdx = 0;
  renderAnimStrip();
  $('animStatus').textContent = `${animState.frames.length} quadros prontos (256×256 cada, baseline alinhada).`;
}

function renderAnimStrip() {
  const strip = $('animFrameStrip');
  strip.innerHTML = '';
  animState.frames.forEach((f, idx) => {
    const wrap = document.createElement('div');
    wrap.className = 'frame-thumb' + (idx === animState.activeIdx ? ' active' : '');
    const mini = document.createElement('canvas');
    mini.width = 92; mini.height = 92;
    mini.getContext('2d').drawImage(f.canvas, 0, 0, 92, 92);
    const sm = document.createElement('small');
    sm.textContent = `#${idx + 1}`;
    wrap.append(mini, sm);
    wrap.addEventListener('click', () => {
      animState.activeIdx = idx;
      $('animActiveIdx').textContent = String(idx + 1);
      $('animOffX').value = String(f.dx || 0);
      $('animOffY').value = String(f.dy || 0);
      renderAnimStrip();
    });
    strip.appendChild(wrap);
  });
}

$('animTol').addEventListener('input', () => { $('animTolVal').textContent = $('animTol').value; });
$('animFeather').addEventListener('input', () => { $('animFeatherVal').textContent = $('animFeather').value; });
$('animFps').addEventListener('input', () => { $('animFpsVal').textContent = $('animFps').value; });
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
document.querySelectorAll('.bg-sw').forEach((b) => {
  b.addEventListener('click', () => {
    document.querySelectorAll('.bg-sw').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    $('animStageWrap').className = 'canvas-stage bg-' + b.dataset.bg;
  });
});

$('animDownloadPngBtn').addEventListener('click', () => {
  if (!animState.frames.length) return toast('Processe os frames primeiro.');
  const sheet = packFramesToSheet(animState.frames, 256);
  downloadDataUrl(sheet.toDataURL('image/png'), ($('animPackName').value || 'sprite') + '.png');
});
$('animDownloadJsonBtn').addEventListener('click', () => {
  if (!animState.frames.length) return toast('Processe os frames primeiro.');
  const meta = {
    name: $('animPackName').value || 'sprite',
    frameSize: 256,
    frameCount: animState.frames.length,
    fps: Number($('animFps').value),
    offsets: animState.frames.map((f) => ({ dx: f.dx || 0, dy: f.dy || 0 })),
  };
  downloadText(JSON.stringify(meta, null, 2), meta.name + '.json');
});
$('animExportGodotBtn').addEventListener('click', async () => {
  if (!animState.frames.length) return toast('Processe os frames primeiro.');
  const name = ($('animPackName').value || 'sprite_pack').trim();
  const folder = name.toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
  const sheet = packFramesToSheet(animState.frames, 256);
  const fps = Number($('animFps').value);
  const tres = buildGodotSpriteFramesTres($('animAction').value, animState.frames.length, 256, fps, `res://assets/studio/${folder}/sheet.png`);
  const meta = JSON.stringify({ name, action: $('animAction').value, frameSize: 256, frameCount: animState.frames.length, fps }, null, 2);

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
 * ABA 2: PAPER-DOLL DECOMPOSER (Vídeo 1 — 17 Camadas em 2 Prompts)
 * ========================================================================= */
const pdState = {
  refDataUrl: null,
  layers: [], // { name, canvas, visible, dx, dy, z }
};

const PD_BODY_NAMES = ['1_back_hair', '2_neck_torso', '3_arms', '4_legs', '5_shoes', '6_upper_clothes'];
const PD_FACE_NAMES = ['7_empty_face', '8_ears', '9_eye_whites', '10_irises', '11_lower_lashes', '12_upper_lashes'];

const PD_PROMPT_BODY = `Decompose the reference character into 6 cleanly separated Live2D / modular paper-doll body layers arranged in a 3-column x 2-row grid on a plain solid dark-slate background (#1e2433), NO text labels, NO borders:
Top row: (1) back hair only, (2) bare neck and shoulders base, (3) detached left and right arms with sleeves.
Bottom row: (4) trousers/legs, (5) pair of boots/shoes, (6) upper tunic/jacket/armor piece.
Match the exact art style, line weight, colors and proportions of the reference image.`;

const PD_PROMPT_FACE = `Decompose ONLY the head and facial parts of the reference character into 6 cleanly separated Live2D modular layers arranged in a 3-column x 2-row grid on a plain solid dark-slate background (#1e2433), NO text labels, NO borders:
Top row: (1) empty face base without eyes/hair, (2) pair of ears, (3) eye whites/sclera.
Bottom row: (4) pair of irises/pupils, (5) lower eyelashes, (6) upper eyelashes and eyebrows.
Match the exact art style and colors of the reference image.`;

wireDropzone('pdRefDrop', 'pdRefFile', (url, name) => {
  pdState.refDataUrl = url;
  $('pdRefPreview').src = url;
  $('pdRefPreview').hidden = false;
  $('pdRefLabel').textContent = name || 'Personagem carregado';
});

$('pdCopyBodyBtn').addEventListener('click', async () => { await navigator.clipboard.writeText(PD_PROMPT_BODY); toast('Prompt 1 (Corpo) copiado!'); });
$('pdCopyFaceBtn').addEventListener('click', async () => { await navigator.clipboard.writeText(PD_PROMPT_FACE); toast('Prompt 2 (Rosto) copiado!'); });
$('pdTol').addEventListener('input', () => { $('pdTolVal').textContent = $('pdTol').value; });

async function ingestPaperDollSheet(img, names, baseZ) {
  const work = document.createElement('canvas');
  work.width = img.width; work.height = img.height;
  const ctx = work.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const cleaned = removeBackgroundBFS(ctx.getImageData(0, 0, work.width, work.height), Number($('pdTol').value), 14);
  ctx.putImageData(cleaned, 0, 0);
  const sliced = sliceToAlignedFrames(work, 3, 2, 256, false, false);
  // Substitui camadas anteriores do mesmo grupo
  pdState.layers = pdState.layers.filter((l) => !names.includes(l.name));
  sliced.forEach((f, i) => {
    pdState.layers.push({
      name: names[i] || `layer_${baseZ + i}`,
      canvas: f.canvas,
      visible: true,
      dx: 0,
      dy: baseZ >= 10 ? -64 : (i === 3 ? 52 : i === 4 ? 105 : 0),
      z: baseZ + i,
    });
  });
  pdState.layers.sort((a, b) => a.z - b.z);
  renderPdLayerRows();
  $('pdStatus').textContent = `${pdState.layers.length} camadas prontas para montar e exportar!`;
}

async function generatePaperDoll(prompt, names, baseZ, btn) {
  if (!pdState.refDataUrl) return toast('Envie o personagem de referência primeiro.');
  btn.disabled = true;
  $('pdStatus').textContent = 'Decompondo camadas com Nano Banana…';
  try {
    const { apiKey, model } = getApiSettings();
    const res = await fetch('/api/gemini-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey, model, prompt, referenceBase64: pdState.refDataUrl }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erro ao decompor');
    await ingestPaperDollSheet(await loadImageFromUrl(data.imageDataUrl), names, baseZ);
    toast('Camadas extraídas com sucesso!');
  } catch (err) {
    $('pdStatus').textContent = 'Erro: ' + err.message;
    toast(err.message);
  } finally {
    btn.disabled = false;
  }
}

$('pdGenBodyBtn').addEventListener('click', () => generatePaperDoll(PD_PROMPT_BODY, PD_BODY_NAMES, 1, $('pdGenBodyBtn')));
$('pdGenFaceBtn').addEventListener('click', () => generatePaperDoll(PD_PROMPT_FACE, PD_FACE_NAMES, 10, $('pdGenFaceBtn')));
$('pdBodySheetFile').addEventListener('change', async () => {
  const f = $('pdBodySheetFile').files?.[0];
  if (f) await ingestPaperDollSheet(await loadImageFromUrl(await fileToDataUrl(f)), PD_BODY_NAMES, 1);
});
$('pdFaceSheetFile').addEventListener('change', async () => {
  const f = $('pdFaceSheetFile').files?.[0];
  if (f) await ingestPaperDollSheet(await loadImageFromUrl(await fileToDataUrl(f)), PD_FACE_NAMES, 10);
});

function renderPdLayerRows() {
  const box = $('pdLayerRows');
  box.innerHTML = '';
  for (const l of pdState.layers) {
    const row = document.createElement('div');
    row.className = 'pd-row';
    const chk = document.createElement('input');
    chk.type = 'checkbox'; chk.checked = l.visible;
    chk.addEventListener('change', () => { l.visible = chk.checked; });
    const img = document.createElement('img');
    img.src = l.canvas.toDataURL('image/png');
    const lbl = document.createElement('span');
    lbl.className = 'grow'; lbl.textContent = l.name;
    const dyIn = document.createElement('input');
    dyIn.type = 'number'; dyIn.value = String(l.dy); dyIn.style.width = '58px';
    dyIn.addEventListener('input', () => { l.dy = Number(dyIn.value) || 0; });
    row.append(chk, img, lbl, dyIn);
    box.appendChild(row);
  }
}

$('pdExportGodotBtn').addEventListener('click', async () => {
  if (!pdState.layers.length) return toast('Decomponha ou importe as camadas primeiro.');
  const folder = ($('pdPackName').value || 'hero_paperdoll').trim();
  const files = pdState.layers.map((l) => ({ name: `${l.name}.png`, dataUrl: l.canvas.toDataURL('image/png') }));
  files.push({
    name: 'layers.json',
    text: JSON.stringify(pdState.layers.map(({ name, dx, dy, z, visible }) => ({ name, dx, dy, z, visible })), null, 2),
  });
  const res = await fetch('/api/export-godot', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ folder, files }),
  });
  const data = await res.json();
  if (!res.ok) return toast(data.error || 'Erro');
  toast(`Paper-Doll salvo em client-godot/assets/studio/${folder}/`);
  $('pdStatus').textContent = `${data.files.length} arquivos salvos na Godot.`;
});

/* =========================================================================
 * ABA 3: SCENE-TO-GAME EXTRACTOR (Vídeo 2)
 * ========================================================================= */
const scState = {
  img: null,
  dataUrl: null,
  cleanGroundUrl: null,
  boxes: [], // { label, kind, x0, y0, x1, y1 } normalized 0..1
  extractedProps: [], // { label, kind, dataUrl, x, y, w, h }
  dragStart: null,
};

wireDropzone('scRefDrop', 'scRefFile', async (url, name) => {
  scState.dataUrl = url;
  scState.img = await loadImageFromUrl(url);
  scState.boxes = [];
  scState.extractedProps = [];
  $('scRefLabel').textContent = name || 'Cena carregada';
  drawSceneCanvas();
});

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
    ctx.fillStyle = 'rgba(11,14,23,0.78)';
    ctx.fillRect(x, Math.max(0, y - 16), Math.max(60, b.label.length * 7), 16);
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
  }
  drawSceneCanvas();
});

$('scClearBoxesBtn').addEventListener('click', () => { scState.boxes = []; drawSceneCanvas(); });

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
    drawSceneCanvas();
    $('scStatus').textContent = `${scState.boxes.length} objetos detectados! Agora clique em Extrair Props.`;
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
  $('scStatus').textContent = 'Reconstruindo chão limpo (sem casas/árvores/personagens)…';
  try {
    const { apiKey, model } = getApiSettings();
    const prompt = 'Remove ALL characters, monsters, houses, trees, lamps, chests, rocks and props from this 2D game map scene, keeping ONLY the clean walkable terrain, grass, dirt paths, river/water and ground texture in the exact same perspective and art style.';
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
  for (const b of scState.boxes) {
    const sx = Math.floor(b.x0 * im.width), sy = Math.floor(b.y0 * im.height);
    const sw = Math.max(4, Math.floor((b.x1 - b.x0) * im.width));
    const sh = Math.max(4, Math.floor((b.y1 - b.y0) * im.height));
    const c = document.createElement('canvas');
    c.width = sw; c.height = sh;
    const ctx = c.getContext('2d');
    ctx.drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh);
    const cleaned = removeBackgroundBFS(ctx.getImageData(0, 0, sw, sh), 28, 12);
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
  $('scStatus').textContent = `${scState.extractedProps.length} props extraídos prontos para a Godot!`;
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
  const folder = ($('scPackName').value || 'valdoria_scene').trim();
  const files = [];
  if (scState.cleanGroundUrl) files.push({ name: 'ground_clean.png', dataUrl: scState.cleanGroundUrl });
  scState.extractedProps.forEach((p, idx) => {
    const fn = `${p.label.replace(/[^a-z0-9_-]+/gi, '_')}_${idx}.png`;
    files.push({ name: fn, dataUrl: p.dataUrl });
  });
  files.push({
    name: 'scene_layout.json',
    text: JSON.stringify({
      ground: scState.cleanGroundUrl ? 'ground_clean.png' : null,
      props: scState.extractedProps.map(({ label, kind, x, y, w, h }, idx) => ({
        file: `${label.replace(/[^a-z0-9_-]+/gi, '_')}_${idx}.png`, label, kind, x, y, w, h,
      })),
    }, null, 2),
  });
  const res = await fetch('/api/export-godot', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ folder, files }),
  });
  const data = await res.json();
  if (!res.ok) return toast(data.error || 'Erro');
  toast(`Cena salva em client-godot/assets/studio/${folder}/`);
  $('scStatus').textContent = `${data.files.length} arquivos salvos na Godot.`;
});

/* =========================================================================
 * ABA 4: 2D -> 3D PBR & RELIGHT STUDIO (Vídeo 4 — WebGL em Tempo Real)
 * ========================================================================= */
const rlRenderer = new RelightRenderer($('rlGlCanvas'));
const rlState = {
  srcImg: null,
  albedoCanvas: null,
  normalCanvas: null,
  depthCanvas: null,
  roughCanvas: null,
  lx: 0.55,
  ly: 0.35,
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

  // Atualiza miniaturas dos 4 mapas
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

  // Ajusta canvas WebGL mantendo aspect ratio
  const glCv = $('rlGlCanvas');
  glCv.width = w;
  glCv.height = h;
  rlRenderer.uploadMaps(rlState.albedoCanvas, rlState.normalCanvas, rlState.depthCanvas, rlState.roughCanvas);
  renderRelightFrame();
}

function renderRelightFrame() {
  if (!rlRenderer.ready) return;
  const rgb = hexToRgb01($('rlColor').value);
  rlRenderer.render({
    lx: rlState.lx,
    ly: rlState.ly,
    lz: Number($('rlZ').value),
    r: rgb.r, g: rgb.g, b: rgb.b,
    energy: Number($('rlEnergy').value),
    range: Number($('rlRange').value),
    ambient: Number($('rlAmb').value),
    spec: Number($('rlSpec').value),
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

for (const [id, valId, rebuild] of [
  ['rlNormStr', 'rlNormStrVal', true],
  ['rlRough', 'rlRoughVal', true],
  ['rlZ', 'rlZVal', false],
  ['rlEnergy', 'rlEnergyVal', false],
  ['rlRange', 'rlRangeVal', false],
  ['rlAmb', 'rlAmbVal', false],
  ['rlSpec', 'rlSpecVal', false],
]) {
  $(id).addEventListener('input', () => {
    $(valId).textContent = $(id).value;
    if (rebuild) rebuildPbrMaps(); else renderRelightFrame();
  });
}
$('rlInvertY').addEventListener('change', rebuildPbrMaps);
$('rlColor').addEventListener('input', renderRelightFrame);
document.querySelectorAll('.rl-preset').forEach((b) => {
  b.addEventListener('click', () => {
    $('rlColor').value = b.dataset.color;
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
 * LOOP DE ANIMAÇÃO (Aba 1 Sprite Player + Aba 2 Paper-Doll vivo)
 * ========================================================================= */
function tick(now) {
  // Aba 1: Sprite Player
  if (animState.frames.length > 0) {
    const fps = Math.max(1, Number($('animFps').value) || 10);
    if (animState.playing && now - animState.lastTick >= 1000 / fps) {
      animState.lastTick = now;
      animState.activeIdx = (animState.activeIdx + 1) % animState.frames.length;
      $('animActiveIdx').textContent = String(animState.activeIdx + 1);
    }
    const cv = $('animPreviewCanvas');
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    const cur = animState.frames[animState.activeIdx];
    if (cur) {
      if ($('animOnion').checked && animState.frames.length > 1) {
        const prev = animState.frames[(animState.activeIdx - 1 + animState.frames.length) % animState.frames.length];
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(prev.canvas, 32 + (prev.dx || 0), 32 + (prev.dy || 0));
        ctx.restore();
      }
      ctx.save();
      if ($('animSquash').checked) {
        const p = Math.sin(now * 0.012);
        ctx.translate(160, 288);
        ctx.scale(1 + p * 0.04, 1 - p * 0.04);
        ctx.translate(-160, -288);
      }
      ctx.drawImage(cur.canvas, 32 + (cur.dx || 0), 32 + (cur.dy || 0));
      ctx.restore();
    }
  }

  // Aba 2: Paper-Doll Vivo
  if (pdState.layers.length > 0) {
    const cv = $('pdCanvas');
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    const breathe = $('pdBreathe').checked ? Math.sin(now * 0.003) * 3.5 : 0;
    const blink = $('pdBlink').checked && ((now % 3400) > 3260);
    for (const l of pdState.layers) {
      if (!l.visible) continue;
      if (blink && (l.name.includes('eye') || l.name.includes('iris'))) continue;
      const by = l.name.includes('legs') || l.name.includes('shoes') ? 0 : breathe;
      ctx.drawImage(l.canvas, 62 + l.dx, 62 + l.dy + by);
    }
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
