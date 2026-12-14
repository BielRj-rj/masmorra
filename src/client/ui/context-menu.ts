/** Floating right-click context menu primitive with viewport clamping, dynamic transform-origin and keyboard navigation. */

import { escapeUserText } from './escape';

export interface ContextMenuHeader {
  title: string;
  subtitle?: string;
  badge?: string;
  /** Optional accent color for the header badge/title stripe. */
  accent?: string;
}

export interface ContextMenuItem {
  icon: string;
  label: string;
  hint?: string;
  disabled?: boolean;
  separatorBefore?: boolean;
  action: () => void;
}

export interface ClampedMenuPlacement {
  left: number;
  top: number;
  originX: 'left' | 'right';
  originY: 'top' | 'bottom';
}

/**
 * Places a context menu at (x, y) without overflowing the viewport.
 * Flips to the opposite side of the cursor when there isn't enough room, and
 * returns the transform-origin corner anchored to the click point.
 */
export function clampMenuPosition(
  x: number,
  y: number,
  menuW: number,
  menuH: number,
  viewW: number,
  viewH: number,
  pad = 8,
): ClampedMenuPlacement {
  const maxLeft = Math.max(pad, viewW - menuW - pad);
  const maxTop = Math.max(pad, viewH - menuH - pad);

  let left = x;
  let originX: 'left' | 'right' = 'left';
  if (x + menuW + pad > viewW && x - menuW >= pad) {
    left = x - menuW;
    originX = 'right';
  }
  left = Math.min(maxLeft, Math.max(pad, left));

  let top = y;
  let originY: 'top' | 'bottom' = 'top';
  if (y + menuH + pad > viewH && y - menuH >= pad) {
    top = y - menuH;
    originY = 'bottom';
  }
  top = Math.min(maxTop, Math.max(pad, top));

  return { left: Math.round(left), top: Math.round(top), originX, originY };
}

let menuEl: HTMLDivElement | null = null;
let openState = false;
let currentItems: ContextMenuItem[] = [];
let globalListenersAttached = false;

function ensureMenuElement(): HTMLDivElement {
  if (menuEl) return menuEl;
  const el = document.createElement('div');
  el.id = 'ctxmenu';
  el.className = 'ctxmenu';
  el.setAttribute('role', 'menu');
  el.tabIndex = -1;
  el.hidden = true;
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('button.ctx-item');
    if (!btn || btn.disabled) return;
    const idx = Number(btn.dataset.idx);
    const item = currentItems[idx];
    closeContextMenu();
    if (item) {
      try {
        item.action();
      } catch (err) {
        console.error(err);
      }
    }
  });
  el.addEventListener('keydown', (e) => {
    if (!openState) return;
    const buttons = [...el.querySelectorAll<HTMLButtonElement>('button.ctx-item:not(:disabled)')];
    if (!buttons.length) return;
    const active = document.activeElement as HTMLButtonElement | null;
    const cur = active ? buttons.indexOf(active) : -1;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      buttons[(cur + 1) % buttons.length].focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      buttons[(cur - 1 + buttons.length) % buttons.length].focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      buttons[0].focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      buttons[buttons.length - 1].focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeContextMenu();
    }
  });
  document.body.appendChild(el);
  menuEl = el;
  return el;
}

function ensureGlobalListeners(): void {
  if (globalListenersAttached) return;
  globalListenersAttached = true;

  // Capture-phase outside click closes the menu before canvas/HUD handlers fire
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!openState || !menuEl) return;
      if (menuEl.contains(e.target as Node)) return;
      closeContextMenu();
    },
    true,
  );
  addEventListener('resize', closeContextMenu);
  addEventListener('blur', closeContextMenu);
}

export function isContextMenuOpen(): boolean {
  return openState;
}

export function closeContextMenu(): void {
  if (!openState || !menuEl) return;
  openState = false;
  currentItems = [];
  menuEl.classList.remove('open');
  menuEl.hidden = true;
}

export function openContextMenu(
  clientX: number,
  clientY: number,
  header: ContextMenuHeader,
  items: ContextMenuItem[],
): void {
  if (!items.length) return;
  ensureGlobalListeners();
  const el = ensureMenuElement();
  currentItems = items;

  const badgeHtml = header.badge
    ? `<span class="ctx-badge"${header.accent ? ` style="color:${escapeUserText(header.accent)}"` : ''}>${escapeUserText(header.badge)}</span>`
    : '';
  const subtitleHtml = header.subtitle ? `<small class="ctx-sub">${escapeUserText(header.subtitle)}</small>` : '';
  const itemsHtml = items
    .map((item, idx) => {
      const sep = item.separatorBefore && idx > 0 ? '<div class="ctx-sep" role="separator"></div>' : '';
      const hint = item.hint ? `<span class="ctx-hint">${escapeUserText(item.hint)}</span>` : '';
      return (
        sep +
        `<button type="button" class="ctx-item" role="menuitem" data-idx="${idx}"${item.disabled ? ' disabled' : ''}>` +
        `<span class="ctx-ico" aria-hidden="true">${escapeUserText(item.icon)}</span>` +
        `<span class="ctx-lbl">${escapeUserText(item.label)}</span>` +
        hint +
        `</button>`
      );
    })
    .join('');

  el.setAttribute('aria-label', header.title);
  el.innerHTML =
    `<div class="ctx-head">` +
    `<div class="ctx-title-row"><b class="ctx-title">${escapeUserText(header.title)}</b>${badgeHtml}</div>` +
    subtitleHtml +
    `</div>` +
    `<div class="ctx-list">${itemsHtml}</div>`;

  // Measure layout dimensions (unaffected by scale(0.95) entrance transform), then clamp and animate in
  el.classList.remove('open');
  el.hidden = false;
  const pos = clampMenuPosition(
    clientX,
    clientY,
    el.offsetWidth || 216,
    el.offsetHeight || 180,
    window.innerWidth,
    window.innerHeight,
  );
  el.style.left = `${pos.left}px`;
  el.style.top = `${pos.top}px`;
  el.style.setProperty('--ctx-origin', `${pos.originX} ${pos.originY}`);
  // Force style flush so the scale/opacity entrance runs even when repositioning an open menu
  void el.offsetWidth;
  el.classList.add('open');
  openState = true;
  el.focus({ preventScroll: true });
}
