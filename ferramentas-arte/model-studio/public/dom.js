// Small DOM and network helpers shared by the Model Studio modules.

export const $ = (id) => document.getElementById(id);

/** Builds an element: `el('div', { className: 'x', dataset: { a: 1 } }, child, 'text')`. */
export function el(tag, properties = {}, ...children) {
  const element = document.createElement(tag);
  const { dataset, attributes, ...rest } = properties;
  Object.assign(element, rest);
  if (dataset) Object.assign(element.dataset, dataset);
  if (attributes) for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  element.append(...children.filter((child) => child !== null && child !== undefined && child !== false));
  return element;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/** An icon from the inline sprite in index.html. */
export function icon(name, className = 'icon') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(SVG_NS, 'use');
  use.setAttribute('href', `#i-${name}`);
  svg.append(use);
  return svg;
}

export function setIcon(svg, name) {
  svg?.querySelector('use')?.setAttribute('href', `#i-${name}`);
}

const TOAST_LIMIT = 3;

/** Stacked, self-dismissing notices; errors stay longer because they carry a recovery step. */
export function toast(message, isError = false) {
  const region = $('toastRegion');
  if (!region) return;
  const item = el('div', { className: `toast${isError ? ' error' : ''}`, attributes: { role: isError ? 'alert' : 'status' } },
    icon(isError ? 'alert' : 'check'), el('span', { textContent: message }));
  region.prepend(item);
  while (region.children.length > TOAST_LIMIT) region.lastElementChild.remove();
  const dismiss = () => {
    item.classList.add('leaving');
    setTimeout(() => item.remove(), 220);
  };
  let timer = setTimeout(dismiss, isError ? 9000 : 3800);
  // Hovering keeps the message readable; leaving restarts a short timer.
  item.addEventListener('pointerenter', () => clearTimeout(timer));
  item.addEventListener('pointerleave', () => { timer = setTimeout(dismiss, 2000); });
}

export async function api(path, options = {}) {
  const response = await fetch(path, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
  return data;
}

export function postJson(path, body) {
  return api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function shrinkImage(dataUrl, maxSide) {
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  const ratio = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
  if (ratio === 1) return dataUrl;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.naturalWidth * ratio);
  canvas.height = Math.round(image.naturalHeight * ratio);
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}

/** Click-to-pick plus drag-and-drop on a zone that wraps a hidden file input. */
export function wireDropzone(zone, input, onFiles) {
  if (!zone || !input) return;
  // The zone is a <label> around a hidden input: make it reachable and operable from the keyboard.
  zone.tabIndex = 0;
  zone.setAttribute('role', 'button');
  zone.addEventListener('keydown', (event) => {
    if (event.target !== zone || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    input.click();
  });
  input.addEventListener('change', () => {
    if (input.files.length) onFiles([...input.files]);
    input.value = '';
  });
  zone.addEventListener('dragover', (event) => { event.preventDefault(); zone.classList.add('over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('over'));
  zone.addEventListener('drop', (event) => {
    event.preventDefault();
    zone.classList.remove('over');
    if (event.dataTransfer.files.length) onFiles([...event.dataTransfer.files]);
  });
}

/** Arrow-key navigation for a group of radio-like buttons (roving tabindex). */
export function wireRovingGroup(container, itemSelector, onActivate) {
  container.addEventListener('keydown', (event) => {
    const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    if (!(event.key in keys) && event.key !== 'Home' && event.key !== 'End') return;
    const items = [...container.querySelectorAll(itemSelector)].filter((item) => !item.disabled && !item.closest('[hidden]'));
    const current = items.indexOf(document.activeElement);
    if (current < 0) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (current + keys[event.key] + items.length) % items.length;
    items[next].focus();
    onActivate(items[next]);
  });
}

export function syncRovingTabIndex(container, itemSelector, isActive) {
  const items = [...container.querySelectorAll(itemSelector)];
  const active = items.find(isActive) ?? items.find((item) => !item.disabled);
  for (const item of items) item.tabIndex = item === active ? 0 : -1;
}

export function isTypingTarget(target) {
  return Boolean(target?.closest?.('input, textarea, select, [contenteditable="true"]'));
}

export function downloadDataUrl(dataUrl, filename) {
  const link = el('a', { href: dataUrl, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
}

export function formatCount(value) {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('pt-BR');
}

export function formatDuration(milliseconds) {
  const seconds = Math.max(0, Math.round(milliseconds / 1000));
  const minutes = Math.floor(seconds / 60);
  return minutes ? `${minutes}m${String(seconds % 60).padStart(2, '0')}s` : `${seconds}s`;
}

/** Mirrors slugify() in server.mjs so the front end knows which folder a name maps to. */
export function slugify(name) {
  return String(name || 'model')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48) || 'model';
}
