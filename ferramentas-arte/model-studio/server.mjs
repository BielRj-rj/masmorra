#!/usr/bin/env node
/**
 * Masmorra Model Studio: local, zero-dependency server (port 8087).
 * - Serves the web UI (public/), three.js from node_modules and the Godot assets read-only.
 * - Runs the Blender pipeline (blender/process_model.py) on imported models: scale, ground, decimate, auto-rig.
 * - Generates models from a reference image: locally with TripoSR (free) or with a paid service (cloud_providers.mjs,
 *   the user's own key, only after the user confirms the cost).
 * - Saves models, their animation sets and hero outfits into client-godot/assets/model_studio/.
 */

import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { describeCloudProviders, describeTripoPricing, findCloudProvider } from './cloud_providers.mjs';
import { ANGLES, POSES, describeViewProviders, findViewProvider, turnaroundPrompt } from './view_providers.mjs';
import { ACTION_PRESETS, BIBLE_CATEGORIES, buildAssetManifest, evaluateModelQa, inferCategory } from './qa.mjs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const STUDIO_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(STUDIO_DIR, '../..');
const PUBLIC_DIR = path.join(STUDIO_DIR, 'public');
const THREE_DIR = path.join(REPO_ROOT, 'node_modules', 'three');
const GODOT_ASSETS_DIR = path.join(REPO_ROOT, 'client-godot', 'assets');
const OUTPUT_DIR = path.join(GODOT_ASSETS_DIR, 'model_studio');
const MODELS_DIR = path.join(OUTPUT_DIR, 'models');
const OUTFITS_DIR = path.join(OUTPUT_DIR, 'outfits');
/** Outfit pieces that bring the generated body part whole, so the base's own is hidden under them. */
const OUTFIT_REPLACES_BASE = { Legs: ['Legs'], Feet: ['Feet'] };
const WEARABLES_DIR = path.join(GODOT_ASSETS_DIR, 'characters', 'wearables');
const COLAB_DIR = path.join(STUDIO_DIR, 'colab');
const PIPELINE_SCRIPT = path.join(STUDIO_DIR, 'blender', 'process_model.py');
// Cuts a playable base into the six modular slots (docs/ARQUITETURA_PERSONAGEM_MODULAR.md).
const SLOTS_SCRIPT = path.join(STUDIO_DIR, 'blender', 'split_body_slots.py');
const RENDER_CARD_SCRIPT = path.join(STUDIO_DIR, 'blender', 'render_card.py');
const FIT_WEARABLE_SCRIPT = path.join(STUDIO_DIR, 'blender', 'fit_wearable.py');
const OUTFIT_SLOTS_SCRIPT = path.join(STUDIO_DIR, 'blender', 'extract_outfit_slots.py');
const OUTFIT_SLOTS = ['Torso', 'Legs', 'Feet'];
const PROTECTED_BASE_SLUGS = new Set(['heroi_masculino', 'heroi_feminino']);
const VALID_WEARABLE_SLOTS = new Set(['Head', 'Hair', 'Torso', 'Hands', 'Legs', 'Feet', 'Accessory']);
const STANDARD_SKELETON = path.join(GODOT_ASSETS_DIR, 'forge3d', 'models', 'UAL1_Standard.glb');
const ANIMATION_LIBRARIES = ['forge3d/models/UAL1_Standard.glb', 'forge3d/models/UAL2_Standard.glb'];
const WARDROBE_FOLDER = 'hero3d/valdoria_warrior';
const PORT = Number(process.env.MODEL_STUDIO_PORT || 8087);
const MAX_MODEL_BYTES = 200 * 1024 * 1024;
const MAX_JSON_BYTES = 1024 * 1024;
const MAX_REFERENCE_BYTES = 25 * 1024 * 1024;
const MAX_EXTRA_VIEWS = 3; // side, back and one more angle of the same character
const LOCAL_GENERATOR_SCRIPT = path.join(STUDIO_DIR, 'image_to_3d', 'generate_local.py');
/** The local generator lives outside the repo (it needs ~8 GB): a Python env with PyTorch and a TripoSR checkout. */
const TOOLS_DIR = process.env.MASMORRA_TOOLS_DIR || '/mnt/Storage/masmorra-tools';
const LOCAL_PYTHON = process.env.IMAGE_TO_3D_PYTHON || path.join(TOOLS_DIR, 'image-to-3d-env', 'bin', 'python');
const TRIPOSR_DIR = process.env.TRIPOSR_DIR || path.join(TOOLS_DIR, 'TripoSR');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.ipynb': 'application/x-ipynb+json; charset=utf-8',
};

/** Where Blender may be: BLENDER_PATH, the Linux install used by the team, the Windows default, then PATH. */
function findBlender() {
  const candidates = [
    process.env.BLENDER_PATH,
    path.join(os.homedir(), '.local', 'opt', 'blender', 'blender'),
    'C:\\Program Files\\Blender Foundation\\Blender 4.5\\blender.exe',
  ].filter(Boolean);
  return candidates.find((candidate) => fs.existsSync(candidate)) || 'blender';
}
const BLENDER = findBlender();

function slugify(name) {
  return String(name || 'model')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48) || 'model';
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': MIME['.json'], 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(data));
}

function readBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Arquivo grande demais.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJson(req) {
  try {
    return JSON.parse((await readBody(req, MAX_JSON_BYTES)).toString('utf8') || '{}');
  } catch {
    throw new Error('JSON inválido.');
  }
}

/** Resolves a URL path inside a root folder, refusing anything that escapes it. */
function safeJoin(root, urlPath) {
  const resolved = path.resolve(root, '.' + path.posix.normalize('/' + decodeURIComponent(urlPath)));
  return resolved === root || resolved.startsWith(root + path.sep) ? resolved : null;
}

function serveFile(res, file) {
  if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  res.writeHead(200, {
    'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(file).pipe(res);
}

function readJsonFile(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJsonFile(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, '\t') + '\n');
}

function listModels() {
  if (!fs.existsSync(MODELS_DIR)) return [];
  return fs.readdirSync(MODELS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(MODELS_DIR, entry.name, 'model.glb')))
    .map((entry) => {
      const folder = path.join(MODELS_DIR, entry.name);
      const meta = readJsonFile(path.join(folder, 'meta.json'), {});
      const report = readJsonFile(path.join(folder, 'report.json'), {});
      const slots = readJsonFile(path.join(folder, 'slots.json'), null);
      const hasCard = fs.existsSync(path.join(folder, 'card.png'));
      const hasManifest = fs.existsSync(path.join(folder, 'asset-manifest.json'));
      const refFile = ['reference.png', 'reference.jpg', 'reference.webp'].find((f) => fs.existsSync(path.join(folder, f)));
      return {
        slug: entry.name,
        url: `/godot-assets/model_studio/models/${entry.name}/model.glb`,
        cardUrl: hasCard ? `/godot-assets/model_studio/models/${entry.name}/card.png` : null,
        referenceUrl: refFile ? `/godot-assets/model_studio/models/${entry.name}/${refFile}` : null,
        meta,
        report,
        slots,
        hasCard,
        hasManifest,
        protected: PROTECTED_BASE_SLUGS.has(entry.name),
        qa: evaluateModelQa({ slug: entry.name, meta, report, slots, hasCard, hasManifest }),
      };
    })
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

function listWearables() {
  if (!fs.existsSync(WEARABLES_DIR)) return [];
  const items = [];
  for (const slotEntry of fs.readdirSync(WEARABLES_DIR, { withFileTypes: true })) {
    if (!slotEntry.isDirectory()) continue;
    const slotDir = path.join(WEARABLES_DIR, slotEntry.name);
    for (const file of fs.readdirSync(slotDir)) {
      if (!file.endsWith('.glb')) continue;
      const slug = path.basename(file, '.glb');
      const meta = readJsonFile(path.join(slotDir, `${slug}.json`), {});
      items.push({
        slug,
        slot: slotEntry.name,
        name: meta.name || slug,
        gender: meta.gender || 'm',
        url: `/godot-assets/characters/wearables/${slotEntry.name}/${file}`,
        report: meta.report || {},
      });
    }
  }
  return items.sort((a, b) => `${a.slot}/${a.slug}`.localeCompare(`${b.slot}/${b.slug}`));
}

function listOutfits() {
  if (!fs.existsSync(OUTFITS_DIR)) return [];
  return fs.readdirSync(OUTFITS_DIR)
    .filter((file) => file.endsWith('.json'))
    .map((file) => ({ slug: path.basename(file, '.json'), ...readJsonFile(path.join(OUTFITS_DIR, file), {}) }));
}

function blenderVersion() {
  return new Promise((resolve) => {
    const child = spawn(BLENDER, ['-b', '--version'], { stdio: ['ignore', 'pipe', 'ignore'] });
    let output = '';
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.on('error', () => resolve(null));
    child.on('close', () => resolve(output.split('\n')[0].trim() || null));
  });
}

/** Runs a process, collecting its output; `onLine` sees each line as it comes (for progress). */
function runProcess(command, args, { env, onLine, missingMessage } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...env } });
    let log = '';
    let pending = '';
    const collect = (chunk) => {
      log += chunk;
      pending += chunk;
      const lines = pending.split('\n');
      pending = lines.pop();
      if (onLine) lines.forEach(onLine);
    };
    child.stdout.on('data', collect);
    child.stderr.on('data', collect);
    child.on('error', (error) => reject(new Error(`${missingMessage || command}: ${error.message}`)));
    child.on('close', (code) => (code === 0 ? resolve(log) : reject(new Error(log.trim().split('\n').slice(-8).join('\n')))));
  });
}

function runBlenderScript(script, args) {
  // --python-exit-code: without it Blender exits 0 even when the script raises
  return runProcess(BLENDER, ['-b', '--factory-startup', '--python-exit-code', '1', '--python', script, '--', ...args], {
    missingMessage: `Blender não encontrado (${BLENDER})`,
  });
}

function runPipeline(args) {
  return runBlenderScript(PIPELINE_SCRIPT, args);
}

/**
 * Keeps Godot from importing a raw generator file (e.g. Tripo meshes use KHR_mesh_quantization, which Godot
 * rejects); the game only loads the processed model.glb next to it.
 */
function skipGodotImport(file) {
  fs.writeFileSync(`${file}.import`, '[remap]\n\nimporter="skip"\n');
}

/** Scales, grounds, decimates and optionally auto-rigs `source` into the model folder; returns the saved entry. */
/**
 * Animation-only packs for models that keep their own rig (autorig off): id -> .glb files whose clips are merged
 * into the model. KayKit's free Rig_Medium packs (CC0, Kay Lousberg) animate the KayKit characters (skeletons,
 * adventurers).
 */
const ANIMATION_PACKS = {
  kaykit_rig_medium: ['Rig_Medium_General.glb', 'Rig_Medium_MovementBasic.glb'].map((file) => path.join(STUDIO_DIR, 'animation_packs', 'kaykit_rig_medium', file)),
};

async function processModel({ slug, name, source, height, yaw = 0, maxTriangles, autorig, bindPose = 'auto', category, protectDetails = true, bakeNormals = true, animationPack = '' }) {
  const folder = path.join(MODELS_DIR, slug);
  for (const stale of ['model.glb', 'report.json']) fs.rmSync(path.join(folder, stale), { force: true });
  if (path.dirname(source) === folder) skipGodotImport(source);
  const safePose = ['auto', 'tpose', 'apose'].includes(String(bindPose)) ? String(bindPose) : 'auto';
  const log = await runPipeline([
    '--input', source,
    '--output', path.join(folder, 'model.glb'),
    '--report', path.join(folder, 'report.json'),
    '--height', String(Math.min(Math.max(Number(height) || 1.8, 0.1), 50)),
    '--yaw', String(Number(yaw) || 0),
    '--max-triangles', String(Math.max(Number(maxTriangles) || 20000, 500)),
    '--autorig', autorig ? '1' : '0',
    '--bind-pose', safePose,
    '--protect-details', protectDetails ? '1' : '0',
    '--bake-normals', bakeNormals ? '1' : '0',
    '--max-texture', String(BIBLE_CATEGORIES[category]?.maxTextureSize || 2048),
    '--skeleton', STANDARD_SKELETON,
    '--animation-packs', (Object.hasOwn(ANIMATION_PACKS, animationPack) ? ANIMATION_PACKS[animationPack] : []).join(','),
  ]);
  const metaFile = path.join(folder, 'meta.json');
  const existing = readJsonFile(metaFile, { actions: {}, style: 'realistic' });
  const safeCategory = category && Object.hasOwn(BIBLE_CATEGORIES, category) ? category : existing.category;
  writeJsonFile(metaFile, {
    ...existing,
    name,
    height: Number(height) || 1.8,
    ...(safeCategory ? { category: safeCategory } : {}),
  });
  return { model: listModels().find((entry) => entry.slug === slug), log };
}

function localGeneratorStatus() {
  if (!fs.existsSync(LOCAL_PYTHON)) return { available: false, reason: `Python do gerador não encontrado em ${LOCAL_PYTHON}` };
  if (!fs.existsSync(path.join(TRIPOSR_DIR, 'tsr'))) return { available: false, reason: `TripoSR não encontrado em ${TRIPOSR_DIR}` };
  const sitePackages = path.join(path.dirname(path.dirname(LOCAL_PYTHON)), 'lib');
  const hasTorch = fs.existsSync(sitePackages) && fs.readdirSync(sitePackages)
    .some((version) => fs.existsSync(path.join(sitePackages, version, 'site-packages', 'torch')));
  if (!hasTorch) return { available: false, reason: 'PyTorch ainda não está instalado no ambiente do gerador.' };
  return { available: true };
}

// ---------- generation jobs (they take minutes, so the browser polls /api/jobs/<id>) ----------

const jobs = new Map();

function startJob(work) {
  const job = { id: randomUUID(), status: 'running', progress: 0.02, message: 'Começando…', model: null };
  jobs.set(job.id, job);
  const update = (progress, message) => Object.assign(job, { progress, message });
  work(update)
    .then((model) => Object.assign(job, { status: 'done', progress: 1, message: 'Pronto!', model }))
    .catch((error) => Object.assign(job, { status: 'error', message: error.message }));
  return job;
}

async function generateLocally(reference, raw, update) {
  const status = localGeneratorStatus();
  if (!status.available) throw new Error(status.reason);
  await runProcess(LOCAL_PYTHON, [LOCAL_GENERATOR_SCRIPT, '--image', reference, '--output', raw, '--triposr', TRIPOSR_DIR], {
    env: {
      HF_HOME: path.join(TOOLS_DIR, 'hf-cache'),
      U2NET_HOME: path.join(TOOLS_DIR, 'u2net'),
      PYTHONUNBUFFERED: '1',
    },
    onLine: (line) => {
      const match = line.match(/^PROGRESS ([0-9.]+) (.*)$/);
      if (match) update(Number(match[1]) * 0.85, match[2]);
    },
  });
}

/** POST /api/views: other angles of a front image, as images to review before feeding a multi-view generator. */
async function handleViews(req, res) {
  const body = JSON.parse((await readBody(req, MAX_REFERENCE_BYTES)).toString('utf8') || '{}');
  if (!/^data:image\/(png|jpeg|webp);base64,/.test(String(body.imageDataUrl || ''))) {
    return sendJson(res, 400, { error: 'Envie uma imagem PNG, JPG ou WebP.' });
  }
  const provider = findViewProvider(String(body.provider));
  if (!provider) return sendJson(res, 400, { error: 'Serviço desconhecido.' });
  const angles = (Array.isArray(body.angles) ? body.angles : []).filter((angle) => Object.hasOwn(ANGLES, angle));
  if (provider.supportsPoseAndAngles && !angles.length) return sendJson(res, 400, { error: 'Escolha pelo menos um ângulo.' });
  const key = String(body.apiKey || process.env[provider.keyEnv] || '').trim();
  if (!provider.free && !key) return sendJson(res, 400, { error: `Informe a chave da API (${provider.service}).` });
  // Paid services: a key and an explicit yes to the cost are required on every request.
  if (!provider.free && body.costConfirmed !== true) {
    return sendJson(res, 400, { error: `Confirme o custo (${provider.cost}) antes de gerar.` });
  }
  const pose = Object.hasOwn(POSES, body.pose) ? body.pose : 'keep';
  const job = startJob((update) => provider.makeViews(body.imageDataUrl, { key, angles, pose }, update));
  sendJson(res, 202, { jobId: job.id });
}

async function handleGenerate(req, res) {
  const body = JSON.parse((await readBody(req, MAX_REFERENCE_BYTES)).toString('utf8') || '{}');
  const match = String(body.imageDataUrl || '').match(/^data:image\/(png|jpeg|webp);base64,(.+)$/);
  if (!match) return sendJson(res, 400, { error: 'Envie uma imagem PNG, JPG ou WebP.' });
  const rawExtra = Array.isArray(body.extraImages) ? body.extraImages.slice(0, MAX_EXTRA_VIEWS) : [];
  const extraViewsMeta = rawExtra.map((item) => (typeof item === 'object' && item
    ? { angle: String(item.angle || ''), image: String(item.image || '') }
    : { angle: '', image: String(item) }));
  const extraImages = extraViewsMeta.map((item) => item.image);
  if (extraImages.some((image) => !/^data:image\/(png|jpeg|webp);base64,/.test(image))) {
    return sendJson(res, 400, { error: 'Os outros ângulos precisam ser imagens PNG, JPG ou WebP.' });
  }
  const provider = body.provider === 'local' ? null : findCloudProvider(String(body.provider));
  if (body.provider !== 'local' && !provider) return sendJson(res, 400, { error: 'Gerador desconhecido.' });
  const key = provider ? String(body.apiKey || process.env[provider.keyEnv] || '').trim() : '';
  if (provider && !provider.free && !key) return sendJson(res, 400, { error: `Informe a chave da API (${provider.service}).` });
  // Paid services: a key and an explicit yes to the cost are required on every request.
  if (provider && !provider.free && body.costConfirmed !== true) return sendJson(res, 400, { error: `Confirme o custo (${provider.cost}) antes de gerar.` });
  const name = String(body.name || 'Modelo').slice(0, 60);
  const slug = slugify(name);
  // Armor and clothes go straight to the wardrobe: fitted onto the base body slot instead of rigged as a model.
  const isOutfit = body.category === 'outfit';
  const wearable = body.category === 'wearable' || isOutfit
    ? { slot: VALID_WEARABLE_SLOTS.has(body.slot) ? body.slot : 'Torso', gender: body.gender === 'f' ? 'f' : 'm' }
    : null;
  if (wearable) {
    try {
      wearableBaseFile(wearable.gender);
    } catch (error) {
      return sendJson(res, 400, { error: error.message });
    }
  }
  // Wearable sources live in a dot folder, which Godot and listWearables skip.
  const folder = wearable ? path.join(WEARABLES_DIR, wearable.slot, '.sources', slug) : path.join(MODELS_DIR, slug);
  fs.mkdirSync(folder, { recursive: true });
  const reference = path.join(folder, `reference.${match[1] === 'jpeg' ? 'jpg' : match[1]}`);
  fs.writeFileSync(reference, Buffer.from(match[2], 'base64'));
  extraImages.forEach((image, index) => {
    const [, format, base64] = image.match(/^data:image\/(png|jpeg|webp);base64,(.+)$/);
    fs.writeFileSync(path.join(folder, `reference_view${index + 2}.${format === 'jpeg' ? 'jpg' : format}`), Buffer.from(base64, 'base64'));
  });
  const raw = path.join(folder, 'source.glb');
  const options = {
    slug, name, source: raw,
    height: body.height, maxTriangles: body.maxTriangles,
    yaw: provider?.sourceYaw ?? 0,
    autorig: Boolean(body.autorig),
    bindPose: body.bindPose || 'auto',
    category: body.category,
  };
  const job = startJob(async (update) => {
    if (provider) {
      fs.writeFileSync(raw, await provider.generate(body.imageDataUrl, {
        key,
        endpointUrl: String(body.endpointUrl || '').trim(),
        humanoid: options.autorig,
        maxTriangles: body.maxTriangles,
        extraImages: provider.multiView ? extraImages : [],
        extraViewsMeta: provider.multiView ? extraViewsMeta : [],
      }, update));
    } else {
      await generateLocally(reference, raw, update);
    }
    if (isOutfit) {
      return { wearables: await importOutfit({ name, gender: wearable.gender, rawFile: raw, yaw: provider?.sourceYaw ?? 0, update }) };
    }
    if (wearable) {
      update(0.88, `Blender: vestindo no slot ${wearable.slot} e transferindo os pesos dos 65 ossos…`);
      // fit_wearable.py turns counter to process_model.py, so the same facing fix flips sign here.
      return { wearable: await fitWearable({ name, ...wearable, rawFile: raw, yaw: -(provider?.sourceYaw ?? 0), maxTriangles: body.maxTriangles }) };
    }
    update(0.88, options.autorig ? 'Blender: ajustando e ligando ao esqueleto…' : 'Blender: ajustando o tamanho…');
    return (await processModel(options)).model;
  });
  sendJson(res, 202, { jobId: job.id });
}

let cachedBlenderVersion;

async function handleCatalog(res) {
  if (cachedBlenderVersion === undefined) cachedBlenderVersion = await blenderVersion();
  sendJson(res, 200, {
    wardrobe: {
      folder: `/godot-assets/${WARDROBE_FOLDER}`,
      ...readJsonFile(path.join(GODOT_ASSETS_DIR, WARDROBE_FOLDER, 'wardrobe.json'), { groups: [] }),
    },
    viewPrompts: Object.fromEntries(Object.keys(ANGLES).map((angle) => [angle, turnaroundPrompt(angle, 'tpose')])),
    viewPromptsByPose: Object.fromEntries(
      Object.keys(POSES).map((pose) => [pose, Object.fromEntries(Object.keys(ANGLES).map((angle) => [angle, turnaroundPrompt(angle, pose)]))]),
    ),
    animationLibraries: ANIMATION_LIBRARIES.map((file) => `/godot-assets/${file}`),
    models: listModels(),
    outfits: listOutfits(),
    wearables: listWearables(),
    bibleCategories: BIBLE_CATEGORIES,
    actionPresets: ACTION_PRESETS,
    colabNotebookUrl: '/colab/masmorra_hunyuan3d_2mv.ipynb',
    blender: { path: BLENDER, version: cachedBlenderVersion },
    generators: { local: localGeneratorStatus(), cloud: describeCloudProviders(), views: describeViewProviders(), tripoPricing: describeTripoPricing() },
  });
}

/** POST /api/models?name=&height=&yaw=&autorig=1&maxTriangles=&animationPack= with the raw .glb as body. */
async function handleImport(req, res, query) {
  const name = String(query.get('name') || 'Modelo').slice(0, 60);
  const slug = slugify(name);
  const source = path.join(MODELS_DIR, slug, 'source.glb');
  fs.mkdirSync(path.dirname(source), { recursive: true });
  fs.writeFileSync(source, await readBody(req, MAX_MODEL_BYTES));
  const { model, log } = await processModel({
    slug, name, source,
    height: query.get('height'),
    yaw: query.get('yaw'),
    maxTriangles: query.get('maxTriangles'),
    autorig: query.get('autorig') === '1',
    bindPose: query.get('bindPose') || 'auto',
    category: query.get('category') || undefined,
    protectDetails: query.get('protectDetails') !== '0',
    bakeNormals: query.get('bakeNormals') !== '0',
    animationPack: query.get('animationPack') || '',
  });
  sendJson(res, 200, { model, log: log.split('\n').filter((line) => line.startsWith('MODEL STUDIO')).join('\n') });
}

async function handleSaveMeta(req, res, slug) {
  const folder = safeJoin(MODELS_DIR, slug);
  if (!folder || !fs.existsSync(path.join(folder, 'model.glb'))) return sendJson(res, 404, { error: 'Modelo não encontrado.' });
  const body = await readJson(req);
  const meta = {
    ...readJsonFile(path.join(folder, 'meta.json'), {}),
    actions: typeof body.actions === 'object' && body.actions ? body.actions : {},
    style: String(body.style || 'realistic').slice(0, 32),
    ...(body.category && Object.hasOwn(BIBLE_CATEGORIES, body.category) ? { category: body.category } : {}),
  };
  writeJsonFile(path.join(folder, 'meta.json'), meta);
  sendJson(res, 200, { meta, model: listModels().find((entry) => entry.slug === slug) });
}

async function handleDeleteModel(res, slug, query) {
  if (PROTECTED_BASE_SLUGS.has(slug) && query.get('force') !== '1') {
    return sendJson(res, 400, { error: 'Este modelo é a base jogável ativa do Godot. Confirme explicitamente se quiser apagar.' });
  }
  const folder = safeJoin(MODELS_DIR, slug);
  if (!folder || folder === MODELS_DIR || !fs.existsSync(folder)) {
    return sendJson(res, 404, { error: 'Modelo não encontrado.' });
  }
  fs.rmSync(folder, { recursive: true, force: true });
  sendJson(res, 200, { ok: true, slug });
}

async function handleRenameModel(req, res, slug) {
  if (PROTECTED_BASE_SLUGS.has(slug)) {
    return sendJson(res, 400, { error: 'Não renomeie as bases canônicas do Godot (heroi_masculino / heroi_feminino).' });
  }
  const folder = safeJoin(MODELS_DIR, slug);
  if (!folder || !fs.existsSync(path.join(folder, 'model.glb'))) {
    return sendJson(res, 404, { error: 'Modelo não encontrado.' });
  }
  const body = await readJson(req);
  const nextName = String(body.name || '').trim().slice(0, 60);
  if (!nextName) return sendJson(res, 400, { error: 'Informe o novo nome.' });
  const nextSlug = slugify(nextName);
  const nextFolder = safeJoin(MODELS_DIR, nextSlug);
  if (!nextFolder) return sendJson(res, 400, { error: 'Nome inválido.' });
  if (nextSlug !== slug && fs.existsSync(nextFolder)) {
    return sendJson(res, 409, { error: `Já existe um modelo chamado "${nextSlug}".` });
  }
  const targetFolder = nextSlug === slug ? folder : nextFolder;
  if (nextSlug !== slug) fs.renameSync(folder, targetFolder);
  const metaFile = path.join(targetFolder, 'meta.json');
  writeJsonFile(metaFile, { ...readJsonFile(metaFile, {}), name: nextName });
  sendJson(res, 200, { ok: true, model: listModels().find((entry) => entry.slug === nextSlug) });
}

/** POST /api/models/:slug/publish: renders transparent card.png via Blender + writes validated asset-manifest.json. */
async function handlePublishModel(req, res, slug) {
  const folder = safeJoin(MODELS_DIR, slug);
  const modelFile = folder && path.join(folder, 'model.glb');
  if (!folder || !fs.existsSync(modelFile)) return sendJson(res, 404, { error: 'Modelo não encontrado.' });
  const body = await readJson(req);
  const metaFile = path.join(folder, 'meta.json');
  const existingMeta = readJsonFile(metaFile, {});
  const report = readJsonFile(path.join(folder, 'report.json'), {});
  const slots = readJsonFile(path.join(folder, 'slots.json'), null);
  const category = body.category && Object.hasOwn(BIBLE_CATEGORIES, body.category)
    ? body.category
    : inferCategory(slug, existingMeta, report);
  const meta = { ...existingMeta, category };
  writeJsonFile(metaFile, meta);

  const cardFile = path.join(folder, 'card.png');
  await runBlenderScript(RENDER_CARD_SCRIPT, ['--input', modelFile, '--output', cardFile, '--size', '512']);

  const hasReference = ['reference.png', 'reference.jpg', 'reference.webp'].some((f) => fs.existsSync(path.join(folder, f)));
  const manifest = buildAssetManifest({ slug, meta, report, slots, hasReference });
  writeJsonFile(path.join(folder, 'asset-manifest.json'), manifest);
  const updated = listModels().find((entry) => entry.slug === slug);
  sendJson(res, 200, { ok: true, model: updated, manifest });
}

function wearableBaseFile(gender) {
  const baseFile = path.join(PLAYER_CHARS_DIR, `chr_player_base_${gender}.glb`);
  if (!fs.existsSync(baseFile)) throw new Error(`Base jogável chr_player_base_${gender}.glb não encontrada. Promova um corpo base primeiro.`);
  return baseFile;
}

/** Fits a raw piece onto the base body's slot, binds it to the UAL skeleton and saves it with the wearables. */
async function fitWearable({ name, slot, gender, rawFile, scale = 1, offsetY = 0, offsetZ = 0, yaw = 0, fitMode = 'slot', maxTriangles = 0, hidesBase = [] }) {
  const slug = slugify(name);
  const slotDir = path.join(WEARABLES_DIR, slot);
  fs.mkdirSync(slotDir, { recursive: true });
  const outFile = path.join(slotDir, `${slug}.glb`);
  const reportFile = path.join(slotDir, `${slug}.report.json`);
  await runBlenderScript(FIT_WEARABLE_SCRIPT, [
    '--base', wearableBaseFile(gender),
    '--input', rawFile,
    '--output', outFile,
    '--slot', slot,
    '--scale', String(Number(scale) || 1),
    '--offset-y', String(Number(offsetY) || 0),
    '--offset-z', String(Number(offsetZ) || 0),
    '--yaw', String(Number(yaw) || 0),
    '--fit-mode', fitMode === 'keep' ? 'keep' : 'slot',
    '--max-triangles', String(Number(maxTriangles) || 0),
    '--report', reportFile,
  ]);
  const report = readJsonFile(reportFile, {});
  fs.rmSync(reportFile, { force: true });
  // fit_wearable.py conforms every piece out of the skin, so the base body stays visible under it (no holes at the
  // neck or wrists); only hair hides the base's bald skin cap (Slot_Hair). A helmet hides the worn hair, which
  // would poke through its shell, and shows it again when taken off.
  const hidesBaseSlots = [...new Set([...(slot === 'Hair' ? ['Hair'] : []), ...hidesBase])];
  const hidesWornSlots = slot === 'Head' ? ['Hair'] : [];
  writeJsonFile(path.join(slotDir, `${slug}.json`), { name, slug, slot, gender, hidesBaseSlots, hidesWornSlots, report });
  return listWearables().find((item) => item.slot === slot && item.slug === slug);
}

/**
 * Turns a full outfit generated worn on the base body into Torso, Legs and Feet wearables.
 * The dressed model is rigged and scaled like the base (same height, T-pose), cut by the same slot rules,
 * and each piece is bound to the base skeleton where it already sits; the head and hands stay the base's.
 */
async function importOutfit({ name, gender, rawFile, yaw = 0, update = () => {} }) {
  const work = path.join(WEARABLES_DIR, '.sources', `${slugify(name)}_outfit`);
  fs.mkdirSync(work, { recursive: true });
  const category = gender === 'f' ? 'player_f' : 'player_m';
  const rigged = path.join(work, 'dressed.glb');
  update(0.9, 'Blender: ligando a roupa completa ao esqueleto na altura da base…');
  await runPipeline([
    '--input', rawFile,
    '--output', rigged,
    '--report', path.join(work, 'dressed.report.json'),
    '--height', String(BIBLE_CATEGORIES[category].targetHeight),
    '--yaw', String(Number(yaw) || 0),
    '--max-triangles', '40000', // each piece is reduced to its own slot budget by fit_wearable.py
    '--autorig', '1',
    '--bind-pose', 'auto',
    '--protect-details', '1',
    '--bake-normals', '0',
    '--max-texture', String(BIBLE_CATEGORIES[category].maxTextureSize),
    '--skeleton', STANDARD_SKELETON,
  ]);
  update(0.93, 'Blender: cortando a roupa nos slots Torso, Legs e Feet…');
  await runBlenderScript(SLOTS_SCRIPT, ['--input', rigged, '--output', rigged, '--report', path.join(work, 'slots.json')]);
  await runBlenderScript(OUTFIT_SLOTS_SCRIPT, ['--input', rigged, '--out-dir', work, '--slots', OUTFIT_SLOTS.join(','), '--report', path.join(work, 'pieces.json')]);
  const wearables = [];
  for (const slot of OUTFIT_SLOTS) {
    const piece = path.join(work, `${slot}.glb`);
    if (!fs.existsSync(piece)) continue;
    update(0.95, `Blender: vestindo ${slot} na base…`);
    // The cut keeps the generated legs and feet whole (straw sandals look like skin), so they replace the base's
    wearables.push(await fitWearable({ name: `${name} ${slot}`, slot, gender, rawFile: piece, fitMode: 'keep', hidesBase: OUTFIT_REPLACES_BASE[slot] || [] }));
  }
  return wearables;
}

/** POST /api/outfits?name=&gender=m&yaw=0 with the dressed .glb as body. */
async function handleImportOutfit(req, res, query) {
  const name = String(query.get('name') || 'Roupa').trim().slice(0, 60);
  const gender = query.get('gender') === 'f' ? 'f' : 'm';
  try {
    wearableBaseFile(gender);
  } catch (error) {
    return sendJson(res, 400, { error: error.message });
  }
  const sourceDir = path.join(WEARABLES_DIR, '.sources', `${slugify(name)}_outfit`);
  fs.mkdirSync(sourceDir, { recursive: true });
  const rawFile = path.join(sourceDir, 'source.glb');
  fs.writeFileSync(rawFile, await readBody(req, MAX_MODEL_BYTES));
  const job = startJob(async (update) => ({ wearables: await importOutfit({ name, gender, rawFile, yaw: query.get('yaw'), update }) }));
  sendJson(res, 202, { jobId: job.id });
}

/** POST /api/wearables?name=&slot=Torso&gender=m&scale=1&offsetY=0&offsetZ=0&yaw=0&fitMode=slot&maxTriangles=6000 */
async function handleImportWearable(req, res, query) {
  const name = String(query.get('name') || 'Roupa').trim().slice(0, 60);
  const slot = VALID_WEARABLE_SLOTS.has(query.get('slot')) ? query.get('slot') : 'Torso';
  const gender = query.get('gender') === 'f' ? 'f' : 'm';
  try {
    wearableBaseFile(gender);
  } catch (error) {
    return sendJson(res, 400, { error: error.message });
  }
  const slotDir = path.join(WEARABLES_DIR, slot);
  fs.mkdirSync(slotDir, { recursive: true });
  const rawFile = path.join(slotDir, `${slugify(name)}.raw.glb`);
  fs.writeFileSync(rawFile, await readBody(req, MAX_MODEL_BYTES));
  try {
    const wearable = await fitWearable({
      name, slot, gender, rawFile,
      scale: query.get('scale'),
      offsetY: query.get('offsetY'),
      offsetZ: query.get('offsetZ'),
      yaw: query.get('yaw'),
      fitMode: query.get('fitMode'),
      maxTriangles: query.get('maxTriangles'),
    });
    sendJson(res, 200, { ok: true, wearable });
  } finally {
    fs.rmSync(rawFile, { force: true });
  }
}

async function handleDeleteWearable(res, slot, slug) {
  if (!VALID_WEARABLE_SLOTS.has(slot)) return sendJson(res, 400, { error: 'Slot inválido.' });
  const glb = safeJoin(path.join(WEARABLES_DIR, slot), `${slug}.glb`);
  const meta = safeJoin(path.join(WEARABLES_DIR, slot), `${slug}.json`);
  if (!glb || !fs.existsSync(glb)) return sendJson(res, 404, { error: 'Peça não encontrada.' });
  fs.rmSync(glb, { force: true });
  if (meta) fs.rmSync(meta, { force: true });
  const sources = safeJoin(path.join(WEARABLES_DIR, slot, '.sources'), slug);
  if (sources) fs.rmSync(sources, { recursive: true, force: true });
  sendJson(res, 200, { ok: true });
}

async function handleSaveOutfit(req, res) {
  const body = await readJson(req);
  const name = String(body.name || 'Conjunto').slice(0, 60);
  const outfit = {
    name,
    worn: Array.isArray(body.worn) ? body.worn.map(String) : [],
    tints: Object.fromEntries(Object.entries(body.tints || {})
      .filter(([, color]) => /^#[0-9a-f]{6}$/i.test(String(color)))
      .map(([piece, color]) => [String(piece), String(color)])),
  };
  writeJsonFile(path.join(OUTFITS_DIR, `${slugify(name)}.json`), outfit);
  sendJson(res, 200, { outfit });
}

const PLAYER_CHARS_DIR = path.join(GODOT_ASSETS_DIR, 'characters', 'player');
const DEFAULT_PLAYER_ACTIONS = {
  idle: { clip: 'Idle_Loop', source: 'UAL1', from: 0, to: 2.5, speed: 1, loop: true },
  walk: { clip: 'Walk_Loop', source: 'UAL1', from: 0, to: 1.333, speed: 1, loop: true },
  run: { clip: 'Jog_Fwd_Loop', source: 'UAL1', from: 0, to: 0.933, speed: 1, loop: true },
  sprint: { clip: 'Sprint_Loop', source: 'UAL1', from: 0, to: 0.667, speed: 1, loop: true },
  hit: { clip: 'Hit_Chest', source: 'UAL1', from: 0, to: 0.33, speed: 1, loop: false },
  dodge: { clip: 'Roll', source: 'UAL1', from: 0, to: 1.467, speed: 1.2, loop: false },
  death: { clip: 'Death01', source: 'UAL1', from: 0, to: 2.4, speed: 1, loop: false },
};
/**
 * The two stances of the playable body (PlayerBody in Godot): relaxed, sword on the back, and combat, sword in hand.
 * There is no sword-draw clip in the library, so draw/sheathe use the reach back of OverhandThrow while the sword
 * glides between back and hand over `weaponGlide` (clip seconds). `impactAt` is when the blade tip moves fastest
 * (measured on the clip), which is when a strike deals damage. Always applied on promote, so every base can fight.
 */
/**
 * Ground speed of each gait clip per meter of body height (m/s): the speed at which the planted foot stays still.
 * Measured on the 1.78 m and 1.66 m bases (they agree within 1%). The game matches the gait's playback to the real
 * speed with it (PlayerBody), so the feet do not slide.
 */
const GAIT_SPEED_PER_METER = { walk: 0.534, run: 3.25, sprint: 5.06 };

function withGroundSpeeds(actions, height) {
  const result = { ...actions };
  for (const [gait, perMeter] of Object.entries(GAIT_SPEED_PER_METER)) {
    if (result[gait] && result[gait].groundSpeed === undefined) {
      result[gait] = { ...result[gait], groundSpeed: Math.round(perMeter * height * 100) / 100 };
    }
  }
  return result;
}

const PLAYER_STANCE_ACTIONS = {
  combat_idle: { clip: 'Sword_Idle', source: 'UAL1', from: 0, to: 1.667, speed: 1, loop: true },
  draw: { clip: 'OverhandThrow', source: 'UAL2', from: 0, to: 0.34, speed: 0.9, loop: false, weaponGlide: [0.08, 0.22] },
  sheathe: { clip: 'OverhandThrow', source: 'UAL2', from: 0, to: 0.24, speed: 0.8, loop: false, weaponGlide: [0.06, 0.2] },
  attack: { clip: 'Sword_Regular_A', source: 'UAL2', from: 0, to: 0.43, speed: 1, loop: false, impactAt: 0.225 },
  attack_2: { clip: 'Sword_Regular_B', source: 'UAL2', from: 0, to: 0.53, speed: 1, loop: false, impactAt: 0.242 },
  attack_3: { clip: 'Sword_Attack', source: 'UAL1', from: 0, to: 1.2, speed: 1.15, loop: false, impactAt: 0.375 },
  // The other weapons of the game (WeaponKits in Godot): guard poses and strikes. impactAt = when the striking hand
  // moves fastest (daggers) or the shot leaves (staff, bow).
  staff_idle: { clip: 'Spell_Simple_Idle_Loop', source: 'UAL1', from: 0, to: 2.1, speed: 1, loop: true },
  bow_idle: { clip: 'Pistol_Idle_Loop', source: 'UAL1', from: 0, to: 1.667, speed: 1, loop: true },
  dagger_jab: { clip: 'Punch_Jab', source: 'UAL1', from: 0, to: 0.6, speed: 1.25, loop: false, impactAt: 0.14 },
  dagger_cross: { clip: 'Punch_Cross', source: 'UAL1', from: 0, to: 0.7, speed: 1.25, loop: false, impactAt: 0.17 },
  staff_cast: { clip: 'Spell_Simple_Shoot', source: 'UAL1', from: 0, to: 0.5, speed: 1, loop: false, impactAt: 0.1 },
  bow_shoot: { clip: 'Pistol_Shoot', source: 'UAL1', from: 0, to: 0.63, speed: 1, loop: false, impactAt: 0.05 },
  // Dash, hit reactions and gestures (PlayerBody.dash / react_to_hit / gesture). The dash lasts about its cooldown
  // (0.65 s): in the combat stance the low lunge of Sword_Dash (in place; the game moves the body), relaxed a roll.
  dash: { clip: 'Sword_Dash', source: 'UAL2', from: 0, to: 1.0, speed: 1.6, loop: false },
  dodge: { clip: 'Roll', source: 'UAL1', from: 0, to: 1.167, speed: 1.8, loop: false },
  hit_head: { clip: 'Hit_Head', source: 'UAL1', from: 0, to: 0.35, speed: 1, loop: false },
  knockback: { clip: 'Hit_Knockback', source: 'UAL2', from: 0, to: 0.67, speed: 1, loop: false },
  interact: { clip: 'Interact', source: 'UAL1', from: 0, to: 1.6, speed: 1.3, loop: false },
  pick_up: { clip: 'PickUp_Table', source: 'UAL1', from: 0, to: 0.67, speed: 1, loop: false },
};

/** Promotes any imported model (e.g. from Tripo P2.0 / Meshy / Quaternius) to the playable Male or Female base, cut into the six modular slots. */
async function handlePromotePlayerBase(req, res) {
  const body = await readJson(req);
  const slug = slugify(body.slug || '');
  const gender = body.gender === 'f' ? 'f' : 'm';
  const sourceDir = safeJoin(MODELS_DIR, slug);
  if (!sourceDir || !fs.existsSync(path.join(sourceDir, 'model.glb'))) {
    return sendJson(res, 404, { error: 'Modelo selecionado não encontrado na biblioteca.' });
  }
  // Playable bases follow the modular standard: Slot_Head, Slot_Hair, Slot_Torso, Slot_Hands, Slot_Legs, Slot_Feet.
  const sourceModel = path.join(sourceDir, 'model.glb');
  await runBlenderScript(SLOTS_SCRIPT, ['--input', sourceModel, '--output', sourceModel, '--report', path.join(sourceDir, 'slots.json')]);
  fs.mkdirSync(PLAYER_CHARS_DIR, { recursive: true });
  const targetFile = path.join(PLAYER_CHARS_DIR, `chr_player_base_${gender}.glb`);
  fs.copyFileSync(path.join(sourceDir, 'model.glb'), targetFile);

  const canonicalSlug = gender === 'f' ? 'heroi_feminino' : 'heroi_masculino';
  const canonicalDir = safeJoin(MODELS_DIR, canonicalSlug);
  if (canonicalDir && canonicalDir !== sourceDir) {
    fs.mkdirSync(canonicalDir, { recursive: true });
    for (const file of ['model.glb', 'source.glb', 'report.json', 'slots.json', 'reference.png', 'card.png']) {
      const src = path.join(sourceDir, file);
      if (fs.existsSync(src)) fs.copyFileSync(src, path.join(canonicalDir, file));
    }
    if (fs.existsSync(path.join(canonicalDir, 'source.glb'))) skipGodotImport(path.join(canonicalDir, 'source.glb'));
    const srcMeta = readJsonFile(path.join(sourceDir, 'meta.json'), {});
    const mergedMeta = {
      ...srcMeta,
      name: gender === 'f' ? 'Heroi Feminino' : 'Heroi Masculino',
      actions: withGroundSpeeds({ ...DEFAULT_PLAYER_ACTIONS, ...(srcMeta.actions || {}), ...PLAYER_STANCE_ACTIONS }, Number(srcMeta.height) || 1.75),
    };
    writeJsonFile(path.join(canonicalDir, 'meta.json'), mergedMeta);
  }
  sendJson(res, 200, { ok: true, gender, file: `res://assets/characters/player/chr_player_base_${gender}.glb`, slug: canonicalSlug });
}

async function handleColabPing(req, res) {
  const body = await readJson(req);
  const baseUrl = String(body.endpointUrl || '').trim().replace(/\/+$/, '');
  if (!/^https?:\/\/.+/.test(baseUrl)) {
    return sendJson(res, 400, { error: 'Informe uma URL válida (https://….trycloudflare.com).' });
  }
  const response = await fetch(`${baseUrl}/health`, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) return sendJson(res, 502, { error: `Colab respondeu HTTP ${response.status}.` });
  const data = await response.json().catch(() => ({}));
  sendJson(res, 200, { ok: Boolean(data.ok), service: data.service || 'Google Colab T4', busy: Boolean(data.busy) });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const route = url.pathname;
  try {
    if (req.method === 'GET' && route === '/api/catalog') return await handleCatalog(res);
    if (req.method === 'POST' && route === '/api/models') return await handleImport(req, res, url.searchParams);
    if (req.method === 'POST' && route === '/api/player-base') return await handlePromotePlayerBase(req, res);
    if (req.method === 'PUT' && route.startsWith('/api/models/') && route.endsWith('/meta')) {
      return await handleSaveMeta(req, res, route.split('/')[3]);
    }
    if (req.method === 'POST' && route.startsWith('/api/models/') && route.endsWith('/rename')) {
      return await handleRenameModel(req, res, route.split('/')[3]);
    }
    if (req.method === 'POST' && route.startsWith('/api/models/') && route.endsWith('/publish')) {
      return await handlePublishModel(req, res, route.split('/')[3]);
    }
    if (req.method === 'DELETE' && /^\/api\/models\/[^/]+$/.test(route)) {
      return await handleDeleteModel(res, route.split('/')[3], url.searchParams);
    }
    if (req.method === 'POST' && route === '/api/wearables') return await handleImportWearable(req, res, url.searchParams);
    if (req.method === 'POST' && route === '/api/outfits') return await handleImportOutfit(req, res, url.searchParams);
    if (req.method === 'DELETE' && /^\/api\/wearables\/[^/]+\/[^/]+$/.test(route)) {
      const [, , , slot, slug] = route.split('/');
      return await handleDeleteWearable(res, slot, slug);
    }
    if (req.method === 'POST' && route === '/api/outfits') return await handleSaveOutfit(req, res);
    if (req.method === 'POST' && route === '/api/generate') return await handleGenerate(req, res);
    if (req.method === 'POST' && route === '/api/colab/ping') return await handleColabPing(req, res);
    if (req.method === 'POST' && route === '/api/views') return await handleViews(req, res);
    if (req.method === 'GET' && route.startsWith('/api/jobs/')) {
      const job = jobs.get(route.split('/')[3]);
      return job ? sendJson(res, 200, job) : sendJson(res, 404, { error: 'Tarefa não encontrada.' });
    }
    if (req.method !== 'GET') return sendJson(res, 405, { error: 'Método não permitido.' });
    if (route.startsWith('/colab/')) {
      const file = safeJoin(COLAB_DIR, route.slice('/colab/'.length));
      if (file && fs.existsSync(file)) {
        res.writeHead(200, {
          'Content-Type': MIME['.ipynb'],
          'Content-Disposition': `attachment; filename="${path.basename(file)}"`,
          'Cache-Control': 'no-store',
        });
        return fs.createReadStream(file).pipe(res);
      }
      res.writeHead(404);
      return res.end('Not found');
    }
    if (route.startsWith('/vendor/three/')) return serveFile(res, safeJoin(THREE_DIR, route.slice('/vendor/three/'.length)));
    if (route.startsWith('/godot-assets/')) return serveFile(res, safeJoin(GODOT_ASSETS_DIR, route.slice('/godot-assets/'.length)));
    return serveFile(res, safeJoin(PUBLIC_DIR, route === '/' ? 'index.html' : route.slice(1)));
  } catch (error) {
    return sendJson(res, 500, { error: error.message });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Masmorra Model Studio: http://localhost:${PORT}  (Blender: ${BLENDER})`);
});
