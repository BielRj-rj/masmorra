/** DOM helpers shared by every screen. The set* helpers skip writes when the value did not change. */

/** Remembers the last value written, so repeated HUD updates do not touch the DOM. */
type WriteCachedElement = HTMLElement & { __v?: string; __h?: string; __w?: string };

export const getElement = <T extends HTMLElement = HTMLElement>(id: string): T | null =>
  document.getElementById(id) as T | null;

/** For elements that index.html always ships; a missing one is a markup bug, so fail loudly. */
export function requireElement<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id} in index.html`);
  return element as T;
}

export const setText = (element: WriteCachedElement, value: unknown) => {
  const text = String(value);
  if (element.__v !== text) {
    element.__v = text;
    element.textContent = text;
  }
};

export const setHtml = (element: WriteCachedElement, html: string) => {
  if (element.__h !== html) {
    element.__h = html;
    element.innerHTML = html;
  }
};

export const setWidth = (element: WriteCachedElement, percent: number) => {
  const width = Math.round(percent * 10) / 10 + '%';
  if (element.__w !== width) {
    element.__w = width;
    element.style.width = width;
  }
};
