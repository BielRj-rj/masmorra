/**
 * Free image-to-3D on public Hugging Face Spaces (TRELLIS), the same route the cardápio 3D demo uses.
 * No cost: the Space runs on Hugging Face's shared ZeroGPU, which gives each visitor a small daily GPU quota.
 * Signing in with a free Hugging Face token (HF_TOKEN or typed in the Studio) raises that quota; without one
 * the request still works until the anonymous quota runs out. The reference image is sent to Hugging Face.
 */

let gradioClient;
export async function connect(spaceId, token) {
  gradioClient ??= (await import('@gradio/client')).Client;
  return gradioClient.connect(spaceId, token ? { token } : undefined);
}

function findGlbUrl(data, preferLast = false) {
  const urls = [];
  const visit = (item) => {
    if (!item) return;
    if (typeof item === 'string') {
      if (item.startsWith('http')) urls.push(item);
    } else if (Array.isArray(item)) {
      item.forEach(visit);
    } else if (typeof item === 'object') {
      for (const key of ['url', 'path', 'value']) visit(item[key]);
    }
  };
  visit(data);
  const glbs = urls.filter((url) => url.toLowerCase().includes('.glb'));
  if (!glbs.length) return null;
  return preferLast ? glbs[glbs.length - 1] : glbs[0];
}

export function imageBlob(image) {
  const [, mime, base64] = image.match(/^data:([^;]+);base64,(.+)$/);
  return new Blob([Buffer.from(base64, 'base64')], { type: mime });
}

async function download(service, url, token) {
  if (!url) throw new Error(`${service}: o Space não devolveu um .glb (talvez a cota grátis do dia tenha acabado).`);
  const response = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!response.ok) throw new Error(`${service}: download do modelo falhou (HTTP ${response.status}).`);
  return Buffer.from(await response.arrayBuffer());
}

/** Runs the Space's steps, turning Gradio's quota and queue errors into a readable message. */
async function runSpace(service, spaceId, token, update, steps) {
  update(0.05, `${service}: conectando ao Hugging Face…`);
  let client;
  try {
    client = await connect(spaceId, token);
    const url = await steps(client);
    update(0.82, `${service}: baixando o modelo…`);
    return await download(service, url, token);
  } catch (error) {
    const message = String(error?.message || error);
    if (/quota|ZeroGPU|exceeded/i.test(message)) {
      throw new Error(`${service}: a cota grátis de GPU do Hugging Face acabou. Tente mais tarde ou informe um token grátis do Hugging Face. (${message.slice(0, 160)})`);
    }
    throw new Error(`${service}: ${message.slice(0, 300)}`);
  } finally {
    client?.close?.();
  }
}

const trellis = {
  id: 'hf-trellis',
  label: 'TRELLIS (Hugging Face)',
  service: 'TRELLIS',
  free: true,
  multiView: true,
  price: 'grátis',
  cost: 'grátis, usa a cota diária de GPU do Hugging Face; a imagem é enviada ao Hugging Face',
  keyEnv: 'HF_TOKEN',
  keyHint: 'hf_… (opcional, grátis)',
  async generate(image, { key, extraImages = [] }, update) {
    if (extraImages.length) return this.generateFromViews([image, ...extraImages], key, update);
    return runSpace(this.service, 'trellis-community/TRELLIS', key, update, async (client) => {
      await client.predict('/start_session', {}).catch(() => {});
      update(0.1, 'TRELLIS: tirando o fundo…');
      let input = imageBlob(image);
      const cleaned = await client.predict('/preprocess_image', { image: input }).catch(() => null);
      if (Array.isArray(cleaned?.data) && cleaned.data[0]) input = cleaned.data[0];
      update(0.2, 'TRELLIS: gerando o modelo (1 a 3 min)…');
      const result = await client.predict('/generate_and_extract_glb', {
        image: input,
        multiimages: [],
        seed: Math.floor(Math.random() * 1000000),
        ss_guidance_strength: 7.5,
        ss_sampling_steps: 12,
        slat_guidance_strength: 3.0,
        slat_sampling_steps: 12,
        multiimage_algo: 'stochastic',
        mesh_simplify: 0.95,
        texture_size: 1024,
      });
      return findGlbUrl(result.data);
    });
  },
  /** Several angles of the same character: the back and sides come from the photos instead of being guessed. */
  async generateFromViews(images, key, update) {
    return runSpace(this.service, 'trellis-community/TRELLIS', key, update, async (client) => {
      await client.predict('/start_session', {}).catch(() => {});
      await client.predict('/lambda_1', {}); // flips the Space's state to multi-image mode
      const gallery = [];
      for (const [index, image] of images.entries()) {
        update(0.08 + index * 0.03, `TRELLIS: tirando o fundo da imagem ${index + 1} de ${images.length}…`);
        const blob = imageBlob(image);
        const cleaned = await client.predict('/preprocess_image', { image: blob }).catch(() => null);
        gallery.push({ image: Array.isArray(cleaned?.data) && cleaned.data[0] ? cleaned.data[0] : blob, caption: null });
      }
      update(0.25, `TRELLIS: gerando com ${images.length} ângulos (2 a 4 min)…`);
      const result = await client.predict('/generate_and_extract_glb', {
        image: null,
        multiimages: gallery,
        seed: Math.floor(Math.random() * 1000000),
        ss_guidance_strength: 7.5,
        ss_sampling_steps: 12,
        slat_guidance_strength: 3.0,
        slat_sampling_steps: 12,
        multiimage_algo: 'multidiffusion',
        mesh_simplify: 0.95,
        texture_size: 1024,
      });
      return findGlbUrl(result.data);
    });
  },
};

// The Space refuses a smaller decimation target than this.
const TRELLIS2_MIN_DECIMATION = 100000;

const trellis2 = {
  id: 'hf-trellis2',
  label: 'TRELLIS.2 da Microsoft (Hugging Face)',
  service: 'TRELLIS.2',
  free: true,
  price: 'grátis',
  cost: 'grátis, usa a cota diária de GPU do Hugging Face; a imagem é enviada ao Hugging Face',
  keyEnv: 'HF_TOKEN',
  keyHint: 'hf_… (opcional, grátis)',
  async generate(image, { key }, update) {
    return runSpace(this.service, 'microsoft/TRELLIS.2', key, update, async (client) => {
      await client.predict('/start_session', {}).catch(() => {});
      update(0.1, 'TRELLIS.2: tirando o fundo…');
      let input = imageBlob(image);
      const cleaned = await client.predict('/preprocess_image', { input }).catch(() => null);
      if (Array.isArray(cleaned?.data) && cleaned.data[0]) input = cleaned.data[0];
      update(0.2, 'TRELLIS.2: gerando o modelo (1 a 3 min)…');
      const result = await client.predict('/generate_glb', {
        image: input,
        seed: Math.floor(Math.random() * 1000000),
        resolution: '512', // fits the free ZeroGPU slot
        ss_guidance_strength: 7.5,
        ss_guidance_rescale: 0.7,
        ss_sampling_steps: 12,
        ss_rescale_t: 5.0,
        shape_slat_guidance_strength: 7.5,
        shape_slat_guidance_rescale: 0.5,
        shape_slat_sampling_steps: 12,
        shape_slat_rescale_t: 3.0,
        tex_slat_guidance_strength: 1.0,
        tex_slat_guidance_rescale: 0.0,
        tex_slat_sampling_steps: 12,
        tex_slat_rescale_t: 3.0,
        decimation_target: TRELLIS2_MIN_DECIMATION, // Blender trims it to maxTriangles afterwards
        texture_size: 1024,
      });
      return findGlbUrl(result.data);
    });
  },
};

/**
 * Maps front + up to 3 extra views to Hunyuan3D-2mv's named view slots.
 * If explicit angle tags are provided ({ angle, image }), honors them; otherwise assumes [back, left, right] order.
 */
export function buildHunyuanMvSlots(frontImage, extraImages = []) {
  const slots = { mv_image_front: null, mv_image_back: null, mv_image_left: null, mv_image_right: null };
  if (!extraImages.length) return { single: true, image: imageBlob(frontImage), ...slots };
  slots.mv_image_front = imageBlob(frontImage);
  const fallbackOrder = ['back', 'left', 'right'];
  let fallbackIndex = 0;
  for (const item of extraImages) {
    if (typeof item === 'object' && item && item.image) {
      const key = item.angle === 'back' ? 'mv_image_back'
        : item.angle === 'left' ? 'mv_image_left'
          : item.angle === 'right' ? 'mv_image_right'
            : null;
      if (key && !slots[key]) {
        slots[key] = imageBlob(item.image);
        continue;
      }
    }
    const img = typeof item === 'string' ? item : item?.image;
    if (!img) continue;
    while (fallbackIndex < fallbackOrder.length && slots[`mv_image_${fallbackOrder[fallbackIndex]}`]) {
      fallbackIndex += 1;
    }
    if (fallbackIndex < fallbackOrder.length) {
      slots[`mv_image_${fallbackOrder[fallbackIndex]}`] = imageBlob(img);
      fallbackIndex += 1;
    }
  }
  return { single: false, image: null, ...slots };
}

const hunyuan2mv = {
  id: 'hf-hunyuan2mv',
  label: 'Hunyuan3D-2mv da Tencent (Hugging Face · Multi-View)',
  service: 'Hunyuan3D-2mv',
  free: true,
  multiView: true,
  price: 'grátis',
  cost: 'grátis na cota ZeroGPU do Hugging Face; aceita frente + lado + costas (mesmo modelo do Colab R$ 0)',
  keyEnv: 'HF_TOKEN',
  keyHint: 'hf_… (opcional, grátis)',
  async generate(image, { key, extraImages = [], extraViewsMeta = [] }, update) {
    const viewList = extraViewsMeta.length ? extraViewsMeta : extraImages;
    const slots = buildHunyuanMvSlots(image, viewList);
    const spaceId = slots.single ? 'tencent/Hunyuan3D-2' : 'tencent/Hunyuan3D-2mv';
    const label = slots.single ? '1 imagem' : `${1 + viewList.length} vistas`;
    return runSpace(this.service, spaceId, key, update, async (client) => {
      update(0.18, `Hunyuan3D-2mv: gerando malha + textura com ${label} (1 a 3 min)…`);
      const result = await client.predict('/generation_all', {
        caption: null,
        image: slots.image,
        mv_image_front: slots.mv_image_front,
        mv_image_back: slots.mv_image_back,
        mv_image_left: slots.mv_image_left,
        mv_image_right: slots.mv_image_right,
        steps: 5,
        guidance_scale: 5,
        seed: Math.floor(Math.random() * 1000000),
        octree_resolution: 256,
        check_box_rembg: true,
        num_chunks: 8000,
        randomize_seed: true,
      });
      // /generation_all returns [white_mesh_glb, textured_mesh_glb, ...]; pick the textured GLB last.
      return findGlbUrl(result.data, true);
    });
  },
};

export const HUGGING_FACE_PROVIDERS = [hunyuan2mv, trellis, trellis2];
