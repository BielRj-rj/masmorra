import { isTypingTarget, type FocusableLike } from '../ui/typing-target';
/** Wires town/hub input: pointer & touch joystick movement, NPC/portal/door clicks, keyboard steering and hub buttons. */

import { continueRun, startRun } from '../game/run-flow';
import { loadSavedRun } from '../game/save-storage';
import { session } from '../game/session';
import { isTutorialActive } from '../game/tutorial';
import { bestPhaseReached } from '../game/world-progress';
import type { ViewportCanvas } from '../render/lighting';
import { getElement, requireElement } from '../ui/dom';
import { closeContextMenu, isContextMenuOpen } from '../ui/context-menu';
import { selectHeroSubTab } from '../ui/hero-tabs';
import { setTab } from '../ui/menu';
import { menuState } from '../ui/menu-state';
import { showTownToast } from '../ui/notifications';
import { renderMountButton } from '../ui/npc-services';
import { renderTownHud, walkToNpc } from '../ui/town-hud';
import { hubLocation } from './hub-location';
import { handleRoomPointerDown, handleZonePointerDown } from './hub-pointer';
import { runRoomAction } from './room-scene';
import { openTownContextMenu } from './town-context-menu';
import { LIMBO_TOWN_PORTAL } from '../limbo/limbo-arena';
import { canSeeLimboPortal } from '../limbo/limbo-session';
import { TOWN_DOORS, TOWN_QUICK_TRAVEL_SPOT, WORLD_PORTALS } from './town-layout';
import { isTownBlocked, TOWN_NPCS } from './town-npcs';
import { runTownAction } from './town-scene';
import { townHero, townInput, townTouchJoystick, townWalkers, type TownPendingAction } from './town-state';
import { runZoneAction } from './zone-scene';

export function wireTownInput(): void {
  // Tutorial HUD refresh while walking in town
  setInterval(() => {
    try {
      if (session.screen === 'menu' && menuState.tab === 'mapa' && !hubLocation.room && !hubLocation.zone && isTutorialActive()) {
        renderTownHud();
      }
    } catch (_) {
      // ignore transient HUD state
    }
  }, 700);

  // Clickable reward notification banner walks the hero straight to the NPC
  requireElement('tquest').addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-go-npc]');
    if (btn?.dataset.goNpc) walkToNpc(btn.dataset.goNpc);
  });

  // Hub toolbar & sheet buttons
  requireElement('tmount').onclick = () => {
    session.save.mountOn = session.save.mountOn ? 0 : 1;
    renderMountButton();
    showTownToast(session.save.mountOn ? '🧞 No tapete!' : 'Desceu do tapete');
  };
  requireElement('psclose').onclick = () => {
    requireElement('psheet').classList.remove('on');
    renderTownHud();
  };
  requireElement('tabback').onclick = () => setTab('mapa');
  requireElement('tbHero').onclick = () => {
    setTab('heroi');
    selectHeroSubTab('heroi');
  };
  requireElement('tbBag').onclick = () => {
    setTab('heroi');
    selectHeroSubTab('equip');
  };
  requireElement('qplay').onclick = () => {
    const r = loadSavedRun();
    if (r && r.cls === session.heroClass) {
      continueRun();
      return;
    }
    if (hubLocation.zone) {
      if (hubLocation.zone.gate) {
        session.world = 1;
        startRun('open');
        return;
      }
      const b = bestPhaseReached(hubLocation.zone.w);
      menuState.selectedNode = Math.min(b + 1, hubLocation.zone.n);
      session.world = hubLocation.zone.w;
      startRun('hist');
      return;
    }
    const w = Math.min(10, Math.max(1, session.save.mundo || 1));
    session.world = w;
    startRun('open');
  };
  requireElement('tprompt').onclick = () => {
    try {
      const raw = requireElement('tprompt').dataset.k;
      if (!raw) return;
      const q = JSON.parse(raw) as TownPendingAction;
      if (hubLocation.room) runRoomAction(q);
      else if (hubLocation.zone) runZoneAction(q);
      else runTownAction(q);
    } catch (e) {
      console.error(e);
    }
  };

  // Town canvas pointer / touch joystick
  const c = requireElement<ViewportCanvas>('town');
  const w2 = (e: { clientX: number; clientY: number }): { x: number; y: number } | null => {
    if (c._pick && !hubLocation.room) return c._pick(e.clientX, e.clientY);
    const r = c.getBoundingClientRect();
    const v = c._v;
    if (!v) return null;
    const dpr = v.dpr || 1;
    return {
      x: ((e.clientX - r.left) * dpr) / v.Z + v.camX - v.vw / 2,
      y: ((e.clientY - r.top) * dpr) / v.Z + v.camY - v.vh / 2,
    };
  };

  const TJ = townTouchJoystick;
  const jb = requireElement('tjoy');
  const jk = requireElement('tjoyk');
  const tjShow = (v: boolean) => {
    jb.style.display = v ? 'block' : 'none';
  };

  function tapAt(e: PointerEvent, p2: { x: number; y: number } | null, ground: boolean): void {
    if (!p2) return;
    townInput.isPointerHeld = Boolean(ground);
    if (ground) {
      try {
        c.setPointerCapture(e.pointerId);
      } catch (_) {
        // ignore unsupported capture
      }
    }
    townInput.pendingAction = null;
    if (hubLocation.room) {
      handleRoomPointerDown(p2);
      return;
    }
    if (hubLocation.zone) {
      handleZonePointerDown(p2);
      return;
    }
    for (const id in TOWN_NPCS) {
      const N = TOWN_NPCS[id];
      if (Math.abs(p2.x - N.x) < 26 && p2.y < N.y + 30 && p2.y > N.y - 62) {
        let tx = N.x;
        let ty = N.y + 46;
        if (isTownBlocked(tx, ty)) {
          const a = Math.atan2(townHero.y - N.y, townHero.x - N.x);
          tx = N.x + Math.cos(a) * 44;
          ty = N.y + Math.max(12, Math.sin(a) * 44);
        }
        townHero.tx = tx;
        townHero.ty = ty;
        townInput.pendingAction = { k: 'npc', id };
        return;
      }
    }
    if (canSeeLimboPortal()) {
      const lp = LIMBO_TOWN_PORTAL;
      if (Math.abs(p2.x - lp.x) < 54 && p2.y < lp.y + 44 && p2.y > lp.y - 140) {
        townHero.tx = lp.x;
        townHero.ty = lp.y + 34;
        townInput.pendingAction = { k: 'por', w: 0 };
        return;
      }
    }
    for (const P of WORLD_PORTALS) {
      if (Math.abs(p2.x - P.x) < 50 && p2.y < P.y + 40 && p2.y > P.y - 140) {
        townHero.tx = P.x;
        townHero.ty = P.y + 34;
        townInput.pendingAction = { k: 'por', w: P.w };
        return;
      }
    }
    for (const w of townWalkers) {
      if (Math.abs(p2.x - w.x) < 18 && p2.y < w.y + 6 && p2.y > w.y - 56) {
        if ('SAY' in w && w.SAY) {
          w.say = ['E aí!', 'Bora jogar junto?', 'Boa sorte lá fora!', 'Vi o Golem ali no Mundo 1...'][(Math.random() * 4) | 0];
          w.sayT = 3;
        } else {
          w.say = 'Circulando!';
          w.sayT = 2;
        }
        return;
      }
    }
    for (const k in TOWN_DOORS) {
      const D = TOWN_DOORS[k];
      if (Math.abs(p2.x - D.x) < 30 && p2.y < D.y + 6 && p2.y > D.y - 60) {
        townHero.tx = D.x;
        townHero.ty = D.y + 16;
        townInput.pendingAction = { k: 'door', d: k };
        return;
      }
    }
    if (Math.hypot(p2.x - TOWN_QUICK_TRAVEL_SPOT.x, p2.y - TOWN_QUICK_TRAVEL_SPOT.y + 20) < 40) {
      townHero.tx = TOWN_QUICK_TRAVEL_SPOT.x;
      townHero.ty = TOWN_QUICK_TRAVEL_SPOT.y + 20;
      townInput.pendingAction = { k: 'quick' };
      return;
    }
    if (ground) {
      townHero.tx = p2.x;
      townHero.ty = p2.y;
    }
  }

  c.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' && e.button === 2) return;
    closeContextMenu();
    if (e.pointerType === 'touch') {
      const p2 = w2(e);
      TJ.on = true;
      TJ.id = e.pointerId;
      TJ.ox = TJ.x = e.clientX;
      TJ.oy = TJ.y = e.clientY;
      TJ.t = performance.now();
      TJ.mv = false;
      TJ.p2 = p2;
      townInput.pendingAction = null;
      try {
        c.setPointerCapture(e.pointerId);
      } catch (_) {
        // ignore unsupported capture
      }
      jb.style.left = e.clientX - 55 + 'px';
      jb.style.top = e.clientY - 55 + 'px';
      jk.style.transform = 'translate(0px,0px)';
      return;
    }
    tapAt(e, w2(e), true);
  });
  c.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (session.screen !== 'menu' || menuState.tab !== 'mapa') return;
    const blocked =
      getElement('tdlg')?.classList.contains('on') ||
      getElement('psheet')?.classList.contains('on') ||
      getElement('cc')?.classList.contains('on') ||
      getElement('atov')?.classList.contains('show');
    if (blocked) return;
    const p2 = w2(e);
    if (!p2) return;
    openTownContextMenu(e.clientX, e.clientY, p2);
  });
  c.addEventListener('pointermove', (e) => {
    if (!TJ.on || e.pointerId !== TJ.id) return;
    TJ.x = e.clientX;
    TJ.y = e.clientY;
    const dx = TJ.x - TJ.ox;
    const dy = TJ.y - TJ.oy;
    const d = Math.hypot(dx, dy);
    if (d > 10 && !TJ.mv) {
      TJ.mv = true;
      tjShow(true);
    }
    const m = Math.min(d, 45);
    const a = Math.atan2(dy, dx);
    jk.style.transform = `translate(${Math.cos(a) * m}px,${Math.sin(a) * m}px)`;
  });
  const tjEnd = (e: PointerEvent) => {
    if (!TJ.on || e.pointerId !== TJ.id) return;
    TJ.on = false;
    tjShow(false);
    if (!TJ.mv && performance.now() - TJ.t < 350 && TJ.p2) {
      tapAt(e, TJ.p2, false);
    } else {
      townHero.tx = townHero.x;
      townHero.ty = townHero.y;
    }
  };
  c.addEventListener('pointerup', tjEnd);
  c.addEventListener('pointercancel', tjEnd);

  c.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || !townInput.isPointerHeld || townInput.pendingAction) return;
    const p2 = w2(e);
    if (p2) {
      townHero.tx = p2.x;
      townHero.ty = p2.y;
    }
  });
  const onMouseUp = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') townInput.isPointerHeld = false;
  };
  c.addEventListener('pointerup', onMouseUp);
  c.addEventListener('pointercancel', onMouseUp);

  // Keyboard steering + interact in town (grid stepping itself runs inside drawTown/drawRoom/drawZone)
  const moveKeys: Record<string, [number, number]> = {
    w: [0, -1],
    arrowup: [0, -1],
    s: [0, 1],
    arrowdown: [0, 1],
    a: [-1, 0],
    arrowleft: [-1, 0],
    d: [1, 0],
    arrowright: [1, 0],
  };
  addEventListener('keydown', (e) => {
    if (isContextMenuOpen() || isTypingTarget(e.target as FocusableLike | null)) return;
    if (session.screen !== 'menu' || menuState.tab !== 'mapa' || requireElement('tdlg').classList.contains('on')) return;
    const k = e.key.toLowerCase();
    if (moveKeys[k]) {
      townInput.pendingAction = null;
      townHero.tx = townHero.x;
      townHero.ty = townHero.y;
      e.preventDefault();
    }
    if (k === 'e' || k === ' ' || k === 'enter') {
      const b = requireElement('tprompt');
      if (!b.hidden) b.click();
    }
  });
}
