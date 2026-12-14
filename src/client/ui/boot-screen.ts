/** Animated title/loading screen: starry castle silhouette, glowing portal, heroes and one-shot start trigger. */

import { TAU } from '@shared/math';
import type { HeroClassId } from '@shared/types';
import { mulberry32 } from '../game/random';
import { drawHero } from '../render/hero-sprites';
import { drawLpcSprite } from '../render/lpc-sprites';
import { loadedImages, spriteSheetState } from '../render/sprites';
import { view } from '../render/view';
import { getElement } from './dom';

export function startBootScreen(): void {
  const bt = getElement('boot');
  if (!bt) return;
  const bootEl = bt;
  const cv = getElement<HTMLCanvasElement>('bootcv');
  if (!cv) return;
  const g = cv.getContext('2d')!;

  let W = 0;
  let H = 0;
  let D = 1;
  const t0 = performance.now();
  let run = true;
  let ready = false;

  const rs = () => {
    D = Math.min(2, devicePixelRatio || 1);
    W = innerWidth;
    H = innerHeight;
    cv.width = W * D;
    cv.height = H * D;
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
  };
  rs();
  addEventListener('resize', rs);

  const rnd = mulberry32(777);
  const ST: [number, number, number, number][] = [];
  for (let i = 0; i < 170; i++) ST.push([rnd(), rnd() * 0.62, rnd() * 1.6 + 0.4, rnd() * 6]);
  const EM: [number, number, number, number, boolean][] = [];
  for (let i = 0; i < 60; i++) EM.push([rnd(), rnd(), rnd() * 0.6 + 0.2, rnd() * 6, rnd() < 0.5]);

  const mtn = (seed: number, base: number, amp: number, n: number): [number, number][] => {
    const r = mulberry32(seed);
    const P: [number, number][] = [];
    for (let i = 0; i <= n; i++) P.push([i / n, base - amp * (0.4 + r() * 0.6) * (i % 2 ? 1 : 0.55)]);
    return P;
  };
  const M1 = mtn(11, 0.6, 0.2, 12);
  const M2 = mtn(23, 0.66, 0.14, 16);
  const M3 = mtn(37, 0.72, 0.09, 22);

  function draw(now: number): void {
    if (!run) return;
    const T2 = (now - t0) / 1000;
    g.setTransform(D, 0, 0, D, 0, 0);

    // Sky
    let gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#07041e');
    gr.addColorStop(0.45, '#22125e');
    gr.addColorStop(0.72, '#6a2a78');
    gr.addColorStop(1, '#1a0c2a');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
    for (const s of ST) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(T2 * 1.3 + s[3]));
      g.globalAlpha = a;
      g.fillStyle = '#fff';
      g.fillRect(s[0] * W, s[1] * H, s[2], s[2]);
    }
    g.globalAlpha = 1;

    // Moon
    const mx = W * 0.82;
    const my = H * 0.3;
    const mr = Math.min(W, H) * 0.09;
    gr = g.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 4);
    gr.addColorStop(0, 'rgba(255,240,200,.35)');
    gr.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = gr;
    g.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
    g.fillStyle = '#fff3d6';
    g.beginPath();
    g.arc(mx, my, mr, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(200,180,150,.35)';
    for (const [a, b, c] of [
      [-0.3, -0.2, 0.22],
      [0.25, 0.1, 0.16],
      [-0.05, 0.35, 0.12],
      [0.35, -0.35, 0.1],
    ]) {
      g.beginPath();
      g.arc(mx + a * mr, my + b * mr, c * mr, 0, TAU);
      g.fill();
    }

    // Thin clouds
    g.fillStyle = 'rgba(180,140,220,.12)';
    for (let i = 0; i < 4; i++) {
      const x = ((T2 * 8 * (i + 1) + i * 300) % (W + 400)) - 200;
      const y = H * (0.12 + i * 0.07);
      g.beginPath();
      g.ellipse(x, y, 160, 10, 0, 0, TAU);
      g.fill();
    }

    // Mountains
    const mt = (P: [number, number][], c: string, dx: number) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(0, H);
      for (const q of P) g.lineTo(q[0] * W + dx, q[1] * H);
      g.lineTo(W, H);
      g.fill();
    };
    mt(M1, '#1c0f48', Math.sin(T2 * 0.1) * 6);
    mt(M2, '#140a38', 0);

    // Castle silhouette
    const cx = W / 2;
    const cb = H * 0.64;
    const S2 = Math.min(W / 5.1, H / 9.2);
    g.save();
    g.translate(cx, cb);
    g.scale(S2, S2);
    g.fillStyle = '#0d0826';
    const tower = (x: number, w: number, h: number, roof: number) => {
      g.fillRect(x - w / 2, -h, w, h);
      for (let k = 0; k < 3; k++) g.fillRect(x - w / 2 + (k * w) / 2.5, -h - 0.12, w / 5, 0.12);
      if (roof) {
        g.beginPath();
        g.moveTo(x - w / 2 - 0.06, -h);
        g.lineTo(x, -h - roof);
        g.lineTo(x + w / 2 + 0.06, -h);
        g.fill();
      }
    };
    g.fillRect(-2.2, -1.1, 4.4, 1.1);
    for (let k = -2.2; k < 2.2; k += 0.3) g.fillRect(k, -1.22, 0.16, 0.14);
    tower(-2.2, 0.6, 1.9, 0.8);
    tower(2.2, 0.6, 1.9, 0.8);
    tower(-1.1, 0.5, 1.6, 0.6);
    tower(1.1, 0.5, 1.6, 0.6);
    tower(0, 0.9, 2.5, 1.1);
    for (const [x, y, w, h, f] of [
      [0, -1.9, 0.16, 0.28, 1],
      [-0.2, -1.4, 0.1, 0.2, 2],
      [0.2, -1.4, 0.1, 0.2, 3],
      [-2.2, -1.5, 0.1, 0.2, 4],
      [2.2, -1.5, 0.1, 0.2, 5],
      [-1.1, -1.2, 0.1, 0.18, 6],
      [1.1, -1.2, 0.1, 0.18, 7],
      [-1.6, -0.7, 0.1, 0.16, 8],
      [1.6, -0.7, 0.1, 0.16, 9],
    ]) {
      const fl = 0.75 + 0.25 * Math.sin(T2 * 7 + f * 2.3);
      g.fillStyle = `rgba(255,200,90,${fl})`;
      g.fillRect(x - w / 2, y, w, h);
    }
    g.fillStyle = 'rgba(120,90,200,.10)';
    for (let yy = -2.4; yy < 0; yy += 0.16) g.fillRect(-2.5, yy, 5, 0.02);
    g.fillStyle = 'rgba(255,220,160,.10)';
    g.fillRect(0.3, -2.5, 0.15, 2.5);
    g.fillRect(2.35, -1.9, 0.12, 1.9);
    g.fillRect(1.25, -1.6, 0.1, 1.6);
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const [x, y] of [
      [0, -1.76],
      [-0.2, -1.3],
      [0.2, -1.3],
      [-2.2, -1.4],
      [2.2, -1.4],
      [-1.1, -1.11],
      [1.1, -1.11],
    ]) {
      const gw = g.createRadialGradient(x, y, 0, x, y, 0.45);
      gw.addColorStop(0, 'rgba(255,190,90,.35)');
      gw.addColorStop(1, 'rgba(255,190,90,0)');
      g.fillStyle = gw;
      g.fillRect(x - 0.45, y - 0.45, 0.9, 0.9);
    }
    g.restore();
    g.fillStyle = '#0d0826';
    g.beginPath();
    g.arc(0, -0.02, 0.28, Math.PI, 0);
    g.fill();
    g.fillStyle = 'rgba(255,170,70,.55)';
    g.beginPath();
    g.arc(0, -0.02, 0.2, Math.PI, 0);
    g.fill();
    for (const sd of [-1, 1]) {
      const x = sd * 2.2;
      const y = -2.7;
      const w = Math.sin(T2 * 3 + sd);
      g.strokeStyle = '#0d0826';
      g.lineWidth = 0.03;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y - 0.4);
      g.stroke();
      g.fillStyle = '#a8202a';
      g.beginPath();
      g.moveTo(x, y - 0.4);
      g.quadraticCurveTo(x + 0.15, y - 0.36 + w * 0.03, x + 0.3, y - 0.33);
      g.lineTo(x, y - 0.25);
      g.fill();
    }
    g.restore();

    for (let i = 0; i < 3; i++) {
      const fy = H * (0.56 + i * 0.07);
      const fx = Math.sin(T2 * 0.15 + i) * 40;
      const fg = g.createLinearGradient(0, fy - 30, 0, fy + 30);
      fg.addColorStop(0, 'rgba(150,110,230,0)');
      fg.addColorStop(0.5, `rgba(150,110,230,${0.16 - i * 0.03})`);
      fg.addColorStop(1, 'rgba(150,110,230,0)');
      g.fillStyle = fg;
      g.fillRect(fx - 60, fy - 30, W + 120, 60);
    }

    mt(M3, '#0b0620', 0);
    {
      const pine = (x: number, y: number, h: number) => {
        g.fillStyle = '#07041a';
        for (let k = 0; k < 4; k++) {
          const w = h * (0.5 - k * 0.08);
          const yy = y - k * h * 0.22;
          g.beginPath();
          g.moveTo(x - w / 2, yy);
          g.lineTo(x, yy - h * 0.42);
          g.lineTo(x + w / 2, yy);
          g.fill();
        }
        g.fillRect(x - h * 0.03, y, h * 0.06, h * 0.12);
      };
      const r2 = mulberry32(91);
      for (let i = 0; i < 9; i++) {
        const side = i % 2 ? 1 : -1;
        const x = W / 2 + side * (W * 0.3 + r2() * W * 0.25);
        const y = H * (0.78 + r2() * 0.08);
        const h = H * (0.12 + r2() * 0.08);
        pine(x, y, h);
      }
    }
    {
      const gx = W / 2;
      g.fillStyle = 'rgba(200,170,255,.10)';
      g.beginPath();
      g.moveTo(gx - W * 0.03, H * 0.64);
      g.lineTo(gx + W * 0.03, H * 0.64);
      g.lineTo(gx + W * 0.16, H * 0.84);
      g.lineTo(gx - W * 0.16, H * 0.84);
      g.fill();
    }

    // Portal
    const px = W / 2;
    const py = H * 0.83;
    const pr = Math.min(W * 0.13, H * 0.09);
    g.save();
    g.globalCompositeOperation = 'lighter';
    gr = g.createRadialGradient(px, py - pr, 0, px, py - pr, pr * 3);
    gr.addColorStop(0, 'rgba(190,140,255,.55)');
    gr.addColorStop(1, 'rgba(120,60,255,0)');
    g.fillStyle = gr;
    g.fillRect(px - pr * 3, py - pr * 4, pr * 6, pr * 6);
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * 0.16 + Math.sin(T2 * 0.6 + i) * 0.03;
      g.strokeStyle = `rgba(200,170,255,${0.07 + 0.04 * Math.sin(T2 * 2 + i)})`;
      g.lineWidth = pr * 0.35;
      g.beginPath();
      g.moveTo(px, py - pr);
      g.lineTo(px + Math.cos(a) * H, py - pr + Math.sin(a) * H);
      g.stroke();
    }
    g.restore();

    g.save();
    g.translate(px, py - pr * 0.95);
    g.fillStyle = '#1a1236';
    g.beginPath();
    g.ellipse(0, 0, pr * 0.82, pr * 1.12, 0, 0, TAU);
    g.fill();
    g.beginPath();
    g.ellipse(0, 0, pr * 0.62, pr * 0.92, 0, 0, TAU);
    g.clip();
    gr = g.createRadialGradient(0, 0, 2, 0, 0, pr);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.3, '#c9a7ff');
    gr.addColorStop(0.7, '#6a3ad8');
    gr.addColorStop(1, '#1a0c50');
    g.fillStyle = gr;
    g.fillRect(-pr, -pr * 1.2, pr * 2, pr * 2.4);
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(255,255,255,.3)';
    g.lineWidth = 2;
    for (let k = 0; k < 6; k++) {
      g.beginPath();
      g.ellipse(0, 0, pr * 0.1 * (k + 1), pr * 0.16 * (k + 1), 0, T2 * 2 + k, T2 * 2 + k + 3.6);
      g.stroke();
    }
    g.restore();

    for (let k = 0; k < 7; k++) {
      const a = -Math.PI * 0.95 + (k / 6) * Math.PI * 0.9;
      const bx = px + Math.cos(a) * pr * 0.98;
      const by = py - pr * 0.95 + Math.sin(a) * pr * 1.28;
      g.fillStyle = '#4a3a6a';
      g.beginPath();
      g.moveTo(bx, by - pr * 0.12);
      g.lineTo(bx + pr * 0.08, by);
      g.lineTo(bx, by + pr * 0.12);
      g.lineTo(bx - pr * 0.08, by);
      g.fill();
      g.fillStyle = `rgba(201,167,255,${0.6 + 0.4 * Math.sin(T2 * 3 + k)})`;
      g.fillRect(bx - 1.5, by - pr * 0.05, 3, pr * 0.1);
    }

    // Ground & torches
    gr = g.createLinearGradient(0, H * 0.8, 0, H);
    gr.addColorStop(0, '#120a24');
    gr.addColorStop(1, '#06030e');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(0, H);
    g.lineTo(0, H * 0.84);
    g.quadraticCurveTo(W / 2, H * 0.78, W, H * 0.84);
    g.lineTo(W, H);
    g.fill();
    for (const sd of [-1, 1]) {
      const tx = px + sd * pr * 2.3;
      const ty = H * 0.86;
      g.fillStyle = '#120a20';
      g.fillRect(tx - 3, ty - pr * 0.9, 6, pr * 0.9);
      g.fillStyle = '#3a2a1a';
      g.fillRect(tx - 6, ty - pr * 0.95, 12, 6);
      const fl = Math.sin(T2 * 12 + sd) * 2;
      g.save();
      g.globalCompositeOperation = 'lighter';
      const tg = g.createRadialGradient(tx, ty - pr * 1.05, 0, tx, ty - pr * 1.05, pr * 1.1);
      tg.addColorStop(0, 'rgba(255,170,70,.55)');
      tg.addColorStop(1, 'rgba(255,120,40,0)');
      g.fillStyle = tg;
      g.fillRect(tx - pr * 1.1, ty - pr * 2.2, pr * 2.2, pr * 2.2);
      g.fillStyle = '#ffb347';
      g.beginPath();
      g.ellipse(tx, ty - pr * 1.02, 5, 10 + fl, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#fff3c0';
      g.beginPath();
      g.ellipse(tx, ty - pr * 0.99, 2.5, 5 + fl * 0.5, 0, 0, TAU);
      g.fill();
      g.restore();
    }

    // Heroes facing the portal
    if (spriteSheetState.allLoaded) {
      const hs = Math.max(1.6, Math.min(3, H / 300));
      const ox = view.ctx;
      view.ctx = g;
      const HC: [HeroClassId, number][] = [
        ['guerreiro', -1],
        ['mago', 0],
        ['arqueiro', 1],
      ];
      for (const [c, i] of HC) {
        const hx = px + i * pr * 1.25;
        const hy = H * 0.9 - (i ? 0 : pr * 0.1);
        g.save();
        g.translate(hx, hy);
        g.fillStyle = 'rgba(0,0,0,.45)';
        g.beginPath();
        g.ellipse(0, 0, 14 * hs, 4 * hs, 0, 0, TAU);
        g.fill();
        try {
          if (!drawHero(c, 0, false, 0, hs)) drawLpcSprite(c, 0, false, 0, hs);
        } catch (_) {
          // ignore sprite fallback errors
        }
        g.restore();
      }
      view.ctx = ox;
    }

    // Embers & fireflies
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const e of EM) {
      const y = (e[1] - T2 * e[2] * 0.08) % 1;
      const yy = (y < 0 ? y + 1 : y) * H;
      const xx = e[0] * W + Math.sin(T2 + e[3]) * 14;
      g.fillStyle = e[4]
        ? `rgba(255,170,80,${0.5 + 0.5 * Math.sin(T2 * 4 + e[3])})`
        : `rgba(190,160,255,${0.5 + 0.5 * Math.sin(T2 * 3 + e[3])})`;
      g.beginPath();
      g.arc(xx, yy, e[4] ? 1.6 : 2.2, 0, TAU);
      g.fill();
    }
    g.restore();

    // Vignette
    gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(0,0,0,.55)');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);

    // Loading progress bar
    const fillEl = getElement('bootfill');
    if (!fillEl) return;
    const tot = window.__ldT || 1;
    const got = Math.min(tot, Object.keys(loadedImages).length);
    const pc = spriteSheetState.allLoaded ? 1 : got / tot;
    fillEl.style.width = Math.round(pc * 100) + '%';
    if (!ready) {
      const txtEl = getElement('boottxt');
      if (txtEl) txtEl.textContent = pc < 1 ? `Carregando o reino… ${Math.round(pc * 100)}%` : 'Pronto!';
      if (pc >= 1 && T2 > 1.2) {
        ready = true;
        bootEl.classList.add('ready');
      }
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);

  // The title screen must start the game once; a lingering listener would rerun the login flow on every Enter/Space.
  let started = false;
  const onBootKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') go();
  };
  const go = () => {
    if (!ready || started) return;
    started = true;
    removeEventListener('keydown', onBootKey);
    bt.classList.add('out');
    setTimeout(() => {
      run = false;
      bt.remove();
    }, 650);
    try {
      window.netAfterBoot?.();
    } catch (_) {
      // ignore offline boot
    }
  };
  bt.addEventListener('pointerup', go);
  addEventListener('keydown', onBootKey);
}
