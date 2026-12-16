/**
 * Tripo API price list (prepaid, US$ per run), copied from https://developers.tripo3d.ai/pt/pricing on 2026-12-16.
 * 1 Tripo credit = US$ 0.01 (P2: 100 credits without texture = US$ 1.00). Failed tasks are not charged.
 */

export const TRIPO_PRICING_SOURCE = 'https://developers.tripo3d.ai/pt/pricing (consultado em 16/12/2026)';
export const TRIPO_USD_PER_CREDIT = 0.01;
export const TRIPO_MIN_TOP_UP_USD = 1;

/** Base price in US$ per task type and model, without texture and with standard texture. */
export const TRIPO_BASE_PRICES = {
  'text-to-model': { H3_1: [0.10, 0.20], H3_5: [0.30, 0.40], P1: [0.30, 0.40], P2: [1.00, 1.10] },
  'image-to-model': { H3_1: [0.20, 0.30], H3_5: [0.30, 0.40], P1: [0.40, 0.50], P2: [1.00, 1.10] },
  'multiview-to-model': { H3_1: [0.20, 0.30], H3_5: [0.30, 0.40], P1: [0.40, 0.50], P2: [1.00, 1.10] },
};

/** Add-ons charged on top of the base price. */
export const TRIPO_ADD_ONS = {
  textureQuality: { standard: 0, detailed: 0.10, extreme: 0.20 }, // standard / HD / Ultra 8K
  // P2: a task with geometry_quality=detailed + extreme texture was billed 130 credits on 2026-12-16, so no extra charge.
  geometryQualityDetailed: { default: 0.20, H3_5: 0.15, P2: 0 },
  quad: 0.05, // P2 only; forces FBX output
  smartLowPoly: 0.10,
  generateParts: { default: 0.20, H3_5: 0.30 },
};

/** Post-processing and animation operations, US$ per run. */
export const TRIPO_OPERATIONS = {
  textureStandard: 0.10,
  textureHd: 0.20,
  texture8k: 0.30,
  convertBasic: 0.05,
  convertAdvanced: 0.10,
  retopologyTriangles: 0.35,
  retopologyQuads: 0.40,
  smartUv: 0.20,
  segmentation: 0.40,
  rigCheck: 0,
  autoRig: 0.25,
  retargetPerAnimation: 0.10,
  imageToMultiview: 0.10,
};

export const TRIPO_MODELS = {
  H3_1: 'v3.1-20260211',
  P1: 'P1-20260311',
  P2: 'P2-20260801',
};

const roundCents = (value) => Math.round(value * 100) / 100;

/** Estimates one generation's price; throws on options Tripo rejects for that model. */
export function estimateTripoCost({
  task = 'image-to-model',
  model = 'H3_1',
  texture = true,
  textureQuality = 'standard',
  geometryDetailed = false,
  quad = false,
  smartLowPoly = false,
  generateParts = false,
} = {}) {
  const base = TRIPO_BASE_PRICES[task]?.[model];
  if (!base) throw new Error(`Tripo: sem preço para ${task} com ${model}.`);
  if (quad && model !== 'P2') throw new Error('Tripo: quad só existe no P2.');
  if (model === 'P1' && (smartLowPoly || generateParts || geometryDetailed)) throw new Error('Tripo: o P1 não aceita smart_low_poly, generate_parts nem geometry_quality.');
  let usd = texture ? base[1] : base[0];
  if (texture) usd += TRIPO_ADD_ONS.textureQuality[textureQuality] ?? 0;
  if (geometryDetailed) usd += TRIPO_ADD_ONS.geometryQualityDetailed[model] ?? TRIPO_ADD_ONS.geometryQualityDetailed.default;
  if (quad) usd += TRIPO_ADD_ONS.quad;
  if (smartLowPoly) usd += TRIPO_ADD_ONS.smartLowPoly;
  if (generateParts) usd += TRIPO_ADD_ONS.generateParts[model] ?? TRIPO_ADD_ONS.generateParts.default;
  usd = roundCents(usd);
  return { usd, credits: Math.round(usd / TRIPO_USD_PER_CREDIT) };
}

/**
 * Quality tiers matched to the Style Bible categories (docs/BIBLIA_ESTILO_3D.md).
 * The P series is Tripo's game-ready low-poly line: it builds clean topology at the requested
 * triangle count, so those tiers ask for the category budget directly instead of a dense mesh we
 * would decimate later (decimation is what opened the UV seam cracks). The H series degrades below
 * 20k faces, so the single-image draft still arrives dense and Blender reduces it.
 */
export const TRIPO_QUALITY_TIERS = [
  {
    id: 'tripo-p2-multiview',
    label: 'Tripo · Herói jogável (qualidade máxima)',
    summary: 'P2 com 4 vistas, já no orçamento de triângulos + textura Ultra 8K + geometria HD + PBR',
    categories: ['player_m', 'player_f'],
    route: 'multiview-to-model',
    model: 'P2',
    textureQuality: 'extreme',
    geometryDetailed: true,
    pbr: true,
    faceLimit: { followsBudget: true, min: 48, max: 50000 },
  },
  {
    id: 'tripo-boss',
    label: 'Tripo · Boss / NPC principal',
    summary: 'P2 com 4 vistas, já no orçamento de triângulos + textura HD + PBR',
    categories: ['boss'],
    route: 'multiview-to-model',
    model: 'P2',
    textureQuality: 'detailed',
    geometryDetailed: false,
    pbr: true,
    faceLimit: { followsBudget: true, min: 48, max: 50000 },
  },
  {
    id: 'tripo-npc',
    label: 'Tripo · NPC / Elite',
    summary: 'P1 low-poly com 4 vistas, já no orçamento de triângulos + textura HD + PBR',
    categories: ['npc', 'elite'],
    route: 'multiview-to-model',
    model: 'P1',
    textureQuality: 'detailed',
    geometryDetailed: false,
    pbr: true,
    faceLimit: { followsBudget: true, min: 50, max: 20000 },
  },
  {
    id: 'tripo-monster',
    label: 'Tripo · Monstro comum',
    summary: 'P1 low-poly com 4 vistas, já no orçamento de triângulos + textura padrão',
    categories: ['common'],
    route: 'multiview-to-model',
    model: 'P1',
    textureQuality: 'standard',
    geometryDetailed: false,
    pbr: false,
    faceLimit: { followsBudget: true, min: 50, max: 20000 },
  },
  {
    id: 'tripo-armor',
    label: 'Tripo · Peça de armadura / roupa',
    summary: 'P1 low-poly com as vistas da peça, já no orçamento do slot + textura HD + PBR (metal e couro)',
    categories: ['wearable', 'outfit'],
    route: 'multiview-to-model',
    model: 'P1',
    textureQuality: 'detailed',
    geometryDetailed: false,
    pbr: true,
    faceLimit: { followsBudget: true, min: 50, max: 20000 },
  },
  {
    id: 'tripo',
    label: 'Tripo · Rascunho rápido (1 imagem)',
    summary: 'H3.1 com 1 imagem + textura padrão; o Blender reduz depois',
    categories: [],
    route: 'image-to-model',
    model: 'H3_1',
    textureQuality: 'standard',
    geometryDetailed: false,
    pbr: false,
    faceLimit: { followsBudget: false, fixed: 20000 },
  },
].map((tier) => ({ ...tier, cost: estimateTripoCost({ task: tier.route, model: tier.model, textureQuality: tier.textureQuality, geometryDetailed: tier.geometryDetailed }) }));

/** Triangle count sent to Tripo: the category budget for low-poly tiers, clamped to what the model accepts. */
export function resolveTripoFaceLimit(tier, budget) {
  const { followsBudget, fixed, min, max } = tier.faceLimit;
  if (!followsBudget) return fixed;
  const requested = Math.round(Number(budget)) || max;
  return Math.min(Math.max(requested, min), max);
}

export function formatUsd(value) {
  return `US$ ${value.toFixed(2).replace('.', ',')}`;
}

/** Rows the Model Studio shows so the team sees every price before spending. */
export function describeTripoPricing() {
  const rows = [];
  for (const [task, models] of Object.entries(TRIPO_BASE_PRICES)) {
    for (const [model, [plain, textured]] of Object.entries(models)) {
      rows.push({ item: `${task} · ${model.replace('_', '.')}`, usd: `${formatUsd(plain)} / ${formatUsd(textured)}` });
    }
  }
  rows.push(
    { item: 'Textura HD (detailed) / Ultra 8K (extreme)', usd: '+US$ 0,10 / +US$ 0,20' },
    { item: 'Geometria HD (geometry_quality=detailed)', usd: '+US$ 0,20 (H3.5: +US$ 0,15; P2: grátis)' },
    { item: 'Quad (só P2, sai em FBX)', usd: '+US$ 0,05' },
    { item: 'Auto-rig / retarget por animação', usd: 'US$ 0,25 / US$ 0,10' },
    { item: 'Retopologia triângulos / quads', usd: 'US$ 0,35 / US$ 0,40' },
  );
  return {
    tiers: TRIPO_QUALITY_TIERS.map(({ id, label, summary, categories, cost }) => ({ id, label, summary, categories, usd: formatUsd(cost.usd) })),
    source: TRIPO_PRICING_SOURCE,
    usdPerCredit: TRIPO_USD_PER_CREDIT,
    minTopUpUsd: TRIPO_MIN_TOP_UP_USD,
    rows,
  };
}
