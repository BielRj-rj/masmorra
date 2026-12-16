// Masmorra Model Studio: generate, import, dress, animate and style 3D characters for the Godot client.
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { Viewport, STYLES, loadGltf } from './viewport.js';

const ACTION_SLOTS = {
  idle: 'Parado',
  walk: 'Andar',
  run: 'Correr',
  attack: 'Atacar',
  hit: 'Levar dano',
  death: 'Morrer',
  special: 'Especial',
};
const JOB_POLL_MS = 1500;

const $ = (id) => document.getElementById(id);
const viewport = new Viewport($('viewport'));
const state = {
  catalog: null,
  subject: null, // { kind: 'hero' | 'model', slug?, name, meta, clips: [{ clip, source }] }
  libraryClips: null, // [{ clip, source }] from the standard animation libraries
  selectedClip: null,
  actions: {},
  hero: null, // { root, pieces: { id: { meshes, worn, tint } }, regions }
};

// ---------- helpers ----------

function toast(message, isError = false) {
  const element = $('toast');
  element.textContent = message;
  element.className = `toast${isError ? ' error' : ''}`;
  element.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { element.hidden = true; }, isError ? 9000 : 3500);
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
  input.addEventListener('change', () => input.files[0] && onFile(input.files[0]));
  zone.addEventListener('dragover', (event) => { event.preventDefault(); zone.classList.add('over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('over'));
  zone.addEventListener('drop', (event) => {
    event.preventDefault();
    zone.classList.remove('over');
    if (event.dataTransfer.files[0]) onFile(event.dataTransfer.files[0]);
  });
}

function setSubject(subject) {
  state.subject = subject;
  state.actions = structuredClone(subject.meta?.actions ?? {});
  $('stageTitle').textContent = subject.name;
  const report = subject.report ?? {};
  $('stageInfo').textContent = subject.kind === 'hero'
    ? 'herói em peças · esqueleto padrão'
    : [report.triangles_after && `${report.triangles_after.toLocaleString('pt-BR')} triângulos`,
      { standard: 'esqueleto padrão', own: 'esqueleto próprio', none: 'sem esqueleto' }[report.skeleton]]
      .filter(Boolean).join(' · ');
  renderClips();
  renderActionSlots();
  renderStyleCards();
  if (subject.meta?.style && STYLES[subject.meta.style]) viewport.applyStyle(subject.meta.style);
  const idle = state.actions.idle && findClip(state.actions.idle);
  if (idle) playAction(state.actions.idle);
  else if (subject.clips.length) playClip(subject.clips[0]);
}

// ---------- animation library ----------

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

const HIP_BONE = 'pelvis';
const ROOT_BONE = 'root';
const retargetCache = new WeakMap(); // library clip -> { ratio, clip }

/**
 * Rotation-only retargeting, the usual way to share one animation library across body shapes: the library
 * clips also key every bone's position and scale (a regular human's), which would pull a refitted skeleton
 * (big head, short legs) back to human proportions. Only rotations are kept, plus the hips' travel scaled by
 * how tall this model's hips are compared to the library's.
 */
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
  viewport.play(retargetForSubject(entry), { from: 0, to: entry.clip.duration, speed: Number($('clipSpeed').value) || 1, loop: $('clipLoop').checked });
  renderClips();
}

function playAction(action) {
  const entry = findClip(action);
  if (!entry) return;
  state.selectedClip = entry;
  $('clipFrom').value = action.from;
  $('clipTo').value = action.to;
  $('clipSpeed').value = action.speed;
  $('clipLoop').checked = action.loop;
  viewport.play(retargetForSubject(entry), action);
  renderClips();
}

function renderClips() {
  const list = $('clipList');
  const query = $('clipSearch').value.trim().toLowerCase();
  const clips = state.subject?.clips ?? [];
  $('animationSource').textContent = !state.subject ? 'Carregue um modelo primeiro.'
    : clips.length ? `${clips.length} clipes disponíveis para ${state.subject.name}.`
      : 'Este modelo não tem esqueleto padrão nem animações próprias. Importe-o de novo com "Ligar ao esqueleto padrão".';
  list.replaceChildren(...clips
    .filter((entry) => !query || entry.clip.name.toLowerCase().includes(query))
    .map((entry) => {
      const item = document.createElement('li');
      item.className = entry === state.selectedClip ? 'active' : '';
      item.innerHTML = `<span></span><small>${entry.source} · ${entry.clip.duration.toFixed(1)}s</small>`;
      item.firstChild.textContent = entry.clip.name;
      item.addEventListener('click', () => playClip(entry));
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
  $('actionsSave').title = editable ? '' : 'O herói usa o combo da Forja; as ações aqui são para modelos da biblioteca.';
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

// ---------- models (generate + import) ----------

async function showModel(entry) {
  const gltf = await loadGltf(`${entry.url}?v=${entry.report?.triangles_after ?? 0}-${Date.now()}`);
  const root = cloneSkinned(gltf.scene);
  viewport.show(root, gltf.animations);
  setSubject({
    kind: 'model',
    slug: entry.slug,
    name: entry.meta?.name ?? entry.slug,
    meta: entry.meta ?? {},
    report: entry.report,
    clips: await clipsFor(gltf, viewport.usesStandardSkeleton()),
  });
  renderModelList();
}

function renderModelList() {
  const models = state.catalog?.models ?? [];
  $('modelList').replaceChildren(...(models.length ? models.map((entry) => {
    const item = document.createElement('li');
    item.className = state.subject?.slug === entry.slug ? 'active' : '';
    item.innerHTML = '<span></span><small></small>';
    item.firstChild.textContent = entry.meta?.name ?? entry.slug;
    item.lastChild.textContent = { standard: 'esqueleto padrão', own: 'esqueleto próprio', none: 'estático' }[entry.report?.skeleton] ?? '';
    item.addEventListener('click', () => showModel(entry).catch((error) => toast(error.message, true)));
    return item;
  }) : [Object.assign(document.createElement('li'), { textContent: 'Nenhum modelo ainda.' })]));
}

async function refreshCatalog() {
  state.catalog = await api('/api/catalog');
  renderModelList();
  renderOutfits();
}

let referenceDataUrl = null;
function showImageIn(zoneId, labelId, dataUrl) {
  const zone = $(zoneId);
  zone.querySelector(':scope > img')?.remove();
  const preview = new Image();
  preview.alt = 'Imagem escolhida';
  preview.src = dataUrl;
  zone.append(preview);
  $(labelId).hidden = true;
}

function setReference(dataUrl, name) {
  referenceDataUrl = dataUrl;
  showImageIn('referenceDrop', 'referenceLabel', dataUrl);
  if (name) $('generateName').value = name;
}

wireDropzone('referenceDrop', 'referenceFile', async (file) => {
  setReference(await readFileAsDataUrl(file), file.name.replace(/\.[^.]+$/, '').slice(0, 40));
});

const MAX_EXTRA_VIEWS = 3;
let extraViews = []; // data URIs: other angles of the reference character

function renderExtraViews() {
  $('viewsThumbs').replaceChildren(...extraViews.map((view, index) => {
    const thumb = new Image();
    thumb.src = view;
    thumb.alt = `Ângulo ${index + 2}`;
    thumb.title = 'Clique com o botão direito para remover';
    thumb.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      extraViews.splice(index, 1);
      renderExtraViews();
    });
    return thumb;
  }));
  $('viewsLabel').textContent = extraViews.length
    ? `${extraViews.length} de ${MAX_EXTRA_VIEWS} ângulos extras (botão direito remove)`
    : `Outros ângulos (opcional, até ${MAX_EXTRA_VIEWS}): lado, costas…`;
}

async function addExtraViews(files) {
  for (const file of [...files].filter((item) => item.type.startsWith('image/'))) {
    if (extraViews.length >= MAX_EXTRA_VIEWS) break;
    extraViews.push(await readFileAsDataUrl(file));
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

const CLOUD_IMAGE_MAX_SIDE = 1024; // paid services get a lighter upload; their models work at this size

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
    group('Grátis na nuvem (Hugging Face)', cloud.filter((provider) => provider.free), 'grátis'),
    group('Pagos (sua chave, pede confirmação)', cloud.filter((provider) => !provider.free), 'pago'),
  );
  updateCloudFields();
}

/** Each change of service asks for the cost confirmation again. */
function updateCloudFields() {
  const provider = selectedCloudProvider();
  const usesViews = Boolean(provider?.multiView);
  $('viewsHint').textContent = !extraViews.length
    ? 'Mais ângulos do mesmo personagem deixam a parte de trás certa em vez de inventada (TRELLIS e Rodin usam).'
    : usesViews ? `Este gerador vai usar os ${extraViews.length + 1} ângulos.`
      : 'Este gerador usa só a imagem da frente; escolha TRELLIS ou Rodin para usar os ângulos.';
  $('cloudFields').hidden = !provider;
  $('cloudCostOk').checked = false;
  if (!provider) return;
  $('cloudCost').textContent = `Custo: ${provider.cost}.`;
  $('cloudKeyLabel').textContent = provider.free ? 'Token do Hugging Face (opcional)' : `Chave da API ${provider.service}`;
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
  return canvas.toDataURL('image/png'); // keeps transparency, so a cut-out character stays cut out
}

$('generateBtn').addEventListener('click', async () => {
  if (!referenceDataUrl) return toast('Escolha uma imagem de referência.', true);
  const provider = $('generateProvider').value;
  const cloud = selectedCloudProvider();
  if (cloud && !cloud.free && !$('cloudKey').value.trim() && !cloud.serverKey) return toast(`Informe a chave da API ${cloud.service}.`, true);
  if (cloud && !cloud.free && !$('cloudCostOk').checked) return toast(`Confirme o custo (${cloud.cost}) antes de gerar.`, true);
  $('generateBtn').disabled = true;
  setProgress('generateProgress', 0.02, 'Enviando…');
  try {
    const { jobId } = await api('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider,
        name: $('generateName').value,
        imageDataUrl: cloud ? await shrinkImage(referenceDataUrl, CLOUD_IMAGE_MAX_SIDE) : referenceDataUrl,
        extraImages: cloud?.multiView ? await Promise.all(extraViews.map((view) => shrinkImage(view, CLOUD_IMAGE_MAX_SIDE))) : [],
        height: Number($('generateHeight').value),
        maxTriangles: Number($('generateTriangles').value),
        autorig: $('generateRig').checked,
        bindPose: $('generateBindPose').value,
        apiKey: cloud ? $('cloudKey').value.trim() : '',
        costConfirmed: Boolean(cloud) && $('cloudCostOk').checked,
      }),
    });
    const job = await waitForJob(jobId, 'generateProgress');
    await refreshCatalog();
    await showModel(job.model);
    setProgress('generateProgress', 1, 'Pronto! O modelo está na biblioteca.');
  } catch (error) {
    setProgress('generateProgress', 1, error.message, true);
  } finally {
    $('cloudCostOk').checked = false; // a paid generation is confirmed one at a time
    $('generateBtn').disabled = false;
  }
});

// ---------- angles (other views of the front image, for multi-view 3D) ----------

const ZERO123_AZIMUTHS = [30, 90, 150, 210, 270, 330]; // Zero123++ sheet, row by row
const ZERO123_DEFAULT_PICKS = [90, 150, 270]; // one side, the back-ish view, the other side
const ANGLE_LABELS = { front: 'Frente (nova pose)', back: 'Costas', left: 'Lado esquerdo', right: 'Lado direito', three_quarter: '3/4 de costas' };
const anglesState = { front: null, frontName: '', results: [] }; // results: [{ label, image, picked }]

function selectedViewProvider() {
  return state.catalog?.generators.views.find((provider) => provider.id === $('anglesProvider').value);
}

function pickedAngles() {
  return [...$('anglesPicks').querySelectorAll('input:checked')].map((input) => input.value);
}

/** One row per service the Studio can call, free ones first in each step, from the catalog the server sends. */
function renderCosts() {
  const generators = state.catalog?.generators ?? {};
  const steps = [
    ['1. Ângulos', generators.views ?? []],
    ['2. Gerar 3D', [{ label: 'TripoSR no seu PC', free: true, price: 'grátis', cost: 'roda na sua placa de vídeo, nada sai do PC' }, ...(generators.cloud ?? [])]],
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
    ? `Custo: ${provider.cost}. Mantém a pose da imagem: para padronizar em T ou A, escolha FLUX Kontext / Qwen Edit (grátis) ou copie o prompt abaixo.`
    : provider.free
      ? `Custo: ${provider.cost}. Vai desenhar ${count} ângulo(s) padronizando a frente primeiro.`
      : `Custo: ${provider.cost}. Com ${count} ângulo(s): ${provider.price} × ${count}.`;
  $('anglesCostConfirm').textContent = `Entendo que são ${count} imagem(ns) paga(s) (${provider.price} cada)`;
}

$('anglesProvider').addEventListener('change', updateAnglesFields);
$('anglesCopyPrompt').addEventListener('click', async () => {
  const angles = pickedAngles();
  const pose = $('anglesPose').value || 'tpose';
  const promptMap = state.catalog.viewPromptsByPose?.[pose] ?? state.catalog.viewPrompts;
  const prompts = (angles.length ? angles : ['front']).map((angle) => `${ANGLE_LABELS[angle] ?? angle}:\n${promptMap[angle]}`);
  await navigator.clipboard.writeText(prompts.join('\n\n'));
  toast(`Prompts (${pose === 'apose' ? 'Pose A' : pose === 'tpose' ? 'Pose T' : 'pose original'}) copiados!`);
});
$('anglesPicks').addEventListener('change', updateAnglesFields);
wireDropzone('anglesDrop', 'anglesFile', async (file) => {
  anglesState.front = await readFileAsDataUrl(file);
  anglesState.frontName = file.name.replace(/\.[^.]+$/, '').slice(0, 40);
  showImageIn('anglesDrop', 'anglesLabel', anglesState.front);
});

/** Cuts a multi-view sheet into its tiles (Zero123++: 3 rows x 2 columns, or 2 x 3 when wide). */
async function cutSheet(dataUrl) {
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
    return { label: `Giro ${azimuth}°`, image: canvas.toDataURL('image/png'), picked: ZERO123_DEFAULT_PICKS.includes(azimuth) };
  });
}

function renderAngleResults() {
  $('anglesResults').hidden = !anglesState.results.length;
  $('anglesGrid').replaceChildren(...anglesState.results.map((result, index) => {
    const card = document.createElement('div');
    card.className = `angle-card${result.picked ? ' picked' : ''}`;
    card.innerHTML = '<img alt=""><input type="checkbox" title="Usar este ângulo"><a title="Baixar" download>⬇</a><span></span>';
    card.querySelector('img').src = result.image;
    card.querySelector('img').alt = result.label;
    card.querySelector('span').textContent = result.label;
    card.querySelector('a').href = result.image;
    card.querySelector('a').download = `${anglesState.frontName || 'angulo'}-${index + 1}.png`;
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
    card.querySelector('img').addEventListener('click', () => {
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
      ? await cutSheet(output.grid)
      : output.views.map((view) => ({ angle: view.angle, label: ANGLE_LABELS[view.angle] ?? view.angle, image: view.image, picked: true }));
    anglesState.results = [...results, ...anglesState.results]; // newest first, earlier tries stay pickable
    let kept = 0;
    let frontKept = false;
    for (const result of anglesState.results) {
      if (result.angle === 'front') {
        result.picked = result.picked && !frontKept;
        frontKept ||= result.picked;
      } else {
        result.picked = result.picked && (kept += 1) <= MAX_EXTRA_VIEWS;
      }
    }
    renderAngleResults();
    setProgress('anglesProgress', 1, 'Pronto! Escolha os ângulos bons abaixo.');
  } catch (error) {
    setProgress('anglesProgress', 1, error.message, true);
  } finally {
    $('anglesCostOk').checked = false; // a paid run is confirmed one at a time
    $('anglesBtn').disabled = false;
  }
});

$('anglesUse').addEventListener('click', () => {
  // A redrawn front (new pose) replaces the original as the main reference.
  const newFront = anglesState.results.find((result) => result.picked && result.angle === 'front');
  const picked = anglesState.results.filter((result) => result.picked && result !== newFront).map((result) => result.image);
  if (!picked.length && !newFront) return toast('Marque pelo menos um ângulo.', true);
  setReference(newFront?.image ?? anglesState.front, anglesState.frontName);
  extraViews = picked.slice(0, MAX_EXTRA_VIEWS);
  renderExtraViews();
  const chosenPose = $('anglesPose').value;
  $('generateBindPose').value = chosenPose === 'apose' || chosenPose === 'tpose' ? chosenPose : 'auto';
  if (!selectedCloudProvider()?.multiView) $('generateProvider').value = 'hf-trellis';
  updateCloudFields();
  document.querySelector('.tab-btn[data-tab="generate"]').click();
  toast(`${newFront ? 'Frente nova' : 'Frente'} + ${extraViews.length} ângulos prontos para gerar o 3D.`);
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

let importFile = null;
wireDropzone('modelDrop', 'modelFile', (file) => {
  importFile = file;
  $('modelLabel').textContent = `${file.name} (${(file.size / 1048576).toFixed(1)} MB)`;
  $('importName').value = file.name.replace(/\.[^.]+$/, '').slice(0, 40);
});

$('importBtn').addEventListener('click', async () => {
  if (!importFile) return toast('Escolha um arquivo .glb.', true);
  $('importBtn').disabled = true;
  setProgress('importProgress', 0.4, 'Processando no Blender…');
  try {
    const query = new URLSearchParams({
      name: $('importName').value,
      height: $('importHeight').value,
      yaw: $('importYaw').value,
      maxTriangles: $('importTriangles').value,
      autorig: $('importRig').checked ? '1' : '0',
      bindPose: $('importBindPose').value,
    });
    const { model } = await api(`/api/models?${query}`, { method: 'POST', body: importFile });
    await refreshCatalog();
    await showModel(model);
    const unweighted = model.report?.unweighted_vertices ?? 0;
    setProgress('importProgress', 1, unweighted ? `Pronto, mas ${unweighted} vértices ficaram sem osso.` : 'Pronto!');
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
      body: JSON.stringify({ actions: state.actions, style: viewport.style }),
    });
    state.subject.meta = meta;
    await refreshCatalog();
    toast(message);
  } catch (error) {
    toast(error.message, true);
  }
}

// ---------- armory (the hero built from pieces) ----------

/** Binds a piece's skinned meshes to the hero's skeleton (both files share bone names and rest pose). */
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
  setSubject({ kind: 'hero', name: 'Herói de Valdoria', meta: {}, clips: await clipsFor(base, true) });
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
      // a mesh with several materials loads as a group of meshes named after the group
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
    toast('Conjunto salvo. No jogo, ele aparece no guarda-roupa do Mundo 0.');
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

// ---------- styles ----------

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

// ---------- shell ----------

for (const button of document.querySelectorAll('.tab-btn')) {
  button.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((other) => other.classList.toggle('active', other === button));
    document.querySelectorAll('.tab-panel').forEach((panel) => panel.classList.toggle('active', panel.id === `tab-${button.dataset.tab}`));
    if (button.dataset.tab === 'armory' && state.subject?.kind !== 'hero') {
      showHero().catch((error) => toast(error.message, true));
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
$('isoQaBtn').addEventListener('click', () => viewport.model && viewport.frameIsometric50());
$('frameBtn').addEventListener('click', () => viewport.model && viewport.frameModel());

// ---------- Style Bible 3D presets & official 2D->3D prompts ----------
const BIBLE_PRESETS = {
  player_m: { height: 1.78, triangles: 18000, bindPose: 'auto', rig: true },
  player_f: { height: 1.66, triangles: 18000, bindPose: 'auto', rig: true },
  npc: { height: 1.75, triangles: 10000, bindPose: 'auto', rig: true },
  common: { height: 1.4, triangles: 4500, bindPose: 'auto', rig: true },
  elite: { height: 1.9, triangles: 7500, bindPose: 'auto', rig: true },
  boss: { height: 3.6, triangles: 24000, bindPose: 'auto', rig: true },
};

const STYLE_ANCHOR_BIBLE = 'Style: bright semi-realistic modern-adventure isometric ARPG game asset (inspired by Lost Ark and Marvel Heroes clarity), grounded realistic human proportions with a strong, clean upper-body silhouette for top-down camera readability. Crisp bold garment shapes without tiny noisy details, clean vibrant color palette with clear color blocking, slightly darker grounded boots and pants contrasting with brighter shoulders and head. Clean PBR materials with distinct matte fabric, smooth leather, satin metal, and natural skin, minimal dirt or grime. No glowing effects, no energy auras, no particles. Flat, even bright studio lighting, no harsh shadows, no dramatic rim light, solid neutral light-gray background, sharp focus, 4K.';

const BIBLE_PROMPT_HERO = `3D character turnaround sheet of a single [GÊNERO E ARQUÉTIPO, ex: male modern martial artist / female hunter adventurer], showing 4 aligned orthographic views side by side: front view, left side view, right side view, and back view.\n\nFull body visible from head to toe with small margin, standing in a symmetrical A-pose with arms clearly separated from the torso and legs slightly apart, ready for 3D rigging.\n\nDetails: [ROUPAS E CORES, ex: wearing a clean royal-blue tactical jacket with white collar accents, dark charcoal cargo pants, sturdy matte boots, leather fingerless gloves]. Hair sculpted in clean, solid blocks with no stray strands. No weapons or props crossing the body.\n\n${STYLE_ANCHOR_BIBLE}`;

const BIBLE_PROMPT_MOB = `3D creature turnaround sheet of a single [TIPO DE MONSTRO, ex: quadruped crystalline-horned beast / chimeric insectoid predator], showing 3 aligned orthographic views side by side: front view, side profile view, and back view.\n\nFull body visible from head to paws/feet, standing in a neutral symmetrical pose with limbs and [ASAS/CAUDA, se houver] clearly separated from the main body for 3D rigging.\n\nDetails: [ANATOMIA E CORES, ex: clean emerald-green chitin plates, ivory bone horns, athletic feline-like legs, amber eyes]. Bold readable silhouette from a top-down camera angle, distinct anatomical proportions and clean surface textures.\n\n${STYLE_ANCHOR_BIBLE}`;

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
    toast(`Prompt oficial (${label}) copiado! Cole no Gemini/Midjourney/Nano Banana.`);
  } catch {
    window.prompt(`Copie o prompt oficial (${label}):`, text);
  }
}
$('biblePromptHero')?.addEventListener('click', () => copyBiblePrompt(BIBLE_PROMPT_HERO, 'Herói/NPC · 4 vistas A-Pose'));
$('biblePromptMob')?.addEventListener('click', () => copyBiblePrompt(BIBLE_PROMPT_MOB, 'Monstro · 3 vistas'));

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
    toast(`Salvo como Base ${gender === 'f' ? 'Feminina' : 'Masculina'} (${res.file})! Reabra a Criação no Godot.`);
  } catch (error) {
    toast(error.message, true);
  }
}
$('promoteMaleBtn')?.addEventListener('click', () => promotePlayerBase('m'));
$('promoteFemaleBtn')?.addEventListener('click', () => promotePlayerBase('f'));

async function start() {
  await refreshCatalog();
  const { blender, generators } = state.catalog;
  $('blenderBadge').textContent = blender.version ? blender.version.replace(' LTS', '') : 'Blender não encontrado';
  $('blenderBadge').className = `pill ${blender.version ? 'ok' : 'bad'}`;
  $('generatorBadge').textContent = generators.local.available ? 'Gerador local pronto' : 'Gerador local indisponível';
  $('generatorBadge').className = `pill ${generators.local.available ? 'ok' : 'bad'}`;
  $('generatorBadge').title = generators.local.reason ?? '';
  renderProviders();
  renderViewProviders();
  renderCosts();
  renderStyleCards();
  renderActionSlots();
  renderClips();
  const first = state.catalog.models[0];
  if (first) await showModel(first);
  else await showHero();
}

start().catch((error) => toast(error.message, true));
window.studio = { state, viewport }; // for debugging from the browser console
