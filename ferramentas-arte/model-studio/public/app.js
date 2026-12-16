// Masmorra Model Studio: R$ 0-first 3D character, monster and wearable factory for Godot 4.8.
// Workspace = generation panel (left) · 3D viewport with a post-processing pipeline (center) ·
// asset library and job queue (right). Server routes are unchanged; everything new is derived here.
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { Viewport, STYLES, LIGHTING_PRESETS, SHADING_MODES, loadGltf } from './viewport.js';
import { buildZipArchive, dataUrlToBytes, splitTurnaroundSheet } from './sheet-splitter.js';
import {
  $, el, icon, setIcon, toast, api, postJson, readFileAsDataUrl, shrinkImage, wireDropzone,
  wireRovingGroup, syncRovingTabIndex, isTypingTarget, downloadDataUrl, formatCount, slugify,
} from './dom.js';
import { JobQueue } from './job-queue.js';
import { ThumbnailRenderer } from './thumbnails.js';
import { BIBLE_PROMPT_HERO, BIBLE_PROMPT_MONSTER, BIBLE_PROMPT_GEAR } from './bible-prompts.js';

// ---------- constants ----------

const ACTION_SLOTS = {
  idle: 'Parado',
  walk: 'Andar',
  run: 'Correr',
  attack: 'Atacar',
  hit: 'Levar dano',
  death: 'Morrer',
  special: 'Especial',
};
const REQUIRED_ACTIONS = ['idle', 'walk', 'run', 'attack', 'hit', 'death'];

const SHAPE_KEY_LABELS = {
  Muscular: 'Musculatura (peito, braços, pernas)',
  Slim: 'Porte esguio (cintura, pernas)',
  BroadShoulders: 'Ombros largos',
  JawStrong: 'Mandíbula marcada',
  Cheekbones: 'Maçãs do rosto',
};

const SLOT_LABELS = {
  Head: 'Cabeça e rosto',
  Hair: 'Cabelo',
  Torso: 'Torso e braços',
  Hands: 'Mãos',
  Legs: 'Pernas',
  Feet: 'Pés',
  Accessory: 'Acessório',
};

const ANGLE_LABELS = { front: 'Frente', back: 'Costas', left: 'Esquerda', right: 'Direita', three_quarter: '3/4 costas' };
const ANGLE_OPTIONS = Object.entries(ANGLE_LABELS);
const VIEW_SLOT_ANGLES = ['front', 'left', 'back', 'right'];

const STEP_TITLES = {
  rig: 'Rig automático',
  optimize: 'Otimizar malha',
  normals: 'Normal map',
  animate: 'Animações',
  dress: 'Vestir e customizar',
  style: 'Estilo de arte',
  qa: 'QA e publicação',
};

const MAX_EXTRA_VIEWS = 3;
const CLOUD_IMAGE_MAX_SIDE = 1024;
const HIP_BONE = 'pelvis';
const ROOT_BONE = 'root';
const LOCAL_PROVIDER_ID = 'local';
const TRIPO_GROUP_ID = 'tripo';
const TRIPO_DRAFT_ID = 'tripo';

const BIBLE_PRESETS = {
  player_m: { height: 1.78, triangles: 18000, bindPose: 'auto', rig: true },
  player_f: { height: 1.66, triangles: 18000, bindPose: 'auto', rig: true },
  npc: { height: 1.75, triangles: 10000, bindPose: 'auto', rig: true },
  common: { height: 1.4, triangles: 4500, bindPose: 'auto', rig: true },
  elite: { height: 1.9, triangles: 7500, bindPose: 'auto', rig: true },
  boss: { height: 3.6, triangles: 24000, bindPose: 'auto', rig: true },
  wearable: { height: 1.78, triangles: 7000, bindPose: 'auto', rig: false },
  outfit: { height: 1.78, triangles: 20000, bindPose: 'auto', rig: false },
};

/** Mirrors SLOT_BUDGETS in blender/fit_wearable.py. */
const WEARABLE_SLOT_TRIANGLES = { Head: 3500, Hair: 3500, Torso: 7000, Hands: 2500, Legs: 5500, Feet: 3000, Accessory: 3000 };

// ---------- state ----------

const viewport = new Viewport($('viewport'));
const thumbnails = new ThumbnailRenderer();
const jobQueue = new JobQueue({
  onServerJobFinished: async (job, result) => {
    await refreshCatalog().catch(() => {});
    if (result) toast(`${job.title}: pronto.`);
  },
});

const state = {
  catalog: null,
  subject: null, // { kind: 'hero' | 'model', slug?, url?, name, meta, report, qa, clips, protected }
  libraryClips: null,
  libraryPelvis: null,
  selectedClip: null,
  actions: {},
  hero: null,
  armoryMode: 'modular', // 'modular' | 'legacy'
  modularWearableTints: {},
  activeQuickAction: null,
  activeStep: null,
  libraryFilter: 'all',
  loadToken: 0,
};

const generation = {
  mode: 'single', // 'single' | 'multi' | 'wearable'
  wearableKind: 'wearable', // 'wearable' | 'outfit'
  views: { front: null, left: null, back: null, right: null },
  providerChoice: null, // a provider id, or TRIPO_GROUP_ID
  tripoTierId: null,
};

// ---------- viewport states (empty / loading / error) ----------

function setViewportState(kind, title = '', text = '', action = null) {
  const overlay = $('viewportState');
  if (!kind) {
    overlay.hidden = true;
    return;
  }
  overlay.hidden = false;
  overlay.dataset.kind = kind;
  $('viewportStateTitle').textContent = title;
  $('viewportStateText').textContent = text;
  setIcon(overlay.querySelector('.vp-state-icon'), kind === 'error' ? 'alert' : 'cube');
  const button = $('viewportStateAction');
  button.hidden = !action;
  if (action) {
    button.textContent = action.label;
    button.onclick = action.run;
  }
}

// ---------- stats overlay ----------

function categoryBudget() {
  const category = state.subject?.qa?.category;
  return category ? state.catalog?.bibleCategories?.[category] : null;
}

function renderStats() {
  const stats = viewport.measureStats();
  $('statsOverlay').hidden = !stats;
  if (!stats) return;
  const budget = categoryBudget();
  $('statTriangles').textContent = formatCount(stats.triangles);
  $('statTriangles').classList.toggle('over', Boolean(budget?.maxTriangles && stats.triangles > budget.maxTriangles));
  $('statTriangles').title = budget?.maxTriangles ? `Orçamento da categoria: ${formatCount(budget.maxTriangles)}` : '';
  $('statVertices').textContent = formatCount(stats.vertices);
  $('statTextures').textContent = stats.textures ? `${stats.textures} · ${stats.maxTextureSide}px` : 'nenhuma';
  $('statTextures').classList.toggle('over', Boolean(budget?.maxTextureSize && stats.maxTextureSide > budget.maxTextureSize));
  $('statBones').textContent = stats.bones ? String(stats.bones) : '—';
  $('statHeight').textContent = `${stats.height.toFixed(2).replace('.', ',')} m`;
}

// ---------- subject ----------

function setSubject(subject) {
  state.subject = subject;
  state.actions = structuredClone(subject.meta?.actions ?? {});
  state.activeQuickAction = null;
  $('stageTitle').textContent = subject.name;
  const report = subject.report ?? {};
  $('stageInfo').textContent = subject.kind === 'hero'
    ? 'Armaria legada · esqueleto UAL'
    : [
        { standard: 'esqueleto UAL', own: 'esqueleto próprio', none: 'estático' }[report.skeleton],
        report.normal_map_baked ? 'normal map' : null,
        subject.protected ? 'base do Godot' : null,
      ].filter(Boolean).join(' · ');

  renderQaPanel();
  renderClips();
  renderActionSlots();
  renderStyleCards();
  renderModularInspector();
  renderReprocessPanels();
  renderPipelineStatus();
  updateQuickActionButtons();
  updateModelActions();
  renderStats();
  renderLibrary();

  if (subject.meta?.style && STYLES[subject.meta.style]) viewport.applyStyle(subject.meta.style);
  const idle = state.actions.idle && findClip(state.actions.idle);
  if (idle) {
    state.activeQuickAction = 'idle';
    playAction(state.actions.idle);
  } else if (subject.clips.length) {
    playClip(subject.clips.find((entry) => entry.clip.name === 'Idle_Loop') ?? subject.clips[0]);
  }
  updateQuickActionButtons();
  updateDock();
}

function updateModelActions() {
  const isModel = state.subject?.kind === 'model';
  const link = $('downloadModelLink');
  link.setAttribute('aria-disabled', String(!isModel));
  link.href = isModel ? state.subject.url : '#';
  link.download = isModel ? `${state.subject.slug}.glb` : '';
}

// ---------- QA ----------

function renderQaPanel() {
  const qa = state.subject?.kind === 'model' ? state.subject.qa : null;
  const stageBadge = $('stageQaBadge');
  const scorePill = $('qaScorePill');
  const isModel = state.subject?.kind === 'model';
  $('publishQaBtn').disabled = !isModel;
  $('renameModelBtn').disabled = !isModel || Boolean(state.subject?.protected);
  $('deleteModelBtn').disabled = !isModel;

  if (!qa) {
    stageBadge.hidden = true;
    scorePill.textContent = 'Sem modelo da biblioteca';
    scorePill.className = 'pill';
    $('qaList').replaceChildren(el('li', { className: 'qa-item warn' },
      el('span', { className: 'qa-dot' }),
      el('div', {}, el('strong', { textContent: 'Nenhum modelo selecionado' }),
        el('span', { className: 'qa-detail', textContent: 'Escolha um modelo na biblioteca para ver o semáforo da Bíblia 3D.' }))));
    return;
  }

  const badgeClass = qa.status === 'pass' ? 'ok' : qa.status === 'warn' ? 'warn' : 'bad';
  stageBadge.hidden = false;
  stageBadge.className = `pill ${badgeClass}`;
  stageBadge.textContent = qa.status === 'pass' ? `QA OK ${qa.passed}/${qa.total}` : `QA ${qa.passed}/${qa.total}`;
  stageBadge.title = `${qa.categoryLabel}: abrir QA e publicação`;
  scorePill.className = `pill ${badgeClass}`;
  scorePill.textContent = `${qa.score}% · ${qa.categoryLabel}`;
  $('qaList').replaceChildren(...qa.checks.map((check) => el('li', { className: `qa-item ${check.status}` },
    el('span', { className: 'qa-dot' }),
    el('div', {}, el('strong', { textContent: check.label }), el('span', { className: 'qa-detail', textContent: check.detail })))));
}

// ---------- pipeline strip & step inspector ----------

function stepStatus(step) {
  const subject = state.subject;
  if (!subject) return { status: '', text: '' };
  if (subject.kind === 'hero') {
    return { rig: { status: 'done', text: 'UAL' }, dress: { status: 'done', text: 'legado' } }[step] ?? { status: '', text: '' };
  }
  const report = subject.report ?? {};
  const budget = categoryBudget();
  switch (step) {
    case 'rig':
      return { standard: { status: 'done', text: 'UAL' }, own: { status: 'warn', text: 'próprio' }, none: { status: 'warn', text: 'estático' } }[report.skeleton] ?? { status: 'warn', text: '?' };
    case 'optimize': {
      const triangles = report.triangles_after;
      if (!triangles) return { status: 'warn', text: '?' };
      const over = budget?.maxTriangles && triangles > budget.maxTriangles;
      return { status: over ? 'warn' : 'done', text: `${(triangles / 1000).toFixed(1).replace('.', ',')}k` };
    }
    case 'normals':
      return report.normal_map_baked ? { status: 'done', text: 'ok' } : { status: 'warn', text: 'não' };
    case 'animate': {
      const filled = REQUIRED_ACTIONS.filter((slot) => state.actions[slot]).length;
      return { status: filled === REQUIRED_ACTIONS.length ? 'done' : 'warn', text: `${filled}/${REQUIRED_ACTIONS.length}` };
    }
    case 'dress': {
      const worn = viewport.attachedWearables.size;
      if (subject.slots) return { status: 'done', text: worn ? `${worn} peça${worn > 1 ? 's' : ''}` : 'slots' };
      return { status: '', text: worn ? `${worn} peça${worn > 1 ? 's' : ''}` : '' };
    }
    case 'style':
      return { status: '', text: STYLES[viewport.style]?.label ?? '' };
    case 'qa': {
      const qa = subject.qa;
      if (!qa) return { status: '', text: '' };
      return { status: qa.status === 'pass' ? 'done' : qa.status === 'warn' ? 'warn' : 'bad', text: `${qa.score}%` };
    }
    default:
      return { status: '', text: '' };
  }
}

function renderPipelineStatus() {
  for (const button of $('pipeline').querySelectorAll('.step')) {
    const { status, text } = stepStatus(button.dataset.step);
    button.dataset.status = status;
    button.querySelector('.step-state').textContent = text;
    button.title = `${STEP_TITLES[button.dataset.step]}${text ? ` · ${text}` : ''}`;
  }
}

function openStep(step) {
  state.activeStep = step;
  const drawer = $('stepDrawer');
  drawer.style.transition = '';
  drawer.inert = false;
  drawer.setAttribute('data-open', '');
  $('stepDrawerTitle').textContent = STEP_TITLES[step];
  for (const panel of drawer.querySelectorAll('.step-panel')) panel.classList.toggle('active', panel.dataset.stepPanel === step);
  for (const button of $('pipeline').querySelectorAll('.step')) button.setAttribute('aria-pressed', String(button.dataset.step === step));
  if (step === 'dress') {
    updateArmoryModeUi();
    if (state.armoryMode === 'modular') renderModularInspector();
  }
  drawer.querySelector('.drawer-body').scrollTop = 0;
}

/** Keyboard closes skip the transition: keyboard actions never animate. */
function closeStep({ instant = false, returnFocus = false } = {}) {
  const drawer = $('stepDrawer');
  if (!drawer.hasAttribute('data-open')) return;
  if (instant) {
    drawer.style.transition = 'none';
    requestAnimationFrame(() => { drawer.style.transition = ''; });
  }
  drawer.removeAttribute('data-open');
  drawer.inert = true;
  const previous = state.activeStep;
  state.activeStep = null;
  for (const button of $('pipeline').querySelectorAll('.step')) button.setAttribute('aria-pressed', 'false');
  if (returnFocus && previous) $('pipeline').querySelector(`[data-step="${previous}"]`)?.focus();
}

$('pipeline').addEventListener('click', (event) => {
  const button = event.target.closest('.step');
  if (!button) return;
  if (state.activeStep === button.dataset.step) closeStep();
  else openStep(button.dataset.step);
});
$('stepDrawerClose').addEventListener('click', () => closeStep({ returnFocus: true }));
$('stageQaBadge').addEventListener('click', () => openStep('qa'));

// ---------- reprocess (rig / optimize / normal map) via the existing /api/models route ----------

function sourceUrlFor(subject) {
  return subject.url?.replace(/model\.glb$/, 'source.glb');
}

function reprocessBlocker(subject) {
  if (subject?.kind !== 'model') return 'Escolha um modelo da biblioteca.';
  if (subject.protected) return 'Base canônica do Godot: reprocessar apagaria os 6 slots. Use "Promover a base" em Vestir.';
  if (slugify(subject.name) !== subject.slug) return `O nome "${subject.name}" não corresponde à pasta "${subject.slug}". Renomeie em QA para reprocessar sem duplicar.`;
  return '';
}

function renderFacts(target, rows) {
  $(target).replaceChildren(...rows.flatMap(([label, value, tone]) => [
    el('dt', { textContent: label }),
    el('dd', { textContent: value, className: tone ?? '' }),
  ]));
}

function renderReprocessPanels() {
  const subject = state.subject;
  const report = subject?.kind === 'model' ? subject.report ?? {} : {};
  const budget = categoryBudget();
  const hasModel = subject?.kind === 'model';

  renderFacts('rigFacts', hasModel ? [
    ['Esqueleto', { standard: 'UAL padrão', own: 'próprio', none: 'nenhum' }[report.skeleton] ?? '—', report.skeleton === 'standard' ? 'ok' : 'warn'],
    ['Ossos', report.bones ? String(report.bones) : '—'],
    ['Pose de bind', { tpose: 'T', apose: 'A' }[report.bind_pose] ?? '—'],
    ['Vértices sem osso', report.unweighted_vertices === undefined ? '—' : formatCount(report.unweighted_vertices), report.unweighted_vertices ? 'warn' : 'ok'],
  ] : [['Modelo', 'nenhum']]);

  const triangles = report.triangles_after;
  const maxTriangles = budget?.maxTriangles;
  renderFacts('optimizeFacts', hasModel ? [
    ['Antes', report.triangles_before ? formatCount(report.triangles_before) : '—'],
    ['Depois', triangles ? formatCount(triangles) : '—', maxTriangles && triangles > maxTriangles ? 'warn' : 'ok'],
    ['Orçamento', maxTriangles ? `${formatCount(budget.minTriangles ?? 0)}–${formatCount(maxTriangles)}` : '—'],
    ['Rosto e mãos', report.detail_protected ? 'protegidos' : 'sem proteção', report.detail_protected ? 'ok' : 'warn'],
  ] : [['Modelo', 'nenhum']]);
  const scale = Math.max(maxTriangles ?? 0, triangles ?? 0, 1) * 1.15;
  $('budgetFill').style.transform = `scaleX(${triangles ? Math.min(triangles / scale, 1) : 0})`;
  $('budgetFill').classList.toggle('over', Boolean(maxTriangles && triangles > maxTriangles));
  $('budgetLimit').style.left = maxTriangles ? `${(maxTriangles / scale) * 100}%` : '100%';
  $('budgetLimit').hidden = !maxTriangles;
  $('budgetValue').textContent = triangles ? `${formatCount(triangles)} tris` : '—';
  $('budgetMax').textContent = maxTriangles ? `limite ${formatCount(maxTriangles)}` : '';

  renderFacts('normalsFacts', hasModel ? [
    ['Normal map', report.normal_map_baked ? 'assado' : 'não assado', report.normal_map_baked ? 'ok' : 'warn'],
    ['Fonte', report.triangles_before ? `${formatCount(report.triangles_before)} tris` : '—'],
  ] : [['Modelo', 'nenhum']]);

  if (hasModel) {
    $('reRig').checked = report.skeleton === 'standard' || report.skeleton === undefined;
    $('reBindPose').value = ['tpose', 'apose'].includes(report.bind_pose) ? report.bind_pose : 'auto';
    $('reTriangles').value = String(triangles || budget?.recommendedTriangles || 18000);
    $('reProtect').checked = report.detail_protected !== false;
    $('reBakeNormals').checked = report.normal_map_baked !== false;
  }
  const blocker = reprocessBlocker(subject);
  for (const button of document.querySelectorAll('[data-reprocess]')) {
    button.disabled = Boolean(blocker);
    button.nextElementSibling.textContent = blocker;
  }
}

async function reprocessSubject() {
  const subject = state.subject;
  const blocker = reprocessBlocker(subject);
  if (blocker) return toast(blocker, true);
  if (!window.confirm(`Reprocessar "${subject.name}" no Blender com estes ajustes? O model.glb atual é substituído (o source.glb original é mantido).`)) return;
  const query = new URLSearchParams({
    name: subject.name,
    category: subject.qa?.category || '',
    height: String(subject.meta?.height ?? subject.report?.height ?? 1.78),
    yaw: '0',
    maxTriangles: $('reTriangles').value,
    autorig: $('reRig').checked ? '1' : '0',
    protectDetails: $('reProtect').checked ? '1' : '0',
    bakeNormals: $('reBakeNormals').checked ? '1' : '0',
    bindPose: $('reBindPose').value,
  });
  try {
    const { model } = await jobQueue.trackLocalTask(`Blender · ${subject.name}`, async () => {
      const source = await fetch(sourceUrlFor(subject));
      if (!source.ok) throw new Error('source.glb original não encontrado; reimporte o arquivo em "Importar .glb".');
      return api(`/api/models?${query}`, { method: 'POST', body: await source.blob() });
    }, { detail: 'Rig UAL, redução de malha e normal map' });
    await refreshCatalog();
    await showModel(model, true);
    toast(`"${subject.name}" reprocessado no Blender.`);
  } catch (error) {
    toast(error.message, true);
  }
}
for (const button of document.querySelectorAll('[data-reprocess]')) button.addEventListener('click', reprocessSubject);
$('previewNormalsBtn').addEventListener('click', () => setShadingMode('normals'));

// ---------- animation library & playback ----------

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

function setPlayIcon(paused) {
  setIcon($('playPauseBtn').querySelector('.icon'), paused ? 'play' : 'pause');
  $('playPauseBtn').setAttribute('aria-label', paused ? 'Tocar (Espaço)' : 'Pausar (Espaço)');
}

function playClip(entry) {
  state.selectedClip = entry;
  $('clipFrom').value = 0;
  $('clipTo').value = entry.clip.duration.toFixed(2);
  const speed = Number($('dockSpeed').value) || Number($('clipSpeed').value) || 1;
  viewport.play(retargetForSubject(entry), { from: 0, to: entry.clip.duration, speed, loop: $('clipLoop').checked });
  setPlayIcon(false);
  renderClips();
  updateDock();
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
  setPlayIcon(false);
  renderClips();
  updateDock();
  return true;
}

function renderClips() {
  const clips = state.subject?.clips ?? [];
  const query = $('clipSearch').value.trim().toLowerCase();
  const filtered = clips.filter((entry) => !query || entry.clip.name.toLowerCase().includes(query));
  $('clipCountBadge').textContent = String(filtered.length);
  $('animationSource').textContent = !state.subject ? 'Carregue um modelo primeiro.'
    : clips.length ? `${clips.length} clipes disponíveis para ${state.subject.name}.`
      : 'Este modelo não tem esqueleto padrão nem animações próprias. Reprocesse com "Ligar ao esqueleto padrão" na etapa Rig.';
  if (!filtered.length) {
    $('clipList').replaceChildren(el('li', { className: 'empty', textContent: clips.length ? 'Nenhum clipe com esse nome.' : 'Sem clipes.' }));
    return;
  }
  $('clipList').replaceChildren(...filtered.map((entry) => {
    const item = el('li', { className: entry === state.selectedClip ? 'active' : '', tabIndex: 0, attributes: { role: 'button' } },
      el('span', { textContent: entry.clip.name }),
      el('small', { textContent: `${entry.source} · ${entry.clip.duration.toFixed(1)}s` }));
    const activate = () => {
      state.activeQuickAction = null;
      playClip(entry);
      updateQuickActionButtons();
    };
    item.addEventListener('click', activate);
    item.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        activate();
      }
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
    const button = el('button', { className: `btn slot${action ? ' filled' : ''}`, type: 'button' },
      label, el('small', { textContent: action ? `${action.clip} (${action.from}–${action.to}s)` : 'vazio' }));
    button.addEventListener('click', () => {
      if (!state.selectedClip) return toast('Escolha um clipe na lista primeiro.', true);
      state.actions[slot] = { clip: state.selectedClip.clip.name, source: state.selectedClip.source, ...currentRange() };
      renderActionSlots();
      renderPipelineStatus();
    });
    button.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      delete state.actions[slot];
      renderActionSlots();
      renderPipelineStatus();
    });
    return button;
  }));
}

async function applyActionPreset(presetKey) {
  if (state.subject?.kind !== 'model') return toast('Escolha um modelo da biblioteca primeiro.', true);
  const preset = state.catalog?.actionPresets?.[presetKey];
  if (!preset) return;
  state.actions = { ...state.actions, ...structuredClone(preset) };
  renderActionSlots();
  await saveMeta(`Preset ${presetKey === 'hero' ? 'Herói' : 'Monstro'} aplicado e salvo.`);
  playAction(state.actions.idle);
}
$('autoFillHeroBtn').addEventListener('click', () => applyActionPreset('hero'));
$('autoFillMonsterBtn').addEventListener('click', () => applyActionPreset('monster'));

// Dock: transport controls
let scrubbing = false;
let lastTickPaused = null;
viewport.onTick(({ time, from, to, paused }) => {
  if (scrubbing) return;
  const span = Math.max(to - from, 0.001);
  $('timelineScrubber').value = Math.max(0, Math.min(1, (time - from) / span)).toFixed(3);
  $('dockTime').textContent = `${time.toFixed(2)} / ${to.toFixed(2)} s`;
  if (paused !== lastTickPaused) {
    lastTickPaused = paused;
    setPlayIcon(paused);
  }
});

function togglePlayback() {
  if (!viewport.action) return;
  viewport.togglePause();
  setPlayIcon(viewport.paused);
}

function updateDock() {
  $('stageDock').toggleAttribute('data-empty', !state.subject?.clips?.length);
}

$('playPauseBtn').addEventListener('click', togglePlayback);
$('timelineScrubber').addEventListener('input', (event) => {
  if (!viewport.action) return;
  scrubbing = true;
  const from = viewport.clipRange?.from ?? 0;
  const to = viewport.clipRange?.to ?? viewport.action.getClip().duration;
  const target = from + Number(event.target.value) * Math.max(to - from, 0.001);
  viewport.seek(target);
  $('dockTime').textContent = `${target.toFixed(2)} / ${to.toFixed(2)} s`;
});
$('timelineScrubber').addEventListener('change', () => { scrubbing = false; });
$('dockSpeed').addEventListener('change', (event) => {
  const speed = Number(event.target.value) || 1;
  $('clipSpeed').value = speed;
  viewport.setSpeed(speed);
});

function updateQuickActionButtons() {
  for (const button of $('quickActionsBar').querySelectorAll('[data-quick]')) {
    const active = button.dataset.quick === state.activeQuickAction;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
}

$('quickActionsBar').addEventListener('click', (event) => {
  const button = event.target.closest('[data-quick]');
  if (!button) return;
  if (!state.subject) return toast('Carregue um modelo primeiro.', true);
  const slot = button.dataset.quick;
  state.activeQuickAction = slot;
  updateQuickActionButtons();
  if (slot === 'tpose') {
    viewport.stop();
    setPlayIcon(true);
    $('dockTime').textContent = 'Pose T';
    return;
  }
  const saved = state.actions[slot];
  if (saved && playAction(saved)) return;
  // UAL default clips keep the quick buttons working on any UAL-rigged model.
  const fallback = state.catalog?.actionPresets?.hero?.[slot];
  if (fallback && playAction(fallback)) return;
  toast(`Nenhuma animação "${ACTION_SLOTS[slot] ?? slot}" neste modelo.`, true);
});

// ---------- models: load, library, publish, rename, delete ----------

async function showModel(entry, bypassCache = false) {
  const token = ++state.loadToken;
  setViewportState('loading', `Carregando ${entry.meta?.name ?? entry.slug}…`, 'Lendo o .glb e as animações.');
  try {
    const gltf = await loadGltf(`${entry.url}?v=${entry.report?.triangles_after ?? 0}-${bypassCache ? Date.now() : 0}`, bypassCache);
    if (token !== state.loadToken) return;
    const root = cloneSkinned(gltf.scene);
    viewport.show(root, gltf.animations);
    const clips = await clipsFor(gltf, viewport.usesStandardSkeleton());
    if (token !== state.loadToken) return;
    setViewportState(null);
    setSubject({
      kind: 'model',
      slug: entry.slug,
      url: entry.url,
      name: entry.meta?.name ?? entry.slug,
      meta: entry.meta ?? {},
      report: entry.report ?? {},
      slots: entry.slots ?? null,
      qa: entry.qa ?? null,
      protected: Boolean(entry.protected),
      clips,
    });
  } catch (error) {
    if (token !== state.loadToken) return;
    setViewportState('error', 'Não deu para abrir este modelo', `${error.message}. Confira se o .glb existe ou reimporte o arquivo.`, {
      label: 'Tentar de novo',
      run: () => showModel(entry, true),
    });
  }
}

async function refreshCatalog() {
  state.catalog = await api('/api/catalog');
  if (state.subject?.kind === 'model') {
    const fresh = state.catalog.models.find((model) => model.slug === state.subject.slug);
    if (fresh) {
      Object.assign(state.subject, {
        meta: fresh.meta ?? {},
        report: fresh.report ?? {},
        slots: fresh.slots ?? null,
        qa: fresh.qa ?? null,
        name: fresh.meta?.name ?? fresh.slug,
        url: fresh.url,
      });
      $('stageTitle').textContent = state.subject.name;
    }
  }
  renderLibrary();
  renderQaPanel();
  renderOutfits();
  renderWearableList();
  renderReprocessPanels();
  renderPipelineStatus();
}

$('publishQaBtn').addEventListener('click', async () => {
  if (state.subject?.kind !== 'model') return;
  const button = $('publishQaBtn');
  button.disabled = true;
  button.classList.add('busy');
  try {
    const { model } = await jobQueue.trackLocalTask(`Publicar · ${state.subject.name}`,
      () => postJson(`/api/models/${state.subject.slug}/publish`, { category: state.subject.qa?.category || $('importCategory').value }),
      { detail: 'Renderizando card.png no Blender' });
    await refreshCatalog();
    toast(`Publicado: card.png + asset-manifest.json (${model.qa.passed}/${model.qa.total} QA).`);
  } catch (error) {
    toast(error.message, true);
  } finally {
    button.disabled = false;
    button.classList.remove('busy');
  }
});

$('renameModelBtn').addEventListener('click', async () => {
  if (state.subject?.kind !== 'model') return;
  const nextName = window.prompt('Novo nome do modelo:', state.subject.name);
  if (!nextName?.trim()) return;
  try {
    const { model } = await postJson(`/api/models/${state.subject.slug}/rename`, { name: nextName.trim() });
    await refreshCatalog();
    if (model) await showModel(model);
    toast(`Renomeado para "${nextName.trim()}".`);
  } catch (error) {
    toast(error.message, true);
  }
});

$('deleteModelBtn').addEventListener('click', async () => {
  if (state.subject?.kind !== 'model') return;
  const { slug, name } = state.subject;
  const isProtected = Boolean(state.subject.protected);
  const message = isProtected
    ? `"${name}" é uma base jogável ativa do Godot. Apagar mesmo assim?`
    : `Apagar "${name}" da biblioteca? Os arquivos saem do disco.`;
  if (!window.confirm(message)) return;
  try {
    await api(`/api/models/${slug}${isProtected ? '?force=1' : ''}`, { method: 'DELETE' });
    state.subject = null;
    closeStep();
    await refreshCatalog();
    const first = state.catalog.models[0];
    if (first) await showModel(first);
    else await showHero();
    toast(`Modelo "${slug}" removido.`);
  } catch (error) {
    toast(error.message, true);
  }
});

$('snapshotBtn').addEventListener('click', () => {
  if (!viewport.model) return toast('Nada no viewport para salvar.', true);
  downloadDataUrl(viewport.snapshot(), `${state.subject?.slug ?? 'modelo'}_vista.png`);
});

// ---------- library (models, wearables, outfits) ----------

function thumbnailKey(url, version) {
  return `${url}|${version}`;
}

function thumbFor({ url, version, fallbackImage }) {
  const thumb = el('div', { className: 'asset-thumb' });
  const key = thumbnailKey(url, version);
  const cached = thumbnails.cached(key);
  if (fallbackImage) {
    thumb.append(el('img', { src: fallbackImage, alt: '', loading: 'lazy', decoding: 'async' }));
    return thumb;
  }
  if (cached) {
    thumb.append(el('img', { src: cached, alt: '', decoding: 'async' }));
    return thumb;
  }
  thumb.classList.add('loading');
  thumb.append(icon('cube'));
  thumbnails.request(url, key).then((dataUrl) => {
    thumb.classList.remove('loading');
    thumb.replaceChildren(el('img', { src: dataUrl, alt: '', decoding: 'async' }));
  }, () => thumb.classList.remove('loading'));
  return thumb;
}

function assetCard({ title, meta, kind, badge, thumb, current, equipped, onOpen, actions = [] }) {
  const open = el('button', { className: 'asset-main', type: 'button', title }, thumb,
    el('span', { className: 'asset-body' }, el('span', { className: 'asset-name', textContent: title }), el('span', { className: 'asset-meta', textContent: meta })));
  open.addEventListener('click', onOpen);
  const card = el('div', { className: `asset${equipped ? ' equipped' : ''}`, attributes: { role: 'listitem', 'aria-current': String(Boolean(current)) } },
    open,
    badge,
    kind ? el('span', { className: 'asset-kind', textContent: kind }) : null,
    actions.length ? el('div', { className: 'asset-actions' }, ...actions) : null);
  return card;
}

function downloadAction(url, filename) {
  return el('a', { className: 'asset-action', href: url, download: filename, title: 'Baixar .glb', attributes: { 'aria-label': `Baixar ${filename}` } }, icon('download'));
}

function qaBadge(qa) {
  if (!qa) return null;
  const tone = qa.status === 'pass' ? 'ok' : qa.status === 'warn' ? 'warn' : 'bad';
  return el('span', { className: `pill ${tone} asset-badge`, textContent: qa.status === 'pass' ? 'QA OK' : `QA ${qa.passed}/${qa.total}`, title: `QA da Bíblia 3D: ${qa.score}%` });
}

function pendingCard(job) {
  const failed = job.status === 'error' || job.status === 'lost';
  const thumb = el('div', { className: `asset-thumb${failed ? '' : ' loading'}` }, icon(failed ? 'alert' : 'cube'));
  const meta = failed ? job.message : `${job.message ?? ''}${job.progress === null ? '' : ` · ${Math.round(job.progress * 100)}%`}`;
  const card = assetCard({
    title: job.title.replace(/^Gerar · /, ''),
    meta,
    kind: failed ? 'Falhou' : 'Gerando',
    thumb,
    badge: failed ? el('span', { className: 'pill bad asset-badge', textContent: 'Erro' }) : el('span', { className: 'pill warn asset-badge', textContent: job.progress === null ? '…' : `${Math.round(job.progress * 100)}%` }),
    onOpen: () => toast(failed ? job.message : 'Ainda gerando; o modelo abre sozinho ao terminar.', failed),
  });
  card.classList.add(failed ? 'failed' : 'pending');
  return card;
}

function libraryMatches(text) {
  const query = $('librarySearch').value.trim().toLowerCase();
  return !query || text.toLowerCase().includes(query);
}

function renderLibrary() {
  const catalog = state.catalog;
  if (!catalog) return;
  const filter = state.libraryFilter;
  const grid = $('libraryGrid');
  const models = catalog.models.filter((model) => libraryMatches(`${model.meta?.name ?? ''} ${model.slug}`));
  const wearables = catalog.wearables.filter((wearable) => libraryMatches(`${wearable.name} ${wearable.slot}`));
  const outfits = catalog.outfits.filter((outfit) => libraryMatches(outfit.name));
  const pending = jobQueue.visibleJobs('generate').filter((job) => job.status !== 'done');
  $('modelCount').textContent = String(catalog.models.length + catalog.wearables.length + catalog.outfits.length);

  const sections = [];
  const showSection = (name) => filter === 'all' || filter === name;
  const label = (text) => (filter === 'all' ? el('p', { className: 'asset-section-label', textContent: text }) : null);

  if (showSection('models') && (models.length || pending.length)) {
    sections.push(label(`Modelos · ${catalog.models.length}`));
    sections.push(...pending.map(pendingCard));
    sections.push(...models.map((model) => {
      const report = model.report ?? {};
      const meta = [
        report.triangles_after ? `${(report.triangles_after / 1000).toFixed(1).replace('.', ',')}k tris` : null,
        { standard: 'UAL', own: 'rig próprio', none: 'estático' }[report.skeleton],
        model.slots ? 'slots' : null,
      ].filter(Boolean).join(' · ');
      return assetCard({
        title: model.meta?.name ?? model.slug,
        meta: meta || 'sem relatório',
        kind: model.protected ? 'Base' : null,
        badge: qaBadge(model.qa),
        thumb: thumbFor({ url: model.url, version: `${report.triangles_after ?? 0}-${report.bones ?? 0}`, fallbackImage: model.cardUrl }),
        current: state.subject?.kind === 'model' && state.subject.slug === model.slug,
        onOpen: () => {
          state.armoryMode = 'modular';
          updateArmoryModeUi();
          showModel(model);
        },
        actions: [downloadAction(model.url, `${model.slug}.glb`)],
      });
    }));
  }
  if (showSection('wearables') && wearables.length) {
    sections.push(label(`Peças vestíveis · ${catalog.wearables.length}`));
    sections.push(...wearables.map((wearable) => {
      const equipped = viewport.attachedWearables.get(wearable.slot)?.key === wearable.slug;
      return assetCard({
        title: wearable.name,
        meta: [wearable.slot, wearable.gender === 'f' ? 'fem.' : 'masc.', wearable.report?.triangles_after ? `${(wearable.report.triangles_after / 1000).toFixed(1).replace('.', ',')}k tris` : null].filter(Boolean).join(' · '),
        kind: equipped ? 'Vestida' : wearable.slot,
        thumb: thumbFor({ url: wearable.url, version: wearable.report?.triangles_after ?? 0 }),
        equipped,
        onOpen: () => equipFromLibrary(wearable, !equipped),
        actions: [downloadAction(wearable.url, `${wearable.slug}.glb`)],
      });
    }));
  }
  if (showSection('outfits') && outfits.length) {
    sections.push(label(`Conjuntos (Valdoria) · ${catalog.outfits.length}`));
    sections.push(...outfits.map((outfit) => assetCard({
      title: outfit.name,
      meta: `${outfit.worn.length} peças`,
      kind: 'Conjunto',
      thumb: el('div', { className: 'asset-thumb' }, icon('layers')),
      current: state.subject?.kind === 'hero' && $('outfitName').value === outfit.name,
      onOpen: () => applyOutfitFromLibrary(outfit),
    })));
  }
  const cards = sections.filter(Boolean);
  if (!cards.length) {
    const searching = $('librarySearch').value.trim();
    grid.replaceChildren(el('div', { className: 'asset-empty' }, icon(searching ? 'search' : 'cube'),
      el('span', { textContent: searching ? `Nada encontrado para "${searching}".` : 'Biblioteca vazia. Gere um modelo à esquerda ou importe um .glb.' })));
    return;
  }
  grid.replaceChildren(...cards);
}

async function equipFromLibrary(wearable, equip) {
  try {
    if (equip && (state.subject?.kind !== 'model' || !viewport.usesStandardSkeleton())) {
      const baseSlug = wearable.gender === 'f' ? 'heroi_feminino' : 'heroi_masculino';
      const base = state.catalog.models.find((model) => model.slug === baseSlug);
      if (!base) return toast(`Base "${baseSlug}" não encontrada para vestir a peça.`, true);
      await showModel(base);
    }
    await toggleWearableOnModel(wearable, equip);
    toast(equip ? `"${wearable.name}" vestida no slot ${wearable.slot}.` : `"${wearable.name}" removida.`);
  } catch (error) {
    toast(error.message, true);
  }
}

async function applyOutfitFromLibrary(outfit) {
  try {
    state.armoryMode = 'legacy';
    updateArmoryModeUi();
    if (state.subject?.kind !== 'hero') await showHero();
    applyOutfit(outfit);
    openStep('dress');
  } catch (error) {
    toast(error.message, true);
  }
}

$('librarySearch').addEventListener('input', renderLibrary);
$('libraryFilter').addEventListener('click', (event) => {
  const chip = event.target.closest('[data-filter]');
  if (!chip) return;
  selectLibraryFilter(chip);
});
function selectLibraryFilter(chip) {
  state.libraryFilter = chip.dataset.filter;
  for (const other of $('libraryFilter').querySelectorAll('[data-filter]')) {
    const active = other === chip;
    other.classList.toggle('active', active);
    other.setAttribute('aria-checked', String(active));
  }
  syncRovingTabIndex($('libraryFilter'), '[data-filter]', (item) => item === chip);
  renderLibrary();
}
wireRovingGroup($('libraryFilter'), '[data-filter]', selectLibraryFilter);
syncRovingTabIndex($('libraryFilter'), '[data-filter]', (item) => item.classList.contains('active'));
// Pending cards only change when a generation job changes, not on every poll of other jobs.
let pendingSignature = '';
jobQueue.onChange(() => {
  const signature = jobQueue.visibleJobs('generate').map((job) => `${job.id}:${job.status}:${Math.round((job.progress ?? 0) * 100)}`).join('|');
  if (signature === pendingSignature) return;
  pendingSignature = signature;
  renderLibrary();
});

// ---------- create panel: navigation ----------

function showCreateView(name) {
  for (const button of document.querySelectorAll('[data-create-view]')) {
    const active = button.dataset.createView === name;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  for (const view of document.querySelectorAll('.create-view')) view.classList.toggle('active', view.id === `create-${name}`);
}
for (const button of document.querySelectorAll('[data-create-view]')) {
  button.addEventListener('click', () => showCreateView(button.dataset.createView));
}
$('openSheetFromGenerate').addEventListener('click', () => showCreateView('sheet'));

// ---------- generate: mode tabs ----------

function setGenerationMode(mode, { focus = false } = {}) {
  generation.mode = mode;
  for (const tab of document.querySelectorAll('.mode-tab')) {
    const active = tab.dataset.mode === mode;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    if (active && focus) tab.focus();
  }
  $('viewSlots').dataset.mode = mode;
  if (mode === 'wearable') applyBudgetForTarget();
  else applyCategoryPreset($('generateCategory').value);
  if (mode !== 'single' && !selectedProvider()?.multiView) selectBestMultiViewProvider();
  updateGenerateForm();
}

const modeTabs = $('modeSingle').parentElement;
modeTabs.addEventListener('click', (event) => {
  const tab = event.target.closest('.mode-tab');
  if (tab) setGenerationMode(tab.dataset.mode);
});
modeTabs.addEventListener('keydown', (event) => {
  const order = ['single', 'multi', 'wearable'];
  const delta = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  if (!delta) return;
  event.preventDefault();
  setGenerationMode(order[(order.indexOf(generation.mode) + delta + order.length) % order.length], { focus: true });
});

$('wearableKindSeg').addEventListener('click', (event) => {
  const button = event.target.closest('[data-wearable-kind]');
  if (!button) return;
  generation.wearableKind = button.dataset.wearableKind;
  for (const other of $('wearableKindSeg').querySelectorAll('[data-wearable-kind]')) {
    const active = other === button;
    other.classList.toggle('active', active);
    other.setAttribute('aria-checked', String(active));
  }
  applyBudgetForTarget();
  selectTripoTierForCategory();
  updateGenerateForm();
});

/** The Bible category the backend receives: a character category, or wearable / outfit. */
function generationCategory() {
  return generation.mode === 'wearable' ? generation.wearableKind : $('generateCategory').value;
}

// ---------- generate: reference view slots ----------

function renderViewSlot(angle) {
  const slot = $('viewSlots').querySelector(`[data-angle="${angle}"]`);
  const image = generation.views[angle];
  slot.classList.toggle('filled', Boolean(image));
  slot.querySelector('.view-slot-empty').hidden = Boolean(image);
  slot.querySelectorAll('img, .slot-tag, .slot-clear').forEach((node) => node.remove());
  if (!image) return;
  const clear = el('button', { className: 'slot-clear', type: 'button', title: `Remover ${ANGLE_LABELS[angle]}`, attributes: { 'aria-label': `Remover vista ${ANGLE_LABELS[angle]}` } }, icon('close'));
  clear.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    generation.views[angle] = null;
    renderViewSlot(angle);
    updateGenerateForm();
  });
  slot.append(el('img', { src: image, alt: `Vista ${ANGLE_LABELS[angle]}` }), el('span', { className: 'slot-tag', textContent: ANGLE_LABELS[angle] }), clear);
}

function angleFromFileName(name) {
  const lower = name.toLowerCase();
  if (/back|costa/.test(lower)) return 'back';
  if (/right|dir/.test(lower)) return 'right';
  if (/left|esq/.test(lower)) return 'left';
  if (/front|frente/.test(lower)) return 'front';
  return '';
}

async function setViewImages(files, preferredAngle) {
  const images = files.filter((file) => file.type.startsWith('image/'));
  if (!images.length) return toast('Use uma imagem PNG, JPG ou WebP.', true);
  for (const [index, file] of images.entries()) {
    const named = angleFromFileName(file.name);
    const free = VIEW_SLOT_ANGLES.find((angle) => !generation.views[angle]);
    const angle = index === 0 && preferredAngle ? preferredAngle : (named && !generation.views[named] ? named : free);
    if (!angle) break;
    generation.views[angle] = await readFileAsDataUrl(file);
    if (angle === 'front') $('generateName').value = file.name.replace(/\.[^.]+$/, '').slice(0, 40);
    renderViewSlot(angle);
  }
  if (images.length > 1 && generation.mode === 'single') setGenerationMode('multi');
  updateGenerateForm();
}

for (const slot of $('viewSlots').querySelectorAll('.view-slot')) {
  wireDropzone(slot, slot.querySelector('input'), (files) => setViewImages(files, slot.dataset.angle));
}

window.addEventListener('paste', (event) => {
  if (!$('create-generate').classList.contains('active') || isTypingTarget(event.target)) return;
  const files = [...(event.clipboardData?.files ?? [])];
  if (!files.length) return;
  event.preventDefault();
  setViewImages(files, generation.views.front ? undefined : 'front');
});

function filledExtraViews() {
  return VIEW_SLOT_ANGLES.filter((angle) => angle !== 'front' && generation.views[angle])
    .map((angle) => ({ angle, image: generation.views[angle] }));
}

// ---------- generate: providers & tiers ----------

function cloudProviders() {
  return state.catalog?.generators.cloud ?? [];
}

function tripoTiers() {
  return cloudProviders().filter((provider) => provider.service === 'Tripo');
}

/** The provider id the backend receives. */
function selectedProviderId() {
  return generation.providerChoice === TRIPO_GROUP_ID ? generation.tripoTierId : generation.providerChoice;
}

function selectedProvider() {
  const id = selectedProviderId();
  if (id === LOCAL_PROVIDER_ID) return { id, label: 'TripoSR no seu PC', free: true, price: 'R$ 0', multiView: false, local: true };
  return cloudProviders().find((provider) => provider.id === id) ?? null;
}

function providerChoices() {
  const local = state.catalog.generators.local;
  const cloud = cloudProviders();
  const tiers = tripoTiers();
  const choice = (provider) => ({ id: provider.id, name: provider.label, note: provider.cost, price: provider.free ? 'R$ 0' : provider.price, free: provider.free, multiView: provider.multiView });
  const tierPrices = tiers.map((tier) => tier.price).filter(Boolean);
  const free = [
    ...cloud.filter((provider) => provider.free).map(choice),
    { id: LOCAL_PROVIDER_ID, name: 'TripoSR no seu PC', note: local.available ? 'Rascunho rápido na sua GPU, só a frente' : (local.reason ?? 'Gerador local indisponível'), price: 'R$ 0', free: true, multiView: false, disabled: !local.available },
  ];
  const paid = [
    ...(tiers.length ? [{ id: TRIPO_GROUP_ID, name: 'Tripo', note: 'P1/P2 já no orçamento de triângulos · escolha a faixa', price: tierPrices.length ? `${tierPrices.at(-1)}–${tierPrices[0].replace('US$ ', '')}` : '', free: false, multiView: true }] : []),
    ...cloud.filter((provider) => !provider.free && provider.service !== 'Tripo').map(choice),
  ];
  return { free, paid };
}

function renderProviderList() {
  const { free, paid } = providerChoices();
  const list = $('providerList');
  const button = (item) => {
    const node = el('button', {
      className: 'provider', type: 'button', disabled: Boolean(item.disabled),
      attributes: { role: 'radio', 'aria-checked': String(generation.providerChoice === item.id) }, dataset: { provider: item.id },
    },
    el('span', { className: 'provider-radio' }),
    el('span', { className: 'provider-text' }, el('span', { className: 'provider-name', textContent: item.name }), el('span', { className: 'provider-note', textContent: item.note, title: item.note })),
    el('span', { className: `provider-price${item.free ? ' free' : ''}`, textContent: item.price }));
    return node;
  };
  list.replaceChildren(
    el('p', { className: 'provider-group-label', textContent: 'Grátis' }), ...free.map(button),
    el('p', { className: 'provider-group-label', textContent: 'Pagos · sua chave, pede confirmação' }), ...paid.map(button),
  );
  syncRovingTabIndex(list, '.provider', (item) => item.getAttribute('aria-checked') === 'true');
}

function chooseProvider(choiceId) {
  generation.providerChoice = choiceId;
  if (choiceId === TRIPO_GROUP_ID && !generation.tripoTierId) generation.tripoTierId = recommendedTripoTier()?.id ?? TRIPO_DRAFT_ID;
  $('cloudCostOk').checked = false;
  for (const node of $('providerList').querySelectorAll('.provider')) node.setAttribute('aria-checked', String(node.dataset.provider === choiceId));
  syncRovingTabIndex($('providerList'), '.provider', (item) => item.dataset.provider === choiceId);
  updateGenerateForm();
}

$('providerList').addEventListener('click', (event) => {
  const node = event.target.closest('.provider');
  if (node && !node.disabled) chooseProvider(node.dataset.provider);
});
wireRovingGroup($('providerList'), '.provider', (node) => chooseProvider(node.dataset.provider));

function recommendedTripoTier() {
  const category = generationCategory();
  return tripoTiers().find((tier) => tier.categories?.includes(category));
}

function renderTierList() {
  const tiers = tripoTiers();
  const recommended = recommendedTripoTier();
  $('tierRecommendation').textContent = recommended ? `indicada: ${recommended.label.replace('Tripo · ', '')}` : '';
  $('tierList').replaceChildren(...tiers.map((tier) => {
    const pricing = state.catalog.generators.tripoPricing?.tiers.find((entry) => entry.id === tier.id);
    return el('button', {
      className: 'tier', type: 'button', dataset: { tier: tier.id },
      attributes: { role: 'radio', 'aria-checked': String(generation.tripoTierId === tier.id) },
    },
    el('span', { className: 'tier-name' }, tier.label.replace('Tripo · ', ''), tier === recommended ? el('span', { className: 'badge-fit', textContent: '· indicada' }) : null),
    el('span', { className: 'tier-summary', textContent: pricing?.summary ?? tier.cost }),
    el('span', { className: 'tier-price', textContent: tier.price }));
  }));
  syncRovingTabIndex($('tierList'), '.tier', (item) => item.getAttribute('aria-checked') === 'true');
}

function chooseTier(tierId) {
  generation.tripoTierId = tierId;
  $('cloudCostOk').checked = false;
  updateGenerateForm();
}
$('tierList').addEventListener('click', (event) => {
  const node = event.target.closest('.tier');
  if (node) chooseTier(node.dataset.tier);
});
wireRovingGroup($('tierList'), '.tier', (node) => chooseTier(node.dataset.tier));

/** With a Tripo tier chosen, changing the category moves to the tier sized for it, so nobody overpays for a monster. */
function selectTripoTierForCategory() {
  if (generation.providerChoice !== TRIPO_GROUP_ID) return;
  const tier = recommendedTripoTier();
  if (!tier || tier.id === generation.tripoTierId) return;
  generation.tripoTierId = tier.id;
  $('cloudCostOk').checked = false;
  toast(`Qualidade Tripo ajustada para ${tier.label.replace('Tripo · ', '')} (${tier.price}).`);
}

function selectBestMultiViewProvider() {
  const ids = cloudProviders().map((provider) => provider.id);
  const preferred = ['hf-hunyuan2mv', 'colab-api'].find((id) => ids.includes(id));
  if (preferred) chooseProvider(preferred);
}

function renderTripoPricing(visible) {
  const pricing = state.catalog.generators.tripoPricing;
  $('tripoPricing').hidden = !visible || !pricing;
  if (!visible || !pricing) return;
  const tierRows = pricing.tiers.map(({ label, summary, usd }) => ({ item: `${label.replace('Tripo · ', '')}: ${summary}`, usd }));
  $('tripoPricingRows').replaceChildren(...[...tierRows, ...(pricing.rows ?? [])].map(({ item, usd }) => el('tr', {}, el('td', { textContent: item }), el('td', { textContent: usd }))));
  $('tripoPricingSource').textContent = `Sem textura / com textura padrão. 1 crédito = US$ ${pricing.usdPerCredit.toFixed(2)}; recarga mínima US$ ${pricing.minTopUpUsd}. Fonte: ${pricing.source}.`;
}

// ---------- generate: form state & cost ----------

function applyCategoryPreset(category) {
  const preset = BIBLE_PRESETS[category];
  if (!preset) return;
  $('generateHeight').value = preset.height;
  $('generateTriangles').value = preset.triangles;
  $('generateBindPose').value = preset.bindPose;
  $('generateRig').checked = preset.rig;
}

function applyBudgetForTarget() {
  if (generation.mode !== 'wearable') return;
  applyCategoryPreset(generation.wearableKind);
  if (generation.wearableKind === 'wearable') $('generateTriangles').value = WEARABLE_SLOT_TRIANGLES[$('generateSlot').value];
}

function updateGenerateForm() {
  if (!state.catalog) return;
  const isWearable = generation.mode === 'wearable';
  const isOutfit = isWearable && generation.wearableKind === 'outfit';
  const provider = selectedProvider();
  const isTripo = generation.providerChoice === TRIPO_GROUP_ID;
  const extras = filledExtraViews();

  $('generateCategoryField').hidden = isWearable;
  $('generateWearableFields').hidden = !isWearable;
  $('generateSlotLabel').hidden = isOutfit;
  $('generateWearableHint').textContent = isOutfit
    ? 'Gere a roupa vestida no corpo base (mesma pose A, 4 vistas). O Studio liga ao esqueleto, corta em Torso, Legs e Feet e veste cada peça na base; cabeça e mãos continuam as da base.'
    : 'Use o prompt "Roupa / cabelo" (peça sozinha, sem manequim, 3 vistas). O Blender encaixa no slot e liga aos 65 ossos; a peça aparece em Vestir.';
  for (const id of ['generateHeightField', 'generateRigField', 'generateProtectField', 'generateBakeField', 'generateBindPoseField']) $(id).hidden = isWearable;

  const usesExtras = Boolean(provider?.multiView);
  $('viewsHint').textContent = generation.mode === 'single'
    ? 'Uma imagem de frente, fundo limpo. Para mais fidelidade use Multi-vista.'
    : !extras.length
      ? 'Frente obrigatória; lados e costas melhoram a fidelidade (Hunyuan3D-2mv, TRELLIS e Tripo usam todas).'
      : usesExtras ? `${provider.label} vai usar as ${extras.length + 1} vistas.`
        : `${provider?.label ?? 'Este gerador'} usa só a frente; escolha Hunyuan3D-2mv, TRELLIS ou Tripo para usar as ${extras.length + 1} vistas.`;

  // Provider-specific fields
  const cloud = provider && !provider.local ? provider : null;
  $('cloudFields').hidden = !cloud;
  $('tierBlock').hidden = !isTripo;
  if (isTripo) renderTierList();
  renderTripoPricing(isTripo);
  if (cloud) {
    $('cloudCost').textContent = cloud.free ? `Custo: ${cloud.cost}.` : '';
    $('cloudCost').hidden = !cloud.free;
    $('colabEndpointFields').hidden = !cloud.needsEndpoint;
    $('cloudKeyLabel').textContent = cloud.needsEndpoint
      ? 'Token da sessão Colab (Célula 2)'
      : cloud.free ? 'Token do Hugging Face (opcional, aumenta a cota)' : `Chave da API ${cloud.service}`;
    $('cloudKey').placeholder = cloud.serverKey ? `usando ${cloud.keyEnv} do servidor` : `${cloud.keyHint ?? 'chave'} (não fica salva)`;
  }

  // Cost seal: stated before the action, in gold when it costs money.
  const paid = Boolean(cloud && !cloud.free);
  $('costLine').dataset.paid = String(paid);
  $('costAmount').textContent = provider ? (paid ? provider.price : 'R$ 0') : '—';
  $('costProvider').textContent = provider ? `${provider.label}${paid ? ' · por modelo, falhas não são cobradas' : ''}` : 'Escolha um gerador';
  $('cloudCostLine').hidden = !paid;
  $('cloudCostConfirm').textContent = paid ? `Confirmo a cobrança de ${provider.price} na minha conta ${provider.service}` : '';
  $('generateBtnLabel').textContent = paid ? `Gerar · ${provider.price}` : 'Gerar · R$ 0';
  $('generateBtn').disabled = !provider || (paid && !$('cloudCostOk').checked);
  $('generateBtn').title = paid && !$('cloudCostOk').checked ? 'Confirme a cobrança acima para liberar' : '';
}

$('cloudCostOk').addEventListener('change', updateGenerateForm);
$('generateCategory').addEventListener('change', () => {
  applyCategoryPreset($('generateCategory').value);
  selectTripoTierForCategory();
  updateGenerateForm();
});
$('generateSlot').addEventListener('change', () => {
  applyBudgetForTarget();
  updateGenerateForm();
});

$('colabPingBtn').addEventListener('click', async () => {
  const endpointUrl = $('colabEndpointUrl').value.trim();
  if (!endpointUrl) return toast('Cole a URL https://….trycloudflare.com da Célula 2 do Colab.', true);
  const status = $('colabPingStatus');
  status.textContent = 'Testando…';
  status.className = 'pill';
  try {
    const response = await postJson('/api/colab/ping', { endpointUrl });
    status.textContent = response.busy ? 'Conectado (ocupado)' : 'Colab T4 conectado';
    status.className = `pill ${response.ok ? 'ok' : 'warn'}`;
  } catch (error) {
    status.textContent = 'Offline';
    status.className = 'pill bad';
    toast(error.message, true);
  }
});

async function startGeneration() {
  const provider = selectedProvider();
  const front = generation.views.front;
  if (!front) {
    $('viewSlots').querySelector('[data-angle="front"]').focus?.();
    return toast('Adicione a imagem de frente (arraste, cole ou clique no quadro "Frente").', true);
  }
  if (!provider) return toast('Escolha um gerador.', true);
  const cloud = provider.local ? null : provider;
  if (cloud?.needsEndpoint && !$('colabEndpointUrl').value.trim()) return toast('Cole a URL do túnel Colab (Célula 2 do notebook) antes de gerar.', true);
  if (cloud && !cloud.free && !$('cloudKey').value.trim() && !cloud.serverKey) return toast(`Informe a chave da API ${cloud.service}.`, true);
  if (cloud && !cloud.free && !$('cloudCostOk').checked) return toast(`Confirme a cobrança (${cloud.price}) antes de gerar.`, true);

  const name = $('generateName').value.trim() || 'Modelo';
  const button = $('generateBtn');
  button.disabled = true;
  button.classList.add('busy');
  let jobId;
  try {
    const extras = cloud?.multiView
      ? await Promise.all(filledExtraViews().map(async (view) => ({ angle: view.angle, image: await shrinkImage(view.image, CLOUD_IMAGE_MAX_SIDE) })))
      : [];
    ({ jobId } = await postJson('/api/generate', {
      provider: provider.id,
      endpointUrl: cloud?.needsEndpoint ? $('colabEndpointUrl').value.trim() : '',
      name,
      category: generationCategory(),
      slot: $('generateSlot').value,
      gender: $('generateGender').value,
      imageDataUrl: cloud ? await shrinkImage(front, CLOUD_IMAGE_MAX_SIDE) : front,
      extraImages: extras,
      height: Number($('generateHeight').value),
      maxTriangles: Number($('generateTriangles').value),
      autorig: $('generateRig').checked,
      protectDetails: $('generateProtectDetails').checked,
      bakeNormals: $('generateBakeNormals').checked,
      bindPose: $('generateBindPose').value,
      apiKey: cloud ? $('cloudKey').value.trim() : '',
      costConfirmed: Boolean(cloud) && !cloud.free && $('cloudCostOk').checked,
    }));
  } catch (error) {
    toast(error.message, true);
    return;
  } finally {
    $('cloudCostOk').checked = false;
    button.classList.remove('busy');
    updateGenerateForm();
  }
  toast(`"${name}" entrou na fila (${provider.label}).`);
  try {
    const job = await jobQueue.trackServerJob(jobId, { title: `Gerar · ${name}`, kind: 'generate', detail: provider.label });
    await refreshCatalog();
    if (job.model?.wearables) {
      for (const wearable of job.model.wearables) await toggleWearableOnModel(wearable, true).catch(() => {});
      return toast(`Roupa cortada em ${job.model.wearables.map((item) => item.slot).join(', ')} e vestida na base.`);
    }
    if (job.model?.wearable) {
      return toast(`Peça "${job.model.wearable.name}" encaixada no slot ${job.model.wearable.slot}. Veja em Peças na biblioteca.`);
    }
    await showModel(job.model, true);
    toast(`"${name}" pronto e salvo na biblioteca.`);
  } catch (error) {
    toast(`Falha ao gerar "${name}": ${error.message}`, true);
  }
}
$('generateBtn').addEventListener('click', startGeneration);

// ---------- costs dialog ----------

function renderCosts() {
  const generators = state.catalog?.generators ?? {};
  const steps = [
    ['Turnaround 2D', [
      { label: 'Gemini / Nano Banana + Recortador do Studio', free: true, price: 'R$ 0', cost: 'gere 3-4 vistas no app do Gemini e recorte aqui (anti-halo + .zip)' },
      ...(generators.views ?? []),
    ]],
    ['Gerar 3D', [
      { label: 'Google Colab · Hunyuan3D-2mv (384³)', free: true, price: 'R$ 0', cost: 'melhor qualidade grátis (GPU T4), notebook pronto no Studio' },
      { label: 'TripoSR no seu PC', free: true, price: 'R$ 0', cost: 'roda na sua placa de vídeo (rascunhos rápidos)' },
      ...(generators.cloud ?? []),
    ]],
    ['Rig, normal map e roupas', [
      { label: 'Blender 4.5 local (auto-rig UAL + normal map + slots)', free: true, price: 'R$ 0', cost: 'protege rosto e mãos, assa normal map, corta 6 slots e cria shape keys' },
    ]],
  ];
  $('costsRows').replaceChildren(...steps.flatMap(([step, providers]) => [...providers]
    .sort((a, b) => Number(b.free) - Number(a.free))
    .map((provider) => el('tr', { className: provider.free ? 'free' : '' },
      ...[step, provider.label, provider.free ? 'R$ 0' : provider.price, provider.cost].map((text) => el('td', { textContent: text ?? '' }))))));
}
$('costsBtn').addEventListener('click', () => $('costsDialog').showModal());
$('openCostsFromGenerate').addEventListener('click', () => $('costsDialog').showModal());
$('shortcutsBtn').addEventListener('click', () => $('shortcutsDialog').showModal());
for (const dialog of [$('costsDialog'), $('shortcutsDialog')]) {
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
}

// ---------- turnaround sheet splitter & AI angles ----------

const ZERO123_AZIMUTHS = [30, 90, 150, 210, 270, 330];
const ZERO123_DEFAULT_PICKS = [90, 150, 270];
const anglesState = { sheet: null, sheetName: '', front: null, frontName: '', results: [] };

wireDropzone($('sheetDrop'), $('sheetFile'), async ([file]) => {
  anglesState.sheet = await readFileAsDataUrl(file);
  anglesState.sheetName = file.name.replace(/\.[^.]+$/, '').slice(0, 40);
  showImageIn($('sheetDrop'), $('sheetLabel'), anglesState.sheet);
  await runSheetSplit();
});

function showImageIn(zone, label, dataUrl) {
  zone.querySelector(':scope > img')?.remove();
  zone.append(el('img', { src: dataUrl, alt: 'Imagem escolhida' }));
  zone.classList.add('has-file');
  label.hidden = true;
}

$('sheetTol').addEventListener('input', () => { $('sheetTolVal').textContent = $('sheetTol').value; });
$('sheetFeather').addEventListener('input', () => { $('sheetFeatherVal').textContent = $('sheetFeather').value; });

async function runSheetSplit() {
  if (!anglesState.sheet) return toast('Arraste uma folha turnaround (3 ou 4 vistas) primeiro.', true);
  $('sheetSplitBtn').disabled = true;
  try {
    anglesState.results = await splitTurnaroundSheet(anglesState.sheet, {
      expectedCount: Number($('sheetCount').value) || 0,
      tolerance: Number($('sheetTol').value) || 0,
      feather: Number($('sheetFeather').value) || 0,
      keepBackground: $('sheetKeepBg').checked,
    });
    anglesState.frontName = anglesState.sheetName || 'personagem';
    renderAngleResults();
    toast(`${anglesState.results.length} vistas recortadas e limpas.`);
  } catch (error) {
    toast(`Falha ao recortar a folha: ${error.message}`, true);
  } finally {
    $('sheetSplitBtn').disabled = false;
  }
}
$('sheetSplitBtn').addEventListener('click', runSheetSplit);

$('anglesZipBtn').addEventListener('click', () => {
  const picked = anglesState.results.filter((result) => result.picked);
  if (!picked.length) return toast('Marque pelo menos uma vista para exportar.', true);
  const used = new Set();
  const files = picked.map((entry, index) => {
    let base = entry.angle || `view${index + 1}`;
    if (used.has(base)) base = `${base}_${index + 1}`;
    used.add(base);
    return { name: `${base}.png`, bytes: dataUrlToBytes(entry.image) };
  });
  const blob = new Blob([buildZipArchive(files)], { type: 'application/zip' });
  const filename = `${(anglesState.frontName || 'masmorra_views').replace(/[^a-z0-9_-]+/gi, '_')}_colab.zip`;
  const url = URL.createObjectURL(blob);
  downloadDataUrl(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast(`${filename} baixado com ${files.length} vistas. Suba na célula 2 do Colab.`);
});

function renderAngleResults() {
  $('anglesResults').hidden = !anglesState.results.length;
  $('anglesCountBadge').textContent = String(anglesState.results.length);
  $('anglesGrid').replaceChildren(...anglesState.results.map((result, index) => {
    const image = el('img', { src: result.image, alt: result.label });
    const download = el('a', { className: 'card-dl', href: result.image, download: `${result.angle || `vista_${index + 1}`}.png`, title: 'Baixar PNG' }, icon('download'));
    const select = el('select', { attributes: { 'aria-label': 'Ângulo desta vista' } },
      ...ANGLE_OPTIONS.map(([value, text]) => new Option(text, value, false, value === result.angle)));
    const toggle = el('input', { className: 'card-check', type: 'checkbox', checked: result.picked, title: 'Usar esta vista' });
    const card = el('div', { className: `angle-card${result.picked ? ' picked' : ''}` }, image, toggle, download, el('div', { className: 'card-foot' }, select));
    select.addEventListener('change', () => {
      result.angle = select.value;
      result.label = ANGLE_LABELS[select.value] || select.value;
      download.download = `${result.angle}.png`;
    });
    toggle.addEventListener('change', () => {
      const extraPicked = anglesState.results.filter((item) => item.picked && item.angle !== 'front').length;
      if (toggle.checked && result.angle !== 'front' && extraPicked >= MAX_EXTRA_VIEWS) {
        toggle.checked = false;
        return toast(`No máximo ${MAX_EXTRA_VIEWS} ângulos além da frente.`, true);
      }
      result.picked = toggle.checked;
      card.classList.toggle('picked', toggle.checked);
    });
    image.addEventListener('click', () => {
      const zoom = el('div', { className: 'angle-zoom' }, el('img', { src: result.image, alt: result.label }));
      zoom.addEventListener('click', () => zoom.remove());
      document.body.append(zoom);
    });
    return card;
  }));
}

$('anglesUse').addEventListener('click', () => {
  const picked = anglesState.results.filter((result) => result.picked);
  if (!picked.length) return toast('Marque pelo menos uma vista.', true);
  const front = picked.find((result) => result.angle === 'front') ?? picked[0];
  generation.views = { front: front.image, left: null, back: null, right: null };
  for (const result of picked) {
    if (result === front) continue;
    const angle = VIEW_SLOT_ANGLES.includes(result.angle) && !generation.views[result.angle]
      ? result.angle
      : VIEW_SLOT_ANGLES.find((candidate) => !generation.views[candidate]);
    if (angle) generation.views[angle] = result.image;
  }
  VIEW_SLOT_ANGLES.forEach(renderViewSlot);
  $('generateName').value = anglesState.frontName || $('generateName').value;
  showCreateView('generate');
  setGenerationMode(generation.mode === 'wearable' ? 'wearable' : 'multi');
  toast(`Frente + ${filledExtraViews().length} vista(s) prontas para gerar.`);
});

function selectedViewProvider() {
  return state.catalog?.generators.views.find((provider) => provider.id === $('anglesProvider').value);
}

function pickedAngles() {
  return [...$('anglesPicks').querySelectorAll('input:checked')].map((input) => input.value);
}

function renderViewProviders() {
  $('anglesProvider').replaceChildren(...state.catalog.generators.views.map((provider) => new Option(`${provider.label} · ${provider.free ? 'grátis' : provider.price}`, provider.id)));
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
  $('anglesCost').textContent = !canPick ? `Custo: ${provider.cost}.`
    : provider.free ? `Custo: ${provider.cost}. Vai desenhar ${count} ângulo(s).`
      : `Custo: ${provider.cost}. Com ${count} ângulo(s): ${provider.price} × ${count}.`;
  $('anglesCostConfirm').textContent = `Confirmo ${count} imagem(ns) paga(s) (${provider.price} cada)`;
}

$('anglesProvider').addEventListener('change', updateAnglesFields);
$('anglesPicks').addEventListener('change', updateAnglesFields);
$('anglesCopyPrompt').addEventListener('click', async () => {
  const angles = pickedAngles();
  const pose = $('anglesPose').value || 'tpose';
  const promptMap = state.catalog.viewPromptsByPose?.[pose] ?? state.catalog.viewPrompts;
  const prompts = (angles.length ? angles : ['front']).map((angle) => `${ANGLE_LABELS[angle] ?? angle}:\n${promptMap[angle]}`);
  await copyText(prompts.join('\n\n'), 'Prompts de ângulos copiados.');
});

wireDropzone($('anglesDrop'), $('anglesFile'), async ([file]) => {
  anglesState.front = await readFileAsDataUrl(file);
  anglesState.frontName = file.name.replace(/\.[^.]+$/, '').slice(0, 40);
  showImageIn($('anglesDrop'), $('anglesLabel'), anglesState.front);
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

function setProgress(id, fraction, text, isError = false) {
  const element = $(id);
  element.hidden = false;
  element.classList.toggle('error', isError);
  element.querySelector('.bar').style.transform = `scaleX(${Math.min(Math.max(fraction, 0), 1)})`;
  element.querySelector('span').textContent = text;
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
    const { jobId } = await postJson('/api/views', {
      provider: provider.id,
      imageDataUrl: await shrinkImage(anglesState.front, CLOUD_IMAGE_MAX_SIDE),
      angles,
      pose: $('anglesPose').value,
      apiKey: $('anglesKey').value.trim(),
      costConfirmed: !provider.free && $('anglesCostOk').checked,
    });
    const tracking = jobQueue.trackServerJob(jobId, { title: `Ângulos · ${anglesState.frontName || 'frente'}`, kind: 'views', detail: provider.label });
    const progressMirror = setInterval(() => {
      const job = jobQueue.visibleJobs('views').find((entry) => entry.serverJobId === jobId);
      if (job?.status === 'running') setProgress('anglesProgress', job.progress ?? 0.05, job.message ?? '');
    }, 500);
    const { model: output } = await tracking.finally(() => clearInterval(progressMirror));
    const results = output.grid
      ? await cutZero123Sheet(output.grid)
      : output.views.map((view) => ({ angle: view.angle, label: ANGLE_LABELS[view.angle] ?? view.angle, image: view.image, picked: true }));
    anglesState.results = [...results, ...anglesState.results];
    renderAngleResults();
    setProgress('anglesProgress', 1, 'Pronto. Revise as vistas acima.');
  } catch (error) {
    setProgress('anglesProgress', 1, error.message, true);
  } finally {
    $('anglesCostOk').checked = false;
    $('anglesBtn').disabled = false;
  }
});

async function copyText(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    toast(message);
  } catch {
    window.prompt('Copie o texto:', text);
  }
}
$('biblePromptHero').addEventListener('click', () => copyText(BIBLE_PROMPT_HERO, 'Prompt da base jogável (4 vistas) copiado. Cole no Gemini / Nano Banana.'));
$('biblePromptMob').addEventListener('click', () => copyText(BIBLE_PROMPT_MONSTER, 'Prompt de monstro (3 vistas) copiado. Cole no Gemini / Nano Banana.'));
$('biblePromptGear').addEventListener('click', () => copyText(BIBLE_PROMPT_GEAR, 'Prompt de roupa / cabelo (3 vistas) copiado. Cole no Gemini / Nano Banana.'));

// ---------- import .glb ----------

let importFile = null;
wireDropzone($('modelDrop'), $('modelFile'), ([file]) => {
  if (!/\.glb$/i.test(file.name)) return toast('Escolha um arquivo .glb.', true);
  importFile = file;
  $('modelLabel').replaceChildren(icon('cube'), `${file.name} (${(file.size / 1048576).toFixed(1)} MB)`);
  $('modelDrop').classList.add('has-file');
  $('importName').value = file.name.replace(/\.[^.]+$/, '').slice(0, 40);
});

function wireCategoryPreset(selectId, heightId, trianglesId, bindPoseId, rigId) {
  $(selectId).addEventListener('change', () => {
    const preset = BIBLE_PRESETS[$(selectId).value];
    if (!preset) return;
    $(heightId).value = preset.height;
    $(trianglesId).value = preset.triangles;
    $(bindPoseId).value = preset.bindPose;
    $(rigId).checked = preset.rig;
  });
}
wireCategoryPreset('importCategory', 'importHeight', 'importTriangles', 'importBindPose', 'importRig');

$('importBtn').addEventListener('click', async () => {
  if (!importFile) return toast('Escolha um arquivo .glb.', true);
  const name = $('importName').value.trim() || 'Personagem';
  const query = new URLSearchParams({
    name,
    category: $('importCategory').value,
    height: $('importHeight').value,
    yaw: $('importYaw').value,
    maxTriangles: $('importTriangles').value,
    autorig: $('importRig').checked ? '1' : '0',
    protectDetails: $('importProtectDetails').checked ? '1' : '0',
    bakeNormals: $('importBakeNormals').checked ? '1' : '0',
    bindPose: $('importBindPose').value,
    animationPack: $('importAnimationPack').value,
  });
  $('importBtn').disabled = true;
  $('importBtn').classList.add('busy');
  try {
    const { model } = await jobQueue.trackLocalTask(`Importar · ${name}`,
      () => api(`/api/models?${query}`, { method: 'POST', body: importFile }),
      { detail: 'Blender: rig UAL, proteção de rosto e mãos, normal map' });
    await refreshCatalog();
    await showModel(model, true);
    const unweighted = model.report?.unweighted_vertices ?? 0;
    toast(unweighted ? `"${name}" importado com ${unweighted} vértices sem osso; confira em Rig.` : `"${name}" importado: 0 vértices soltos${model.report?.normal_map_baked ? ', normal map assado' : ''}.`);
  } catch (error) {
    toast(error.message, true);
  } finally {
    $('importBtn').disabled = false;
    $('importBtn').classList.remove('busy');
  }
});

// ---------- meta (actions + style) ----------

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

// ---------- dress: modular customization, slots & wearables ----------

function updateArmoryModeUi() {
  const isModular = state.armoryMode === 'modular';
  $('modeModularBtn').classList.toggle('active', isModular);
  $('modeModularBtn').setAttribute('aria-checked', String(isModular));
  $('modeLegacyBtn').classList.toggle('active', !isModular);
  $('modeLegacyBtn').setAttribute('aria-checked', String(!isModular));
  $('modularControls').hidden = !isModular;
  $('modularPanels').hidden = !isModular;
  $('legacyArmoryPanels').hidden = isModular;
}

$('modeModularBtn').addEventListener('click', async () => {
  state.armoryMode = 'modular';
  updateArmoryModeUi();
  if (state.subject?.kind !== 'model') {
    const base = state.catalog?.models.find((model) => model.slug === 'heroi_masculino') ?? state.catalog?.models[0];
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
  const found = state.catalog?.models.find((model) => model.slug === slug);
  if (!found) return toast(`Base "${slug}" não encontrada na biblioteca.`, true);
  state.armoryMode = 'modular';
  updateArmoryModeUi();
  await showModel(found);
}
$('loadBaseMaleBtn').addEventListener('click', () => loadBaseBySlug('heroi_masculino'));
$('loadBaseFemaleBtn').addEventListener('click', () => loadBaseBySlug('heroi_feminino'));

function renderModularInspector() {
  const keys = viewport.getShapeKeys();
  if (!keys.size) {
    $('shapeKeysHint').textContent = 'Este modelo ainda não tem shape keys. "Gerar slots + sliders" prepara o corpo base no Blender.';
    $('shapeKeysContainer').replaceChildren();
  } else {
    $('shapeKeysHint').textContent = `${keys.size} sliders gravados no .glb; deslize para testar.`;
    $('shapeKeysContainer').replaceChildren(...[...keys.entries()].map(([name, value]) => {
      const input = el('input', { type: 'range', min: 0, max: 1, step: 0.02, value: String(value), attributes: { 'aria-label': SHAPE_KEY_LABELS[name] || name } });
      const readout = el('b', { textContent: `${Math.round(value * 100)}%` });
      input.addEventListener('input', () => {
        readout.textContent = `${Math.round(Number(input.value) * 100)}%`;
        viewport.setShapeKey(name, Number(input.value));
      });
      return el('div', { className: 'slider-row' }, el('div', { className: 'slider-head' }, el('span', { textContent: SHAPE_KEY_LABELS[name] || name }), readout), input);
    }));
  }

  const slots = viewport.getModularSlots();
  if (!slots.size) {
    $('slotsHint').textContent = 'Modelo em peça única. Promova a base ou use "Gerar slots + sliders" para dividir em Head, Hair, Torso, Hands, Legs e Feet.';
    $('modularSlotsList').replaceChildren();
    return;
  }
  $('slotsHint').textContent = `${slots.size} slots modulares no esqueleto UAL:`;
  $('modularSlotsList').replaceChildren(...[...slots.entries()].map(([slotName, meshes]) => {
    const toggle = el('input', { type: 'checkbox', checked: meshes.some((mesh) => mesh.visible) });
    const color = el('input', { type: 'color', value: '#ffffff', title: 'Testar cor do slot', attributes: { 'aria-label': `Cor do slot ${slotName}` } });
    toggle.addEventListener('change', () => viewport.setSlotVisible(slotName, toggle.checked));
    color.addEventListener('input', () => viewport.setSlotTint(slotName, color.value));
    return el('label', { className: 'piece check' }, toggle, el('span', { textContent: `${SLOT_LABELS[slotName] || slotName} (Slot_${slotName})` }), color);
  }));
}

$('resetMorphsBtn').addEventListener('click', () => {
  for (const name of viewport.getShapeKeys().keys()) viewport.setShapeKey(name, 0);
  renderModularInspector();
});

async function runPlayerBase(gender, label) {
  if (state.subject?.kind !== 'model') return toast('Escolha um modelo da biblioteca primeiro.', true);
  const { slug, name } = state.subject;
  try {
    const response = await jobQueue.trackLocalTask(`${label} · ${name}`,
      () => postJson('/api/player-base', { slug, gender }),
      { detail: 'Blender: 6 slots modulares + 5 shape keys' });
    await refreshCatalog();
    const updated = state.catalog.models.find((model) => model.slug === (response.slug ?? slug));
    if (updated) await showModel(updated, true);
    return response;
  } catch (error) {
    toast(error.message, true);
    return null;
  }
}

$('upgradeSlotsBtn').addEventListener('click', async () => {
  const gender = state.subject?.slug?.includes('fem') ? 'f' : 'm';
  if (await runPlayerBase(gender, 'Slots + sliders')) toast('6 slots modulares + 5 shape keys gravados no .glb.');
});
$('promoteMaleBtn').addEventListener('click', async () => {
  const response = await runPlayerBase('m', 'Base masc.');
  if (response) toast(`Salvo como base masculina (${response.file}) com 6 slots + shape keys.`);
});
$('promoteFemaleBtn').addEventListener('click', async () => {
  const response = await runPlayerBase('f', 'Base fem.');
  if (response) toast(`Salvo como base feminina (${response.file}) com 6 slots + shape keys.`);
});

let wearableFile = null;
wireDropzone($('wearableDrop'), $('wearableFile'), ([file]) => {
  if (!/\.glb$/i.test(file.name)) return toast('Escolha um arquivo .glb.', true);
  wearableFile = file;
  $('wearableLabel').replaceChildren(icon('shirt'), `${file.name} (${(file.size / 1048576).toFixed(1)} MB)`);
  $('wearableDrop').classList.add('has-file');
  $('wearableName').value = file.name.replace(/\.[^.]+$/, '').slice(0, 40);
});

$('wearableImportBtn').addEventListener('click', async () => {
  if (!wearableFile) return toast('Escolha o .glb da peça de roupa ou cabelo.', true);
  const name = $('wearableName').value.trim() || 'Peça';
  const button = $('wearableImportBtn');
  button.disabled = true;
  try {
    if ($('wearableSlot').value === 'Outfit') {
      const query = new URLSearchParams({ name, gender: $('wearableGender').value, yaw: $('wearableYaw').value });
      const { jobId } = await api(`/api/outfits?${query}`, { method: 'POST', body: wearableFile });
      const job = await jobQueue.trackServerJob(jobId, { title: `Roupa · ${name}`, kind: 'outfit', detail: 'Cortar em Torso, Legs e Feet' });
      await refreshCatalog();
      for (const wearable of job.model.wearables) await toggleWearableOnModel(wearable, true);
      toast(`Roupa cortada em ${job.model.wearables.map((item) => item.slot).join(', ')} e vestida na base.`);
      return;
    }
    const query = new URLSearchParams({
      name,
      slot: $('wearableSlot').value,
      gender: $('wearableGender').value,
      scale: $('wearableScale').value,
      yaw: $('wearableYaw').value,
      offsetY: $('wearableOffsetY').value,
      offsetZ: $('wearableOffsetZ').value,
    });
    const { wearable } = await jobQueue.trackLocalTask(`Peça · ${name}`,
      () => api(`/api/wearables?${query}`, { method: 'POST', body: wearableFile }),
      { detail: 'Blender: encaixe no slot + pesos dos 65 ossos' });
    await refreshCatalog();
    if (wearable) await toggleWearableOnModel(wearable, true);
    toast(`Peça "${wearable.name}" ligada ao esqueleto UAL.`);
  } catch (error) {
    toast(error.message, true);
  } finally {
    button.disabled = false;
  }
});

async function toggleWearableOnModel(wearable, equip) {
  if (!equip) {
    viewport.detachWearable(wearable.slot);
    if (wearable.slot === 'Hair') viewport.setSlotVisible('Hair', true);
  } else {
    const gltf = await loadGltf(`${wearable.url}?v=${Date.now()}`, true);
    const tint = state.modularWearableTints[`${wearable.slot}/${wearable.slug}`] || '#ffffff';
    viewport.attachWearable(wearable.slot, wearable.slug, cloneSkinned(gltf.scene), tint);
    if (wearable.slot === 'Hair') viewport.setSlotVisible('Hair', false);
  }
  renderModularInspector();
  renderWearableList();
  renderLibrary();
  renderPipelineStatus();
  renderStats();
}

function renderWearableList() {
  const list = state.catalog?.wearables ?? [];
  $('wearableCount').textContent = String(list.length);
  if (!list.length) {
    $('wearableList').replaceChildren(el('p', { className: 'hint', textContent: 'Nenhuma peça ainda. Gere em "Peça vestível" ou importe um .glb abaixo.' }));
    return;
  }
  $('wearableList').replaceChildren(...list.map((wearable) => {
    const equipped = viewport.attachedWearables.get(wearable.slot)?.key === wearable.slug;
    const key = `${wearable.slot}/${wearable.slug}`;
    const toggle = el('input', { type: 'checkbox', checked: equipped, attributes: { 'aria-label': `Vestir ${wearable.name}` } });
    const color = el('input', { type: 'color', value: state.modularWearableTints[key] || '#ffffff', title: 'Cor da peça', attributes: { 'aria-label': `Cor de ${wearable.name}` } });
    const remove = el('button', { className: 'btn danger sm icon-only', type: 'button', title: 'Apagar peça', attributes: { 'aria-label': `Apagar ${wearable.name}` } }, icon('trash'));
    toggle.addEventListener('change', () => toggleWearableOnModel(wearable, toggle.checked).catch((error) => toast(error.message, true)));
    color.addEventListener('input', () => {
      state.modularWearableTints[key] = color.value;
      if (viewport.attachedWearables.get(wearable.slot)?.key === wearable.slug) viewport.setWearableTint(wearable.slot, color.value);
    });
    remove.addEventListener('click', async () => {
      if (!window.confirm(`Apagar a peça "${wearable.name}"?`)) return;
      try {
        if (equipped) viewport.detachWearable(wearable.slot);
        await api(`/api/wearables/${wearable.slot}/${wearable.slug}`, { method: 'DELETE' });
        await refreshCatalog();
        toast(`Peça "${wearable.name}" apagada.`);
      } catch (error) {
        toast(error.message, true);
      }
    });
    return el('div', { className: 'piece' }, toggle, el('span', { textContent: `[${wearable.slot}] ${wearable.name}`, title: wearable.name }), color, remove);
  }));
}

// ---------- legacy Valdoria armory ----------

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
  const token = ++state.loadToken;
  setViewportState('loading', 'Carregando o Herói de Valdoria…', 'Montando as peças da armaria legada.');
  try {
    const wardrobe = state.catalog.wardrobe;
    const base = await loadGltf(`${wardrobe.folder}/${wardrobe.base}`);
    const root = cloneSkinned(base.scene);
    const pieces = {};
    const ids = wardrobe.groups.flatMap((group) => group.pieces.map((piece) => piece.id));
    const gltfs = await Promise.all(ids.map((id) => loadGltf(`${wardrobe.folder}/${id}.glb`)));
    if (token !== state.loadToken) return;
    ids.forEach((id, index) => {
      pieces[id] = { meshes: bindPiece(root, gltfs[index].scene), worn: wardrobe.default_worn.includes(id), tint: '#ffffff' };
    });
    state.hero = { root, pieces };
    viewport.show(root, base.animations);
    updateHeroVisibility();
    setViewportState(null);
    setSubject({ kind: 'hero', name: 'Herói de Valdoria (legado)', meta: {}, clips: await clipsFor(base, true) });
    renderArmory();
  } catch (error) {
    if (token !== state.loadToken) return;
    setViewportState('error', 'Não deu para montar o herói legado', error.message, { label: 'Tentar de novo', run: () => showHero() });
  }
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
  renderStats();
}

function renderArmory() {
  const container = $('armoryPieces');
  container.replaceChildren();
  if (!state.hero) return;
  for (const group of state.catalog.wardrobe.groups) {
    container.append(el('div', { className: 'group-label', textContent: group.label }));
    for (const piece of group.pieces) {
      const entry = state.hero.pieces[piece.id];
      const toggle = el('input', { type: 'checkbox', checked: entry.worn });
      const color = el('input', { type: 'color', value: entry.tint, attributes: { 'aria-label': `Cor de ${piece.label}` } });
      toggle.addEventListener('change', () => { entry.worn = toggle.checked; updateHeroVisibility(); });
      color.addEventListener('input', () => { entry.tint = color.value; updateHeroVisibility(); });
      container.append(el('label', { className: 'piece check' }, toggle, el('span', { textContent: piece.label }), color));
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
  if (!state.hero) return toast('Abra a Armaria Valdoria primeiro.', true);
  const pieces = Object.entries(state.hero.pieces);
  try {
    await postJson('/api/outfits', {
      name: $('outfitName').value,
      worn: pieces.filter(([, piece]) => piece.worn).map(([id]) => id),
      tints: Object.fromEntries(pieces.filter(([, piece]) => piece.tint !== '#ffffff').map(([id, piece]) => [id, piece.tint])),
    });
    await refreshCatalog();
    toast('Conjunto salvo.');
  } catch (error) {
    toast(error.message, true);
  }
});

function applyOutfit(outfit) {
  if (!state.hero) return;
  for (const [id, piece] of Object.entries(state.hero.pieces)) {
    piece.worn = outfit.worn.includes(id);
    piece.tint = outfit.tints?.[id] ?? '#ffffff';
  }
  $('outfitName').value = outfit.name;
  updateHeroVisibility();
  renderArmory();
  renderLibrary();
}

function renderOutfits() {
  const outfits = state.catalog?.outfits ?? [];
  if (!outfits.length) {
    $('outfitList').replaceChildren(el('li', { className: 'empty', textContent: 'Nenhum conjunto salvo.' }));
    return;
  }
  $('outfitList').replaceChildren(...outfits.map((outfit) => {
    const item = el('li', { tabIndex: 0, attributes: { role: 'button' } }, el('span', { textContent: outfit.name }), el('small', { textContent: `${outfit.worn.length} peças` }));
    item.addEventListener('click', () => applyOutfit(outfit));
    item.addEventListener('keydown', (event) => { if (event.key === 'Enter') applyOutfit(outfit); });
    return item;
  }));
}

// ---------- styles ----------

function renderStyleCards() {
  $('styleSave').disabled = state.subject?.kind !== 'model';
  $('styleCards').replaceChildren(...Object.entries(STYLES).map(([id, style]) => {
    const button = el('button', { className: 'btn style-card', type: 'button', attributes: { role: 'radio', 'aria-checked': String(viewport.style === id) } },
      el('span', { textContent: style.label }), el('small', { textContent: style.description }));
    button.addEventListener('click', () => {
      viewport.applyStyle(id);
      renderStyleCards();
      renderPipelineStatus();
    });
    return button;
  }));
}
$('outlineWidth').addEventListener('input', (event) => {
  viewport.styleOptions.outline = Number(event.target.value);
  viewport.applyStyle(viewport.style);
});
$('chibiHead').addEventListener('input', (event) => { viewport.styleOptions.chibiHead = Number(event.target.value); });

// ---------- viewport toolbar, cameras & range ----------

function setShadingMode(mode) {
  viewport.setShadingMode(mode);
  for (const button of $('shadingModes').querySelectorAll('[data-shading]')) {
    const active = button.dataset.shading === mode;
    button.classList.toggle('active', active);
    button.setAttribute('aria-checked', String(active));
  }
  syncRovingTabIndex($('shadingModes'), '[data-shading]', (item) => item.dataset.shading === mode);
}
$('shadingModes').addEventListener('click', (event) => {
  const button = event.target.closest('[data-shading]');
  if (button) setShadingMode(button.dataset.shading);
});
wireRovingGroup($('shadingModes'), '[data-shading]', (button) => setShadingMode(button.dataset.shading));
syncRovingTabIndex($('shadingModes'), '[data-shading]', (item) => item.dataset.shading === 'textured');

$('lightingPreset').replaceChildren(...Object.entries(LIGHTING_PRESETS).map(([id, preset]) => new Option(preset.label, id)));
$('lightingPreset').addEventListener('change', (event) => viewport.setLightingPreset(event.target.value));
function cycleLighting() {
  const ids = Object.keys(LIGHTING_PRESETS);
  const next = ids[(ids.indexOf(viewport.lightingPreset) + 1) % ids.length];
  viewport.setLightingPreset(next);
  $('lightingPreset').value = next;
}

function wireToggle(id, apply) {
  const button = $(id);
  const set = (on) => {
    button.setAttribute('aria-pressed', String(on));
    button.classList.toggle('active', on);
    apply(on);
  };
  button.addEventListener('click', () => set(button.getAttribute('aria-pressed') !== 'true'));
  return () => set(button.getAttribute('aria-pressed') !== 'true');
}
const toggleGrid = wireToggle('gridToggle', (on) => viewport.setGridVisible(on));
const toggleTurntable = wireToggle('turntableToggle', (on) => { viewport.turntable = on; });
const toggleSkeleton = wireToggle('skeletonToggle', (on) => viewport.setShowSkeleton(on));

for (const button of document.querySelectorAll('[data-cam]')) {
  button.addEventListener('click', () => {
    if (!viewport.model) return;
    if (button.dataset.cam === 'frame') viewport.frameModel(true);
    else viewport.framePreset(button.dataset.cam);
  });
}

for (const id of ['clipFrom', 'clipTo', 'clipSpeed', 'clipLoop']) {
  $(id).addEventListener('change', () => {
    const range = currentRange();
    viewport.setRange(range.from, range.to, range.speed, range.loop);
  });
}
$('clipSearch').addEventListener('input', renderClips);

// ---------- keyboard ----------

const SHADING_KEYS = Object.fromEntries(Object.keys(SHADING_MODES).map((mode, index) => [String(index + 1), mode]));

window.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    if ($('create-generate').classList.contains('active')) {
      event.preventDefault();
      if (!$('generateBtn').disabled) startGeneration();
      else toast('Confirme a cobrança antes de gerar.', true);
    }
    return;
  }
  if (event.key === 'Escape' && !document.querySelector('dialog[open]') && state.activeStep) {
    closeStep({ instant: true, returnFocus: true });
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target) || document.querySelector('dialog[open]')) return;
  const onButton = event.target?.closest?.('button, a');
  if (event.code === 'Space') {
    if (onButton) return;
    event.preventDefault();
    togglePlayback();
    return;
  }
  const key = event.key.toLowerCase();
  if (SHADING_KEYS[key]) setShadingMode(SHADING_KEYS[key]);
  else if (key === 'l') cycleLighting();
  else if (key === 'g') toggleGrid();
  else if (key === 't') toggleTurntable();
  else if (key === 'b') toggleSkeleton();
  else if (key === 'f') viewport.model && viewport.frameModel(true);
  else if (key === '/') {
    event.preventDefault();
    $('librarySearch').focus();
  } else if (event.key === '?') $('shortcutsDialog').showModal();
  else return;
});

viewport.onChange(() => renderStats());

// ---------- boot ----------

async function start() {
  setViewportState('loading', 'Abrindo o estúdio…', 'Lendo a biblioteca.');
  try {
    await refreshCatalog();
  } catch (error) {
    setViewportState('error', 'O servidor do Studio não respondeu', `${error.message}. Rode "npm run model-studio" e recarregue.`, { label: 'Recarregar', run: () => location.reload() });
    return;
  }
  const { blender, generators } = state.catalog;
  $('blenderBadge').textContent = blender.version ? blender.version.split('(')[0].replace(' LTS', '').trim() : 'Blender não encontrado';
  $('blenderBadge').className = `pill ${blender.version ? 'ok' : 'bad'}`;
  $('generatorBadge').textContent = generators.local.available ? 'TripoSR local' : 'TripoSR off';
  $('generatorBadge').className = `pill ${generators.local.available ? 'ok' : 'warn'}`;
  $('generatorBadge').title = generators.local.reason ?? 'Gerador local pronto';

  const cloudIds = cloudProviders().map((provider) => provider.id);
  generation.providerChoice = ['colab-api', 'hf-hunyuan2mv'].find((id) => cloudIds.includes(id)) ?? LOCAL_PROVIDER_ID;
  generation.tripoTierId = recommendedTripoTier()?.id ?? TRIPO_DRAFT_ID;
  renderProviderList();
  renderViewProviders();
  renderCosts();
  renderStyleCards();
  renderActionSlots();
  renderClips();
  updateArmoryModeUi();
  setGenerationMode('single');
  jobQueue.restore();

  const preferred = state.catalog.models.find((model) => model.slug === 'heroi_masculino') ?? state.catalog.models[0];
  if (preferred) await showModel(preferred);
  else if (state.catalog.wardrobe?.base) await showHero();
  else setViewportState('empty', 'Nenhum modelo ainda', 'Gere um modelo no painel à esquerda ou importe um .glb.');
}

start().catch((error) => toast(error.message, true));
window.studio = { state, viewport, jobQueue };
