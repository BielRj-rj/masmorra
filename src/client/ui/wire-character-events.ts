/** Wires character creation/selection, attribute allocation modal and periodic skill/attribute badges. */

import { TAU } from '@shared/math';
import type { HeroClassId } from '@shared/types';
import { characterSlotPrice } from '../data/progression';
import { getAttributeAllocation, unspentAttributePoints } from '../game/attributes';
import { getClassSave } from '../game/character-save';
import { grantTesterGiftOnce } from '../game/characters';
import { persistSave } from '../game/save-storage';
import { session } from '../game/session';
import { drawHero } from '../render/hero-sprites';
import { drawLpcSprite } from '../render/lpc-sprites';
import { view } from '../render/view';
import { applyAttributeChangeToRun, closeAttributePanel, openAttributePanel, renderAttributePanel } from './attribute-panel';
import { renderClassChoices, renderSelectedClassInfo } from './character-create';
import { enterCharacter, openCharacterSelect, renderCharacterList } from './character-flow';
import { characterSelect, closeCharacterSelect } from './character-select';
import { requireElement } from './dom';
import { renderHeroPanel } from './hero-panel';
import { refreshAttributeBadge } from './notifications';
import { updateSkillButtons } from './skill-buttons';

export function wireCharacterEvents(): void {
  // Attribute point allocation (capture phase)
  document.addEventListener(
    'click',
    (e) => {
      const target = e.target as HTMLElement | null;
      const b = target?.closest<HTMLElement>('[data-at]');
      if (!b || !b.dataset.at) return;
      e.stopPropagation();
      if (unspentAttributePoints(session.heroClass) <= 0) return;
      const key = b.dataset.at;
      const alloc = getAttributeAllocation(session.heroClass) as Record<string, number>;
      alloc[key] = (alloc[key] || 0) + 1;
      applyAttributeChangeToRun(key);
      persistSave();
      try {
        renderHeroPanel();
      } catch (_) {
        // ignore if panel not mounted
      }
      try {
        renderAttributePanel();
      } catch (_) {
        // ignore if modal closed
      }
      refreshAttributeBadge();
    },
    true,
  );

  setInterval(refreshAttributeBadge, 1000);
  setInterval(() => {
    try {
      updateSkillButtons();
    } catch (_) {
      // ignore transient state
    }
  }, 300);

  requireElement('atx').onclick = closeAttributePanel;
  requireElement('atok').onclick = closeAttributePanel;
  requireElement('atHud').onclick = (e) => {
    e.stopPropagation();
    openAttributePanel();
  };
  requireElement('atTown').onclick = (e) => {
    e.stopPropagation();
    openAttributePanel();
  };

  // Walk-cycle preview animation in character selection modal
  setInterval(() => {
    try {
      if (requireElement('cc').classList.contains('on') && characterSelect.mode === 'select') {
        const c = (characterSelect.pickedClass || session.save.chars?.[0]?.cls) as HeroClassId | undefined;
        if (!c) return;
        const cv = requireElement<HTMLCanvasElement>('csbig');
        const g = cv.getContext('2d')!;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, 220, 220);
        g.imageSmoothingEnabled = false;
        g.fillStyle = 'rgba(0,0,0,.35)';
        g.beginPath();
        g.ellipse(110, 200, 46, 10, 0, 0, TAU);
        g.fill();
        const ox = view.ctx;
        view.ctx = g;
        g.save();
        g.translate(110, 204);
        const f = (((performance.now() / 120) | 0) % 8) + 1;
        if (!drawHero(c, 2, false, f, 3.1)) drawLpcSprite(c, 2, false, f, 3.1);
        g.restore();
        view.ctx = ox;
      }
    } catch (_) {
      // ignore canvas errors while hidden
    }
  }, 120);

  // Character creation & roster buttons
  requireElement('ccls').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-cc]');
    if (!b || b.disabled || !b.dataset.cc) return;
    characterSelect.selectedClass = b.dataset.cc as HeroClassId;
    renderClassChoices();
    renderSelectedClassInfo();
  });

  requireElement('ccgo').onclick = () => {
    const nameInput = requireElement<HTMLInputElement>('ccname');
    const note = requireElement('ccnote');
    const nm = (nameInput.value || '').replace(/\s+/g, ' ').trim().slice(0, 14);
    if (nm.length < 2) {
      note.textContent = 'Dê um nome ao seu herói (2 a 14 letras).';
      note.classList.add('err');
      nameInput.focus();
      return;
    }
    note.classList.remove('err');
    if (session.save.chars.some((h: { cls: HeroClassId }) => h.cls === characterSelect.selectedClass)) return;
    const n = session.save.chars.length;
    if (n > 0) {
      const pr = characterSlotPrice(n);
      const o = getClassSave(session.heroClass);
      if (o.coins < pr) {
        note.textContent = 'Moedas insuficientes.';
        return;
      }
      o.coins -= pr;
    }
    session.save.chars.push({ id: characterSelect.selectedClass, name: nm, cls: characterSelect.selectedClass });
    if (!session.save.gift1) {
      try {
        grantTesterGiftOnce();
      } catch (_) {
        // ignore
      }
    }
    persistSave();
    enterCharacter(characterSelect.selectedClass);
  };

  requireElement('ccback').onclick = () => {
    if (session.save.chars.length) openCharacterSelect('select');
    else closeCharacterSelect();
  };

  requireElement('chlist').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement | null)?.closest<HTMLElement>('.chc');
    if (!b) return;
    if (b.dataset.new) {
      openCharacterSelect('create');
      return;
    }
    if (b.dataset.pk) {
      characterSelect.pickedClass = b.dataset.pk as HeroClassId;
      renderCharacterList();
    }
  });

  requireElement('chgo').onclick = () => {
    if (characterSelect.pickedClass) enterCharacter(characterSelect.pickedClass);
  };
  requireElement('ccsw').onclick = () => openCharacterSelect('select');
}
