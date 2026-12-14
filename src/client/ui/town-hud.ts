/** Town HUD bar (active quest tracker, clickable reward shortcut, anti-flicker DOM patcher) and closing NPC dialogue overlays. */

import { TUTORIAL_STEP_HINTS, WORLD_THEMES } from '../data/story';
import { currentNpcQuest, hasQuestReady } from '../game/npc-quests';
import { session } from '../game/session';
import { isTutorialActive, tutorialStep } from '../game/tutorial';
import { tutorialTarget } from '../game/tutorial-flow';
import { bestPhaseReached } from '../game/world-progress';
import { currentZoneQuests } from '../game/zone-quests';
import { hubLocation } from '../world/hub-location';
import { TOWN_DOORS } from '../world/town-layout';
import { isTownBlocked, TOWN_NPCS } from '../world/town-npcs';
import { townHero, townInput } from '../world/town-state';
import { dialogueState } from './dialogue-state';
import { getElement, requireElement } from './dom';
import { renderMountButton } from './npc-services';
import { questTrackerHtml, renderContinueButton } from './quest-cards';

let lastQuestHtml = '';

export function closeDialogue(): void {
  requireElement('tdlg').classList.remove('on');
  dialogueState.npcId = null;
  renderTownHud();
}

/** Walks the hero straight to the given town NPC and opens their dialogue (optionally on a specific tab) upon arrival. */
export function walkToNpc(id: string, tab?: string): void {
  const N = TOWN_NPCS[id];
  if (!N) return;
  let tx = N.x;
  let ty = N.y + 46;
  if (isTownBlocked(tx, ty)) {
    const a = Math.atan2(townHero.y - N.y, townHero.x - N.x);
    tx = N.x + Math.cos(a) * 44;
    ty = N.y + Math.max(12, Math.sin(a) * 44);
  }
  townHero.gm = false;
  townHero.tx = tx;
  townHero.ty = ty;
  townInput.pendingAction = tab ? { k: 'npc', id, tab } : { k: 'npc', id };
}

function rewardNoticeHtml(readyIds: string[]): string {
  const shortName = (id: string) => TOWN_NPCS[id].n.split(' ').slice(-1)[0];
  const sorted = readyIds
    .map((id): [string, number] => [id, Math.hypot(TOWN_NPCS[id].x - townHero.x, TOWN_NPCS[id].y - townHero.y)])
    .sort((a, b) => a[1] - b[1]);
  const near = sorted[0][0];
  const N = TOWN_NPCS[near];
  const names = readyIds.map(shortName);
  const lst = names.length > 1 ? names.slice(0, -1).join(', ') + ' e ' + names[names.length - 1] : names[0];
  const a = (Math.atan2(N.y + 40 - townHero.y, N.x - townHero.x) * 180) / Math.PI;
  const d = Math.round(sorted[0][1] / 10);
  return `<button type="button" class="qrw2" data-go-npc="${near}"><div class="rwi">🎁</div><div class="rwt"><small>${readyIds.length > 1 ? readyIds.length + ' MISSÕES COMPLETAS' : 'MISSÃO COMPLETA'}</small><b>Pegue sua recompensa com ${lst}</b><em>Toque aqui pra ir até ${shortName(near)}</em></div><span class="qdir">${d > 9 ? `<i style="transform:rotate(${a.toFixed(0)}deg)">➤</i>${d} m` : 'aqui!'}</span></button>`;
}

/** Updates #tquest in-place when only the directional arrow or progress bar changed, preventing card entrance re-animation flicker. */
function updateQuestTrackerHtml(html: string): void {
  const el = getElement('tquest');
  if (!el || lastQuestHtml === html) return;
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  const keyOf = (root: Element) =>
    [...root.querySelectorAll('.qtx b,.qrw,.qtx small,.rwt b')].map((node) => node.textContent).join('|');
  if (lastQuestHtml && keyOf(tmp) === keyOf(el) && tmp.children.length === el.children.length) {
    for (const sel of ['.qcard .qdir', '.qbar', '.qrw2 .qdir']) {
      const a = el.querySelector(sel);
      const b = tmp.querySelector(sel);
      if (a && b) {
        if (a.outerHTML !== b.outerHTML) a.replaceWith(b);
      } else if (a) {
        a.remove();
      } else if (b) {
        el.querySelector('.qcard')?.appendChild(b);
      }
    }
  } else {
    el.innerHTML = html;
  }
  lastQuestHtml = html;
}

export function renderTownHud(): void {
  try {
    renderMountButton();
    renderContinueButton();
    if (hubLocation.room) {
      updateQuestTrackerHtml(questTrackerHtml('🏠', 'Você está em', TOWN_DOORS[hubLocation.room.k].n, 0, 0, 'blue', null, 'saia pela porta de baixo'));
      return;
    }
    if (hubLocation.zone) {
      const b = bestPhaseReached(hubLocation.zone.w);
      if (hubLocation.zone.gate) {
        session.save.qi = session.save.qi || {};
        const L = currentZoneQuests();
        const m = L[session.save.qi['zona1'] || 0];
        updateQuestTrackerHtml(m ? `<b>📜 ${m.t}</b>${Math.min(m.v(), m.n)}/${m.n} · fale com o Kiro` : '<b>📍 Mundo 1 libertado!</b>');
        return;
      }
      updateQuestTrackerHtml(`<b>📍 ${WORLD_THEMES[hubLocation.zone.w][0]}</b>fase ${Math.min(b, hubLocation.zone.n)}/${hubLocation.zone.n} · volte pelo portal azul`);
      return;
    }
    const { m } = currentNpcQuest('rei');
    const readyIds: string[] = [];
    for (const id in TOWN_NPCS) if (hasQuestReady(id)) readyIds.push(id);
    updateQuestTrackerHtml(
      (isTutorialActive() && tutorialStep() > 0
        ? questTrackerHtml('📜', 'Tutorial', TUTORIAL_STEP_HINTS[tutorialStep()], tutorialStep() - 1, 5, 'gold', tutorialTarget())
        : m
          ? questTrackerHtml('👑', 'Missão principal', m.t, Math.min(m.v(), m.n), m.n, 'violet')
          : questTrackerHtml('🏆', 'Reino', 'Reino libertado!', 1, 1, 'green')) +
        (readyIds.length ? rewardNoticeHtml(readyIds) : ''),
    );
    const nb = document.querySelector<HTMLElement>('#nav [data-t="mapa"]');
    if (nb) {
      let d = nb.querySelector<HTMLElement>('.ndot');
      if (!d) {
        d = document.createElement('i');
        d.className = 'ndot';
        nb.appendChild(d);
      }
      d.hidden = readyIds.length === 0;
      if (getComputedStyle(nb).position === 'static') nb.style.position = 'relative';
    }
  } catch (e) {
    console.error(e);
  }
}
