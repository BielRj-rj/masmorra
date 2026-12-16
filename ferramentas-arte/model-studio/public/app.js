// Masmorra Model Studio PRO: R$ 0-first 3D character & monster factory for Godot 4.8.
// Turnaround sheet splitter + Colab/HF Hunyuan3D-2mv + Blender detail-preserving rig & normal bake
// + modular slots, real-time shape keys, wearable weight-transfer + fluid animation & QA scorecard.
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { Viewport, STYLES, loadGltf } from './viewport.js';
import { buildZipArchive, dataUrlToBytes, splitTurnaroundSheet } from './sheet-splitter.js';

const ACTION_SLOTS = {
  idle: 'Parado',
  walk: 'Andar',
  run: 'Correr',
  attack: 'Atacar',
  hit: 'Levar dano',
  death: 'Morrer',
  special: 'Especial',
};

const SHAPE_KEY_LABELS = {
  Muscular: 'Musculatura (Peito / Braços / Pernas)',
  Slim: 'Porte Esguio (Cintura / Pernas)',
  BroadShoulders: 'Ombros Largos',
  JawStrong: 'Mandíbula Marcada',
  Cheekbones: 'Maçãs do Rosto',
};

const SLOT_LABELS = {
  Head: 'Cabeça & Rosto',
  Hair: 'Cabelo',
  Torso: 'Torso & Braços',
  Hands: 'Mãos',
  Legs: 'Pernas',
  Feet: 'Pés',
  Accessory: 'Acessório',
};

const ANGLE_OPTIONS = [
  ['front', 'Frente'],
  ['left', 'Lado esq.'],
  ['right', 'Lado dir.'],
  ['back', 'Costas'],
  ['three_quarter', '3/4 costas'],
];

const JOB_POLL_MS = 1500;
const MAX_EXTRA_VIEWS = 3;
const CLOUD_IMAGE_MAX_SIDE = 1024;
const HIP_BONE = 'pelvis';
const ROOT_BONE = 'root';

const $ = (id) => document.getElementById(id);
const viewport = new Viewport($('viewport'));
const state = {
  catalog: null,
  subject: null, // { kind: 'hero' | 'model', slug?, name, meta, report, qa, clips }
  libraryClips: null,
  libraryPelvis: null,
  selectedClip: null,
  actions: {},
  hero: null,
  armoryMode: 'modular', // 'modular' | 'legacy'
  modularWearableTints: {},
  activeQuickAction: null,
};

// ---------- helpers ----------

function toast(message, isError = false) {
  const element = $('toast');
  element.textContent = message;
  element.className = `toast${isError ? ' error' : ''}`;
  element.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { element.hidden = true; }, isError ? 9000 : 3800);
}

async function api(path, options = {}) {
  const response = await fetch(path, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
  return data;
}

function setProgress(id, fraction, text, isError = false) {
  const element = $(id);
  element.hidden = false;
  element.classList.toggle('error', isError);
  element.querySelector('.bar').style.width = `${Math.round(Math.min(Math.max(fraction, 0), 1) * 100)}%`;
  element.querySelector('span').textContent = text;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function wireDropzone(zoneId, inputId, onFile) {
  const zone = $(zoneId);
  const input = $(inputId);
  if (!zone || !input) return;
  input.addEventListener('change', () => input.files[0] && onFile(input.files[0]));
  zone.addEventListener('dragover', (event) => { event.preventDefault(); zone.classList.add('over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('over'));
  zone.addEventListener('drop', (event) => {
    event.preventDefault();
    zone.classList.remove('over');
    if (event.dataTransfer.files[0]) onFile(event.dataTransfer.files[0]);
  });
}

function showImageIn(zoneId, labelId, dataUrl) {
  const zone = $(zoneId);
  zone.querySelector(':scope > img')?.remove();
  const preview = new Image();
  preview.alt = 'Imagem escolhida';
  preview.src = dataUrl;
  zone.append(preview);
  $(labelId).hidden = true;
}

function switchTab(tabName) {
  document.querySelectorAll('.tab-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tabName));
  document.querySelectorAll('.tab-panel').forEach((panel) => panel.classList.toggle('active', panel.id === `tab-${tabName}`));
}

// ---------- subject & stage ----------

function setSubject(subject) {
  state.subject = subject;
  state.actions = structuredClone(subject.meta?.actions ?? {});
  state.activeQuickAction = null;
  $('stageTitle').textContent = subject.name;
  const report = subject.report ?? {};
  $('stageInfo').textContent = subject.kind === 'hero'
    ? 'Armaria Legada · esqueleto UAL'
    : [
        report.triangles_after && `${report.triangles_after.toLocaleString('pt-BR')} tris`,
        { standard: 'esqueleto UAL', own: 'esqueleto próprio', none: 'estático' }[report.skeleton],
        report.normal_map_baked ? 'Normal Map' : null,
      ].filter(Boolean).join(' · ');

  renderQaPanel();
  renderClips();
  renderActionSlots();
  renderStyleCards();
  renderModularInspector();
  updateQuickActionButtons();

  if (subject.meta?.style && STYLES[subject.meta.style]) viewport.applyStyle(subject.meta.style);
  const idle = state.actions.idle && findClip(state.actions.idle);
  if (idle) {
    state.activeQuickAction = 'idle';
    playAction(state.actions.idle);
  } else if (subject.clips.length) {
    const defaultIdle = subject.clips.find((c) => c.clip.name === 'Idle_Loop');
    if (defaultIdle) playClip(defaultIdle);
    else playClip(subject.clips[0]);
  }
  updateQuickActionButtons();
}

// ---------- QA scorecard ----------

function renderQaPanel() {
  const qa = state.subject?.kind === 'model' ? state.subject.qa : null;
  const stageBadge = $('stageQaBadge');
  const scorePill = $('qaScorePill');
  const list = $('qaList');
  const isModel = state.subject?.kind === 'model';
  $('publishQaBtn').disabled = !isModel;
  $('renameModelBtn').disabled = !isModel || Boolean(state.subject?.protected);
  $('deleteModelBtn').disabled = !isModel;

  if (!qa) {
    stageBadge.hidden = true;
    scorePill.textContent = '—';
    scorePill.className = 'pill';
    list.replaceChildren(Object.assign(document.createElement('li'), {
      className: 'qa-item warn',
      innerHTML: '<span class="qa-dot"></span><div><strong>Nenhum modelo selecionado</strong><span>Selecione um modelo na biblioteca para ver o semáforo da Bíblia 3D.</span></div>',
    }));
    return;
  }

  const badgeClass = qa.status === 'pass' ? 'ok' : qa.status === 'warn' ? 'warn' : 'bad';
  const badgeText = qa.status === 'pass' ? `QA OK (${qa.passed}/${qa.total})` : `QA ${qa.passed}/${qa.total}`;
  stageBadge.hidden = false;
  stageBadge.className = `pill ${badgeClass}`;
  stageBadge.textContent = badgeText;
  stageBadge.title = `${qa.categoryLabel} · Clique na aba 3 para ver detalhes`;
  scorePill.className = `pill ${badgeClass}`;
  scorePill.textContent = `${qa.score}% · ${qa.categoryLabel}`;

  list.replaceChildren(...qa.checks.map((check) => {
    const li = document.createElement('li');
    li.className = `qa-item ${check.status}`;
    li.innerHTML = '<span class="qa-dot"></span><div class="qa-body"><strong></strong><span class="qa-detail"></span></div>';
    li.querySelector('strong').textContent = check.label;
    li.querySelector('.qa-detail').textContent = check.detail;
    return li;
  }));
}

// ---------- animation library & fluid playback ----------

async function libraryClips() {
  if (!state.libraryClips) {
    const libraries = await Promise.all(state.catalog.animationLibraries.map((url) => loadGltf(url)));
    state.libraryPelvis = libraries[0].scene.getObjectByName(HIP_BONE)?.position.clone();
    state.libraryClips = libraries.flatMap((gltf, index) => gltf.animations
      .filter((clip) => clip.name !== 'A_TPose')
      .map((clip) => ({ clip, source: `UAL${index + 1}` })));
  }
  return state.libraryClips;
}

const retargetCache = new WeakMap();

function retargetForSubject(entry) {
  const hips = viewport.model?.getObjectByName(HIP_BONE);
  if (entry.source === 'próprio' || !hips || !state.libraryPelvis) return entry.clip;
  const restHips = hips.userData.restPosition ??= hips.position.clone();
  const ratio = restHips.length() / Math.max(state.libraryPelvis.length(), 1e-6);
  const cached = retargetCache.get(entry.clip);
  if (cached?.ratio === ratio) return cached.clip;
  const tracks = entry.clip.tracks.filter((track) => {
    const [bone, property] = track.name.split('.');
    return property === 'quaternion' || (property === 'position' && (bone === HIP_BONE || bone === ROOT_BONE));
  }).map((track) => {
    if (!track.name.startsWith(`${HIP_BONE}.position`)) return track;
    const scaled = track.clone();
    scaled.values = scaled.values.map((value) => value * ratio);
    return scaled;
  });
  const clip = new THREE.AnimationClip(entry.clip.name, entry.clip.duration, tracks);
  retargetCache.set(entry.clip, { ratio, clip });
  return clip;
}

async function clipsFor(gltf, usesStandardSkeleton) {
  const own = gltf.animations.map((clip) => ({ clip, source: 'próprio' }));
  return usesStandardSkeleton ? [...own, ...(await libraryClips())] : own;
}

function findClip(action) {
  return state.subject?.clips.find((entry) => entry.clip.name === action.clip && entry.source === action.source);
}

function playClip(entry) {
  state.selectedClip = entry;
  $('clipFrom').value = 0;
  $('clipTo').value = entry.clip.duration.toFixed(2);
  const speed = Number($('dockSpeed').value) || Number($('clipSpeed').value) || 1;
  viewport.play(retargetForSubject(entry), { from: 0, to: entry.clip.duration, speed, loop: $('clipLoop').checked });
  $('playPauseBtn').textContent = '⏸ Pausar';
  renderClips();
}

function playAction(action) {
  const entry = findClip(action);
  if (!entry) return false;
  state.selectedClip = entry;
  $('clipFrom').value = action.from;
  $('clipTo').value = action.to;
  $('clipSpeed').value = action.speed;
  $('clipLoop').checked = action.loop;
  viewport.play(retargetForSubject(entry), action);
  $('playPauseBtn').textContent = '⏸ Pausar';
  renderClips();
  return true;
}

function renderClips() {
  const list = $('clipList');
  const query = $('clipSearch').value.trim().toLowerCase();
  const clips = state.subject?.clips ?? [];
  const filtered = clips.filter((entry) => !query || entry.clip.name.toLowerCase().includes(query));
  $('clipCountBadge').textContent = String(filtered.length);
  $('animationSource').textContent = !state.subject ? 'Carregue um modelo primeiro.'
    : clips.length ? `${clips.length} clipes disponíveis para ${state.subject.name}.`
      : 'Este modelo não tem esqueleto padrão nem animações próprias. Reimporte com "Ligar ao esqueleto padrão".';
  list.replaceChildren(...filtered.map((entry) => {
    const item = document.createElement('li');
    item.className = entry === state.selectedClip ? 'active' : '';
    item.innerHTML = `<span></span><small>${entry.source} · ${entry.clip.duration.toFixed(1)}s</small>`;
    item.firstChild.textContent = entry.clip.name;
    item.addEventListener('click', () => {
      state.activeQuickAction = null;
      playClip(entry);
      updateQuickActionButtons();
    });
    return item;
  }));
}

function currentRange() {
  return {
    from: Number($('clipFrom').value) || 0,
    to: Number($('clipTo').value) || state.selectedClip?.clip.duration || 1,
    speed: Number($('clipSpeed').value) || 1,
    loop: $('clipLoop').checked,
  };
}

function renderActionSlots() {
  const editable = state.subject?.kind === 'model';
  $('actionsSave').disabled = !editable;
  $('autoFillHeroBtn').disabled = !editable;
  $('autoFillMonsterBtn').disabled = !editable;
  $('actionSlots').replaceChildren(...Object.entries(ACTION_SLOTS).map(([slot, label]) => {
    const action = state.actions[slot];
    const button = document.createElement('button');
    button.className = `btn slot${action ? ' filled' : ''}`;
    button.innerHTML = `${label}<small></small>`;
    button.querySelector('small').textContent = action ? `${action.clip} (${action.from}–${action.to}s)` : 'vazio';
    button.addEventListener('click', () => {
      if (!state.selectedClip) return toast('Escolha um clipe na lista primeiro.', true);
      state.actions[slot] = { clip: state.selectedClip.clip.name, source: state.selectedClip.source, ...currentRange() };
      renderActionSlots();
    });
    button.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      delete state.actions[slot];
      renderActionSlots();
    });
    return button;
  }));
}

async function applyActionPreset(presetKey) {
  if (state.subject?.kind !== 'model') return toast('Selecione um modelo da biblioteca primeiro.', true);
  const preset = state.catalog?.actionPresets?.[presetKey];
  if (!preset) return;
  state.actions = { ...state.actions, ...structuredClone(preset) };
  renderActionSlots();
  await saveMeta(`Preset ${presetKey === 'hero' ? 'Herói' : 'Monstro'} aplicado e salvo!`);
  playAction(state.actions.idle);
}
$('autoFillHeroBtn').addEventListener('click', () => applyActionPreset('hero'));
$('autoFillMonsterBtn').addEventListener('click', () => applyActionPreset('monster'));

// Fluid viewport dock controls
let scrubbing = false;
viewport.onTick(({ time, from, to, paused }) => {
  if (scrubbing) return;
  const span = Math.max(to - from, 0.001);
  const frac = Math.max(0, Math.min(1, (time - from) / span));
  $('timelineScrubber').value = frac.toFixed(3);
  $('dockTime').textContent = `${time.toFixed(2)} / ${to.toFixed(2)}s`;
  $('playPauseBtn').textContent = paused ? '▶ Tocar' : '⏸ Pausar';
});

$('playPauseBtn').addEventListener('click', () => {
  viewport.togglePause();
  $('playPauseBtn').textContent = viewport.paused ? '▶ Tocar' : '⏸ Pausar';
});
$('timelineScrubber').addEventListener('input', (event) => {
  if (!viewport.action) return;
  scrubbing = true;
  const from = viewport.clipRange?.from ?? 0;
  const to = viewport.clipRange?.to ?? viewport.action.getClip().duration;
  const target = from + Number(event.target.value) * Math.max(to - from, 0.001);
  viewport.seek(target);
  $('dockTime').textContent = `${target.toFixed(2)} / ${to.toFixed(2)}s`;
});
$('timelineScrubber').addEventListener('change', () => { scrubbing = false; });
$('dockSpeed').addEventListener('change', (event) => {
  const spd = Number(event.target.value) || 1;
  $('clipSpeed').value = spd;
  viewport.setSpeed(spd);
});

function updateQuickActionButtons() {
  for (const btn of $('quickActionsBar').querySelectorAll('button[data-quick]')) {
    btn.classList.toggle('active', btn.dataset.quick === state.activeQuickAction);
  }
}

$('quickActionsBar').addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-quick]');
  if (!btn || !state.subject) return;
  const slot = btn.dataset.quick;
  state.activeQuickAction = slot;
  updateQuickActionButtons();
  if (slot === 'tpose') {
    viewport.stop();
    $('playPauseBtn').textContent = '▶ Tocar';
    $('dockTime').textContent = 'Pose T';
    return;
  }
  const saved = state.actions[slot];
  if (saved && playAction(saved)) return;
  // Fallback to UAL default clips so quick buttons ALWAYS work on any UAL-rigged model
  const fallback = state.catalog?.actionPresets?.hero?.[slot];
  if (fallback && playAction(fallback)) return;
  toast(`Nenhuma animação "${ACTION_SLOTS[slot] ?? slot}" encontrada neste modelo.`, true);
});

// Spacebar pauses/resumes when not typing in an input
window.addEventListener('keydown', (event) => {
  if (event.code !== 'Space') return;
  if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(document.activeElement?.tagName)) return;
  event.preventDefault();
  viewport.togglePause();
  $('playPauseBtn').textContent = viewport.paused ? '▶ Tocar' : '⏸ Pausar';
});

// ---------- models (library + import + QA publish + rename + delete) ----------

async function showModel(entry, bypassCache = false) {
  const gltf = await loadGltf(`${entry.url}?v=${entry.report?.triangles_after ?? 0}-${Date.now()}`, bypassCache);
  const root = cloneSkinned(gltf.scene);
  viewport.show(root, gltf.animations);
  setSubject({
    kind: 'model',
    slug: entry.slug,
    name: entry.meta?.name ?? entry.slug,
    meta: entry.meta ?? {},
    report: entry.report ?? {},
    slots: entry.slots ?? null,
    qa: entry.qa ?? null,
    protected: Boolean(entry.protected),
    clips: await clipsFor(gltf, viewport.usesStandardSkeleton()),
  });
  renderModelList();
}

function renderModelList() {
  const models = state.catalog?.models ?? [];
  $('modelCount').textContent = String(models.length);
  $('modelList').replaceChildren(...(models.length ? models.map((entry) => {
    const item = document.createElement('li');
    item.className = `model-item${state.subject?.slug === entry.slug ? ' active' : ''}`;

    const thumb = entry.cardUrl || entry.referenceUrl
      ? Object.assign(document.createElement('img'), { className: 'model-thumb', src: `${entry.cardUrl || entry.referenceUrl}?t=${Date.now()}`, alt: entry.meta?.name || entry.slug })
      : Object.assign(document.createElement('div'), { className: 'model-thumb', textContent: '🧊' });

    const metaBox = document.createElement('div');
    metaBox.className = 'model-meta';
    const title = document.createElement('strong');
    title.textContent = entry.meta?.name ?? entry.slug;
    const sub = document.createElement('small');
    const tris = entry.report?.triangles_after ? `${entry.report.triangles_after.toLocaleString('pt-BR')} tris` : '';
    const rig = { standard: 'UAL', own: 'próprio', none: 'estático' }[entry.report?.skeleton] ?? '';
    sub.textContent = [tris, rig, entry.slots ? '6 slots' : null].filter(Boolean).join(' · ');
    metaBox.append(title, sub);

    const qaBadge = document.createElement('span');
    const st = entry.qa?.status;
    qaBadge.className = `pill ${st === 'pass' ? 'ok' : st === 'warn' ? 'warn' : 'bad'}`;
    qaBadge.textContent = st === 'pass' ? 'OK' : `${entry.qa?.passed ?? 0}/${entry.qa?.total ?? 0}`;

    item.append(thumb, metaBox, qaBadge);
    item.addEventListener('click', () => {
      state.armoryMode = 'modular';
      updateArmoryModeUi();
      showModel(entry).catch((error) => toast(error.message, true));
    });
    return item;
  }) : [Object.assign(document.createElement('li'), { textContent: 'Nenhum modelo ainda.' })]));
}

async function refreshCatalog() {
  state.catalog = await api('/api/catalog');
  if (state.subject?.kind === 'model') {
    const fresh = state.catalog.models.find((m) => m.slug === state.subject.slug);
    if (fresh) {
      state.subject.meta = fresh.meta ?? {};
      state.subject.report = fresh.report ?? {};
      state.subject.slots = fresh.slots ?? null;
      state.subject.qa = fresh.qa ?? null;
      state.subject.name = fresh.meta?.name ?? fresh.slug;
      $('stageTitle').textContent = state.subject.name;
    }
  }
  renderModelList();
  renderQaPanel();
  renderOutfits();
  renderWearableList();
}

$('publishQaBtn').addEventListener('click', async () => {
  if (state.subject?.kind !== 'model') return;
  $('publishQaBtn').disabled = true;
  $('publishQaBtn').textContent = 'Renderizando card…';
  try {
    const { model } = await api(`/api/models/${state.subject.slug}/publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: state.subject.qa?.category || $('importCategory').value }),
    });
    await refreshCatalog();
    toast(`Publicado! card.png + asset-manifest.json gerados (${model.qa.passed}/${model.qa.total} QA).`);
  } catch (error) {
    toast(error.message, true);
  } finally {
    $('publishQaBtn').disabled = false;
    $('publishQaBtn').textContent = 'Publicar QA (Card + Manifest)';
  }
});

$('renameModelBtn').addEventListener('click', async () => {
  if (state.subject?.kind !== 'model') return;
  const nextName = window.prompt('Novo nome do modelo:', state.subject.name);
  if (!nextName || !nextName.trim()) return;
  try {
    const { model } = await api(`/api/models/${state.subject.slug}/rename`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: nextName.trim() }),
    });
    await refreshCatalog();
    if (model) await showModel(model);
    toast(`Renomeado para "${nextName.trim()}".`);
  } catch (error) {
    toast(error.message, true);
  }
});

$('deleteModelBtn').addEventListener('click', async () => {
  if (state.subject?.kind !== 'model') return;
  const slug = state.subject.slug;
  const isProtected = Boolean(state.subject.protected);
  const msg = isProtected
    ? `ATENÇÃO: "${state.subject.name}" é uma base jogável ativa do Godot! Tem certeza absoluta que quer apagar?`
    : `Apagar "${state.subject.name}" da biblioteca? (Esta ação remove os arquivos do disco.)`;
  if (!window.confirm(msg)) return;
  try {
    await api(`/api/models/${slug}${isProtected ? '?force=1' : ''}`, { method: 'DELETE' });
    state.subject = null;
    await refreshCatalog();
    const first = state.catalog.models[0];
    if (first) await showModel(first);
    else await showHero();
    toast(`Modelo "${slug}" removido.`);
  } catch (error) {
    toast(error.message, true);
  }
});

// ---------- Turnaround Sheet Splitter (Tab 1 - R$ 0) & AI Angles ----------

const ZERO123_AZIMUTHS = [30, 90, 150, 210, 270, 330];
const ZERO123_DEFAULT_PICKS = [90, 150, 270];
const ANGLE_LABELS = { front: 'Frente', back: 'Costas', left: 'Lado esq.', right: 'Lado dir.', three_quarter: '3/4 costas' };
const anglesState = { sheet: null, sheetName: '', front: null, frontName: '', results: [] };

wireDropzone('sheetDrop', 'sheetFile', async (file) => {
  anglesState.sheet = await readFileAsDataUrl(file);
  anglesState.sheetName = file.name.replace(/\.[^.]+$/, '').slice(0, 40);
  showImageIn('sheetDrop', 'sheetLabel', anglesState.sheet);
  await runSheetSplit();
});

$('sheetTol').addEventListener('input', () => { $('sheetTolVal').textContent = $('sheetTol').value; });
$('sheetFeather').addEventListener('input', () => { $('sheetFeatherVal').textContent = $('sheetFeather').value; });

async function runSheetSplit() {
  if (!anglesState.sheet) return toast('Arraste uma folha turnaround (3 ou 4 vistas) primeiro.', true);
  $('sheetSplitBtn').disabled = true;
  try {
    const views = await splitTurnaroundSheet(anglesState.sheet, {
      expectedCount: Number($('sheetCount').value) || 0,
      tolerance: Number($('sheetTol').value) || 0,
      feather: Number($('sheetFeather').value) || 0,
      keepBackground: $('sheetKeepBg').checked,
    });
    anglesState.results = views;
    anglesState.frontName = anglesState.sheetName || 'personagem';
    renderAngleResults();
    toast(`${views.length} vistas recortadas e limpas! Prontas para Gerar 3D ou .ZIP pro Colab.`);
  } catch (error) {
    toast(`Falha ao recortar folha: ${error.message}`, true);
  } finally {
    $('sheetSplitBtn').disabled = false;
  }
}
$('sheetSplitBtn').addEventListener('click', runSheetSplit);

$('anglesZipBtn').addEventListener('click', () => {
  const picked = anglesState.results.filter((r) => r.picked);
  if (!picked.length) return toast('Marque pelo menos uma vista para exportar.', true);
  const used = new Set();
  const files = picked.map((entry, idx) => {
    let base = entry.angle || `view${idx + 1}`;
    if (used.has(base)) base = `${base}_${idx + 1}`;
    used.add(base);
    return { name: `${base}.png`, bytes: dataUrlToBytes(entry.image) };
  });
  const zipBytes = buildZipArchive(files);
  const blob = new Blob([zipBytes], { type: 'application/zip' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${(anglesState.frontName || 'masmorra_views').replace(/[^a-z0-9_-]+/gi, '_')}_colab.zip`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  toast(`Pacote ${link.download} baixado com ${files.length} vistas! Suba na célula 2 do Colab.`);
});

function renderAngleResults() {
  $('anglesResults').hidden = !anglesState.results.length;
  $('anglesCountBadge').textContent = String(anglesState.results.length);
  $('anglesGrid').replaceChildren(...anglesState.results.map((result, index) => {
    const card = document.createElement('div');
    card.className = `angle-card${result.picked ? ' picked' : ''}`;
    card.innerHTML = '<img alt=""><input class="card-check" type="checkbox" title="Usar este ângulo"><a class="card-dl" title="Baixar PNG" download>⬇</a><div class="card-foot"><select></select></div>';
    const img = card.querySelector('img');
    img.src = result.image;
    img.alt = result.label;
    const dl = card.querySelector('a');
    dl.href = result.image;
    dl.download = `${result.angle || `vista_${index + 1}`}.png`;

    const sel = card.querySelector('select');
    for (const [val, txt] of ANGLE_OPTIONS) {
      sel.append(new Option(txt, val, false, val === result.angle));
    }
    sel.addEventListener('change', () => {
      result.angle = sel.value;
      result.label = ANGLE_LABELS[sel.value] || sel.value;
      dl.download = `${result.angle}.png`;
    });

    const toggle = card.querySelector('input');
    toggle.checked = result.picked;
    toggle.addEventListener('change', () => {
      const extraPicked = anglesState.results.filter((item) => item.picked && item.angle !== 'front').length;
      if (toggle.checked && result.angle !== 'front' && extraPicked >= MAX_EXTRA_VIEWS) {
        toggle.checked = false;
        return toast(`No máximo ${MAX_EXTRA_VIEWS} ângulos além da frente.`, true);
      }
      result.picked = toggle.checked;
      card.classList.toggle('picked', toggle.checked);
    });

    img.addEventListener('click', () => {
      const zoom = document.createElement('div');
      zoom.className = 'angle-zoom';
      zoom.innerHTML = '<img alt="">';
      zoom.querySelector('img').src = result.image;
      zoom.addEventListener('click', () => zoom.remove());
      document.body.append(zoom);
    });
    return card;
  }));
}

// ---------- AI View Generator (secondary details panel in Tab 1) ----------

function selectedViewProvider() {
  return state.catalog?.generators.views.find((provider) => provider.id === $('anglesProvider').value);
}

function pickedAngles() {
  return [...$('anglesPicks').querySelectorAll('input:checked')].map((input) => input.value);
}

function renderCosts() {
  const generators = state.catalog?.generators ?? {};
  const steps = [
    ['1. Turnaround 2D', [
      { label: 'Gemini / Nano Banana + Recortador Studio', free: true, price: 'R$ 0', cost: 'gere 3-4 vistas no app do Gemini e recorte automático aqui (anti-halo + .zip)' },
      ...(generators.views ?? []),
    ]],
    ['2. Gerar 3D', [
      { label: 'Google Colab · Hunyuan3D-2mv Alta Definição (384³)', free: true, price: 'R$ 0', cost: 'melhor qualidade grátis (GPU T4); sem limite rígido do ZeroGPU, notebook pronto no Studio' },
      { label: 'TripoSR no seu PC', free: true, price: 'R$ 0', cost: 'roda na sua placa de vídeo local (bom para rascunhos rápidos)' },
      ...(generators.cloud ?? []),
    ]],
    ['3. Rig, Normal Map & Roupas', [
      { label: 'Blender 4.5 Local (Auto-Rig UAL + Normal Bake + Slots)', free: true, price: 'R$ 0', cost: '100% local: protege rosto/mãos, assa normal map, corta 6 slots e cria shape keys' },
    ]],
  ];
  const rows = steps.flatMap(([step, providers]) => [...providers]
    .sort((a, b) => Number(b.free) - Number(a.free))
    .map((provider) => {
      const row = document.createElement('tr');
      if (provider.free) row.className = 'free';
      for (const text of [step, provider.label, provider.price, provider.cost]) {
        row.append(Object.assign(document.createElement('td'), { textContent: text ?? '' }));
      }
      return row;
    }));
  $('costsRows').replaceChildren(...rows);
}
$('costsBtn').addEventListener('click', () => $('costsDialog').showModal());

function renderViewProviders() {
  const select = $('anglesProvider');
  select.replaceChildren(...state.catalog.generators.views.map((provider) => new Option(`${provider.label} · ${provider.free ? 'grátis' : 'pago'}`, provider.id)));
  updateAnglesFields();
}

function updateAnglesFields() {
  const provider = selectedViewProvider();
  if (!provider) return;
  const canPick = Boolean(provider.supportsPoseAndAngles);
  $('anglesPicks').disabled = !canPick;
  $('anglesPose').disabled = !canPick;
  $('anglesKeyFields').hidden = false;
  $('anglesCostLine').hidden = provider.free;
  $('anglesCostOk').checked = false;
  $('anglesKeyLabel').textContent = provider.free ? 'Token do Hugging Face (opcional)' : `Chave da API ${provider.service}`;
  $('anglesKey').placeholder = provider.serverKey ? `usando ${provider.keyEnv} do servidor` : `${provider.keyHint} (não fica salva)`;
  const count = pickedAngles().length;
  $('anglesCost').textContent = !canPick
    ? `Custo: ${provider.cost}.`
    : provider.free
      ? `Custo: ${provider.cost}. Vai desenhar ${count} ângulo(s).`
      : `Custo: ${provider.cost}. Com ${count} ângulo(s): ${provider.price} × ${count}.`;
  $('anglesCostConfirm').textContent = `Entendo que são ${count} imagem(ns) paga(s) (${provider.price} cada)`;
}

$('anglesProvider').addEventListener('change', updateAnglesFields);
$('anglesPicks').addEventListener('change', updateAnglesFields);
$('anglesCopyPrompt').addEventListener('click', async () => {
  const angles = pickedAngles();
  const pose = $('anglesPose').value || 'tpose';
  const promptMap = state.catalog.viewPromptsByPose?.[pose] ?? state.catalog.viewPrompts;
  const prompts = (angles.length ? angles : ['front']).map((angle) => `${ANGLE_LABELS[angle] ?? angle}:\n${promptMap[angle]}`);
  await navigator.clipboard.writeText(prompts.join('\n\n'));
  toast('Prompts de ângulos copiados!');
});

wireDropzone('anglesDrop', 'anglesFile', async (file) => {
  anglesState.front = await readFileAsDataUrl(file);
  anglesState.frontName = file.name.replace(/\.[^.]+$/, '').slice(0, 40);
  showImageIn('anglesDrop', 'anglesLabel', anglesState.front);
});

async function cutZero123Sheet(dataUrl) {
  const sheet = new Image();
  sheet.src = dataUrl;
  await sheet.decode();
  const [rows, columns] = sheet.naturalHeight > sheet.naturalWidth ? [3, 2] : [2, 3];
  const width = sheet.naturalWidth / columns;
  const height = sheet.naturalHeight / rows;
  return ZERO123_AZIMUTHS.map((azimuth, index) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').drawImage(sheet, (index % columns) * width, Math.floor(index / columns) * height, width, height, 0, 0, width, height);
    const angle = azimuth === 90 ? 'left' : azimuth === 270 ? 'right' : 'back';
    return { angle, label: `Giro ${azimuth}°`, image: canvas.toDataURL('image/png'), picked: ZERO123_DEFAULT_PICKS.includes(azimuth) };
  });
}

$('anglesBtn').addEventListener('click', async () => {
  if (!anglesState.front) return toast('Escolha a imagem de frente.', true);
  const provider = selectedViewProvider();
  const angles = pickedAngles();
  if (provider.supportsPoseAndAngles && !angles.length) return toast('Marque pelo menos um ângulo.', true);
  if (!provider.free && !$('anglesKey').value.trim() && !provider.serverKey) return toast(`Informe a chave da API ${provider.service}.`, true);
  if (!provider.free && !$('anglesCostOk').checked) return toast(`Confirme o custo (${provider.price} por ângulo) antes de gerar.`, true);
  $('anglesBtn').disabled = true;
  setProgress('anglesProgress', 0.02, 'Enviando…');
  try {
    const { jobId } = await api('/api/views', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider: provider.id,
        imageDataUrl: await shrinkImage(anglesState.front, CLOUD_IMAGE_MAX_SIDE),
        angles,
        pose: $('anglesPose').value,
        apiKey: $('anglesKey').value.trim(),
        costConfirmed: !provider.free && $('anglesCostOk').checked,
      }),
    });
    const { model: output } = await waitForJob(jobId, 'anglesProgress');
    const results = output.grid
      ? await cutZero123Sheet(output.grid)
      : output.views.map((view) => ({ angle: view.angle, label: ANGLE_LABELS[view.angle] ?? view.angle, image: view.image, picked: true }));
    anglesState.results = [...results, ...anglesState.results];
    renderAngleResults();
    setProgress('anglesProgress', 1, 'Pronto! Revise as vistas acima.');
  } catch (error) {
    setProgress('anglesProgress', 1, error.message, true);
  } finally {
    $('anglesCostOk').checked = false;
    $('anglesBtn').disabled = false;
  }
});

// ---------- Generate 3D (Tab 2) ----------

let referenceDataUrl = null;
let extraViews = []; // [{ angle, image }]

function setReference(dataUrl, name) {
  referenceDataUrl = dataUrl;
  showImageIn('referenceDrop', 'referenceLabel', dataUrl);
  if (name) $('generateName').value = name;
}

wireDropzone('referenceDrop', 'referenceFile', async (file) => {
  setReference(await readFileAsDataUrl(file), file.name.replace(/\.[^.]+$/, '').slice(0, 40));
});

function renderExtraViews() {
  $('viewsThumbs').replaceChildren(...extraViews.map((view, index) => {
    const thumb = new Image();
    thumb.src = view.image;
    thumb.alt = ANGLE_LABELS[view.angle] || `Ângulo ${index + 2}`;
    thumb.title = `${thumb.alt} (botão direito remove)`;
    thumb.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      extraViews.splice(index, 1);
      renderExtraViews();
      updateCloudFields();
    });
    return thumb;
  }));
  $('viewsLabel').textContent = extraViews.length
    ? `${extraViews.length} de ${MAX_EXTRA_VIEWS} vistas extras carregadas (botão direito remove)`
    : `Outros ângulos (opcional, até ${MAX_EXTRA_VIEWS}): costas, lados…`;
}

async function addExtraViews(files) {
  for (const file of [...files].filter((item) => item.type.startsWith('image/'))) {
    if (extraViews.length >= MAX_EXTRA_VIEWS) break;
    const lower = file.name.toLowerCase();
    const angle = lower.includes('back') || lower.includes('costa') ? 'back'
      : lower.includes('right') || lower.includes('dir') ? 'right'
        : lower.includes('left') || lower.includes('esq') ? 'left' : '';
    extraViews.push({ angle, image: await readFileAsDataUrl(file) });
  }
  renderExtraViews();
  updateCloudFields();
}

$('viewsFile').addEventListener('change', () => addExtraViews($('viewsFile').files));
$('viewsDrop').addEventListener('dragover', (event) => { event.preventDefault(); $('viewsDrop').classList.add('over'); });
$('viewsDrop').addEventListener('dragleave', () => $('viewsDrop').classList.remove('over'));
$('viewsDrop').addEventListener('drop', (event) => {
  event.preventDefault();
  $('viewsDrop').classList.remove('over');
  addExtraViews(event.dataTransfer.files);
});

$('anglesUse').addEventListener('click', () => {
  const newFront = anglesState.results.find((result) => result.picked && result.angle === 'front') || anglesState.results.find((r) => r.picked);
  const picked = anglesState.results.filter((result) => result.picked && result !== newFront);
  if (!newFront && !picked.length) return toast('Marque pelo menos uma vista.', true);
  setReference(newFront?.image ?? anglesState.front, anglesState.frontName);
  extraViews = picked.slice(0, MAX_EXTRA_VIEWS).map((r) => ({ angle: r.angle, image: r.image }));
  renderExtraViews();
  if (!selectedCloudProvider()?.multiView) $('generateProvider').value = 'hf-hunyuan2mv';
  updateCloudFields();
  switchTab('generate');
  toast(`Frente + ${extraViews.length} vista(s) prontas para gerar em 3D!`);
});

$('genGoImportBtn').addEventListener('click', () => switchTab('import'));

function selectedCloudProvider() {
  return state.catalog?.generators.cloud.find((provider) => provider.id === $('generateProvider').value);
}

function renderProviders() {
  const select = $('generateProvider');
  const group = (label, providers, suffix) => {
    const element = document.createElement('optgroup');
    element.label = label;
    element.append(...providers.map((provider) => new Option(`${provider.label} · ${suffix}`, provider.id)));
    return element;
  };
  const cloud = state.catalog.generators.cloud;
  select.querySelectorAll('optgroup').forEach((element) => element.remove());
  select.append(
    group('Grátis na nuvem (Hugging Face — Multi-View)', cloud.filter((provider) => provider.free), 'R$ 0'),
    group('Pagos (sua chave, pede confirmação)', cloud.filter((provider) => !provider.free), 'pago'),
  );
  // Default to free Hunyuan3D-2mv (best free cloud option)
  if (cloud.some((p) => p.id === 'hf-hunyuan2mv')) select.value = 'hf-hunyuan2mv';
  updateCloudFields();
}

function updateCloudFields() {
  const provider = selectedCloudProvider();
  const usesViews = Boolean(provider?.multiView);
  $('viewsHint').textContent = !extraViews.length
    ? 'Hunyuan3D-2mv e TRELLIS usam até 4 vistas de graça (ou use o Colab R$ 0 acima para máxima definição).'
    : usesViews ? `Este gerador vai usar as ${extraViews.length + 1} vistas juntas.`
      : 'Este gerador usa só a imagem da frente; escolha Hunyuan3D-2mv ou TRELLIS para usar todas as vistas.';
  $('cloudFields').hidden = !provider;
  $('cloudCostOk').checked = false;
  if (!provider) return;
  $('cloudCost').textContent = `Custo: ${provider.cost}.`;
  $('cloudKeyLabel').textContent = provider.free ? 'Token do Hugging Face (opcional, aumenta cota grátis)' : `Chave da API ${provider.service}`;
  $('cloudCostOk').closest('label').hidden = provider.free;
  $('cloudKey').placeholder = provider.serverKey ? `usando ${provider.keyEnv} do servidor` : `${provider.keyHint} (não fica salva)`;
  $('cloudCostConfirm').textContent = `Entendo que esta geração é paga (${provider.price} por modelo)`;
}
$('generateProvider').addEventListener('change', updateCloudFields);

async function shrinkImage(dataUrl, maxSide) {
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  const ratio = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
  if (ratio === 1) return dataUrl;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.naturalWidth * ratio);
  canvas.height = Math.round(image.naturalHeight * ratio);
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}

$('generateBtn').addEventListener('click', async () => {
  if (!referenceDataUrl) return toast('Escolha uma imagem de referência (Frente).', true);
  const provider = $('generateProvider').value;
  const cloud = selectedCloudProvider();
  if (cloud && !cloud.free && !$('cloudKey').value.trim() && !cloud.serverKey) return toast(`Informe a chave da API ${cloud.service}.`, true);
  if (cloud && !cloud.free && !$('cloudCostOk').checked) return toast(`Confirme o custo (${cloud.cost}) antes de gerar.`, true);
  $('generateBtn').disabled = true;
  setProgress('generateProgress', 0.02, 'Enviando…');
  try {
    const preparedExtras = cloud?.multiView
      ? await Promise.all(extraViews.map(async (v) => ({ angle: v.angle, image: await shrinkImage(v.image, CLOUD_IMAGE_MAX_SIDE) })))
      : [];
    const { jobId } = await api('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider,
        name: $('generateName').value,
        category: $('generateCategory').value,
        imageDataUrl: cloud ? await shrinkImage(referenceDataUrl, CLOUD_IMAGE_MAX_SIDE) : referenceDataUrl,
        extraImages: preparedExtras,
        height: Number($('generateHeight').value),
        maxTriangles: Number($('generateTriangles').value),
        autorig: $('generateRig').checked,
        protectDetails: $('generateProtectDetails').checked,
        bakeNormals: $('generateBakeNormals').checked,
        bindPose: $('generateBindPose').value,
        apiKey: cloud ? $('cloudKey').value.trim() : '',
        costConfirmed: Boolean(cloud) && $('cloudCostOk').checked,
      }),
    });
    const job = await waitForJob(jobId, 'generateProgress');
    await refreshCatalog();
    await showModel(job.model, true);
    setProgress('generateProgress', 1, 'Pronto! Modelo processado e salvo na biblioteca.');
  } catch (error) {
    setProgress('generateProgress', 1, error.message, true);
  } finally {
    $('cloudCostOk').checked = false;
    $('generateBtn').disabled = false;
  }
});

async function waitForJob(jobId, progressId) {
  for (;;) {
    await new Promise((resolve) => setTimeout(resolve, JOB_POLL_MS));
    const job = await api(`/api/jobs/${jobId}`);
    if (job.status === 'error') throw new Error(job.message);
    setProgress(progressId, job.progress, job.message);
    if (job.status === 'done') return job;
  }
}

// ---------- Import .glb (Tab 3) ----------

let importFile = null;
wireDropzone('modelDrop', 'modelFile', (file) => {
  importFile = file;
  $('modelLabel').textContent = `${file.name} (${(file.size / 1048576).toFixed(1)} MB)`;
  $('importName').value = file.name.replace(/\.[^.]+$/, '').slice(0, 40);
});

$('importBtn').addEventListener('click', async () => {
  if (!importFile) return toast('Escolha um arquivo .glb.', true);
  $('importBtn').disabled = true;
  setProgress('importProgress', 0.35, 'Blender: rig UAL + proteção rosto/mãos + Normal Map…');
  try {
    const query = new URLSearchParams({
      name: $('importName').value,
      category: $('importCategory').value,
      height: $('importHeight').value,
      yaw: $('importYaw').value,
      maxTriangles: $('importTriangles').value,
      autorig: $('importRig').checked ? '1' : '0',
      protectDetails: $('importProtectDetails').checked ? '1' : '0',
      bakeNormals: $('importBakeNormals').checked ? '1' : '0',
      bindPose: $('importBindPose').value,
    });
    const { model } = await api(`/api/models?${query}`, { method: 'POST', body: importFile });
    await refreshCatalog();
    await showModel(model, true);
    const unweighted = model.report?.unweighted_vertices ?? 0;
    const baked = model.report?.normal_map_baked ? ' · Normal Map assado!' : '';
    setProgress('importProgress', 1, unweighted ? `Pronto (${unweighted} vértices sem osso).` : `Pronto! 0 vértices soltos${baked}`);
  } catch (error) {
    setProgress('importProgress', 1, error.message, true);
  } finally {
    $('importBtn').disabled = false;
  }
});

$('actionsSave').addEventListener('click', () => saveMeta('Ações salvas no modelo.'));
$('styleSave').addEventListener('click', () => saveMeta('Estilo salvo no modelo.'));

async function saveMeta(message) {
  if (state.subject?.kind !== 'model') return toast('Carregue um modelo da biblioteca para salvar.', true);
  try {
    const { meta } = await api(`/api/models/${state.subject.slug}/meta`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actions: state.actions, style: viewport.style, category: state.subject.qa?.category }),
    });
    state.subject.meta = meta;
    await refreshCatalog();
    toast(message);
  } catch (error) {
    toast(error.message, true);
  }
}

// ---------- Tab 4: Modular Customization, Slot Inspector & Wearable Importer ----------

function updateArmoryModeUi() {
  const isMod = state.armoryMode === 'modular';
  $('modeModularBtn').classList.toggle('active', isMod);
  $('modeLegacyBtn').classList.toggle('active', !isMod);
  $('modularControls').hidden = !isMod;
  $('modularPanels').hidden = !isMod;
  $('legacyArmoryPanels').hidden = isMod;
}

$('modeModularBtn').addEventListener('click', async () => {
  state.armoryMode = 'modular';
  updateArmoryModeUi();
  if (state.subject?.kind !== 'model') {
    const base = state.catalog?.models.find((m) => m.slug === 'heroi_masculino') || state.catalog?.models[0];
    if (base) await showModel(base);
  } else {
    renderModularInspector();
  }
});

$('modeLegacyBtn').addEventListener('click', async () => {
  state.armoryMode = 'legacy';
  updateArmoryModeUi();
  await showHero().catch((error) => toast(error.message, true));
});

async function loadBaseBySlug(slug) {
  const found = state.catalog?.models.find((m) => m.slug === slug);
  if (!found) return toast(`Base "${slug}" não encontrada na biblioteca.`, true);
  state.armoryMode = 'modular';
  updateArmoryModeUi();
  await showModel(found);
}
$('loadBaseMaleBtn').addEventListener('click', () => loadBaseBySlug('heroi_masculino'));
$('loadBaseFemaleBtn').addEventListener('click', () => loadBaseBySlug('heroi_feminino'));

function renderModularInspector() {
  const keys = viewport.getShapeKeys();
  const keyBox = $('shapeKeysContainer');
  if (!keys.size) {
    $('shapeKeysHint').textContent = 'Este modelo ainda não tem Shape Keys de personalização. Clique em "Gerar Slots + Sliders" abaixo para preparar o corpo base automaticamente no Blender.';
    keyBox.replaceChildren();
  } else {
    $('shapeKeysHint').textContent = `${keys.size} sliders nativos gravados no .glb — deslize para testar em tempo real:`;
    keyBox.replaceChildren(...[...keys.entries()].map(([name, val]) => {
      const row = document.createElement('div');
      row.className = 'slider-row';
      row.innerHTML = '<div class="slider-head"><span></span><b>0%</b></div><input type="range" min="0" max="1" step="0.02" value="0">';
      row.querySelector('span').textContent = SHAPE_KEY_LABELS[name] || name;
      const input = row.querySelector('input');
      const valLabel = row.querySelector('b');
      input.value = String(val);
      valLabel.textContent = `${Math.round(val * 100)}%`;
      input.addEventListener('input', () => {
        const v = Number(input.value);
        valLabel.textContent = `${Math.round(v * 100)}%`;
        viewport.setShapeKey(name, v);
      });
      return row;
    }));
  }

  const slots = viewport.getModularSlots();
  const slotBox = $('modularSlotsList');
  if (!slots.size) {
    $('slotsHint').textContent = 'Modelo em peça única. Promova para Base Masc./Fem. ou clique em "Gerar Slots + Sliders" para dividir em Head / Hair / Torso / Hands / Legs / Feet.';
    slotBox.replaceChildren();
  } else {
    $('slotsHint').textContent = `${slots.size} slots modulares detectados no esqueleto UAL:`;
    slotBox.replaceChildren(...[...slots.entries()].map(([slotName, meshes]) => {
      const row = document.createElement('label');
      row.className = 'piece check';
      row.innerHTML = '<input type="checkbox" checked><span></span><input type="color" value="#ffffff" title="Testar cor / tinta do slot">';
      const [toggle, labelEl, color] = row.children;
      labelEl.textContent = `${SLOT_LABELS[slotName] || slotName} (Slot_${slotName})`;
      toggle.checked = meshes.some((m) => m.visible);
      toggle.addEventListener('change', () => viewport.setSlotVisible(slotName, toggle.checked));
      color.addEventListener('input', () => viewport.setSlotTint(slotName, color.value));
      return row;
    }));
  }
}

$('resetMorphsBtn').addEventListener('click', () => {
  for (const name of viewport.getShapeKeys().keys()) viewport.setShapeKey(name, 0);
  renderModularInspector();
});

$('upgradeSlotsBtn').addEventListener('click', async () => {
  if (state.subject?.kind !== 'model') return toast('Selecione um modelo da biblioteca primeiro.', true);
  const gender = state.subject.slug.includes('fem') ? 'f' : 'm';
  $('upgradeSlotsBtn').disabled = true;
  $('upgradeSlotsBtn').textContent = 'Gerando no Blender…';
  try {
    await api('/api/player-base', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: state.subject.slug, gender }),
    });
    await refreshCatalog();
    const updated = state.catalog.models.find((m) => m.slug === state.subject.slug);
    if (updated) await showModel(updated, true);
    toast('6 Slots Modulares + 5 Shape Keys de customização gerados no .glb!');
  } catch (error) {
    toast(error.message, true);
  } finally {
    $('upgradeSlotsBtn').disabled = false;
    $('upgradeSlotsBtn').textContent = 'Gerar Slots + Sliders';
  }
});

// Wearable importer (Blender weight-transfer)
let wearableFile = null;
wireDropzone('wearableDrop', 'wearableFile', (file) => {
  wearableFile = file;
  $('wearableLabel').textContent = `${file.name} (${(file.size / 1048576).toFixed(1)} MB)`;
  $('wearableName').value = file.name.replace(/\.[^.]+$/, '').slice(0, 40);
});

$('wearableImportBtn').addEventListener('click', async () => {
  if (!wearableFile) return toast('Escolha o arquivo .glb da peça de roupa ou cabelo.', true);
  $('wearableImportBtn').disabled = true;
  setProgress('wearableProgress', 0.3, 'Blender: ajustando ao slot e transferindo pesos dos 65 ossos…');
  try {
    const query = new URLSearchParams({
      name: $('wearableName').value,
      slot: $('wearableSlot').value,
      gender: $('wearableGender').value,
      scale: $('wearableScale').value,
      yaw: $('wearableYaw').value,
      offsetY: $('wearableOffsetY').value,
      offsetZ: $('wearableOffsetZ').value,
    });
    const { wearable } = await api(`/api/wearables?${query}`, { method: 'POST', body: wearableFile });
    await refreshCatalog();
    if (wearable) await toggleWearableOnModel(wearable, true);
    setProgress('wearableProgress', 1, `Peça "${wearable.name}" ligada ao esqueleto UAL e pronta pro Godot!`);
  } catch (error) {
    setProgress('wearableProgress', 1, error.message, true);
  } finally {
    $('wearableImportBtn').disabled = false;
  }
});

async function toggleWearableOnModel(wearable, equip) {
  if (!equip) {
    viewport.detachWearable(wearable.slot);
    if (wearable.slot === 'Hair') viewport.setSlotVisible('Hair', true);
    renderWearableList();
    return;
  }
  const gltf = await loadGltf(`${wearable.url}?v=${Date.now()}`, true);
  const tint = state.modularWearableTints[`${wearable.slot}/${wearable.slug}`] || '#ffffff';
  viewport.attachWearable(wearable.slot, wearable.slug, cloneSkinned(gltf.scene), tint);
  if (wearable.slot === 'Hair') viewport.setSlotVisible('Hair', false);
  renderModularInspector();
  renderWearableList();
}

function renderWearableList() {
  const list = state.catalog?.wearables ?? [];
  $('wearableCount').textContent = String(list.length);
  const container = $('wearableList');
  if (!list.length) {
    container.replaceChildren(Object.assign(document.createElement('p'), {
      className: 'hint',
      textContent: 'Nenhuma peça modular importada ainda. Suba um .glb acima para vestir o herói.',
    }));
    return;
  }
  container.replaceChildren(...list.map((w) => {
    const equipped = viewport.attachedWearables.get(w.slot)?.key === w.slug;
    const key = `${w.slot}/${w.slug}`;
    const row = document.createElement('div');
    row.className = 'piece';
    row.innerHTML = '<input type="checkbox"><span></span><input type="color" value="#ffffff" title="Cor da peça"><button class="btn danger xs fit" type="button" title="Apagar peça">✕</button>';
    const [toggle, labelEl, color, delBtn] = row.children;
    toggle.checked = equipped;
    labelEl.textContent = `[${w.slot}] ${w.name}`;
    color.value = state.modularWearableTints[key] || '#ffffff';
    toggle.addEventListener('change', () => toggleWearableOnModel(w, toggle.checked).catch((e) => toast(e.message, true)));
    color.addEventListener('input', () => {
      state.modularWearableTints[key] = color.value;
      if (viewport.attachedWearables.get(w.slot)?.key === w.slug) viewport.setWearableTint(w.slot, color.value);
    });
    delBtn.addEventListener('click', async () => {
      if (!window.confirm(`Remover peça "${w.name}"?`)) return;
      try {
        if (equipped) viewport.detachWearable(w.slot);
        await api(`/api/wearables/${w.slot}/${w.slug}`, { method: 'DELETE' });
        await refreshCatalog();
        toast(`Peça "${w.name}" removida.`);
      } catch (error) {
        toast(error.message, true);
      }
    });
    return row;
  }));
}

// ---------- Legacy Valdoria armory ----------

function bindPiece(heroRoot, pieceScene) {
  const bones = new Map();
  heroRoot.traverse((node) => { if (node.isBone) bones.set(node.name, node); });
  const meshes = [];
  pieceScene.traverse((node) => {
    if (!node.isSkinnedMesh) return;
    const skeleton = new THREE.Skeleton(node.skeleton.bones.map((bone) => bones.get(bone.name)), node.skeleton.boneInverses);
    const materials = [].concat(node.material).map((material) => material.clone());
    const mesh = new THREE.SkinnedMesh(node.geometry, Array.isArray(node.material) ? materials : materials[0]);
    mesh.name = node.name;
    mesh.castShadow = true;
    const parent = heroRoot.getObjectByName(node.parent.name) ?? heroRoot;
    parent.add(mesh);
    mesh.bind(skeleton, node.bindMatrix.clone());
    meshes.push(mesh);
  });
  return meshes;
}

async function showHero() {
  const wardrobe = state.catalog.wardrobe;
  const base = await loadGltf(`${wardrobe.folder}/${wardrobe.base}`);
  const root = cloneSkinned(base.scene);
  const pieces = {};
  const ids = wardrobe.groups.flatMap((group) => group.pieces.map((piece) => piece.id));
  const gltfs = await Promise.all(ids.map((id) => loadGltf(`${wardrobe.folder}/${id}.glb`)));
  ids.forEach((id, index) => {
    pieces[id] = { meshes: bindPiece(root, gltfs[index].scene), worn: wardrobe.default_worn.includes(id), tint: '#ffffff' };
  });
  state.hero = { root, pieces };
  viewport.show(root, base.animations);
  updateHeroVisibility();
  setSubject({ kind: 'hero', name: 'Herói de Valdoria (Legado)', meta: {}, clips: await clipsFor(base, true) });
  renderArmory();
}

function updateHeroVisibility() {
  const { root, pieces } = state.hero;
  const hidden = new Set();
  for (const group of state.catalog.wardrobe.groups) {
    for (const piece of group.pieces) {
      if (pieces[piece.id].worn) piece.hides.forEach((name) => hidden.add(name));
    }
  }
  root.traverse((node) => {
    if (node.isMesh && !Object.values(pieces).some((piece) => piece.meshes.includes(node))) {
      node.visible = !hidden.has(node.name) && !hidden.has(node.parent?.name);
    }
  });
  for (const piece of Object.values(pieces)) {
    for (const mesh of piece.meshes) {
      mesh.visible = piece.worn;
      [].concat(mesh.userData.originalMaterial ?? mesh.material).forEach((material) => material.color?.set(piece.tint));
    }
  }
  viewport.applyStyle(viewport.style);
}

function renderArmory() {
  const container = $('armoryPieces');
  container.replaceChildren();
  for (const group of state.catalog.wardrobe.groups) {
    container.append(Object.assign(document.createElement('div'), { className: 'group-label', textContent: group.label }));
    for (const piece of group.pieces) {
      const entry = state.hero.pieces[piece.id];
      const row = document.createElement('label');
      row.className = 'piece check';
      row.innerHTML = '<input type="checkbox"><span></span><input type="color">';
      const [toggle, , color] = row.children;
      row.children[1].textContent = piece.label;
      toggle.checked = entry.worn;
      color.value = entry.tint;
      toggle.addEventListener('change', () => { entry.worn = toggle.checked; updateHeroVisibility(); });
      color.addEventListener('input', () => { entry.tint = color.value; updateHeroVisibility(); });
      container.append(row);
    }
  }
}

function setAllPieces(worn) {
  if (!state.hero) return;
  for (const piece of Object.values(state.hero.pieces)) piece.worn = worn;
  updateHeroVisibility();
  renderArmory();
}
$('armoryAll').addEventListener('click', () => setAllPieces(true));
$('armoryNone').addEventListener('click', () => setAllPieces(false));

$('outfitSave').addEventListener('click', async () => {
  if (!state.hero) return;
  const pieces = Object.entries(state.hero.pieces);
  try {
    await api('/api/outfits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: $('outfitName').value,
        worn: pieces.filter(([, piece]) => piece.worn).map(([id]) => id),
        tints: Object.fromEntries(pieces.filter(([, piece]) => piece.tint !== '#ffffff').map(([id, piece]) => [id, piece.tint])),
      }),
    });
    await refreshCatalog();
    toast('Conjunto salvo!');
  } catch (error) {
    toast(error.message, true);
  }
});

function renderOutfits() {
  const outfits = state.catalog?.outfits ?? [];
  $('outfitList').replaceChildren(...outfits.map((outfit) => {
    const item = document.createElement('li');
    item.innerHTML = '<span></span><small></small>';
    item.firstChild.textContent = outfit.name;
    item.lastChild.textContent = `${outfit.worn.length} peças`;
    item.addEventListener('click', () => {
      if (!state.hero) return;
      for (const [id, piece] of Object.entries(state.hero.pieces)) {
        piece.worn = outfit.worn.includes(id);
        piece.tint = outfit.tints?.[id] ?? '#ffffff';
      }
      $('outfitName').value = outfit.name;
      updateHeroVisibility();
      renderArmory();
    });
    return item;
  }));
}

// ---------- Styles (Tab 6) ----------

function renderStyleCards() {
  $('styleSave').disabled = state.subject?.kind !== 'model';
  $('styleCards').replaceChildren(...Object.entries(STYLES).map(([id, style]) => {
    const button = document.createElement('button');
    button.className = `btn card${viewport.style === id ? ' active' : ''}`;
    button.innerHTML = '<span></span><small></small>';
    button.firstChild.textContent = style.label;
    button.lastChild.textContent = style.description;
    button.addEventListener('click', () => { viewport.applyStyle(id); renderStyleCards(); });
    return button;
  }));
}
$('outlineWidth').addEventListener('input', (event) => {
  viewport.styleOptions.outline = Number(event.target.value);
  viewport.applyStyle(viewport.style);
});
$('chibiHead').addEventListener('input', (event) => { viewport.styleOptions.chibiHead = Number(event.target.value); });

// ---------- Shell, cameras & Style Bible prompts ----------

for (const button of document.querySelectorAll('.tab-btn')) {
  button.addEventListener('click', () => {
    switchTab(button.dataset.tab);
    if (button.dataset.tab === 'armory') {
      updateArmoryModeUi();
      if (state.armoryMode === 'modular') renderModularInspector();
      else if (state.subject?.kind !== 'hero') showHero().catch((error) => toast(error.message, true));
    }
  });
}

for (const id of ['clipFrom', 'clipTo', 'clipSpeed', 'clipLoop']) {
  $(id).addEventListener('change', () => {
    const range = currentRange();
    viewport.setRange(range.from, range.to, range.speed, range.loop);
  });
}
$('clipSearch').addEventListener('input', renderClips);
$('turntable').addEventListener('change', (event) => { viewport.turntable = event.target.checked; });
$('brightStage').addEventListener('change', (event) => { viewport.setBrightStage(event.target.checked); });
$('wireframeToggle').addEventListener('change', (event) => { viewport.setWireframe(event.target.checked); });
$('skeletonToggle').addEventListener('change', (event) => { viewport.setShowSkeleton(event.target.checked); });
$('isoQaBtn').addEventListener('click', () => viewport.model && viewport.framePreset('iso50'));
$('frameBtn').addEventListener('click', () => viewport.model && viewport.frameModel(true));
for (const btn of document.querySelectorAll('[data-cam]')) {
  btn.addEventListener('click', () => viewport.model && viewport.framePreset(btn.dataset.cam));
}

const BIBLE_PRESETS = {
  player_m: { height: 1.78, triangles: 18000, bindPose: 'auto', rig: true },
  player_f: { height: 1.66, triangles: 18000, bindPose: 'auto', rig: true },
  npc: { height: 1.75, triangles: 10000, bindPose: 'auto', rig: true },
  common: { height: 1.4, triangles: 4500, bindPose: 'auto', rig: true },
  elite: { height: 1.9, triangles: 7500, bindPose: 'auto', rig: true },
  boss: { height: 3.6, triangles: 24000, bindPose: 'auto', rig: true },
};

const STYLE_ANCHOR_BIBLE = 'Style: bright semi-realistic modern-adventure isometric ARPG game asset (inspired by Lost Ark and Marvel Heroes clarity), grounded realistic 7.5-head human proportions with crisp sculpted facial features (clear eyes, brows, nose bridge, lips), cleanly separated five fingers on open hands, and defined athletic muscle anatomy (deltoids, pectorals, forearms, calves). Crisp bold garment shapes without tiny noisy details, clean vibrant color palette with clear color blocking. Clean PBR materials with distinct matte fabric, smooth leather, satin metal, and natural skin. No glowing effects, no energy auras, no particles. Flat, even bright studio lighting, no harsh shadows, solid uniform light-gray background (#D9DEE7), sharp focus, 4K.';

const BIBLE_PROMPT_HERO = `3D playable RPG character BASE BODY turnaround sheet designed specifically for modular character customization (hair swapping, clothing layering, and body/face blendshapes) of a single [GÊNERO, ex: athletic male base hero (1.78m) in plain matte dark-gray boxer briefs / athletic female base hero (1.66m) in plain matte dark-gray sports bra and briefs], showing 4 strictly aligned orthographic views side by side with generous empty margin between each view (no text, no labels, no grid lines): front view, left side profile view, right side profile view, and back view.\n\nCRITICAL MODULAR BASE REQUIREMENTS:\n- 100% BALD HEAD (completely smooth shaved scalp with ZERO hair on the head, clean sculpted cranium and 100% fully visible ears) so interchangeable modular hairstyles (Slot_Hair) and helmets snap cleanly with zero seams.\n- Symmetrical A-pose (arms angled 40 degrees down, clearly separated from torso; PALMS FACING FORWARD with ALL 5 FINGERS clearly open, splayed and separated so every finger rigs cleanly; legs slightly apart, feet flat on the same horizontal ground line across all 4 views).\n- Crisp sculpted semi-realistic facial features (clear eyes, clean eyebrows, defined nose bridge, natural lips, sharp jawline) and well-defined athletic musculature (deltoids, pectorals/clavicles, toned abs, forearms, quads, calves).\n- Plain minimal matte dark slate-gray athletic underwear ONLY. No hair, no accessories, no weapons, no logos.\n\n${STYLE_ANCHOR_BIBLE}`;

const BIBLE_PROMPT_MOB = `3D creature turnaround sheet of a single [TIPO DE MONSTRO, ex: crystalline-horned beast / goblin hunter], showing 3 strictly aligned orthographic views side by side with clean empty margin between views: front view, side profile view, and back view.\n\nFull body visible from head to feet/paws, standing in a neutral symmetrical pose with limbs clearly separated from the main body for 3D rigging.\n\nDetails: [ANATOMIA E CORES]. Bold readable silhouette from a 50-degree top-down camera angle, crisp sculpted surface details.\n\n${STYLE_ANCHOR_BIBLE}`;

const BIBLE_PROMPT_GEAR = `3D modular game equipment or hairstyle asset turnaround sheet of a single isolated [TIPO DE PEÇA, ex: sleek short dark-brown hairpiece sculpted in clean solid blocks / royal-blue tactical fantasy jacket / rugged leather combat boots], floating cleanly WITHOUT any mannequin or human body inside, showing 3 strictly aligned orthographic views side by side: front view, side view, and back view.\n\nSymmetrical A-pose alignment matching a standard humanoid head/torso/limbs, clean thick silhouette edges for isometric readability, solid uniform light-gray background (#D9DEE7), flat even studio lighting, no aura or glow, sharp focus, 4K.`;

function wireCategoryPreset(selectId, heightId, trisId, bindPoseId, rigId) {
  const sel = $(selectId);
  if (!sel) return;
  sel.addEventListener('change', () => {
    const preset = BIBLE_PRESETS[sel.value];
    if (!preset) return;
    $(heightId).value = preset.height;
    $(trisId).value = preset.triangles;
    $(bindPoseId).value = preset.bindPose;
    if (rigId && $(rigId)) $(rigId).checked = preset.rig;
  });
}
wireCategoryPreset('generateCategory', 'generateHeight', 'generateTriangles', 'generateBindPose', 'generateRig');
wireCategoryPreset('importCategory', 'importHeight', 'importTriangles', 'importBindPose', 'importRig');

async function copyBiblePrompt(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    toast(`Prompt oficial (${label}) copiado! Cole no Gemini/Nano Banana (R$ 0).`);
  } catch {
    window.prompt(`Copie o prompt oficial (${label}):`, text);
  }
}
$('biblePromptHero').addEventListener('click', () => copyBiblePrompt(BIBLE_PROMPT_HERO, 'Herói / Base Modular · 4 vistas'));
$('biblePromptMob').addEventListener('click', () => copyBiblePrompt(BIBLE_PROMPT_MOB, 'Monstro · 3 vistas'));
$('biblePromptGear').addEventListener('click', () => copyBiblePrompt(BIBLE_PROMPT_GEAR, 'Peça de Roupa / Cabelo · 3 vistas'));

async function promotePlayerBase(gender) {
  if (!state.subject || state.subject.kind !== 'model' || !state.subject.slug) {
    return toast('Selecione um modelo da biblioteca primeiro.', true);
  }
  try {
    const res = await api('/api/player-base', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: state.subject.slug, gender }),
    });
    await refreshCatalog();
    const updated = state.catalog.models.find((m) => m.slug === res.slug);
    if (updated) await showModel(updated, true);
    toast(`Salvo como Base ${gender === 'f' ? 'Feminina' : 'Masculina'} (${res.file}) com 6 slots + Shape Keys!`);
  } catch (error) {
    toast(error.message, true);
  }
}
$('promoteMaleBtn').addEventListener('click', () => promotePlayerBase('m'));
$('promoteFemaleBtn').addEventListener('click', () => promotePlayerBase('f'));

// ---------- boot ----------

async function start() {
  await refreshCatalog();
  const { blender, generators } = state.catalog;
  $('blenderBadge').textContent = blender.version ? blender.version.split('(')[0].replace(' LTS', '').trim() : 'Blender não encontrado';
  $('blenderBadge').className = `pill ${blender.version ? 'ok' : 'bad'}`;
  $('generatorBadge').textContent = generators.local.available ? 'TripoSR local OK' : 'TripoSR local off';
  $('generatorBadge').className = `pill ${generators.local.available ? 'ok' : 'warn'}`;
  $('generatorBadge').title = generators.local.reason ?? 'Gerador local pronto';
  renderProviders();
  renderViewProviders();
  renderCosts();
  renderStyleCards();
  renderActionSlots();
  renderClips();
  updateArmoryModeUi();
  const preferred = state.catalog.models.find((m) => m.slug === 'heroi_masculino') || state.catalog.models[0];
  if (preferred) await showModel(preferred);
  else await showHero();
}

start().catch((error) => toast(error.message, true));
window.studio = { state, viewport };
