/** Client application entry point: preloads assets, restores local save, builds world data, wires UI/input/online and starts the loop. */

import type { HeroClassId } from '@shared/types';
import { initSoundEngineLifecycle } from '../audio/sound-engine';
import { onHeroDefeated } from '../combat/hero-defeat';
import { registerSubclassAbilities } from '../combat/subclass-abilities';
import { LPC_MANIFEST } from '../data/assets';
import { initLimboUi } from '../limbo/limbo-panel';
import { wireOnlineEvents } from '../net/wire-online-events';
import { gameContext } from '../render/game-canvas';
import { drawHero } from '../render/hero-sprites';
import { heroDrawers, PROCEDURAL_HERO_DRAWERS } from '../render/procedural-sprites';
import { loadedImages, spriteSheetState } from '../render/sprites';
import { view } from '../render/view';
import { resizeViewport } from '../render/viewport';
import { startBootScreen } from '../ui/boot-screen';
import { openCharacterSelect } from '../ui/character-flow';
import { showGameOverScreen } from '../ui/game-over';
import { refreshMainMenu } from '../ui/menu';
import { menuState } from '../ui/menu-state';
import { wireCharacterEvents } from '../ui/wire-character-events';
import { wireDialogueEvents } from '../ui/wire-dialogue-events';
import { wireMenuEvents } from '../ui/wire-menu-events';
import { renderWorldMap } from '../ui/world-map';
import { buildThemedFloorPatterns } from '../world/dungeon-floors';
import { buildCorridorLevel } from '../world/dungeon-generation';
import { initTownWorld } from '../world/town-bootstrap';
import { wireTownInput } from '../world/wire-town-input';
import { grantTesterGiftOnce, initCharacterRoster } from './characters';
import { currentRun } from './current-run';
import { runMainLoop } from './frame-loop';
import { session } from './session';
import { wireCombatInput } from './wire-combat-input';

function preloadLpcSprites(): void {
  const all = LPC_MANIFEST;
  let loadedCount = 0;
  window.__ldT = all.length;

  const finishIfAll = () => {
    if (++loadedCount === all.length) {
      spriteSheetState.allLoaded = true;
      try {
        buildThemedFloorPatterns();
      } catch (e) {
        console.error(e);
      }
      try {
        if (session.screen === 'menu') refreshMainMenu();
      } catch (_) {
        // ignore pre-init menu refresh
      }
    }
  };

  for (const k of all) {
    const im = new Image();
    im.onload = () => {
      loadedImages[k] = im;
      finishIfAll();
    };
    let retries = 0;
    im.onerror = () => {
      if (retries < 4) {
        retries++;
        setTimeout(() => {
          im.src = 'lpc/' + k + '.png?v=4&r=' + retries;
        }, 400 * retries);
        return;
      }
      console.error('lpc ' + k);
      finishIfAll();
    };
    im.src = 'lpc/' + k + '.png?v=4';
  }
}

function hydrateLocalSave(): void {
  try {
    const raw = localStorage.getItem('masmorra.v1');
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed) {
      session.save = Object.assign(session.save, parsed);
      session.save.up = Object.assign({ vida: 0, dano: 0, vel: 0, ima: 0 }, parsed.up);
    }
  } catch (_) {
    // ignore corrupted or unavailable localStorage
  }
  if (!session.save.cl) {
    session.save.cl = {
      mago: { coins: session.save.coins || 0, up: Object.assign({}, session.save.up), eq: {}, inv: [] },
    };
  }
  if (session.save.tod != null && Date.now() < (session.save.todU || 0)) {
    window.__hour = session.save.tod;
  }
}

function registerHeroSpriteDrawers(): void {
  for (const c of Object.keys(PROCEDURAL_HERO_DRAWERS) as HeroClassId[]) {
    heroDrawers[c] = (f, mov, t) => {
      view.ctx.save();
      view.ctx.translate(0, 13);
      const ok = drawHero(c, 2, false, 0, 0.72);
      view.ctx.restore();
      if (!ok) PROCEDURAL_HERO_DRAWERS[c](f, mov, t);
    };
  }
}

export function startGame(): void {
  view.ctx = gameContext;
  initSoundEngineLifecycle();
  onHeroDefeated(showGameOverScreen);

  preloadLpcSprites();

  addEventListener('resize', resizeViewport);
  addEventListener('resize', () => {
    if (session.screen === 'menu' && menuState.tab === 'mapa') setTimeout(renderWorldMap, 60);
  });
  resizeViewport();

  hydrateLocalSave();

  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x: number, y: number, w: number, h: number) {
      this.rect(x, y, w, h);
    };
  }

  registerSubclassAbilities();
  initTownWorld();
  registerHeroSpriteDrawers();

  buildCorridorLevel();
  view.camera.x = currentRun.levelMap.rooms[0].x + currentRun.levelMap.rooms[0].w / 2;
  view.camera.y = currentRun.levelMap.rooms[0].y + currentRun.levelMap.rooms[0].h / 2;

  wireCombatInput();
  wireMenuEvents();
  wireTownInput();
  wireDialogueEvents();
  wireCharacterEvents();
  initLimboUi();

  initCharacterRoster();
  try {
    grantTesterGiftOnce();
  } catch (e) {
    console.error(e);
  }
  if (session.save.lastCls && session.save.chars.some((h: { cls: HeroClassId }) => h.cls === session.save.lastCls)) {
    session.heroClass = session.save.lastCls;
  }
  refreshMainMenu();
  if (!session.save.chars.length) openCharacterSelect('create');
  else openCharacterSelect('select');

  requestAnimationFrame(runMainLoop);

  wireOnlineEvents();
  startBootScreen();
}
