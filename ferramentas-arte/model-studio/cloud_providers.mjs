/**
 * Paid image-to-3D services, each behind the same shape so the Studio treats them alike:
 *   { id, label, service, price, cost, keyEnv, keyHint, generate(image, options, update) -> Buffer (a .glb) }
 * `image` is a data URI; `options` = { key, humanoid, maxTriangles, extraImages }; `update(progress 0..1, message)`.
 * Services with `multiView: true` also use `extraImages` (other angles of the same character, data URIs).
 *
 * Every call here spends the user's money, so the server only runs one after the user typed a key (or set the
 * key's environment variable) and ticked the cost box for that service. Keys are never written to disk.
 * Request shapes follow each provider's docs as of 2026-12 (see README "Geradores pagos").
 */

import { HUGGING_FACE_PROVIDERS } from './hugging_face_providers.mjs';
import { TRIPO_MODELS, TRIPO_QUALITY_TIERS, describeTripoPricing, formatUsd, resolveTripoFaceLimit } from './tripo_pricing.mjs';

const POLL_MS = 5000;
const TIMEOUT_MS = 20 * 60 * 1000;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const clamp = (value, min, max, fallback) => Math.min(Math.max(Number(value) || fallback, min), max);

async function requestJson(service, url, { method = 'GET', headers = {}, body } = {}) {
  const response = await fetch(url, { method, headers, body });
  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text.slice(0, 200) };
  }
  if (!response.ok) {
    const detail = data.message || data.detail || data.error || data.error_message || `HTTP ${response.status}`;
    throw new Error(`${service}: ${typeof detail === 'string' ? detail : JSON.stringify(detail).slice(0, 300)}`);
  }
  return data;
}

async function downloadGlb(service, url) {
  if (!url) throw new Error(`${service}: a resposta não trouxe o link do modelo.`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${service}: download do modelo falhou (HTTP ${response.status})`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.subarray(0, 4).toString('latin1') !== 'glTF') throw new Error(`${service}: o arquivo recebido não é .glb.`);
  return buffer;
}

/** Calls `check` every POLL_MS until it returns a result; it throws on failure and reports progress itself. */
async function poll(service, check) {
  const startedAt = Date.now();
  for (;;) {
    await wait(POLL_MS);
    const result = await check();
    if (result) return result;
    if (Date.now() - startedAt > TIMEOUT_MS) throw new Error(`${service}: a geração passou de 20 minutos.`);
  }
}

function dataUriToBlob(image) {
  const [, mime, base64] = image.match(/^data:([^;]+);base64,(.+)$/);
  return { blob: new Blob([Buffer.from(base64, 'base64')], { type: mime }), extension: mime.split('/')[1].replace('jpeg', 'jpg') };
}

// ---------- Meshy (direct) ----------

const MESHY_API = 'https://api.meshy.ai/openapi/v2';

const meshy = {
  id: 'meshy',
  price: '~30 créditos Meshy',
  label: 'Meshy 7.5',
  service: 'Meshy',
  cost: '~30 créditos Meshy por modelo com textura (API só nos planos Pro ou acima)',
  keyEnv: 'MESHY_API_KEY',
  keyHint: 'msy-…',
  async generate(image, { key, humanoid, maxTriangles }, update) {
    const headers = { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
    update(0.05, 'Enviando para a Meshy…');
    const task = await requestJson('Meshy', `${MESHY_API}/image-to-3d`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        image_url: image,
        ai_model: 'latest',
        should_texture: true,
        texture_model: 'meshy-7',
        enable_pbr: false,
        should_remesh: true,
        topology: 'triangle',
        target_polycount: clamp(maxTriangles, 100, 300000, 20000),
        target_formats: ['glb'],
        ...(humanoid ? { pose_mode: 't-pose' } : {}),
      }),
    });
    const url = await poll('Meshy', async () => {
      const state = await requestJson('Meshy', `${MESHY_API}/tasks/${task.id}`, { headers });
      if (state.status === 'SUCCEEDED') return state.output?.model_urls?.glb || state.model_urls?.glb;
      if (state.status === 'FAILED' || state.status === 'CANCELED') throw new Error(`Meshy: ${state.task_error?.message || state.status}`);
      update(0.05 + (Number(state.progress) || 0) / 100 * 0.8, `Meshy gerando… ${state.progress ?? 0}%`);
      return null;
    });
    return downloadGlb('Meshy', url);
  },
};

// ---------- Tripo (direct) ----------

const TRIPO_API = 'https://openapi.tripo3d.ai/v3';
async function uploadToTripo(auth, image) {
  const { blob, extension } = dataUriToBlob(image);
  const form = new FormData();
  form.append('file', blob, `reference.${extension}`);
  const upload = await requestJson('Tripo', `${TRIPO_API}/files`, { method: 'POST', headers: auth, body: form });
  return upload.data.file_token;
}

/** Creates one Tripo generation task and waits for its .glb. */
async function runTripoTask(key, route, body, update) {
  const auth = { Authorization: `Bearer ${key}` };
  const created = await requestJson('Tripo', `${TRIPO_API}/generation/${route}`, {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const url = await poll('Tripo', async () => {
    const { data } = await requestJson('Tripo', `${TRIPO_API}/tasks/${created.data.task_id}`, { headers: auth });
    if (data.status === 'success') return data.output?.pbr_model || data.output?.model_url || data.output?.model;
    if (['failed', 'cancelled', 'banned', 'expired'].includes(data.status)) throw new Error(`Tripo: ${data.error_message || data.status}`);
    update(0.1 + (Number(data.progress) || 0) / 100 * 0.75, `Tripo gerando… ${data.progress ?? 0}%`);
    return null;
  });
  return downloadGlb('Tripo', url);
}

/** One provider per quality tier, so the team pays only for the detail each category can show. */
function createTripoProvider(tier) {
  const price = formatUsd(tier.cost.usd);
  const multiView = tier.route === 'multiview-to-model';
  return {
    id: tier.id,
    price,
    label: tier.label,
    service: 'Tripo',
    multiView,
    categories: tier.categories,
    // Tripo meshes face +X; turning them 90° makes them face the camera before rigging (checked on P2, 2026-12-16).
    sourceYaw: 90,
    cost: `${price} por modelo (${tier.summary}; falhas não são cobradas)`,
    keyEnv: 'TRIPO_API_KEY',
    keyHint: 'tsk_…',
    async generate(image, { key, maxTriangles, extraImages = [], extraViewsMeta = [] }, update) {
      const auth = { Authorization: `Bearer ${key}` };
      const views = multiView ? mapViewsToDict(image, extraViewsMeta, extraImages) : { front: image };
      const tokens = [];
      for (const [angle, viewImage] of Object.entries(views)) {
        update(0.02 + tokens.length * 0.02, `Enviando a vista ${angle} para a Tripo…`);
        tokens.push({ [angle]: await uploadToTripo(auth, viewImage) });
      }
      update(0.1, `Criando a tarefa ${tier.model.replace('_', '.')} com ${tokens.length} vista(s)…`);
      return runTripoTask(key, tier.route, {
        ...(multiView ? { inputs: tokens } : { input: tokens[0].front }),
        model: TRIPO_MODELS[tier.model],
        texture: true,
        pbr: tier.pbr,
        texture_quality: tier.textureQuality,
        ...(tier.geometryDetailed ? { geometry_quality: 'detailed' } : {}),
        // Within budget, the Blender step skips decimation and only scales and rigs.
        face_limit: resolveTripoFaceLimit(tier, maxTriangles),
      }, update);
    },
  };
}

const TRIPO_PROVIDERS = TRIPO_QUALITY_TIERS.map(createTripoProvider);

// ---------- fal.ai (one key, several models) ----------

const FAL_QUEUE = 'https://queue.fal.run';

export async function runOnFal(service, model, input, key, update) {
  const headers = { Authorization: `Key ${key}`, 'Content-Type': 'application/json' };
  update(0.05, `Enviando para ${service}…`);
  const submitted = await requestJson(service, `${FAL_QUEUE}/${model}`, { method: 'POST', headers, body: JSON.stringify(input) });
  const startedAt = Date.now();
  await poll(service, async () => {
    const state = await requestJson(service, submitted.status_url, { headers });
    if (state.status === 'COMPLETED') return true;
    const seconds = Math.round((Date.now() - startedAt) / 1000);
    const label = state.status === 'IN_QUEUE' ? `na fila (posição ${state.queue_position ?? '?'})` : 'gerando';
    update(Math.min(0.08 + seconds / 300 * 0.75, 0.83), `${service} ${label}… ${seconds}s`);
    return null;
  });
  return requestJson(service, submitted.response_url, { headers });
}

const falHunyuan = {
  id: 'fal-hunyuan',
  price: 'US$ 1,40',
  label: 'Hunyuan3D 3.6 (fal.ai)',
  service: 'fal.ai · Hunyuan3D',
  cost: 'US$ 1,40 por modelo com textura, cobrado na conta fal.ai',
  keyEnv: 'FAL_KEY',
  keyHint: 'chave fal.ai',
  async generate(image, { key, maxTriangles }, update) {
    const result = await runOnFal(this.service, 'hunyuan-3d/v3.6/image-to-3d', {
      image_url: image,
      generate_type: 'Normal',
      face_count: clamp(maxTriangles, 1000, 2000000, 20000),
      texture_resolution: '2k',
    }, key, update);
    return downloadGlb(this.service, result.model_glb?.url);
  },
};

const falRodin = {
  id: 'fal-rodin',
  multiView: true,
  price: 'US$ 0,40',
  label: 'Rodin 2.5 (fal.ai)',
  service: 'fal.ai · Rodin',
  cost: 'US$ 0,40 por modelo, cobrado na conta fal.ai',
  keyEnv: 'FAL_KEY',
  keyHint: 'chave fal.ai',
  async generate(image, { key, humanoid, extraImages = [] }, update) {
    const result = await runOnFal(this.service, 'fal-ai/hyper3d/rodin/v2.5', {
      image_urls: [image, ...extraImages].slice(0, 5),
      geometry_file_format: 'glb',
      material: 'PBR',
      quality_mesh_option: '20K Triangle',
      TAPose: Boolean(humanoid),
    }, key, update);
    return downloadGlb(this.service, result.model_mesh?.url);
  },
};

const falTripo = {
  id: 'fal-tripo',
  price: 'US$ 0,50',
  label: 'Tripo P1 low-poly (fal.ai)',
  service: 'fal.ai · Tripo P1',
  cost: 'US$ 0,50 por modelo com textura, cobrado na conta fal.ai',
  keyEnv: 'FAL_KEY',
  keyHint: 'chave fal.ai',
  async generate(image, { key, maxTriangles }, update) {
    const result = await runOnFal(this.service, 'tripo3d/p1/image-to-3d', {
      image_url: image,
      face_limit: clamp(maxTriangles, 48, 20000, 20000),
      texture: true,
    }, key, update);
    return downloadGlb(this.service, result.model_mesh?.url);
  },
};

export function mapViewsToDict(frontImage, extraViewsMeta = [], extraImages = []) {
  const views = { front: frontImage };
  const list = extraViewsMeta.length ? extraViewsMeta : extraImages;
  const fallbackOrder = ['back', 'left', 'right'];
  let idx = 0;
  for (const item of list) {
    if (typeof item === 'object' && item && item.image) {
      if (['back', 'left', 'right'].includes(item.angle) && !views[item.angle]) {
        views[item.angle] = item.image;
        continue;
      }
    }
    const img = typeof item === 'string' ? item : item?.image;
    if (!img) continue;
    while (idx < fallbackOrder.length && views[fallbackOrder[idx]]) idx += 1;
    if (idx < fallbackOrder.length) {
      views[fallbackOrder[idx]] = img;
      idx += 1;
    }
  }
  return views;
}

const colabApi = {
  id: 'colab-api',
  label: 'Google Colab T4 · Hunyuan3D-2mv 384³ (API Direta)',
  service: 'Google Colab T4',
  free: true,
  multiView: true,
  needsEndpoint: true,
  price: 'R$ 0',
  cost: 'R$ 0 — usa a GPU T4 do Google Colab via túnel HTTPS (Octree 384³, textura 2K, sem limite ZeroGPU)',
  keyEnv: 'COLAB_API_TOKEN',
  keyHint: 'Token impresso na Célula 2 do Colab',
  async generate(image, { key, endpointUrl, extraImages = [], extraViewsMeta = [] }, update) {
    const baseUrl = String(endpointUrl || process.env.COLAB_API_URL || '').trim().replace(/\/+$/, '');
    if (!/^https?:\/\/.+/.test(baseUrl)) {
      throw new Error('Google Colab API: cole a URL https://….trycloudflare.com gerada pela Célula 2 do notebook.');
    }
    const views = mapViewsToDict(image, extraViewsMeta, extraImages);
    update(0.1, `Colab T4: enviando ${Object.keys(views).length} vista(s) para Hunyuan3D-2mv 384³…`);
    const response = await fetch(`${baseUrl}/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(key ? { Authorization: `Bearer ${key}` } : {}),
      },
      body: JSON.stringify({ views, octree: 384, steps: 45, texture: true }),
    });
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new Error(`Colab T4 (HTTP ${response.status}): ${text.slice(0, 260) || 'falha na geração'}`);
    }
    update(0.82, 'Colab T4: recebendo modelo .glb em alta definição…');
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.subarray(0, 4).toString('latin1') !== 'glTF') {
      throw new Error('Colab T4: a resposta recebida não é um arquivo .glb válido.');
    }
    return buffer;
  },
};

/** Free Colab API & Hugging Face Spaces first, then the paid services. */
export const CLOUD_PROVIDERS = [colabApi, ...HUGGING_FACE_PROVIDERS, ...TRIPO_PROVIDERS, meshy, falHunyuan, falRodin, falTripo];

export { describeTripoPricing };

export function findCloudProvider(id) {
  return CLOUD_PROVIDERS.find((provider) => provider.id === id);
}

/** What the UI needs: never the key itself, only whether the server already has one. */
export function describeCloudProviders() {
  return CLOUD_PROVIDERS.map(({ id, label, service, free = false, multiView = false, needsEndpoint = false, categories = [], price, cost, keyEnv, keyHint }) => ({
    id, label, service, free, multiView, needsEndpoint, categories, price, cost, keyEnv, keyHint, serverKey: Boolean(process.env[keyEnv]),
  }));
}
