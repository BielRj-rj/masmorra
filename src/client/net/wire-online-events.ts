/** Wires online mode: server health pings, debounced cloud save sync, auth form, WS presence, chat and social panel. */

import type { AccountRole } from '@shared/types';
import type { SaveData } from '../game/legacy-types';
import { CLASS_NAMES } from '../data/classes';
import { getCharacterLevel } from '../game/character-save';
import { currentCharacter } from '../game/characters';
import { currentRun } from '../game/current-run';
import { onSavePersisted } from '../game/save-storage';
import { session } from '../game/session';
import { renderChatFeed, renderChatLog, sendChatInput } from '../ui/chat';
import { requireElement } from '../ui/dom';
import { showLoginForm } from '../ui/login';
import { menuState } from '../ui/menu-state';
import { refreshClanList } from '../ui/social-panel';
import { hubLocation } from '../world/hub-location';
import { townHero } from '../world/town-state';
import { completeLogin, submitLoginForm } from './auth-flow';
import { netSession } from './net-session';
import { callServerApi, pingServer, pushSaveToServer } from './server-api';
import { sendSocketMessage } from './socket';

/** Stable presence key for online players sharing the same world/run instance. */
export function currentOnlineRunLocation(): string {
  try {
    return (
      'run:' +
      session.mode +
      ':' +
      session.world +
      (session.mode === 'open' ? '' : ':' + currentRun.phase + ':' + ((currentRun.levelMap && currentRun.levelMap.seed) || 0))
    );
  } catch (_) {
    return 'run';
  }
}

export function wireOnlineEvents(): void {
  setInterval(() => {
    if (netSession.on) pingServer();
  }, 60000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && netSession.on) {
      try {
        pingServer();
      } catch (_) {
        // ignore network hiccup
      }
    }
  });

  onSavePersisted(() => {
    if (netSession.on && netSession.token) {
      if (netSession.st != null) clearTimeout(netSession.st);
      netSession.st = setTimeout(pushSaveToServer, 1500);
    }
  });
  addEventListener('pagehide', () => {
    if (netSession.token) pushSaveToServer();
  });

  // Login / registration form
  requireElement('lgin').onclick = () => submitLoginForm(false);
  requireElement('lgnew').onclick = () => submitLoginForm(true);
  requireElement('lgp').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitLoginForm(false);
  });

  window.netAfterBoot = async () => {
    if (!netSession.on) return;
    let t: string | null = null;
    try {
      t = localStorage.getItem('masmorra.tok');
    } catch (_) {
      // storage disabled
    }
    if (t) {
      netSession.token = t;
      try {
        const j = (await callServerApi('/api/me')) as { user: string; role: AccountRole; save: SaveData | null };
        completeLogin({ token: t, user: j.user, role: j.role ?? 'player', save: j.save });
        return;
      } catch (_) {
        netSession.token = null;
      }
    }
    showLoginForm();
  };

  pingServer().then((ok) => {
    netSession.on = ok;
    if (ok) document.body.classList.add('online');
  });

  // Realtime town & world run presence broadcast
  setInterval(() => {
    if (!netSession.ws || netSession.ws.readyState !== 1 || !session.heroClass || !session.save.chars || !session.save.chars.length) return;
    const town =
      session.screen !== 'play' &&
      menuState.tab === 'mapa' &&
      !hubLocation.room &&
      !hubLocation.zone &&
      !requireElement('cc').classList.contains('on');
    const h = currentCharacter();
    const p = currentRun.player;
    const inRun = Boolean(p && (session.screen === 'play' || session.screen === 'clear' || session.screen === 'levelup'));
    sendSocketMessage(
      inRun
        ? {
            t: 'pos',
            x: Math.round(p.x),
            y: Math.round(p.y),
            dir: p.ldir != null ? p.ldir : 2,
            mv: Boolean(p.moving),
            cls: session.heroClass,
            name: h ? h.name : CLASS_NAMES[session.heroClass],
            lv: getCharacterLevel(session.heroClass),
            where: currentOnlineRunLocation(),
            w: session.world,
          }
        : {
            t: 'pos',
            x: Math.round(townHero.x),
            y: Math.round(townHero.y),
            dir: townHero.dir | 0,
            mv: Boolean(town && townHero.mv),
            cls: session.heroClass,
            name: h ? h.name : CLASS_NAMES[session.heroClass],
            lv: getCharacterLevel(session.heroClass),
            where: town ? 'town' : 'menu',
            w: session.world,
          },
    );
  }, 200);

  // Chat
  setInterval(renderChatFeed, 1500);
  requireElement('chsend').onclick = sendChatInput;
  requireElement('chin').addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') sendChatInput();
  });
  document.querySelectorAll<HTMLElement>('#chatp [data-ch]').forEach((b) => {
    b.onclick = () => {
      if (b.dataset.ch) {
        netSession.ch = b.dataset.ch;
        renderChatLog();
      }
    };
  });
  requireElement('nbChat').onclick = (e) => {
    e.stopPropagation();
    requireElement('socp').classList.remove('on');
    requireElement('chatp').classList.toggle('on');
    renderChatLog();
    if (requireElement('chatp').classList.contains('on')) {
      setTimeout(() => requireElement('chin').focus(), 50);
    }
  };
  requireElement('chx').onclick = () => requireElement('chatp').classList.remove('on');

  // Social / party / clan panel
  requireElement('nbSoc').onclick = (e) => {
    e.stopPropagation();
    requireElement('chatp').classList.remove('on');
    const opened = requireElement('socp').classList.toggle('on');
    if (opened) refreshClanList();
  };
  requireElement('socx').onclick = () => requireElement('socp').classList.remove('on');

  // Show/hide online HUD bar & chat feed when in town
  setInterval(() => {
    const show = Boolean(
      netSession.token && session.screen !== 'play' && menuState.tab === 'mapa' && !requireElement('cc').classList.contains('on'),
    );
    requireElement('netbar').hidden = !show;
    requireElement('chfeed').hidden = !show;
  }, 500);
}
