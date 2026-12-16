/**
 * Extra angles of a character from its front image, to feed the multi-view 3D generators (TRELLIS, Rodin).
 * Each service: { id, label, service, free, supportsPoseAndAngles, price, cost, keyEnv, keyHint, makeViews(image, options, update) }
 * and makeViews returns either { views: [{ angle, image }] } or { grid: image } (a multi-view sheet the browser
 * cuts into tiles). Images go in and come out as data URIs, so the browser never fetches other origins.
 */

import { connect, imageBlob } from './hugging_face_providers.mjs';

export const ANGLES = {
  front: 'from the front, facing the camera',
  back: 'from directly behind (back view)',
  left: "from the character's left side (side profile view)",
  right: "from the character's right side (side profile view)",
  three_quarter: 'from a three-quarter back view',
};

async function toDataUri(service, url, token) {
  if (!url) throw new Error(`${service}: a resposta não trouxe a imagem.`);
  if (url.startsWith('data:')) return url;
  const response = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!response.ok) throw new Error(`${service}: download da imagem falhou (HTTP ${response.status}).`);
  const type = response.headers.get('content-type') || 'image/png';
  return `data:${type};base64,${Buffer.from(await response.arrayBuffer()).toString('base64')}`;
}

function firstUrl(data) {
  const found = [];
  const visit = (item) => {
    if (!item) return;
    if (typeof item === 'string') {
      if (/^https?:|^data:/.test(item)) found.push(item);
    } else if (Array.isArray(item)) {
      item.forEach(visit);
    } else if (typeof item === 'object') {
      for (const key of ['url', 'path', 'value', 'image']) visit(item[key]);
    }
  };
  visit(data);
  return found[0] ?? null;
}

/** Bind poses for generation and auto-rigging: T is the default (the animation skeleton rests in it); A is optional. */
export const POSES = {
  tpose: 'standing symmetrically in a neutral T-pose: both arms straight out horizontally to the sides at shoulder height, '
    + 'palms facing down, clear gap between arms and torso, legs straight and slightly apart, feet flat, looking straight ahead, '
    + 'both hands empty (remove any held weapon, shield or prop)',
  apose: 'standing symmetrically in a neutral A-pose (NOT a horizontal T-pose): both arms straight and angled downward '
    + 'at 45 degrees forming the shape of the letter A with hands at hip level, palms facing inward, clear empty gap between '
    + 'arms and torso/ribs, legs straight and slightly apart, feet flat, looking straight ahead, both hands empty (remove any '
    + 'held weapon, shield or prop)',
  keep: 'in the same pose as the reference',
};

/** Official Style Anchor from docs/BIBLIA_ESTILO_3D.md (Bright Modern-Fantasy Isometric ARPG). */
export const STYLE_ANCHOR = 'Style: bright semi-realistic modern-adventure isometric ARPG game asset '
  + '(inspired by Lost Ark and Marvel Heroes clarity), grounded realistic human proportions with a strong, '
  + 'clean upper-body silhouette for top-down camera readability. Crisp bold garment shapes without tiny noisy '
  + 'details, clean vibrant color palette with clear color blocking, slightly darker grounded boots and pants '
  + 'contrasting with brighter shoulders and head. Clean PBR materials with distinct matte fabric, smooth leather, '
  + 'satin metal, and natural skin, minimal dirt or grime. No glowing effects, no energy auras, no particles. '
  + 'Flat, even bright studio lighting, no harsh shadows, no dramatic rim light, solid neutral light-gray background, '
  + 'sharp focus, 4K.';

export function turnaroundPrompt(angle, pose = 'tpose') {
  return `Draw this exact same character ${ANGLES[angle]}, ${POSES[pose] ?? POSES.tpose}. Full body visible from head to toe `
    + 'with small margin, same proportions, same colors, same materials and same outfit. Hair sculpted in clean, solid blocks '
    + 'with no stray strands. No weapons, capes or props crossing the body. No glowing effects, no energy auras, no particles. '
    + 'Orthographic-looking camera at chest height, flat even bright studio lighting, no harsh shadows, no dramatic rim light, '
    + 'solid neutral light-gray background, centered, no floor shadow, nothing else in the image.';
}

/** Orders angles so `front` runs first and becomes the clean reference for back/side views (consistency!). */
function orderAngles(angles) {
  return [...angles].sort((a, b) => (a === 'front' ? -1 : b === 'front' ? 1 : 0));
}

function formatHfError(service, error) {
  const message = String(error?.message || error);
  if (/quota|ZeroGPU|exceeded/i.test(message)) {
    return `${service}: a cota grátis de GPU do Hugging Face acabou. Tente mais tarde ou use outro serviço grátis. (${message.slice(0, 160)})`;
  }
  return `${service}: ${message.slice(0, 300)}`;
}

/** Free Hugging Face image editor (FLUX.1-Kontext-Dev): standardizes pose (T/A) and draws consistent turnaround views. */
const fluxKontext = {
  id: 'hf-flux-kontext',
  label: 'FLUX.1 Kontext (Hugging Face · padroniza pose T/A)',
  service: 'FLUX.1 Kontext',
  free: true,
  supportsPoseAndAngles: true,
  price: 'grátis',
  cost: 'grátis, usa a cota diária de GPU do Hugging Face; padroniza a pose (T ou A) e gera vistas em alta resolução',
  keyEnv: 'HF_TOKEN',
  keyHint: 'hf_… (opcional, grátis)',
  async makeViews(image, { key, angles, pose }, update) {
    const ordered = orderAngles(angles.length ? angles : ['front', 'back', 'left']);
    let client;
    try {
      update(0.05, 'FLUX Kontext: conectando ao Hugging Face…');
      client = await connect('black-forest-labs/FLUX.1-Kontext-Dev', key);
      const views = [];
      let baseImage = image;
      for (const [index, angle] of ordered.entries()) {
        update(0.08 + (index / ordered.length) * 0.85, `FLUX Kontext: desenhando ${angle} (${index + 1}/${ordered.length})…`);
        // Once front is standardized into T/A pose, keep that exact pose for back/side views.
        const effectivePose = angle !== 'front' && baseImage !== image ? pose : pose;
        const result = await client.predict('/infer', {
          input_image: imageBlob(baseImage),
          prompt: turnaroundPrompt(angle, effectivePose),
          seed: Math.floor(Math.random() * 100000),
          randomize_seed: true,
          guidance_scale: 2.5,
          steps: 24,
        });
        const dataUri = await toDataUri(this.service, firstUrl(result.data), key);
        views.push({ angle, image: dataUri });
        if (angle === 'front') baseImage = dataUri;
      }
      return { views };
    } catch (error) {
      throw new Error(formatHfError(this.service, error));
    } finally {
      client?.close?.();
    }
  },
};

/** Second free Hugging Face image editor (Qwen-Image-Edit): fallback when Kontext is busy. */
const qwenEdit = {
  id: 'hf-qwen-edit',
  label: 'Qwen Image Edit (Hugging Face · padroniza pose T/A)',
  service: 'Qwen Image Edit',
  free: true,
  supportsPoseAndAngles: true,
  price: 'grátis',
  cost: 'grátis, usa a cota diária de GPU do Hugging Face; alternativa grátis para padronizar pose (T ou A) e ângulos',
  keyEnv: 'HF_TOKEN',
  keyHint: 'hf_… (opcional, grátis)',
  async makeViews(image, { key, angles, pose }, update) {
    const ordered = orderAngles(angles.length ? angles : ['front', 'back', 'left']);
    let client;
    try {
      update(0.05, 'Qwen Image Edit: conectando ao Hugging Face…');
      client = await connect('Qwen/Qwen-Image-Edit', key);
      const views = [];
      let baseImage = image;
      for (const [index, angle] of ordered.entries()) {
        update(0.08 + (index / ordered.length) * 0.85, `Qwen Edit: desenhando ${angle} (${index + 1}/${ordered.length})…`);
        const result = await client.predict('/infer', {
          image: imageBlob(baseImage),
          prompt: turnaroundPrompt(angle, pose),
          seed: Math.floor(Math.random() * 100000),
          randomize_seed: true,
          true_guidance_scale: 4.0,
          num_inference_steps: 28,
          rewrite_prompt: false,
        });
        const dataUri = await toDataUri(this.service, firstUrl(result.data), key);
        views.push({ angle, image: dataUri });
        if (angle === 'front') baseImage = dataUri;
      }
      return { views };
    } catch (error) {
      throw new Error(formatHfError(this.service, error));
    } finally {
      client?.close?.();
    }
  },
};

/** Zero123++ through the InstantMesh Space: one sheet of 6 views around the character (free, ZeroGPU quota). */
const instantMesh = {
  id: 'hf-instantmesh',
  label: 'InstantMesh / Zero123++ (Hugging Face · mantém pose)',
  service: 'InstantMesh',
  free: true,
  supportsPoseAndAngles: false,
  price: 'grátis',
  cost: 'grátis, usa a cota diária de GPU do Hugging Face; 6 vistas pequenas (320 px) mantendo a pose original',
  keyEnv: 'HF_TOKEN',
  keyHint: 'hf_… (opcional, grátis)',
  async makeViews(image, { key }, update) {
    let client;
    try {
      update(0.05, 'InstantMesh: conectando ao Hugging Face…');
      client = await connect('TencentARC/InstantMesh', key);
      update(0.15, 'InstantMesh: tirando o fundo…');
      const cleaned = await client.predict('/preprocess', { input_image: imageBlob(image), do_remove_background: true });
      update(0.35, 'InstantMesh: desenhando as 6 vistas (≈1 min)…');
      const result = await client.predict('/generate_mvs', {
        input_image: Array.isArray(cleaned.data) ? cleaned.data[0] : cleaned.data,
        sample_steps: 75,
        sample_seed: Math.floor(Math.random() * 100000),
      });
      update(0.9, 'InstantMesh: baixando…');
      return { grid: await toDataUri(this.service, firstUrl(result.data), key) };
    } catch (error) {
      throw new Error(formatHfError(this.service, error));
    } finally {
      client?.close?.();
    }
  },
};

/** Gemini image editing straight from Google (AI Studio key): redraws the character from each chosen angle. */
const GEMINI_IMAGE_API = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent';

const gemini = {
  id: 'google-gemini',
  label: 'Gemini 2.5 Flash Image (Google AI Studio)',
  service: 'Google Gemini',
  free: false,
  supportsPoseAndAngles: true,
  price: '~US$ 0,04',
  cost: '~US$ 0,04 por ângulo, cobrado na conta Google AI Studio / Cloud',
  keyEnv: 'GEMINI_API_KEY',
  keyHint: 'AIza… (Google AI Studio)',
  async makeViews(image, { key, angles, pose }, update) {
    const ordered = orderAngles(angles);
    const views = [];
    let baseImage = image;
    for (const [index, angle] of ordered.entries()) {
      const [, mimeType, data] = baseImage.match(/^data:([^;]+);base64,(.+)$/);
      update((index + 0.1) / ordered.length * 0.95, `Gemini desenhando ${index + 1} de ${ordered.length}…`);
      const response = await fetch(GEMINI_IMAGE_API, {
        method: 'POST',
        headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: turnaroundPrompt(angle, pose) }, { inline_data: { mime_type: mimeType, data } }] }],
          generationConfig: { responseModalities: ['IMAGE'] },
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(`Gemini: ${result.error?.message || `HTTP ${response.status}`}`);
      const parts = result.candidates?.[0]?.content?.parts ?? [];
      const picture = parts.find((part) => part.inline_data || part.inlineData);
      if (!picture) throw new Error(`Gemini não devolveu imagem (${result.candidates?.[0]?.finishReason || 'sem motivo'}).`);
      const inline = picture.inline_data || picture.inlineData;
      const dataUri = `data:${inline.mime_type || inline.mimeType || 'image/png'};base64,${inline.data}`;
      views.push({ angle, image: dataUri });
      if (angle === 'front') baseImage = dataUri;
    }
    return { views };
  },
};

export const VIEW_PROVIDERS = [fluxKontext, qwenEdit, instantMesh, gemini];

export function describeViewProviders() {
  return VIEW_PROVIDERS.map(({ id, label, service, free, supportsPoseAndAngles, price, cost, keyEnv, keyHint }) => ({
    id, label, service, free, supportsPoseAndAngles: Boolean(supportsPoseAndAngles), price, cost, keyEnv, keyHint, serverKey: Boolean(process.env[keyEnv]),
  }));
}

export function findViewProvider(id) {
  return VIEW_PROVIDERS.find((provider) => provider.id === id);
}
