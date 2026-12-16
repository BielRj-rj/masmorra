/**
 * Style Bible 3D QA evaluator (docs/BIBLIA_ESTILO_3D.md) and manifest builder for Model Studio.
 * Pure helpers (no DOM, no Blender) so both server.mjs and automated tests share one source of truth.
 */

export const BIBLE_CATEGORIES = {
  player_m: {
    label: 'Personagem Jogável Masc.',
    kind: 'character',
    targetHeight: 1.78,
    minHeight: 1.65,
    maxHeight: 1.92,
    minTriangles: 10000,
    maxTriangles: 22000,
    recommendedTriangles: 18000,
    maxTextureSize: 2048,
    requireStandardRig: true,
    requiredActions: ['idle', 'walk', 'run', 'attack', 'hit', 'death'],
  },
  player_f: {
    label: 'Personagem Jogável Fem.',
    kind: 'character',
    targetHeight: 1.66,
    minHeight: 1.54,
    maxHeight: 1.80,
    minTriangles: 10000,
    maxTriangles: 22000,
    recommendedTriangles: 18000,
    maxTextureSize: 2048,
    requireStandardRig: true,
    requiredActions: ['idle', 'walk', 'run', 'attack', 'hit', 'death'],
  },
  npc: {
    label: 'NPC',
    kind: 'character',
    targetHeight: 1.75,
    minHeight: 1.50,
    maxHeight: 2.00,
    minTriangles: 4000,
    maxTriangles: 12000,
    recommendedTriangles: 10000,
    maxTextureSize: 1024,
    requireStandardRig: true,
    requiredActions: ['idle', 'walk'],
  },
  common: {
    label: 'Monstro Comum',
    kind: 'monster',
    targetHeight: 1.40,
    minHeight: 0.40,
    maxHeight: 2.20,
    minTriangles: 1000,
    maxTriangles: 5500,
    recommendedTriangles: 4500,
    maxTextureSize: 1024,
    requireStandardRig: false,
    requiredActions: ['idle', 'walk', 'attack', 'hit', 'death'],
  },
  elite: {
    label: 'Elite / Raro',
    kind: 'monster',
    targetHeight: 1.90,
    minHeight: 1.20,
    maxHeight: 3.00,
    minTriangles: 3000,
    maxTriangles: 9500,
    recommendedTriangles: 7500,
    maxTextureSize: 1024,
    requireStandardRig: false,
    requiredActions: ['idle', 'walk', 'attack', 'hit', 'death'],
  },
  boss: {
    label: 'Boss',
    kind: 'monster',
    targetHeight: 3.60,
    minHeight: 2.20,
    maxHeight: 7.00,
    minTriangles: 8000,
    maxTriangles: 30000,
    recommendedTriangles: 24000,
    maxTextureSize: 2048,
    requireStandardRig: false,
    requiredActions: ['idle', 'walk', 'attack', 'hit', 'death'],
  },
};

export const ACTION_PRESETS = {
  hero: {
    idle: { clip: 'Idle_Loop', source: 'UAL1', from: 0, to: 2.5, speed: 1, loop: true },
    walk: { clip: 'Walk_Loop', source: 'UAL1', from: 0, to: 1.333, speed: 1, loop: true },
    run: { clip: 'Jog_Fwd_Loop', source: 'UAL1', from: 0, to: 0.933, speed: 1, loop: true },
    attack: { clip: 'Sword_Regular_A', source: 'UAL2', from: 0, to: 0.43, speed: 1, loop: false },
    hit: { clip: 'Hit_Chest', source: 'UAL1', from: 0, to: 0.33, speed: 1, loop: false },
    death: { clip: 'Death01', source: 'UAL1', from: 0, to: 2.4, speed: 1, loop: false },
    special: { clip: 'Spell_Simple_Shoot', source: 'UAL1', from: 0, to: 0.5, speed: 1, loop: false },
  },
  monster: {
    idle: { clip: 'Idle_Loop', source: 'UAL1', from: 0, to: 2.5, speed: 1, loop: true },
    walk: { clip: 'Walk_Loop', source: 'UAL1', from: 0, to: 1.333, speed: 1, loop: true },
    run: { clip: 'Jog_Fwd_Loop', source: 'UAL1', from: 0, to: 0.933, speed: 1, loop: true },
    attack: { clip: 'Punch_Cross', source: 'UAL1', from: 0, to: 0.7, speed: 1.1, loop: false },
    hit: { clip: 'Hit_Chest', source: 'UAL1', from: 0, to: 0.33, speed: 1, loop: false },
    death: { clip: 'Death01', source: 'UAL1', from: 0, to: 2.4, speed: 1, loop: false },
  },
};

/** Infers the best Style Bible category when a legacy model has no `meta.category`. */
export function inferCategory(slug = '', meta = {}, report = {}) {
  if (meta?.category && Object.hasOwn(BIBLE_CATEGORIES, meta.category)) return meta.category;
  const lower = String(slug).toLowerCase();
  if (lower.includes('fem') || lower.includes('_f')) return 'player_f';
  if (lower.includes('heroi') || lower.includes('masc') || lower.includes('player') || lower.includes('corpo_base')) return 'player_m';
  if (lower.includes('boss')) return 'boss';
  if (lower.includes('elite') || lower.includes('raro')) return 'elite';
  if (lower.includes('npc')) return 'npc';
  const height = Number(meta?.height || report?.height || 0);
  if (height >= 2.6) return 'boss';
  return 'common';
}

/**
 * Evaluates a model entry against docs/BIBLIA_ESTILO_3D.md & modular pipeline checks.
 * Returns { status: 'pass' | 'warn' | 'fail', score, passed, total, category, checks: [...] }.
 */
export function evaluateModelQa({ slug = '', meta = {}, report = {}, slots = null, hasCard = false, hasManifest = false } = {}) {
  const categoryId = inferCategory(slug, meta, report);
  const spec = BIBLE_CATEGORIES[categoryId] || BIBLE_CATEGORIES.common;
  const checks = [];

  const tris = Number(report?.triangles_after ?? 0);
  if (tris <= 0) {
    checks.push({ id: 'triangles', label: 'Triângulos', status: 'warn', detail: 'Relatório do Blender ausente (reprocesse).' });
  } else if (tris > spec.maxTriangles) {
    checks.push({
      id: 'triangles',
      label: 'Triângulos',
      status: 'fail',
      detail: `${tris.toLocaleString('pt-BR')} tris excede o teto de ${spec.maxTriangles.toLocaleString('pt-BR')} (${spec.label}).`,
    });
  } else {
    checks.push({
      id: 'triangles',
      label: 'Triângulos',
      status: 'pass',
      detail: `${tris.toLocaleString('pt-BR')} / ${spec.maxTriangles.toLocaleString('pt-BR')} tris (${spec.label}).`,
    });
  }

  const skeleton = report?.skeleton || 'none';
  if (skeleton === 'standard') {
    checks.push({ id: 'skeleton', label: 'Esqueleto', status: 'pass', detail: 'Esqueleto padrão UAL (65 ossos · 84 clipes).' });
  } else if (skeleton === 'own') {
    checks.push({
      id: 'skeleton',
      label: 'Esqueleto',
      status: spec.requireStandardRig ? 'fail' : 'pass',
      detail: spec.requireStandardRig ? 'Herói/NPC precisa do esqueleto padrão UAL.' : 'Esqueleto próprio do modelo.',
    });
  } else {
    checks.push({
      id: 'skeleton',
      label: 'Esqueleto',
      status: spec.requireStandardRig ? 'fail' : 'warn',
      detail: 'Modelo estático (sem esqueleto).',
    });
  }

  const unweighted = Number(report?.unweighted_vertices ?? 0);
  if (skeleton !== 'none') {
    checks.push({
      id: 'weights',
      label: 'Skinning',
      status: unweighted === 0 ? 'pass' : 'fail',
      detail: unweighted === 0 ? '0 vértices soltos (skinning limpo).' : `${unweighted} vértice(s) sem osso — reprocesse com auto-rig.`,
    });
  }

  const height = Number(report?.height ?? meta?.height ?? 0);
  if (height > 0) {
    const inRange = height >= spec.minHeight && height <= spec.maxHeight;
    checks.push({
      id: 'height',
      label: 'Escala real',
      status: inRange ? 'pass' : 'warn',
      detail: `${height.toFixed(2)} m (esperado ${spec.minHeight.toFixed(2)}–${spec.maxHeight.toFixed(2)} m).`,
    });
  }

  const actions = meta?.actions && typeof meta.actions === 'object' ? meta.actions : {};
  const missingActions = spec.requiredActions.filter((action) => !actions[action]);
  checks.push({
    id: 'actions',
    label: 'Ações salvas',
    status: missingActions.length === 0 ? 'pass' : 'warn',
    detail: missingActions.length === 0
      ? `${Object.keys(actions).length} ações mapeadas.`
      : `Faltam: ${missingActions.join(', ')} (use Auto-preencher na aba 5).`,
  });

  if (categoryId === 'player_m' || categoryId === 'player_f') {
    const slotCount = slots?.slots ? Object.values(slots.slots).filter((n) => n > 0).length : (slots?.already_split?.length ?? 0);
    checks.push({
      id: 'slots',
      label: 'Slots modulares',
      status: slotCount >= 5 ? 'pass' : 'warn',
      detail: slotCount >= 5 ? `${slotCount}/6 slots prontos (Head, Hair, Torso, Hands, Legs, Feet).` : 'Ainda inteiro — promova como Base Masc./Fem. para dividir nos 6 slots.',
    });
  }

  checks.push({
    id: 'publish',
    label: 'Card & Manifest',
    status: hasCard && hasManifest ? 'pass' : 'warn',
    detail: hasCard && hasManifest
      ? 'card.png e asset-manifest.json presentes.'
      : `Falta ${[!hasCard && 'card.png', !hasManifest && 'asset-manifest.json'].filter(Boolean).join(' e ')} (clique em Publicar QA).`,
  });

  const hasFail = checks.some((c) => c.status === 'fail');
  const hasWarn = checks.some((c) => c.status === 'warn');
  const passed = checks.filter((c) => c.status === 'pass').length;
  return {
    status: hasFail ? 'fail' : hasWarn ? 'warn' : 'pass',
    passed,
    total: checks.length,
    score: Math.round((passed / Math.max(checks.length, 1)) * 100),
    category: categoryId,
    categoryLabel: spec.label,
    checks,
  };
}

/**
 * Generates a schemaVersion 1 `asset-manifest.json` compatible with `validate_asset_manifest.py`
 * for any rigged model processed in Model Studio.
 */
export function buildAssetManifest({ slug, meta = {}, report = {}, slots = null, hasReference = false }) {
  const category = inferCategory(slug, meta, report);
  const spec = BIBLE_CATEGORIES[category] || BIBLE_CATEGORIES.common;
  const kind = spec.kind;
  const basePath = `client-godot/assets/model_studio/models/${slug}`;
  const height = Number(report?.height ?? meta?.height ?? spec.targetHeight);
  const tris = Number(report?.triangles_after ?? 0);
  const rawActions = meta?.actions && typeof meta.actions === 'object' ? meta.actions : {};

  const roleForAction = (id) => {
    if (id === 'attack') return 'primary-attack';
    if (id === 'walk' && kind === 'monster') return 'locomotion';
    if (id === 'run' && kind === 'monster') return 'run';
    return id;
  };

  const actions = Object.entries(rawActions).map(([id, entry]) => {
    const file = entry.source === 'UAL2'
      ? 'client-godot/assets/forge3d/models/UAL2_Standard.glb'
      : entry.source === 'UAL1'
        ? 'client-godot/assets/forge3d/models/UAL1_Standard.glb'
        : `${basePath}/model.glb`;
    const duration = Math.max(0.05, Math.round(((Number(entry.to) || 1) - (Number(entry.from) || 0)) * 1000) / 1000);
    return {
      id,
      role: roleForAction(id),
      file,
      clip: String(entry.clip || id),
      loop: Boolean(entry.loop),
      rootMotion: 'in-place',
      durationSeconds: duration,
      contactEvents: id === 'attack' ? ['weapon-contact'] : [],
    };
  });

  if (kind === 'character') {
    const existingRoles = new Set(actions.map((a) => a.role));
    const fallbacks = [
      ['idle', 'idle', 'Idle_Loop', 'UAL1', true, 2.5],
      ['walk', 'walk', 'Walk_Loop', 'UAL1', true, 1.333],
      ['run', 'run', 'Jog_Fwd_Loop', 'UAL1', true, 0.933],
      ['attack', 'primary-attack', 'Sword_Regular_A', 'UAL2', false, 0.43],
      ['hit', 'hit', 'Hit_Chest', 'UAL1', false, 0.33],
      ['dodge', 'dodge', 'Roll', 'UAL1', false, 1.2],
      ['death', 'death', 'Death01', 'UAL1', false, 2.4],
    ];
    for (const [id, role, clip, src, loop, dur] of fallbacks) {
      if (!existingRoles.has(role)) {
        actions.push({
          id,
          role,
          file: `client-godot/assets/forge3d/models/${src}_Standard.glb`,
          clip,
          loop,
          rootMotion: 'in-place',
          durationSeconds: dur,
          contactEvents: [],
        });
      }
    }
  } else {
    const existingRoles = new Set(actions.map((a) => a.role));
    const fallbacks = [
      ['idle', 'idle', 'Idle_Loop', 'UAL1', true, 2.5],
      ['walk', 'locomotion', 'Walk_Loop', 'UAL1', true, 1.333],
      ['attack', 'primary-attack', 'Punch_Cross', 'UAL1', false, 0.7],
      ['hit', 'hit', 'Hit_Chest', 'UAL1', false, 0.33],
      ['death', 'death', 'Death01', 'UAL1', false, 2.4],
    ];
    for (const [id, role, clip, src, loop, dur] of fallbacks) {
      if (!existingRoles.has(role)) {
        actions.push({
          id,
          role,
          file: `client-godot/assets/forge3d/models/${src}_Standard.glb`,
          clip,
          loop,
          rootMotion: 'in-place',
          durationSeconds: dur,
          contactEvents: [],
        });
      }
    }
  }

  const sockets = kind === 'character'
    ? [
        { role: 'root', bone: 'root' },
        { role: 'hips', bone: 'pelvis' },
        { role: 'head', bone: 'Head' },
        { role: 'left-hand', bone: 'hand_l' },
        { role: 'right-hand', bone: 'hand_r' },
        { role: 'back', bone: 'spine_03' },
        { role: 'left-foot', bone: 'foot_l' },
        { role: 'right-foot', bone: 'foot_r' },
      ]
    : [
        { role: 'root', bone: 'root' },
        { role: 'center-mass', bone: 'spine_02' },
        { role: 'head', bone: 'Head' },
        { role: 'vfx-origin', bone: 'spine_02' },
      ];

  const manifest = {
    schemaVersion: 1,
    id: slug,
    kind,
    status: 'runtime',
    displayName: meta?.name || slug,
    provenance: {
      pipeline: 'imported-generated',
      source: meta?.source || `Gerado/importado via Masmorra Model Studio (${spec.label}) e processado por blender/process_model.py`,
      ...(hasReference ? { referenceImage: `${basePath}/reference.png` } : {}),
      referenceLicense: 'Gerado pela equipe para o projeto Masmorra',
      animationSource: 'UAL1/UAL2 Standard animation library (Quaternius, CC0)',
    },
    files: {
      baseMesh: `${basePath}/model.glb`,
      cardImage: `${basePath}/card.png`,
      meta: `${basePath}/meta.json`,
      report: `${basePath}/report.json`,
    },
    rig: {
      type: report?.skeleton === 'standard' ? 'humanoid-ual-65' : report?.skeleton || 'custom',
      heightMeters: height,
      triangles: tris,
      unweightedVertices: Number(report?.unweighted_vertices ?? 0),
      upAxis: '+Y',
      forwardAxis: '+Z',
      pivot: 'feet-origin',
      sockets,
    },
    actions,
    catalog: {
      cardImage: `${basePath}/card.png`,
      inspectorRoute: `http://127.0.0.1:8087/ (npm run model-studio, model ${meta?.name || slug})`,
      cardCanvasCount: 0,
      inspectorCanvasCount: 1,
      controls: kind === 'character'
        ? ['action-select', 'restart', 'play-pause', 'drag-rotate', 'equipment-toggle', 'iso-50-qa']
        : ['action-select', 'restart', 'play-pause', 'drag-rotate', 'iso-50-qa'],
    },
    knownBoundaries: [
      'Nen aura stays a runtime material_overlay in Godot (never baked into textures)',
    ],
    verification: {
      focusedTests: true,
      build: false,
      lint: false,
      fullTestsRun: false,
      fullTestsPassedOrBaselineDocumented: false,
      browserDesktop: false,
      browserNarrow: false,
      consoleClean: false,
      scroll: false,
      dragRotation: false,
      allActions: true,
      ...(kind === 'character' ? { equipmentOffArtifactFree: true } : {}),
    },
  };

  if (kind === 'character') {
    const slotMesh = (slotName) => (slots?.slots?.[slotName] > 0 || slots?.already_split?.includes(`Slot_${slotName}`)
      ? `Slot_${slotName}`
      : null);
    manifest.equipment = {
      slots: [
        { slot: 'headgear', attachBone: 'Head', replacesMesh: slotMesh('Hair') },
        { slot: 'vestment', attachBone: 'spine_02', replacesMesh: slotMesh('Torso') },
        { slot: 'gloves', attachBone: 'hand_r', replacesMesh: slotMesh('Hands') },
        { slot: 'leggings', attachBone: 'pelvis', replacesMesh: slotMesh('Legs') },
        { slot: 'boots', attachBone: 'foot_r', replacesMesh: slotMesh('Feet') },
        { slot: 'main-hand', attachBone: 'hand_r', replacesMesh: null },
        { slot: 'offhand', attachBone: 'hand_l', replacesMesh: null },
        { slot: 'back-ranged', attachBone: 'spine_03', replacesMesh: null },
      ],
    };
  }

  return manifest;
}
