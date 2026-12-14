/** Wires NPC dialogue interactions: quests, story pages, branching choices, service tabs and NPC shop/forge/trainer actions. */

import type { EquipSlot } from '@shared/types';
import { getSkillLoadout } from '../combat/active-skills';
import { findActiveSkill, SUBCLASSES_BY_CLASS, SUBCLASS_UNLOCK_LEVEL } from '../data/abilities';
import { RARITY_TIERS, CLASS_SLOT_NAMES, EQUIP_SLOTS } from '../data/items';
import { CHEST_TIERS, DAILY_QUESTS, FURNITURE_CATALOG, RARITY_PRICES } from '../data/progression';
import { addToInventory, getCharacterLevel, getClassSave, getCraftingMaterials } from '../game/character-save';
import { spendDungeonKey } from '../game/dungeon-keys';
import { forgeItems, itemSellPrice } from '../game/equipment';
import { hasFurniture } from '../game/furniture';
import { createItem, rollItemRarity } from '../game/item-factory';
import { currentNpcQuest, dailyQuestProgress, describeReward, getDailyQuestState, grantReward, questProgressKey } from '../game/npc-quests';
import { getQuestCounter } from '../game/quest-counters';
import { randomUnit } from '../game/random';
import { reputationDiscountFactor } from '../game/reputation';
import { startRun } from '../game/run-flow';
import { persistSave } from '../game/save-storage';
import { session, type RunMode } from '../game/session';
import { subclassChapters } from '../game/subclasses';
import { phasesInWorld } from '../game/world-progress';
import { TOWN_NPCS } from '../world/town-npcs';
import { showZoneTitle } from '../world/zone-map';
import { buyChest } from './chest-opening';
import { renderNpcDialogue } from './dialogue';
import { finishTypingLine, showStoryPage, typeDialogueLine } from './dialogue-box';
import { dialogueState } from './dialogue-state';
import { requireElement } from './dom';
import { itemUpgradeCost } from './equipment-panel';
import { selectHeroSubTab } from './hero-tabs';
import { refreshMainMenu, setTab } from './menu';
import { showTownToast } from './notifications';
import { renderMountButton, zaraDailyOffers } from './npc-services';
import { closeDialogue, renderTownHud } from './town-hud';

export function wireDialogueEvents(): void {
  requireElement('tdclose').onclick = closeDialogue;

  // Main dialogue backdrop, quick actions and quest claim buttons
  requireElement('tdlg').addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    if (target?.id === 'tdlg') {
      closeDialogue();
      return;
    }
    const a = target?.closest<HTMLElement>('[data-a]');
    if (a && dialogueState.npcId) {
      TOWN_NPCS[dialogueState.npcId].act?.[Number(a.dataset.a)]?.[1]();
      return;
    }
    const b = target?.closest<HTMLButtonElement>('[data-q]');
    if (!b || b.disabled) return;
    const q = b.dataset.q || '';
    const id = dialogueState.npcId;
    if (!id) return;
    if (id === 'capitao') {
      const D = getDailyQuestState();
      if (q === 'dall') {
        if (D.got.every((x) => x) && !D.all) {
          D.all = true;
          session.save.repCap = (session.save.repCap || 0) + 1;
          grantReward({ c: 300, k: [0, 1, 0] });
          showTownToast('Bônus do dia pego!');
        }
      } else {
        const i = Number(q.slice(1));
        if (!D.got[i] && dailyQuestProgress(i) >= DAILY_QUESTS[i].n) {
          D.got[i] = true;
          grantReward(DAILY_QUESTS[i].r);
          showTownToast('Recompensa: ' + describeReward(DAILY_QUESTS[i].r));
        }
      }
    } else {
      const { i, m } = currentNpcQuest(id);
      if (m && m.v() >= m.n) {
        session.save.qi[questProgressKey(id)] = i + 1;
        if (m.prog) {
          session.save.prog = session.save.prog || {};
          const ww = m.w || 1;
          session.save.prog[ww] = Math.max(session.save.prog[ww] || 0, m.prog);
          if (m.prog >= phasesInWorld(ww) && ww < 10 && (session.save.mundo || 1) < ww + 1) session.save.mundo = ww + 1;
        }
        grantReward(m.r);
        showTownToast('Recompensa: ' + describeReward(m.r));
      }
    }
    persistSave();
    renderNpcDialogue();
    renderTownHud();
  });

  // Branching choice & story advance buttons (capture phase, matching original order)
  requireElement('tdact').addEventListener(
    'click',
    (e) => {
      const b = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-ch]');
      if (!b || !dialogueState.story?.choices) return;
      e.stopPropagation();
      const f = dialogueState.story.choices[Number(b.dataset.ch)][1];
      dialogueState.story = null;
      requireElement('tdlg').classList.remove('on');
      f();
    },
    true,
  );

  requireElement('tdact').addEventListener(
    'click',
    (e) => {
      if (!(e.target as HTMLElement | null)?.closest('[data-s]') || !dialogueState.story) return;
      e.stopPropagation();
      if (e.isTrusted !== false && finishTypingLine()) return;
      dialogueState.story.i++;
      if (dialogueState.story.i < dialogueState.story.pages.length) {
        showStoryPage();
        return;
      }
      const d = dialogueState.story.done;
      dialogueState.story = null;
      requireElement('tdlg').classList.remove('on');
      if (d) d();
    },
    true,
  );

  // Service tabs
  requireElement('tdtabs').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-tb]');
    if (!b || !b.dataset.tb) return;
    dialogueState.tab = b.dataset.tb;
    renderNpcDialogue();
  });

  // NPC service actions (forge, Zara shop, chests, mount, ores, subclasses, skills, furniture, modes)
  requireElement('tdq').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-sv]');
    if (!b || b.disabled) return;
    const o = getClassSave();
    const a = b.dataset.sv;

    if (a === 'forge' && b.dataset.k) {
      const ni = forgeItems(b.dataset.k);
      if (ni) {
        typeDialogueLine(
          ['Pronto! Saiu quentinho da bigorna.', 'Isso sim é trabalho de ferreiro!', 'Ficou bonito, hein? Cuidado que corta.'][(Math.random() * 3) | 0],
        );
        showTownToast(`🔥 Novo: ${CLASS_SLOT_NAMES[session.heroClass][ni.s]} ${RARITY_TIERS[ni.c][0]}`);
      }
    }
    if (a === 'sell') {
      const L = o.inv.filter((i) => i.c === 0 && !Object.values(o.eq).includes(i.u));
      o.inv = o.inv.filter((i) => !L.includes(i));
      o.coins += L.length * 8;
      typeDialogueLine('Ferro velho também vale alguma coisa. Toma aqui.');
    }
    if (a === 'up') {
      const it = o.inv.find((i) => i.u === b.dataset.u);
      if (it) {
        const cost = itemUpgradeCost(it);
        if (it.p < 5 && o.coins >= cost) {
          o.coins -= cost;
          it.p++;
          typeDialogueLine(`+${it.p}! Bati até brilhar.`);
        }
      }
    }
    if (a === 'bau') {
      const i = Number(b.dataset.i);
      closeDialogue();
      buyChest(i, Math.round(CHEST_TIERS[i][1] * reputationDiscountFactor('mercador')));
      return;
    }
    if (a === 'buymt' && o.coins >= 1500) {
      o.coins -= 1500;
      session.save.mount = 1;
      session.save.mountOn = 1;
      typeDialogueLine('Esse tapete é do oriente! Voa baixinho, mas voa rápido.');
      showTownToast('🧞 Tapete voador comprado!');
      renderMountButton();
    }
    if (a === 'mt') {
      session.save.mountOn = session.save.mountOn ? 0 : 1;
      renderMountButton();
    }
    if (a === 'sellore') {
      const M = getCraftingMaterials();
      o.coins += M.ore * 8;
      M.ore = 0;
      typeDialogueLine('Negócio fechado! Volta com mais.');
    }
    if (a === 'sellgem') {
      const M = getCraftingMaterials();
      o.coins += M.gem * 40;
      M.gem = 0;
      typeDialogueLine('Cristais lindos! Pago bem.');
    }
    if (a === 'forge1' || a === 'forge2') {
      const M = getCraftingMaterials();
      const hi = a === 'forge2';
      if (M.ore >= (hi ? 25 : 10) && (!hi || M.gem >= 3)) {
        M.ore -= hi ? 25 : 10;
        if (hi) M.gem -= 3;
        const it = createItem(EQUIP_SLOTS[(randomUnit() * 3) | 0], hi ? Math.max(2, rollItemRarity(2)) : Math.max(1, rollItemRarity(1)));
        if (addToInventory(it)) {
          typeDialogueLine('Saiu da bigorna agora! Material de primeira.');
          showTownToast(`⚒ ${CLASS_SLOT_NAMES[session.heroClass][it.s]} ${RARITY_TIERS[it.c][0]}`);
        }
      }
    }
    if (a === 'subpick') {
      const d = SUBCLASSES_BY_CLASS[session.heroClass].find((x) => x.id === b.dataset.k);
      if (d && !o.sub && getCharacterLevel(session.heroClass) >= SUBCLASS_UNLOCK_LEVEL) {
        o.sub = { id: d.id, st: 'quest', ch: 0, b: getQuestCounter(subclassChapters(d)[0].k) };
        typeDialogueLine(`O caminho do ${d.n}! São 5 capítulos. ${subclassChapters(d)[0].s}`);
        showTownToast('📜 ' + subclassChapters(d)[0].t);
      }
    }
    if (a === 'subok') {
      const d = SUBCLASSES_BY_CLASS[session.heroClass].find((x) => x.id === o.sub?.id);
      const C = d ? subclassChapters(d) : [];
      const cc = C[o.sub ? o.sub.ch || 0 : 0];
      if (d && o.sub && o.sub.st === 'quest' && cc && getQuestCounter(cc.k) - o.sub.b >= cc.n && (o.sub.ch || 0) < C.length - 1) {
        o.sub.ch = (o.sub.ch || 0) + 1;
        o.sub.b = getQuestCounter(C[o.sub.ch].k);
        typeDialogueLine(C[o.sub.ch].s);
        showTownToast('📜 ' + C[o.sub.ch].t);
      } else if (d && o.sub && o.sub.st === 'quest' && cc && getQuestCounter(cc.k) - o.sub.b >= cc.n) {
        o.sub.st = 'done';
        typeDialogueLine(`De hoje em diante você é ${d.n}. Sua arma agora é: ${d.w}.`);
        showZoneTitle(`⚔ ${d.n} ⚔`);
        showTownToast(`Nova arma: ${d.w}`);
      }
    }
    if (a === 'skbuy' && b.dataset.k) {
      const d = findActiveSkill(b.dataset.k);
      const so = getSkillLoadout();
      if (d && !so.own.includes(d[0]) && o.coins >= d[5] && getCharacterLevel(session.heroClass) >= d[6]) {
        o.coins -= d[5];
        so.own.push(d[0]);
        const fr = so.eq.indexOf(null);
        if (fr >= 0) so.eq[fr] = d[0];
        typeDialogueLine(`${d[1]}! Use com sabedoria.`);
        showTownToast(`${d[2]} Nova habilidade: ${d[1]}`);
      }
    }
    if (a === 'skeq' && b.dataset.k) {
      const so = getSkillLoadout();
      const k2 = b.dataset.k;
      const fr = so.eq.indexOf(null);
      if (fr >= 0) so.eq[fr] = k2;
      else {
        so.eq[2] = so.eq[1];
        so.eq[1] = so.eq[0];
        so.eq[0] = k2;
      }
    }
    if (a === 'skun' && b.dataset.k) {
      const so = getSkillLoadout();
      const i = so.eq.indexOf(b.dataset.k);
      if (i >= 0 && so.eq.filter(Boolean).length > 1) so.eq[i] = null;
    }
    if (a === 'zbuy') {
      const Z = zaraDailyOffers();
      const x = Z.L[Number(b.dataset.i)];
      const pr = Math.round(RARITY_PRICES[x.it.c] * reputationDiscountFactor('mercador'));
      if (!x.sold && o.coins >= pr) {
        if (addToInventory(x.it)) {
          o.coins -= pr;
          x.sold = 1;
          typeDialogueLine('Ótima escolha! Já tá na sua mochila.');
          showTownToast(`🛒 ${CLASS_SLOT_NAMES[session.heroClass][x.it.s as EquipSlot]} ${RARITY_TIERS[x.it.c][0]}`);
        } else {
          typeDialogueLine('Sua mochila tá cheia, herói!');
        }
      }
    }
    if (a === 'zsell') {
      const it = o.inv.find((i) => i.u === b.dataset.u);
      if (it && !Object.values(o.eq).includes(it.u)) {
        o.inv = o.inv.filter((i) => i !== it);
        o.coins += itemSellPrice(it);
        typeDialogueLine(['Negócio fechado!', 'Isso eu revendo fácil.', 'Pago bem por coisa boa.'][(Math.random() * 3) | 0]);
      }
    }
    if (a === 'furn') {
      const F = FURNITURE_CATALOG.find((f) => f[0] === b.dataset.k);
      if (F) {
        const pr = Math.round(F[2] * reputationDiscountFactor('mercador'));
        if (!hasFurniture(F[0]) && o.coins >= pr) {
          o.coins -= pr;
          session.save.furn = session.save.furn || {};
          session.save.furn[F[0]] = 1;
          typeDialogueLine('Vou mandar entregar na sua casa hoje mesmo!');
          showTownToast(`🏠 ${F[1]} foi pra sua casa`);
        }
      }
    }
    if (a === 'msm' && b.dataset.m) {
      const m = b.dataset.m;
      const mode = (m.startsWith('boss') ? 'boss' : m) as RunMode;
      const bb = m === 'boss5' ? 5 : m === 'boss10' ? 10 : 0;
      if (mode !== 'inf' && !spendDungeonKey()) return;
      closeDialogue();
      startRun(mode, bb);
      return;
    }
    if (a === 'go' && b.dataset.t) {
      closeDialogue();
      const t2 = b.dataset.t;
      setTab(t2 === 'tal' ? 'heroi' : t2);
      if (t2 === 'tal') selectHeroSubTab('tal');
      return;
    }

    persistSave();
    refreshMainMenu();
    renderNpcDialogue();
  });

  // Clicking the speech bubble finishes typing or advances story page
  const advanceSpeech = () => {
    if (finishTypingLine()) return;
    if (dialogueState.story) {
      requireElement('tdact').querySelector<HTMLElement>('[data-s]')?.click();
    }
  };
  requireElement('tdsay').onclick = advanceSpeech;

  // Enter / Space advances NPC story dialogue when no interactive control owns the key
  addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const dlg = requireElement('tdlg');
    if (!dlg.classList.contains('on')) return;
    const active = document.activeElement as HTMLElement | null;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'BUTTON')) return;
    if (!dialogueState.story && !dialogueState.typewriterTimer) return;
    e.preventDefault();
    advanceSpeech();
  });
}
