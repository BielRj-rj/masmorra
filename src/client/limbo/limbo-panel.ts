/**
 * Collapsible HTML debug panel for World 0 (Limbo dos Portais).
 * Mounted lazily and shown only while `isInLimbo()` is true, keeping keyboard focus
 * on the game canvas after every click.
 */

import type { HeroClassId } from '@shared/types';
import { playSfx, type SfxId } from '../audio/sound-engine';
import { ABILITY_CARDS, ACTIVE_SKILLS_BY_CLASS, SUBCLASSES_BY_CLASS } from '../data/abilities';
import { CLASS_NAMES } from '../data/classes';
import { ENEMY_NAMES, WORLD_ENEMY_ROSTERS } from '../data/enemies';
import { adminDebug } from '../game/admin-debug';
import { currentRun } from '../game/current-run';
import { session } from '../game/session';
import { SHARED_STAT_CARDS, CLASS_UPGRADE_CARDS } from '../game/upgrade-cards';
import { isDebugOverlayEnabled, toggleDebugOverlay } from '../render/debug-overlay';
import { hideTown3D } from '../render3d/town3d';
import { getElement } from '../ui/dom';
import { refreshMainMenu } from '../ui/menu';
import { showOverlay } from '../ui/overlays';
import { updateSkillButtons } from '../ui/skill-buttons';
import {
  clearLimboArena,
  configureLimboHero,
  equipLimboActiveSkill,
  exitLimbo,
  getLimboDummySnapshot,
  getLimboSkillLoadout,
  getLimboSubclassId,
  getLimboTimeScale,
  grantLimboCard,
  isInLimbo,
  killAllLimboEnemies,
  resetLimboCooldowns,
  resetLimboDummyMetrics,
  setLimboPanelHooks,
  setLimboTimeScale,
  spawnLimboDummy,
  spawnLimboEnemies,
} from './limbo-session';

const ALL_SFX_IDS: readonly SfxId[] = [
  'attack',
  'crit',
  'dash',
  'skill',
  'hurt',
  'kill',
  'elite_kill',
  'coin',
  'levelup',
  'chest',
  'boss_warn',
  'ui_click',
];

const HERO_CLASSES: readonly HeroClassId[] = [
  'mago',
  'guerreiro',
  'assassino',
  'arqueiro',
  'curandeiro',
  'necromante',
];

type PanelTab = 'spawn' | 'hero' | 'tools';

let initialized = false;
let rootEl: HTMLDivElement | null = null;
let collapsed = false;
let activeTab: PanelTab = 'spawn';
let selectedWorld = 1;
let selectedEnemyType = 'esq';
let selectedRarity: 'normal' | 'elite' | 'boss' = 'normal';
let selectedCount = 3;
let dpsTimer: ReturnType<typeof setInterval> | null = null;

function injectStyles(): void {
  if (document.getElementById('limbo-panel-style')) return;
  const style = document.createElement('style');
  style.id = 'limbo-panel-style';
  style.textContent = `
    #limboPanel {
      position: fixed;
      top: 56px;
      right: 10px;
      z-index: 45;
      width: 286px;
      max-height: calc(100vh - 120px);
      display: flex;
      flex-direction: column;
      background: rgba(14, 12, 32, 0.92);
      border: 1px solid rgba(176, 140, 255, 0.45);
      border-radius: 12px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55);
      color: #eef2ff;
      font-family: 'Fredoka', system-ui, sans-serif;
      font-size: 12px;
      backdrop-filter: blur(6px);
      overflow: hidden;
      pointer-events: auto;
    }
    #limboPanel.collapsed {
      width: auto;
      max-height: none;
    }
    #limboPanel[hidden] { display: none; }
    .lp-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 10px;
      background: rgba(124, 58, 237, 0.25);
      border-bottom: 1px solid rgba(176, 140, 255, 0.28);
    }
    .lp-head strong { font-size: 13px; color: #e9d5ff; }
    .lp-head small { color: #93c5fd; font-size: 10.5px; display: block; }
    .lp-tabs {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
      padding: 6px 8px;
      background: rgba(8, 7, 20, 0.55);
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .lp-tabs button {
      border: 1px solid rgba(255, 255, 255, 0.12);
      background: rgba(255, 255, 255, 0.04);
      color: #cbd5e1;
      border-radius: 6px;
      padding: 5px 4px;
      font: 700 11px 'Fredoka', system-ui, sans-serif;
      cursor: pointer;
    }
    .lp-tabs button.on {
      background: rgba(139, 92, 246, 0.35);
      border-color: #a78bfa;
      color: #fff;
    }
    .lp-body {
      padding: 8px 10px 10px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .lp-row { display: flex; gap: 6px; align-items: center; }
    .lp-row > * { flex: 1; min-width: 0; }
    .lp-label {
      font-size: 10.5px;
      color: #a5b4fc;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      margin-bottom: 2px;
      display: block;
    }
    #limboPanel select, #limboPanel input[type="number"] {
      width: 100%;
      background: #0b091b;
      color: #f8fafc;
      border: 1px solid rgba(167, 139, 250, 0.35);
      border-radius: 6px;
      padding: 5px 7px;
      font: 600 11.5px 'Fredoka', system-ui, sans-serif;
    }
    .lp-btn {
      border: 1px solid rgba(167, 139, 250, 0.35);
      background: rgba(55, 48, 107, 0.65);
      color: #f8fafc;
      border-radius: 7px;
      padding: 6px 8px;
      font: 700 11.5px 'Fredoka', system-ui, sans-serif;
      cursor: pointer;
      text-align: center;
    }
    .lp-btn:hover { background: rgba(91, 79, 175, 0.85); }
    .lp-btn.on {
      background: rgba(56, 189, 248, 0.28);
      border-color: #38bdf8;
      color: #e0f2fe;
    }
    .lp-btn.danger {
      background: rgba(185, 28, 28, 0.55);
      border-color: rgba(248, 113, 113, 0.55);
    }
    .lp-btn.primary {
      background: rgba(124, 58, 237, 0.72);
      border-color: #c4b5fd;
    }
    .lp-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 5px;
    }
    .lp-grid-3 {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
    }
    .lp-dps {
      background: rgba(8, 7, 20, 0.72);
      border: 1px solid rgba(90, 209, 255, 0.3);
      border-radius: 8px;
      padding: 6px 8px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      color: #bae6fd;
    }
    .lp-dps b { color: #ffd23f; font-size: 13px; }
  `;
  document.head.appendChild(style);
}

function blurTarget(e: Event): void {
  const el = e.currentTarget as HTMLElement | null;
  el?.blur();
}

function updateDpsBanner(): void {
  const box = document.getElementById('lpDpsBar');
  if (!box || !isInLimbo()) return;
  let totalDps = 0;
  let lastHit = 0;
  for (const e of currentRun.enemies) {
    if (!e.dummy) continue;
    const snap = getLimboDummySnapshot(e.id);
    totalDps += snap.dps;
    if (snap.lastHit > lastHit) lastHit = snap.lastHit;
  }
  const hostiles = currentRun.enemies.filter((e) => !e.dummy && !e.dead).length;
  box.innerHTML = `<span>DPS: <b>${Math.round(totalDps)}</b> · Últ: <b>${Math.round(lastHit)}</b></span><span>Alvos: ${hostiles}</span>`;
}

function renderPanel(): void {
  if (!rootEl) return;
  rootEl.hidden = !isInLimbo();
  if (!isInLimbo()) return;

  rootEl.classList.toggle('collapsed', collapsed);
  if (collapsed) {
    rootEl.innerHTML = `
      <div class="lp-head">
        <strong>🌀 Limbo (M0)</strong>
        <button class="lp-btn" data-act="toggle" style="padding:3px 8px">Abrir</button>
      </div>`;
    wirePanelEvents();
    return;
  }

  const roster = WORLD_ENEMY_ROSTERS[selectedWorld] || ['esq', 'slime', 'arq', 'ogro'];
  if (selectedRarity !== 'boss' && !roster.includes(selectedEnemyType)) {
    selectedEnemyType = roster[0] || 'esq';
  }

  let bodyHtml = '';
  if (activeTab === 'spawn') {
    const worldOpts = Array.from({ length: 10 }, (_, i) => {
      const w = i + 1;
      return `<option value="${w}"${w === selectedWorld ? ' selected' : ''}>Mundo ${w}</option>`;
    }).join('');
    const typeChoices =
      selectedRarity === 'boss'
        ? [
            ['golem', 'Mini-Chefe (Golem)'],
            ['lich', 'Chefão (Lich / Final)'],
          ]
        : roster.map((id) => [id, ENEMY_NAMES[id] || id]);
    const typeOpts = typeChoices
      .map(
        ([id, name]) =>
          `<option value="${id}"${id === selectedEnemyType ? ' selected' : ''}>${name}</option>`,
      )
      .join('');

    bodyHtml = `
      <div class="lp-dps" id="lpDpsBar"><span>DPS: <b>0</b> · Últ: <b>0</b></span><span>Alvos: 0</span></div>
      <div class="lp-row">
        <div>
          <span class="lp-label">Mundo</span>
          <select id="lpWorld">${worldOpts}</select>
        </div>
        <div>
          <span class="lp-label">Raridade</span>
          <select id="lpRarity">
            <option value="normal"${selectedRarity === 'normal' ? ' selected' : ''}>Normal</option>
            <option value="elite"${selectedRarity === 'elite' ? ' selected' : ''}>Elite ★</option>
            <option value="boss"${selectedRarity === 'boss' ? ' selected' : ''}>Chefe ☠</option>
          </select>
        </div>
      </div>
      <div class="lp-row">
        <div style="flex:2">
          <span class="lp-label">Monstro</span>
          <select id="lpType">${typeOpts}</select>
        </div>
        <div>
          <span class="lp-label">Qtd</span>
          <input id="lpCount" type="number" min="1" max="30" value="${selectedCount}" />
        </div>
      </div>
      <button class="lp-btn primary" data-act="spawn">⚔ Invocar na arena</button>
      <div class="lp-grid">
        <button class="lp-btn" data-act="dummy">+ Boneco Treino</button>
        <button class="lp-btn" data-act="resetDps">↺ Zerar DPS</button>
        <button class="lp-btn danger" data-act="killAll">☠ Matar Todos</button>
        <button class="lp-btn" data-act="clearArena">🧹 Limpar Tudo</button>
      </div>`;
  } else if (activeTab === 'hero') {
    const hero = currentRun.player;
    const curCls = (hero?.cls || session.heroClass || 'mago') as HeroClassId;
    const curSub = getLimboSubclassId();
    const curLvl = hero?.lvl || 10;
    const classOpts = HERO_CLASSES.map(
      (c) => `<option value="${c}"${c === curCls ? ' selected' : ''}>${CLASS_NAMES[c]}</option>`,
    ).join('');
    const subOpts = [
      `<option value=""${!curSub ? ' selected' : ''}>Nenhuma</option>`,
      ...(SUBCLASSES_BY_CLASS[curCls] || []).map(
        (s) => `<option value="${s.id}"${s.id === curSub ? ' selected' : ''}>${s.n}</option>`,
      ),
    ].join('');

    const allSkills = Object.entries(ACTIVE_SKILLS_BY_CLASS).flatMap(([clsKey, list]) =>
      list.map((sk) => ({ id: sk[0], label: `${sk[2]} ${sk[1]} (${CLASS_NAMES[clsKey as HeroClassId]})` })),
    );
    const loadout = getLimboSkillLoadout();
    const slotRows = [0, 1, 2]
      .map((slotIdx) => {
        const curId = loadout.eq[slotIdx];
        const opts = [
          `<option value="">— Vazio —</option>`,
          ...allSkills.map(
            (s) => `<option value="${s.id}"${s.id === curId ? ' selected' : ''}>${s.label}</option>`,
          ),
        ].join('');
        return `<div class="lp-row"><span style="flex:0 0 24px;color:#ffd23f;font-weight:700">${'QER'[slotIdx]}</span><select data-skill-slot="${slotIdx}">${opts}</select></div>`;
      })
      .join('');

    const cardOptions = [
      ...Object.entries(ABILITY_CARDS).map(([id, card]) => `<option value="${id}">⚡ ${card.n}</option>`),
      ...SHARED_STAT_CARDS.map((c) => `<option value="${c.id}">★ ${c.n}</option>`),
      ...(CLASS_UPGRADE_CARDS[curCls]?.st || []).map((c) => `<option value="${c.id}">◆ ${c.n}</option>`),
    ].join('');

    bodyHtml = `
      <div class="lp-row">
        <div>
          <span class="lp-label">Classe</span>
          <select id="lpClass">${classOpts}</select>
        </div>
        <div style="flex:0 0 74px">
          <span class="lp-label">Nível</span>
          <input id="lpLevel" type="number" min="1" max="99" value="${curLvl}" />
        </div>
      </div>
      <div>
        <span class="lp-label">Subclasse</span>
        <select id="lpSubclass">${subOpts}</select>
      </div>
      <div>
        <span class="lp-label">Skills Ativas (Q / E / R)</span>
        <div style="display:flex;flex-direction:column;gap:4px">${slotRows}</div>
      </div>
      <div>
        <span class="lp-label">Pegar Carta / Habilidade</span>
        <div class="lp-row">
          <select id="lpCard">${cardOptions}</select>
          <button class="lp-btn primary" style="flex:0 0 74px" data-act="grantCard">+ Pegar</button>
        </div>
      </div>
      <div class="lp-grid">
        <button class="lp-btn" data-act="resetCd">⏱ Zerar Cooldowns</button>
        <button class="lp-btn" data-act="heal">❤ Curar 100%</button>
      </div>`;
  } else {
    const scale = getLimboTimeScale();
    const speedBtns = [0.25, 0.5, 1, 1.5, 2]
      .map(
        (v) =>
          `<button class="lp-btn${Math.abs(scale - v) < 0.01 ? ' on' : ''}" data-speed="${v}">${v}×</button>`,
      )
      .join('');
    const sfxBtns = ALL_SFX_IDS.map(
      (id) => `<button class="lp-btn" data-sfx="${id}" style="padding:4px 5px;font-size:10.5px">♪ ${id}</button>`,
    ).join('');

    bodyHtml = `
      <div class="lp-grid">
        <button class="lp-btn${adminDebug.invulnerable ? ' on' : ''}" data-act="god">🛡 Invencível: ${adminDebug.invulnerable ? 'ON' : 'OFF'}</button>
        <button class="lp-btn${isDebugOverlayEnabled() ? ' on' : ''}" data-act="hitboxes">📐 Hitboxes (F3)</button>
      </div>
      <div>
        <span class="lp-label">Velocidade (Câmera Lenta)</span>
        <div class="lp-grid-3">${speedBtns}</div>
      </div>
      <div>
        <span class="lp-label">Teste de Áudio (Web Audio SFX)</span>
        <div class="lp-grid-3">${sfxBtns}</div>
      </div>
      <button class="lp-btn danger" data-act="exit">🌀 Sair do Limbo → Reino</button>`;
  }

  rootEl.innerHTML = `
    <div class="lp-head">
      <div>
        <strong>🌀 Mundo 0 · Limbo</strong>
        <small>Sandbox · nada entra no save</small>
      </div>
      <button class="lp-btn" data-act="toggle" style="padding:3px 8px">—</button>
    </div>
    <div class="lp-tabs">
      <button class="${activeTab === 'spawn' ? 'on' : ''}" data-tab="spawn">Alvos</button>
      <button class="${activeTab === 'hero' ? 'on' : ''}" data-tab="hero">Herói</button>
      <button class="${activeTab === 'tools' ? 'on' : ''}" data-tab="tools">Atalhos</button>
    </div>
    <div class="lp-body">${bodyHtml}</div>`;

  wirePanelEvents();
  updateDpsBanner();
}

function wirePanelEvents(): void {
  if (!rootEl) return;

  rootEl.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
    btn.onclick = (e) => {
      blurTarget(e);
      activeTab = (btn.dataset.tab as PanelTab) || 'spawn';
      renderPanel();
    };
  });

  rootEl.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((btn) => {
    btn.onclick = (e) => {
      blurTarget(e);
      const act = btn.dataset.act;
      if (act === 'toggle') {
        collapsed = !collapsed;
        renderPanel();
      } else if (act === 'spawn') {
        spawnLimboEnemies({
          world: selectedWorld,
          type: selectedEnemyType,
          rarity: selectedRarity,
          count: selectedCount,
        });
      } else if (act === 'dummy') {
        spawnLimboDummy();
      } else if (act === 'resetDps') {
        resetLimboDummyMetrics();
      } else if (act === 'killAll') {
        killAllLimboEnemies();
      } else if (act === 'clearArena') {
        clearLimboArena(false);
      } else if (act === 'grantCard') {
        const sel = rootEl?.querySelector<HTMLSelectElement>('#lpCard');
        if (sel?.value) grantLimboCard(sel.value);
      } else if (act === 'resetCd') {
        resetLimboCooldowns();
        try {
          updateSkillButtons();
        } catch {
          // ignore if HUD buttons not mounted
        }
      } else if (act === 'heal') {
        if (currentRun.player) currentRun.player.hp = currentRun.player.maxHp;
      } else if (act === 'god') {
        adminDebug.invulnerable = !adminDebug.invulnerable;
        renderPanel();
      } else if (act === 'hitboxes') {
        toggleDebugOverlay();
        renderPanel();
      } else if (act === 'exit') {
        exitLimbo();
      }
    };
  });

  const worldSel = rootEl.querySelector<HTMLSelectElement>('#lpWorld');
  if (worldSel) {
    worldSel.onchange = (e) => {
      blurTarget(e);
      selectedWorld = Number(worldSel.value) || 1;
      renderPanel();
    };
  }
  const raritySel = rootEl.querySelector<HTMLSelectElement>('#lpRarity');
  if (raritySel) {
    raritySel.onchange = (e) => {
      blurTarget(e);
      selectedRarity = (raritySel.value as 'normal' | 'elite' | 'boss') || 'normal';
      selectedEnemyType = selectedRarity === 'boss' ? 'golem' : (WORLD_ENEMY_ROSTERS[selectedWorld]?.[0] ?? 'esq');
      renderPanel();
    };
  }
  const typeSel = rootEl.querySelector<HTMLSelectElement>('#lpType');
  if (typeSel) {
    typeSel.onchange = (e) => {
      blurTarget(e);
      selectedEnemyType = typeSel.value;
    };
  }
  const countInp = rootEl.querySelector<HTMLInputElement>('#lpCount');
  if (countInp) {
    countInp.onchange = (e) => {
      blurTarget(e);
      selectedCount = Math.max(1, Math.min(30, Number(countInp.value) || 1));
    };
  }

  const classSel = rootEl.querySelector<HTMLSelectElement>('#lpClass');
  if (classSel) {
    classSel.onchange = (e) => {
      blurTarget(e);
      configureLimboHero({ cls: classSel.value as HeroClassId, subclassId: null });
      try {
        updateSkillButtons();
      } catch {
        // ignore
      }
    };
  }
  const subSel = rootEl.querySelector<HTMLSelectElement>('#lpSubclass');
  if (subSel) {
    subSel.onchange = (e) => {
      blurTarget(e);
      configureLimboHero({ subclassId: subSel.value || null });
    };
  }
  const lvlInp = rootEl.querySelector<HTMLInputElement>('#lpLevel');
  if (lvlInp) {
    lvlInp.onchange = (e) => {
      blurTarget(e);
      configureLimboHero({ level: Number(lvlInp.value) || 1 });
    };
  }

  rootEl.querySelectorAll<HTMLSelectElement>('[data-skill-slot]').forEach((sel) => {
    sel.onchange = (e) => {
      blurTarget(e);
      equipLimboActiveSkill(Number(sel.dataset.skillSlot), sel.value || null);
      try {
        updateSkillButtons();
      } catch {
        // ignore
      }
    };
  });

  rootEl.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach((btn) => {
    btn.onclick = (e) => {
      blurTarget(e);
      setLimboTimeScale(Number(btn.dataset.speed) || 1);
      renderPanel();
    };
  });

  rootEl.querySelectorAll<HTMLButtonElement>('[data-sfx]').forEach((btn) => {
    btn.onclick = (e) => {
      blurTarget(e);
      playSfx(btn.dataset.sfx as SfxId, { volume: 1 });
    };
  });
}

/** Wires the Limbo HTML debug panel and screen transitions into the browser UI once on boot. */
export function initLimboUi(): void {
  if (initialized || typeof document === 'undefined') return;
  initialized = true;
  injectStyles();

  rootEl = document.createElement('div');
  rootEl.id = 'limboPanel';
  rootEl.hidden = true;
  document.body.appendChild(rootEl);

  setLimboPanelHooks({
    onEnter() {
      hideTown3D();
      showOverlay(null);
      const hud = getElement('hud');
      if (hud) hud.style.display = 'block';
      try {
        updateSkillButtons();
      } catch {
        // ignore
      }
      collapsed = false;
      renderPanel();
      if (!dpsTimer) dpsTimer = setInterval(updateDpsBanner, 250);
    },
    onExit() {
      if (dpsTimer) {
        clearInterval(dpsTimer);
        dpsTimer = null;
      }
      if (rootEl) rootEl.hidden = true;
      const hud = getElement('hud');
      if (hud) hud.style.display = 'none';
      showOverlay('menu');
      refreshMainMenu();
    },
    onChange() {
      renderPanel();
    },
  });
}
