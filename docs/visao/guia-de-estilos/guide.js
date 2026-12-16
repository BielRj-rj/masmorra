"use strict";

const catalog = window.SPRITE_CATALOG;
const guide = window.GUIDE;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const ATTACK_HOLD_SECONDS = 0.35; // pause after a one-shot attack before it plays again
const STORAGE_KEY = "masmorra.styleGuide.v1";

/* ---------- Images ---------- */

const imageCache = new Map();
/** Resolves on `load` (decode() alone can reject spuriously when many images load at once); retries once. */
function loadImage(src, attemptsLeft = 2) {
  if (!imageCache.has(src)) {
    const loading = new Promise((resolve) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = src;
    }).then((image) => {
      if (image || attemptsLeft <= 1) return image;
      imageCache.delete(src);
      return loadImage(src, attemptsLeft - 1);
    });
    imageCache.set(src, loading);
  }
  return imageCache.get(src);
}

/* ---------- Scene backdrops ---------- */

const SILHOUETTES = {
  castle: `<path d="M0 210 Q80 170 160 196 T320 186 T400 198 V300 H0Z" opacity=".55"/>
    <g opacity=".8"><rect x="250" y="120" width="18" height="70"/><rect x="292" y="104" width="22" height="86"/><rect x="268" y="140" width="24" height="50"/>
    <path d="M247 120 l12-20 12 20Z M289 104 l14-24 14 24Z"/><rect x="330" y="132" width="16" height="58"/><path d="M327 132 l11-18 11 18Z"/></g>
    <path d="M0 230 Q120 200 230 222 T400 214 V300 H0Z"/>`,
  cathedral: `<g opacity=".55"><path d="M40 210 V120 l14-50 14 50 V210Z M300 210 V96 l18-70 18 70 V210Z M352 210 V140 l10-36 10 36 V210Z"/></g>
    <path d="M90 214 V140 l30-60 30 60 V214Z M150 214 V160 h60 V214Z M210 214 V118 l22-74 22 74 V214Z" /><path d="M0 222 H400 V300 H0Z"/>`,
  columns: `<circle cx="300" cy="86" r="34" fill="#fffbe9" opacity=".75"/>
    <g opacity=".6"><path d="M40 112 L130 84 L220 112Z"/><rect x="48" y="112" width="164" height="10"/>
    <rect x="58" y="122" width="14" height="92"/><rect x="98" y="122" width="14" height="92"/><rect x="148" y="122" width="14" height="92"/><rect x="188" y="122" width="14" height="60"/></g>
    <rect x="300" y="150" width="14" height="64" opacity=".45"/><rect x="336" y="170" width="14" height="44" opacity=".35"/><path d="M0 214 H400 V300 H0Z"/>`,
  mushrooms: `<g opacity=".5"><path d="M30 214 V150 h10 V214Z"/><ellipse cx="35" cy="150" rx="40" ry="20"/><path d="M330 214 V130 h12 V214Z"/><ellipse cx="336" cy="128" rx="52" ry="24"/></g>
    <ellipse cx="35" cy="156" rx="28" ry="5" fill="#9dff7a" opacity=".35"/><ellipse cx="336" cy="136" rx="38" ry="6" fill="#c08aff" opacity=".35"/>
    <path d="M250 214 V176 h8 V214Z"/><ellipse cx="254" cy="176" rx="24" ry="12"/><path d="M0 216 Q200 200 400 216 V300 H0Z"/>`,
  pines: `<path d="M0 200 L70 110 L130 170 L200 90 L290 180 L340 130 L400 190 V300 H0Z" opacity=".45"/>
    <g><path d="M40 222 l22-60 22 60Z M70 222 l16-44 16 44Z M300 222 l26-74 26 74Z M340 222 l18-50 18 50Z"/></g><path d="M0 220 H400 V300 H0Z"/>`,
  gears: `<g fill="none" stroke-linecap="butt" opacity=".55"><circle cx="70" cy="120" r="44" stroke-width="16" stroke-dasharray="10 9"/><circle cx="70" cy="120" r="30" stroke-width="10"/>
    <circle cx="330" cy="96" r="58" stroke-width="18" stroke-dasharray="12 10"/><circle cx="330" cy="96" r="40" stroke-width="10"/></g>
    <rect x="150" y="60" width="10" height="160" opacity=".5"/><rect x="150" y="60" width="120" height="10" opacity=".5"/>
    <circle cx="210" cy="118" r="7" fill="#3dffd0" opacity=".6"/><path d="M0 218 H400 V300 H0Z"/>`,
  city: `<g opacity=".7"><rect x="0" y="90" width="46" height="130"/><rect x="52" y="60" width="40" height="160"/><rect x="300" y="50" width="52" height="170"/><rect x="356" y="100" width="44" height="120"/></g>
    <g><rect x="18" y="130" width="60" height="90"/><rect x="96" y="104" width="34" height="116"/><rect x="270" y="120" width="40" height="100"/><rect x="330" y="140" width="50" height="80"/></g>
    <g fill="#ff2a6d" opacity=".85"><rect x="100" y="116" width="26" height="4"/><rect x="274" y="134" width="4" height="40"/></g>
    <g fill="#00f0ff" opacity=".75"><rect x="24" y="140" width="10" height="3"/><rect x="40" y="152" width="10" height="3"/><rect x="336" y="150" width="34" height="3"/><rect x="60" y="80" width="6" height="3"/><rect x="310" y="70" width="6" height="3"/></g>
    <path d="M0 220 H400 V300 H0Z"/>`,
  synth: `<defs><linearGradient id="synth-sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe76a"/><stop offset="1" stop-color="#ff3d8a"/></linearGradient></defs>
    <circle cx="200" cy="168" r="70" fill="url(#synth-sun)"/>
    <g fill="#3a0f5a"><rect x="120" y="170" width="160" height="4"/><rect x="120" y="184" width="160" height="6"/><rect x="120" y="200" width="160" height="8"/></g>
    <path d="M0 214 L50 170 L90 196 L140 150 L190 214Z M220 214 L270 160 L310 190 L350 150 L400 200 V214Z" fill="#1a0a3a" stroke="#ff4fd8" stroke-width="1.5"/>`,
  solar: `<circle cx="80" cy="70" r="26" fill="#fff6c8" opacity=".8"/>
    <g opacity=".55"><rect x="250" y="70" width="34" height="150" rx="4"/><rect x="300" y="100" width="40" height="120" rx="4"/></g>
    <g fill="#4f9a5e" opacity=".9"><circle cx="267" cy="70" r="20"/><circle cx="320" cy="100" r="22"/><circle cx="252" cy="120" r="10"/><circle cx="340" cy="140" r="12"/></g>
    <g stroke="#e8f2e0" stroke-width="3" opacity=".8"><path d="M150 214 V120"/><path d="M150 120 l-18 -26 M150 120 l30 4 M150 120 l-10 30"/></g>
    <path d="M0 214 Q200 198 400 214 V300 H0Z"/>`,
  ruins: `<g opacity=".55"><path d="M20 214 V120 l14 -10 10 20 16 -26 V214Z"/><path d="M290 214 V90 l20 14 8 -18 26 30 V214Z"/></g>
    <path d="M90 214 V150 l12 8 14 -16 10 20 V214Z"/><path d="M330 214 V160 l18 -8 V214Z"/>
    <path d="M210 214 L236 96 l4 1 L216 214Z"/><path d="M0 218 Q200 206 400 218 V300 H0Z"/>`,
  orbit: `<circle cx="290" cy="96" r="54" fill="#4a5aa0" opacity=".85"/><ellipse cx="290" cy="96" rx="90" ry="16" fill="none" stroke="#9ab0ff" stroke-width="3" opacity=".7" transform="rotate(-14 290 96)"/>
    <circle cx="90" cy="60" r="10" fill="#c8d0e8" opacity=".8"/>
    <g opacity=".7"><rect x="40" y="150" width="90" height="10"/><rect x="80" y="130" width="10" height="50"/><rect x="20" y="146" width="20" height="18"/><rect x="130" y="146" width="20" height="18"/></g>
    <path d="M0 220 H400 V300 H0Z"/>`,
  cacti: `<path d="M0 204 L60 176 H150 L170 204Z" opacity=".5"/><path d="M250 204 L280 170 H360 L400 190 V204Z" opacity=".5"/>
    <g><rect x="70" y="140" width="14" height="80" rx="7"/><rect x="52" y="160" width="12" height="30" rx="6"/><rect x="52" y="182" width="24" height="10" rx="5"/>
    <rect x="90" y="150" width="12" height="26" rx="6"/><rect x="78" y="170" width="24" height="10" rx="5"/>
    <rect x="318" y="160" width="12" height="60" rx="6"/><rect x="304" y="176" width="10" height="22" rx="5"/><rect x="304" y="192" width="20" height="8" rx="4"/></g>
    <path d="M0 220 Q200 210 400 220 V300 H0Z"/>`,
};

function decorateStage(stage, scene) {
  stage.classList.add("stage--scene");
  stage.style.setProperty("--sky", scene.sky);
  stage.style.setProperty("--ground", scene.ground);
  stage.style.setProperty("--ground-edge", scene.groundEdge);
  stage.style.setProperty("--horizon", scene.horizon);
  const layers = [];
  if (scene.aurora) layers.push('<div class="stage__aurora" aria-hidden="true"></div>');
  if (scene.moon) layers.push('<div class="stage__moon" aria-hidden="true"></div>');
  layers.push(`<svg class="stage__silhouette" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${SILHOUETTES[scene.silhouette]}</svg>`);
  layers.push(`<div class="stage__ground" aria-hidden="true">${scene.grid ? '<div class="stage__grid"></div>' : ""}</div>`);
  if (scene.grid) stage.style.setProperty("--grid", scene.grid);
  stage.insertAdjacentHTML("afterbegin", layers.join(""));
}

function clearScene(stage) {
  stage.classList.remove("stage--scene");
  stage.querySelectorAll(".stage__aurora,.stage__moon,.stage__silhouette,.stage__ground").forEach((node) => node.remove());
}

/* ---------- Particles ---------- */

/** A soft round glow drawn once per color and reused for every particle. */
const glowSprites = new Map();
function glowSprite(color) {
  if (!glowSprites.has(color)) {
    const size = 64;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.12, color);
    gradient.addColorStop(0.35, `${color}55`);
    gradient.addColorStop(1, `${color}00`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    glowSprites.set(color, canvas);
  }
  return glowSprites.get(color);
}

class Particles {
  constructor(config) {
    this.config = config;
    this.glow = ["fall", "rain", "dust"].includes(config.kind) ? null : glowSprite(config.color);
    this.items = Array.from({ length: config.count }, () => this.spawn(true));
  }

  spawn(anywhere) {
    const kind = this.config.kind;
    const particle = { x: Math.random(), y: anywhere ? Math.random() : 1.05, age: Math.random() * 10, size: 0.6 + Math.random() * 1.6, seed: Math.random() * 100 };
    if (kind === "rain") Object.assign(particle, { y: anywhere ? Math.random() : -0.1, vx: -0.12, vy: 1.4 + Math.random() * 0.6 });
    else if (kind === "dust") Object.assign(particle, { vx: 0.08 + Math.random() * 0.12, vy: (Math.random() - 0.5) * 0.02, x: anywhere ? Math.random() : -0.05, y: 0.15 + Math.random() * 0.75 });
    else if (kind === "stars") Object.assign(particle, { y: Math.random() * 0.7, size: 0.3 + Math.random() * 0.6 });
    else if (kind === "fall") Object.assign(particle, { y: anywhere ? Math.random() : -0.05, vx: 0.02 + Math.random() * 0.03, vy: 0.06 + Math.random() * 0.08 });
    else if (kind === "rise") Object.assign(particle, { vx: 0, vy: -(0.05 + Math.random() * 0.08) });
    else if (kind === "sparks") Object.assign(particle, { x: 0.25 + Math.random() * 0.5, y: anywhere ? 0.5 + Math.random() * 0.4 : 0.92, vx: (Math.random() - 0.5) * 0.4, vy: -(0.25 + Math.random() * 0.35), life: 0.6 + Math.random() * 0.8 });
    else Object.assign(particle, { y: anywhere ? Math.random() * 0.8 : 0.8, vx: 0, vy: 0 });
    return particle;
  }

  step(dt) {
    for (let i = 0; i < this.items.length; i++) {
      const p = this.items[i];
      p.age += dt;
      switch (this.config.kind) {
        case "rain":
        case "dust":
        case "fall": p.x += p.vx * dt; p.y += p.vy * dt; break;
        case "stars": break;
        case "rise": p.x += Math.sin(p.age * 1.7 + p.seed) * 0.012 * dt; p.y += p.vy * dt; break;
        case "sparks": p.vy += 0.6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; break;
        default: p.x += Math.sin(p.age * 0.5 + p.seed) * 0.02 * dt; p.y += Math.cos(p.age * 0.4 + p.seed) * 0.015 * dt;
      }
      const expired = p.y < -0.05 || p.y > 1.05 || p.x < -0.05 || p.x > 1.05 || (p.life && p.age > p.life);
      if (expired) this.items[i] = this.spawn(false);
    }
  }

  draw(ctx, width, height) {
    ctx.save();
    ctx.globalCompositeOperation = this.glow ? "lighter" : "source-over";
    ctx.fillStyle = this.config.color;
    for (const p of this.items) {
      const pulse = this.config.kind === "fireflies" ? 0.25 + 0.75 * Math.max(0, Math.sin(p.age * 2 + p.seed)) : 0.55 + 0.45 * Math.sin(p.age * 3 + p.seed);
      const fade = p.life ? 1 - p.age / p.life : 1;
      ctx.globalAlpha = Math.max(0, pulse * fade) * 0.85;
      const radius = p.size * (height / 300) * (this.config.kind === "fireflies" ? 1.6 : 1);
      const reachFactor = this.config.kind === "stars" ? 3 : 7;
      if (this.config.kind === "rain") {
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = this.config.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x * width, p.y * height);
        ctx.lineTo((p.x - p.vx * 0.03) * width, (p.y - p.vy * 0.03) * height);
        ctx.stroke();
      } else if (this.glow) {
        const reach = radius * reachFactor;
        ctx.drawImage(this.glow, p.x * width - reach, p.y * height - reach, reach * 2, reach * 2);
      } else {
        ctx.beginPath();
        ctx.arc(p.x * width, p.y * height, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

/* ---------- Sprite player ---------- */

const visiblePlayers = new Set();
let lastTick = 0;

function tick(now) {
  const dt = Math.min(0.05, (now - lastTick) / 1000 || 0);
  lastTick = now;
  for (const player of visiblePlayers) player.update(dt);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

const visibility = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    const player = entry.target.spritePlayer;
    if (entry.isIntersecting) visiblePlayers.add(player);
    else visiblePlayers.delete(player);
  }
}, { rootMargin: "120px" });

class SpritePlayer {
  constructor(stage, variant, { scene = null, mode = "cycle", zoomBase = 300 } = {}) {
    this.stage = stage;
    this.zoomBase = zoomBase;
    this.canvas = document.createElement("canvas");
    this.canvas.className = "stage__canvas";
    this.canvas.setAttribute("aria-hidden", "true");
    stage.append(this.canvas);
    this.ctx = this.canvas.getContext("2d");
    this.playing = !reducedMotion.matches;
    this.setVariant(variant, scene);
    this.setMode(mode);
    stage.spritePlayer = this;
    new ResizeObserver(() => this.resize()).observe(stage);
    visibility.observe(stage);
  }

  setVariant(variant, scene) {
    this.variant = variant;
    this.particles = scene && !reducedMotion.matches ? new Particles(scene.particles) : null;
    for (const action of Object.values(variant.animations)) loadImage(action.sheet).then(() => this.draw());
    if (this.mode) this.setMode(this.mode);
  }

  has(action) {
    return Boolean(this.variant.animations[action]);
  }

  setMode(mode) {
    this.mode = mode;
    this.cycleIndex = 0;
    this.play(mode === "cycle" ? guide.cycle[0] : mode);
  }

  play(action) {
    this.action = this.has(action) ? action : "attack_1";
    this.time = 0;
    this.draw();
  }

  resize() {
    const ratio = window.devicePixelRatio || 1;
    const { width, height } = this.stage.getBoundingClientRect();
    this.width = width;
    this.height = height;
    this.ratio = ratio;
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.draw();
  }

  update(dt) {
    if (!this.playing) return;
    this.time += dt;
    const animation = this.variant.animations[this.action];
    const holdUntil = animation.seconds + (animation.loop ? 0 : ATTACK_HOLD_SECONDS);
    const cycleSpan = animation.loop ? animation.seconds * (this.action === "idle" ? 1 : 2) : holdUntil;
    if (this.mode === "cycle" && this.time >= cycleSpan) {
      this.cycleIndex = (this.cycleIndex + 1) % guide.cycle.length;
      this.play(guide.cycle[this.cycleIndex]);
    } else if (!animation.loop && this.time >= holdUntil) {
      this.time = 0;
    }
    if (this.particles) this.particles.step(dt);
    this.draw();
  }

  frameIndex(animation) {
    const progress = this.time / animation.seconds;
    let frame = Math.floor(progress * animation.frames);
    frame = animation.loop ? frame % animation.frames : Math.min(frame, animation.frames - 1);
    if (!this.playing) frame = animation.loop ? Math.floor(animation.frames * 0.3) : Math.floor(animation.frames * 0.4);
    return animation.frameList ? animation.frameList[frame] : frame;
  }

  draw() {
    if (!this.width) return;
    const ctx = this.ctx;
    ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    if (this.particles) this.particles.draw(ctx, this.width, this.height);

    const zoom = this.height / this.zoomBase;
    const anchorX = this.width * 0.5;
    const anchorY = this.height * 0.8;
    ctx.fillStyle = "rgba(10, 6, 12, 0.38)";
    ctx.beginPath();
    ctx.ellipse(anchorX, anchorY, 36 * zoom, 9 * zoom, 0, 0, Math.PI * 2);
    ctx.fill();

    const animation = this.variant.animations[this.action];
    imageCache.get(animation.sheet)?.then((image) => {
      if (!image || this.variant.animations[this.action] !== animation) return;
      let scale = this.variant.scale * zoom;
      let x = anchorX - animation.originX * scale;
      let y = anchorY - animation.originY * scale;
      ctx.imageSmoothingEnabled = !this.variant.pixelated;
      ctx.imageSmoothingQuality = "high";
      if (this.variant.pixelated) {
        // Whole device pixels per art pixel, so every pixel stays square.
        scale = Math.max(1, Math.round(scale * this.ratio)) / this.ratio;
        x = Math.round((anchorX - animation.originX * scale) * this.ratio) / this.ratio;
        y = Math.round((anchorY - animation.originY * scale) * this.ratio) / this.ratio;
      }
      const frame = this.frameIndex(animation);
      ctx.drawImage(image, frame * animation.frameWidth, 0, animation.frameWidth, animation.frameHeight,
        x, y, animation.frameWidth * scale, animation.frameHeight * scale);
    });
  }
}

/* ---------- Favorites ---------- */

const state = (() => {
  try {
    return { styles: [], themes: [], notes: "", ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") };
  } catch {
    return { styles: [], themes: [], notes: "" };
  }
})();

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  renderLedger();
}

function toggleFavorite(group, id) {
  const list = state[group];
  const index = list.indexOf(id);
  if (index >= 0) list.splice(index, 1);
  else list.push(id);
  saveState();
}

function syncHearts() {
  document.querySelectorAll("[data-favorite]").forEach((button) => {
    const on = state[button.dataset.group].includes(button.dataset.id);
    button.setAttribute("aria-pressed", String(on));
  });
  document.querySelectorAll("[data-favorite-count]").forEach((node) => {
    node.textContent = state.styles.length + state.themes.length;
  });
}

const byId = (list, id) => list.find((item) => item.id === id);

function renderLedger() {
  for (const group of ["styles", "themes"]) {
    const list = document.querySelector(`[data-ledger="${group}"]`);
    list.replaceChildren();
    if (!state[group].length) {
      list.innerHTML = `<li class="ledger__empty">Nada marcado ainda.</li>`;
      continue;
    }
    for (const id of state[group]) {
      const item = byId(guide[group], id);
      if (!item) continue;
      const li = document.createElement("li");
      li.innerHTML = `<span>${item.name}</span>`;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "ledger__remove";
      remove.textContent = "Remover";
      remove.setAttribute("aria-label", `Remover ${item.name}`);
      remove.addEventListener("click", () => toggleFavorite(group, id));
      li.append(remove);
      list.append(li);
    }
  }
  syncHearts();
}

function wireHeart(button, group, item) {
  button.dataset.group = group;
  button.dataset.id = item.id;
  button.querySelector(".visually-hidden").textContent = `Favoritar ${item.name}`;
  button.addEventListener("click", () => toggleFavorite(group, item.id));
}

/* ---------- Building the page ---------- */

function pips(value) {
  const marks = Array.from({ length: 5 }, (_, index) => (index < value ? '<i class="on"></i>' : "<i></i>")).join("");
  return `<span class="pips" role="img" aria-label="${value} de 5">${marks}</span>`;
}

function fillList(node, items) {
  node.replaceChildren(...items.map((text) => Object.assign(document.createElement("li"), { textContent: text })));
}

function bindPlayOnHover(card, player) {
  if (!reducedMotion.matches) return;
  const start = () => { player.playing = true; };
  const stop = () => { player.playing = false; player.draw(); };
  card.addEventListener("pointerenter", start);
  card.addEventListener("pointerleave", stop);
  card.addEventListener("focusin", start);
  card.addEventListener("focusout", stop);
}

function buildActionButtons(container, player) {
  for (const action of guide.actions) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = action.label;
    button.setAttribute("aria-pressed", String(action.id === "cycle"));
    if (action.id !== "cycle" && !player.has(action.id)) {
      button.disabled = true;
      button.title = "Este estilo não tem esta animação";
    }
    button.addEventListener("click", () => {
      container.querySelectorAll("button").forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
      player.setMode(action.id);
    });
    container.append(button);
  }
}

function groupHeading(groups, id, className) {
  const group = groups[id];
  const heading = document.createElement("header");
  heading.className = className;
  heading.innerHTML = `<h3>${group.title}</h3>${group.text ? `<p>${group.text}</p>` : ""}`;
  return heading;
}

function buildStyles() {
  const grid = document.querySelector("[data-style-grid]");
  const template = document.getElementById("style-card");
  let currentGroup = null;
  const ordered = Object.keys(guide.styleGroups).flatMap((group) => guide.styles.filter((style) => style.group === group));
  ordered.forEach((style, index) => {
    if (style.group !== currentGroup) {
      currentGroup = style.group;
      grid.append(groupHeading(guide.styleGroups, currentGroup, "group-title"));
    }
    const card = template.content.firstElementChild.cloneNode(true);
    card.style.setProperty("--reveal-delay", `${index * 60}ms`);
    card.querySelector("[data-numeral]").textContent = index + 1;
    card.querySelector("[data-name]").textContent = style.name;
    card.querySelector("[data-tagline]").textContent = style.tagline;
    card.querySelector("[data-meters]").innerHTML = `
      <div><dt>Legibilidade no combate</dt><dd>${pips(style.readability)}</dd></div>
      <div><dt>Fluidez</dt><dd>${pips(style.fluidity)}</dd></div>
      <div><dt>Custo por personagem</dt><dd class="meters__text">${style.cost}</dd></div>
      <div><dt>Situação</dt><dd class="meters__text">${style.ready}</dd></div>`;
    fillList(card.querySelector("[data-pros]"), style.pros);
    fillList(card.querySelector("[data-cons]"), style.cons);
    card.querySelector("[data-refs]").innerHTML = `<span>Lembra</span> ${style.refs}`;
    wireHeart(card.querySelector("[data-favorite]"), "styles", style);
    grid.append(card);
    const player = new SpritePlayer(card.querySelector("[data-stage]"), catalog.styles[style.id]);
    buildActionButtons(card.querySelector(".actions"), player);
    bindPlayOnHover(card, player);
  });
}

function buildThemes() {
  const list = document.querySelector("[data-theme-list]");
  const template = document.getElementById("theme-card");
  let currentGroup = null;
  guide.themes.forEach((theme, index) => {
    if (theme.group !== currentGroup) {
      currentGroup = theme.group;
      list.append(groupHeading(guide.themeGroups, currentGroup, "group-title group-title--wide"));
    }
    const card = template.content.firstElementChild.cloneNode(true);
    card.querySelector("[data-numeral]").textContent = index + 1;
    card.querySelector("[data-genre]").textContent = theme.genre;
    card.querySelector("[data-name]").textContent = theme.name;
    card.querySelector("[data-pitch]").textContent = theme.pitch;
    card.querySelector("[data-swatches]").innerHTML = theme.swatches
      .map(([name, hex]) => `<li><span class="swatch" style="--swatch:${hex}"></span><span class="swatch__name">${name}</span><code>${hex}</code></li>`).join("");
    card.querySelector("[data-enemies]").textContent = theme.enemies;
    card.querySelector("[data-mood]").textContent = theme.mood;
    card.querySelector("[data-refs]").textContent = theme.refs;
    fillList(card.querySelector("[data-pros]"), theme.pros);
    fillList(card.querySelector("[data-cons]"), theme.cons);
    wireHeart(card.querySelector("[data-favorite]"), "themes", theme);
    list.append(card);
    const stage = card.querySelector("[data-stage]");
    decorateStage(stage, theme.scene);
    const player = new SpritePlayer(stage, catalog.themes[theme.id], { scene: theme.scene, zoomBase: 330 });
    bindPlayOnHover(card, player);
  });
}

function buildMixer() {
  const stage = document.querySelector("[data-mixer-stage]");
  const caption = document.querySelector("[data-mixer-caption]");
  const selection = { style: "cel", theme: "ashen_crown" };
  let player = null;

  const apply = () => {
    const theme = byId(guide.themes, selection.theme);
    const style = byId(guide.styles, selection.style);
    clearScene(stage);
    decorateStage(stage, theme.scene);
    if (player) player.setVariant(catalog.styles[style.id], theme.scene);
    else player = new SpritePlayer(stage, catalog.styles[style.id], { scene: theme.scene, zoomBase: 440 });
    caption.innerHTML = `<strong>${style.name}</strong> em <strong>${theme.name}</strong>`;
    document.querySelectorAll("[data-mixer-styles] input").forEach((input) => { input.checked = input.value === selection.style; });
    document.querySelectorAll("[data-mixer-themes] input").forEach((input) => { input.checked = input.value === selection.theme; });
  };

  const chips = (container, group, items) => {
    for (const item of items) {
      const label = document.createElement("label");
      label.className = "chip";
      label.innerHTML = `<input type="radio" name="mixer-${group}" value="${item.id}"><span>${item.name}</span>`;
      label.querySelector("input").addEventListener("change", () => { selection[group] = item.id; apply(); });
      container.append(label);
    }
  };
  chips(document.querySelector("[data-mixer-styles]"), "style", guide.styles);
  chips(document.querySelector("[data-mixer-themes]"), "theme", guide.themes);

  const pairings = document.querySelector("[data-pairings]");
  for (const [styleId, themeId, text] of guide.pairings) {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pairing";
    button.textContent = text;
    button.addEventListener("click", () => { selection.style = styleId; selection.theme = themeId; apply(); });
    li.append(button);
    pairings.append(li);
  }
  apply();
}

function buildChoices() {
  const notes = document.querySelector("[data-notes]");
  const status = document.querySelector("[data-status]");
  notes.value = state.notes;
  notes.addEventListener("input", () => { state.notes = notes.value; localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); });

  document.querySelector("[data-copy]").addEventListener("click", async () => {
    const names = (group) => state[group].map((id) => byId(guide[group], id)?.name).filter(Boolean).join(", ") || "nenhum";
    const summary = `Códice de Estilos · minhas escolhas\nEstilos: ${names("styles")}\nTemas: ${names("themes")}` + (state.notes.trim() ? `\nNotas: ${state.notes.trim()}` : "");
    try {
      await navigator.clipboard.writeText(summary);
      status.textContent = "Resumo copiado.";
    } catch {
      notes.value = `${summary}\n\n${state.notes}`;
      notes.select();
      status.textContent = "Não deu para copiar sozinho: o resumo está selecionado na caixa, use Ctrl+C.";
    }
  });
  document.querySelector("[data-clear]").addEventListener("click", () => {
    state.styles = [];
    state.themes = [];
    saveState();
    status.textContent = "Marcações limpas.";
  });
  renderLedger();
}

function revealOnScroll() {
  if (reducedMotion.matches) return;
  document.body.classList.add("can-reveal");
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.12 });
  document.querySelectorAll(".card, .spread, .chapter__head, .mixer, .ledger, .note").forEach((node) => observer.observe(node));
}

buildStyles();
buildThemes();
buildMixer();
buildChoices();
revealOnScroll();
