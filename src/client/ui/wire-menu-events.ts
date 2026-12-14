/** Wires main-menu DOM interactions: equipment, tabs, world map, talents, chests, modes, shop and hero preview drag. */

import type { HeroClassId } from '@shared/types';
import { EQUIP_SLOTS } from '../data/items';
import { TALENT_TREES, upgradeCost, type PermanentUpgrades, type TalentDef } from '../data/progression';
import { addToInventory, getClassSave } from '../game/character-save';
import { spendDungeonKey } from '../game/dungeon-keys';
import { forgeItems } from '../game/equipment';
import { createItem, rollItemRarity } from '../game/item-factory';
import { randomUnit } from '../game/random';
import { startRun } from '../game/run-flow';
import { persistSave } from '../game/save-storage';
import { session, type RunMode } from '../game/session';
import { talentPointsInBranch, unspentTalentPoints } from '../game/talents';
import { bestPhaseReached, phasesInWorld } from '../game/world-progress';
import { buyChest } from './chest-opening';
import { getElement, requireElement } from './dom';
import { itemUpgradeCost, renderEquipmentPanel } from './equipment-panel';
import { renderGameModesPanel } from './game-modes-panel';
import { selectHeroSubTab } from './hero-tabs';
import { navigateSidebar, refreshMainMenu, setTab } from './menu';
import { heroPreview, menuState } from './menu-state';
import { showNodeInfo } from './run-announcements';
import { renderWorldMap } from './world-map';
import { renderSelectedPhaseInfo } from './world-map-info';

export function wireMenuEvents(): void {
  // Equipment panel actions
  requireElement('eq').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('button');
    if (!b) return;
    const o = getClassSave();
    const a = b.dataset.a;
    if (a === 'shop') {
      setTab('loja');
      return;
    }
    if (a === 'pick') {
      menuState.selectedItemId = b.dataset.u && menuState.selectedItemId !== b.dataset.u ? b.dataset.u : null;
      renderEquipmentPanel();
      return;
    }
    if (a === 'sell') {
      const it = o.inv.find((i) => i.u === b.dataset.u);
      if (it && o.eq[it.s] !== it.u) {
        o.inv = o.inv.filter((i) => i !== it);
        o.coins += 8 * (it.c + 1);
        menuState.selectedItemId = null;
      }
    }
    if (a === 'buy' && o.coins >= 60) {
      o.coins -= 60;
      const ni = createItem(EQUIP_SLOTS[(randomUnit() * 3) | 0], rollItemRarity(1));
      if (addToInventory(ni)) menuState.selectedItemId = ni.u;
    } else if (a === 'eq') {
      const it = o.inv.find((i) => i.u === b.dataset.u);
      if (it && (!it.cl || it.cl === session.heroClass)) o.eq[it.s] = it.u;
    } else if (a === 'uneq') {
      const it = o.inv.find((i) => i.u === b.dataset.u);
      if (it && o.eq[it.s] === it.u) delete o.eq[it.s];
    } else if (a === 'up') {
      const it = o.inv.find((i) => i.u === b.dataset.u);
      if (it) {
        const cost = itemUpgradeCost(it);
        if (it.p < 5 && o.coins >= cost) {
          o.coins -= cost;
          it.p++;
        }
      }
    } else if (a === 'forge' && b.dataset.k) {
      forgeItems(b.dataset.k);
    }
    persistSave();
    refreshMainMenu();
  });

  // Navigation tabs & sidebar shortcuts
  document.querySelectorAll<HTMLButtonElement>('#nav button').forEach((b) => {
    b.onclick = () => {
      if (b.dataset.t) setTab(b.dataset.t);
    };
  });
  document.querySelectorAll<HTMLButtonElement>('.subt button').forEach((b) => {
    b.onclick = () => {
      if (b.dataset.h) selectHeroSubTab(b.dataset.h);
    };
  });
  document.querySelectorAll<HTMLElement>('#show .gs').forEach((g) => {
    g.onclick = () => selectHeroSubTab('equip');
  });
  requireElement('avatar').onclick = () => setTab('heroi');

  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    const pl = target?.closest<HTMLElement>('.plus');
    if (pl && pl.dataset.go) {
      setTab(pl.dataset.go);
      return;
    }
    const b = target?.closest<HTMLElement>('.sbtn');
    if (b && b.dataset.go) navigateSidebar(b.dataset.go);
    if (target?.closest('#mmclose') || target?.closest('#mmplay')) requireElement('mapmodal').classList.remove('on');
  });

  // World map node clicks
  requireElement('map').addEventListener('click', (e) => {
    const g = (e.target as Element | null)?.closest<SVGElement>('.node');
    if (!g) return;
    const n = Number(g.dataset.n);
    if (menuState.isWorldLocked || n > Math.min(bestPhaseReached(session.world) + 1, phasesInWorld())) {
      showNodeInfo('Fase bloqueada');
      return;
    }
    menuState.selectedNode = n;
    renderWorldMap();
    renderSelectedPhaseInfo();
  });

  // Talent tree
  requireElement('tal').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('button');
    if (!b) return;
    const o = getClassSave();
    o.tal = o.tal || {};
    if (b.id === 'talreset') {
      o.tal = {};
      persistSave();
      refreshMainMenu();
      return;
    }
    const k = b.dataset.t;
    if (!k) return;
    let node: TalentDef | undefined;
    let bi = 0;
    let idx = 0;
    TALENT_TREES.forEach(([, ns], j) =>
      ns.forEach((x, i) => {
        if (x[0] === k) {
          node = x;
          bi = j;
          idx = i;
        }
      }),
    );
    if (!node) return;
    const r = o.tal[k] || 0;
    if (r < node[3] && unspentTalentPoints(session.heroClass) > 0 && talentPointsInBranch(session.heroClass, bi, idx) >= idx * 3) {
      o.tal[k] = r + 1;
      persistSave();
      refreshMainMenu();
    }
  });

  // Chests, modes, permanent shop, class selector & world switcher
  requireElement('chests').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('button');
    if (!b) return;
    buyChest(Number(b.dataset.ch));
  });
  requireElement('modes').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('button.mbtn');
    if (!b || !b.dataset.m) return;
    const m = b.dataset.m as RunMode;
    if (m !== 'inf' && !spendDungeonKey()) return;
    startRun(m, Number(b.dataset.b) || 0);
  });
  requireElement('shop').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('button');
    if (!b || !b.dataset.k) return;
    const k = b.dataset.k as keyof PermanentUpgrades;
    const c = upgradeCost(getClassSave().up[k]);
    if (getClassSave().coins >= c && getClassSave().up[k] < 5) {
      getClassSave().coins -= c;
      getClassSave().up[k]++;
      persistSave();
      refreshMainMenu();
    }
  });
  document.querySelectorAll<HTMLElement>('.cls').forEach((b) => {
    b.onclick = () => {
      if (b.dataset.c) {
        session.heroClass = b.dataset.c as HeroClassId;
        refreshMainMenu();
      }
    };
  });
  requireElement('wprev').onclick = () => {
    if (session.world > 1) {
      session.world--;
      menuState.selectedNode = null;
      refreshMainMenu();
    }
  };
  requireElement('wnext').onclick = () => {
    if (session.world < 10) {
      session.world++;
      menuState.selectedNode = null;
      refreshMainMenu();
    }
  };
  requireElement('play').onclick = () => {
    if (menuState.isWorldLocked) return;
    startRun('hist');
  };

  setInterval(() => {
    if (session.screen === 'menu' && menuState.tab === 'masm') renderGameModesPanel();
  }, 30000);

  // Drag to spin the hero preview
  const sh = getElement('show');
  if (sh) {
    sh.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement | null)?.closest('.gs')) return;
      heroPreview.drag = { x: e.clientX };
    });
    addEventListener('pointermove', (e) => {
      if (!heroPreview.drag) return;
      const dx = e.clientX - heroPreview.drag.x;
      if (Math.abs(dx) > 40) {
        const ord = [2, 3, 1, 0];
        heroPreview.facing = ord[(ord.indexOf(heroPreview.facing) + (dx > 0 ? 1 : 3)) % 4];
        heroPreview.drag.x = e.clientX;
      }
    });
    addEventListener('pointerup', () => {
      heroPreview.drag = null;
      heroPreview.turnTimer = 0;
    });
  }
}
