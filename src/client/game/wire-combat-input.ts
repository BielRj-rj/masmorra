import { isTypingTarget, type FocusableLike } from '../ui/typing-target';
/** Wires combat controls, keyboard shortcuts, virtual joystick, pause menu, overlays and lifecycle saves. */

import { castActiveSkill } from '../combat/active-skills';
import { startHeroDash } from '../combat/hero-dash';
import { trackAimPointer } from '../combat/hero-aim';
import { gameCanvas } from '../render/game-canvas';
import { toggleDebugOverlay } from '../render/debug-overlay';
import { view } from '../render/view';
import { closeContextMenu, isContextMenuOpen } from '../ui/context-menu';
import { getElement, requireElement } from '../ui/dom';
import { toggleFpsMeter } from '../ui/fps-meter';
import { showGameOverScreen } from '../ui/game-over';
import { chooseUpgradeCard } from '../ui/level-up';
import { refreshMainMenu, returnToMainMenu } from '../ui/menu';
import { menuState } from '../ui/menu-state';
import { showOverlay } from '../ui/overlays';
import { renderPauseStatsPanel, toggleBag, togglePause } from '../ui/pause-menu';
import { exitLimbo, isInLimbo } from '../limbo/limbo-session';
import { currentRun } from './current-run';
import { attackInput, pressedKeys, releaseJoystick, resetInput, syncAttackButton, virtualJoystick } from './input-state';
import { continueRun, nextPhase, startRun } from './run-flow';
import { clearSavedRun, persistRun } from './save-storage';
import { session } from './session';

export function wireCombatInput(): void {
  // Level-up upgrade cards
  requireElement('cards').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement | null)?.closest<HTMLElement>('.card');
    if (b) chooseUpgradeCard(Number(b.dataset.i));
  });

  // Keyboard movement, level-up hotkeys, F2 FPS meter, F3 debug overlay and pause
  addEventListener('keydown', (e) => {
    if (e.key === 'F2') {
      e.preventDefault();
      toggleFpsMeter();
      return;
    }
    if (e.key === 'F3') {
      e.preventDefault();
      toggleDebugOverlay();
      return;
    }
    if (isTypingTarget(e.target as FocusableLike | null)) return;
    pressedKeys[e.key.toLowerCase()] = true;
    if (session.screen === 'levelup' && '123'.includes(e.key)) chooseUpgradeCard(Number(e.key) - 1);
    if ((e.key === 'Escape' || e.key === 'p') && (session.screen === 'play' || session.screen === 'pause')) togglePause();
    if (e.key.toLowerCase() === 'i' && (session.screen === 'play' || session.screen === 'pause')) toggleBag();
  });
  addEventListener('keyup', (e) => {
    pressedKeys[e.key.toLowerCase()] = false;
  });

  // Escape closes open panels/modals outside combat
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || session.screen === 'play' || session.screen === 'pause') return;
    if (isContextMenuOpen()) {
      closeContextMenu();
      return;
    }
    const on = (id: string) => {
      const el = getElement(id);
      return Boolean(el && el.classList.contains('on'));
    };
    const press = (id: string) => {
      const el = getElement(id);
      if (el && el.getClientRects().length) {
        el.click();
        return true;
      }
      return false;
    };
    if (on('chatp')) {
      requireElement('chatp').classList.remove('on');
      return;
    }
    if (on('socp')) {
      requireElement('socp').classList.remove('on');
      return;
    }
    if (on('tdlg') && press('tdclose')) return;
    if (on('psheet') && press('psclose')) return;
    press('tabback');
  });

  // Prevent Space/Enter from re-clicking a previously mouse-clicked button during combat
  const blurActiveButtonOnPlayKey = (e: KeyboardEvent) => {
    if (session.screen !== 'play') return;
    const active = document.activeElement as HTMLElement | null;
    if ((e.key === ' ' || e.key === 'Enter') && active && active.tagName === 'BUTTON') {
      e.preventDefault();
      active.blur();
    }
  };
  addEventListener('keydown', blurActiveButtonOnPlayKey, true);
  addEventListener('keyup', blurActiveButtonOnPlayKey, true);
  document.addEventListener(
    'click',
    (e) => {
      const b = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('button');
      if (b && e.detail > 0) setTimeout(() => b.blur(), 0);
    },
    true,
  );

  // Dash
  addEventListener('keydown', (e) => {
    if (isTypingTarget(e.target as FocusableLike | null)) return;
    if (e.key === ' ' || e.key === 'Shift') {
      e.preventDefault();
      startHeroDash();
    }
  });
  requireElement('dash').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    startHeroDash();
  });

  // Hold-to-attack button & keys
  const ab = requireElement('atkb');
  ab.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      ab.setPointerCapture(e.pointerId);
    } catch (_) {
      // ignore unsupported capture
    }
    attackInput.ids.add(e.pointerId);
    syncAttackButton();
  });
  const onAttackUp = (e: PointerEvent) => {
    attackInput.ids.delete(e.pointerId);
    syncAttackButton();
  };
  ab.addEventListener('pointerup', onAttackUp);
  ab.addEventListener('pointercancel', onAttackUp);
  ab.addEventListener('lostpointercapture', onAttackUp);
  ab.addEventListener('contextmenu', (e) => e.preventDefault());

  addEventListener('keydown', (e) => {
    if (isTypingTarget(e.target as FocusableLike | null)) return;
    const k = e.key.toLowerCase();
    if (k === 'j' || k === 'k' || (k === 'enter' && session.screen === 'play')) {
      attackInput.k = true;
      syncAttackButton();
    }
  });
  addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'j' || k === 'k' || k === 'enter') {
      attackInput.k = false;
      syncAttackButton();
    }
  });

  // Active skills Q / E / R
  (['sk1', 'sk2', 'sk3'] as const).forEach((id, i) => {
    const el = requireElement(id);
    el.dataset.key = 'QER'[i];
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      castActiveSkill(i);
    });
  });
  addEventListener('keydown', (e) => {
    if (isTypingTarget(e.target as FocusableLike | null)) return;
    const k = e.key.toLowerCase();
    if (k === 'q') castActiveSkill(0);
    if (k === 'e' && session.screen === 'play') castActiveSkill(1);
    if (k === 'r' && session.screen === 'play') castActiveSkill(2);
  });

  // Dual aim: a moving mouse aims at the cursor, a touch switches back to auto-aim (capture sees HUD buttons too)
  addEventListener('pointermove', trackAimPointer, true);
  addEventListener('pointerdown', trackAimPointer, true);

  // Canvas mouse attack (left) / dash (right), touch virtual joystick & minimap toggle
  const MOUSE_ATTACK_ID = -1;
  gameCanvas.addEventListener('contextmenu', (e) => e.preventDefault());
  gameCanvas.addEventListener('pointerdown', (e) => {
    if (session.screen === 'map') {
      session.screen = 'play';
      return;
    }
    if (session.screen !== 'play') return;
    if (currentRun.isExploration && view.minimapBounds) {
      const r = gameCanvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (
        x > view.minimapBounds.x &&
        x < view.minimapBounds.x + view.minimapBounds.w &&
        y > view.minimapBounds.y &&
        y < view.minimapBounds.y + view.minimapBounds.h
      ) {
        session.screen = 'map';
        resetInput();
        return;
      }
    }
    if (e.pointerType === 'mouse') {
      e.preventDefault();
      if (e.button === 2) {
        startHeroDash();
        return;
      }
      if (e.button === 0) {
        attackInput.ids.add(MOUSE_ATTACK_ID);
        syncAttackButton();
      }
      return;
    }
    virtualJoystick.on = true;
    virtualJoystick.id = e.pointerId;
    virtualJoystick.ox = virtualJoystick.x = e.clientX;
    virtualJoystick.oy = virtualJoystick.y = e.clientY;
    try {
      gameCanvas.setPointerCapture(e.pointerId);
    } catch (_) {
      // ignore unsupported capture
    }
  });
  gameCanvas.addEventListener('pointermove', (e) => {
    if (virtualJoystick.on && e.pointerId === virtualJoystick.id) {
      virtualJoystick.x = e.clientX;
      virtualJoystick.y = e.clientY;
    }
  });
  const onPointerRelease = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && attackInput.ids.has(MOUSE_ATTACK_ID) && (e.type !== 'pointerup' || e.button === 0 || e.buttons === 0)) {
      attackInput.ids.delete(MOUSE_ATTACK_ID);
      syncAttackButton();
    }
    releaseJoystick(e);
  };
  gameCanvas.addEventListener('pointerup', onPointerRelease);
  gameCanvas.addEventListener('pointercancel', onPointerRelease);
  gameCanvas.addEventListener('lostpointercapture', onPointerRelease);
  addEventListener('pointerup', onPointerRelease);
  addEventListener('pointercancel', onPointerRelease);
  addEventListener('blur', resetInput);

  // Pause overlay & run flow buttons
  document.querySelectorAll<HTMLButtonElement>('.ptabs button').forEach((b) => {
    b.onclick = () => {
      menuState.pauseStatsTab = b.dataset.p || 'st';
      renderPauseStatsPanel();
    };
  });
  setInterval(() => {
    try {
      if (session.screen === 'play' && requireElement('pause').classList.contains('show') && currentRun.player && menuState.pauseStatsTab === 'st') {
        renderPauseStatsPanel();
      }
    } catch (_) {
      // ignore transient render state
    }
  }, 700);

  requireElement('pbtn').onclick = togglePause;
  requireElement('bagbtn').onclick = toggleBag;
  requireElement('resume').onclick = togglePause;
  requireElement('quit').onclick = () => {
    if (isInLimbo()) {
      exitLimbo();
      return;
    }
    session.screen = 'play';
    showGameOverScreen();
  };
  requireElement('lobby').onclick = () => {
    if (isInLimbo()) {
      exitLimbo();
      return;
    }
    clearSavedRun();
    currentRun.player = null;
    session.screen = 'menu';
    requireElement('hud').style.display = 'none';
    currentRun.enemies = [];
    currentRun.projectiles = [];
    currentRun.enemyProjectiles = [];
    currentRun.pickups = [];
    showOverlay('menu');
    refreshMainMenu();
  };
  requireElement('next').onclick = nextPhase;
  requireElement('again').onclick = () => startRun();
  requireElement('tomenu').onclick = returnToMainMenu;
  requireElement('tomenu2').onclick = returnToMainMenu;
  requireElement('cont').onclick = continueRun;

  // Save run on background / tab close
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      resetInput();
      if (!isInLimbo() && (session.screen === 'play' || session.screen === 'levelup' || session.screen === 'pause')) persistRun();
    }
  });
  addEventListener('pagehide', () => {
    if (session.screen === 'play' || session.screen === 'levelup' || session.screen === 'pause') persistRun();
  });
}
