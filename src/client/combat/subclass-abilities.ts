/** Registers subclass weapon ability cards, auto-casters, ore vein enemy metadata and skill shop scaling. */

import { distanceBetween, TAU } from '@shared/math';
import { ABILITY_CARDS, ACTIVE_SKILLS_BY_CLASS, type AbilityCard } from '../data/abilities';
import { ENEMY_NAMES, ENEMY_STATS } from '../data/enemies';
import { clock } from '../game/clock';
import { currentRun } from '../game/current-run';
import { randomUnit } from '../game/random';
import { AUTO_ABILITY_CASTERS } from './auto-abilities';
import { damageEnemy, explodeAt } from './damage';
import { launchHeroProjectile } from './projectiles';
import { findNearestEnemies, findNearestEnemy } from './targeting';

let registered = false;

export function registerSubclassAbilities(): void {
  if (registered) return;
  registered = true;

  const subclassCards: Record<string, AbilityCard> = {
    arcolongo: { n: 'Arco longo', i: 'arrow', un: 'c', up: 'c', d: 'Flecha enorme e lenta que atravessa 3 inimigos.', u: () => '+7 de dano' },
    pistola: { n: 'Pistola', i: 'star', un: 'c', up: 'c', d: 'Tiros rápidos no inimigo mais perto.', u: (L) => (L === 3 || L === 5 ? '+1 tiro e +3 de dano' : '+3 de dano') },
    bestas: { n: 'Bestas duplas', i: 'arrow', un: 'c', up: 'c', d: 'Duas bestas: atira em dois inimigos ao mesmo tempo.', u: (L) => (L === 3 || L === 5 ? '+1 virote e +3 de dano' : '+3 de dano') },
    chama: { n: 'Bola de chamas', i: 'flame', un: 'c', up: 'c', d: 'Bola de fogo que explode no alvo.', u: () => '+5 de dano e explosão maior' },
    cristal: { n: 'Estilhaços de gelo', i: 'snow', un: 'c', up: 'c', d: '3 estilhaços de gelo que deixam lento.', u: () => '+3 de dano' },
    faisca: { n: 'Faísca em cadeia', i: 'bolt', un: 'c', up: 'c', d: 'Raio que pula entre 3 inimigos.', u: () => '+1 salto e +3 de dano' },
    escudada: { n: 'Espada e escudo', i: 'sword', un: 'c', up: 'c', d: 'Golpe de espada e bloqueio com escudo.', u: () => '+6 de dano' },
    machados: { n: 'Machados duplos', i: 'axe', un: 'c', up: 'c', d: 'Giro com dois machados acertando tudo em volta.', u: () => '+6 de dano e giro maior' },
    lanca: { n: 'Lança', i: 'sword', un: 'c', up: 'c', d: 'Estocada longa em linha.', u: () => '+7 de dano e mais alcance' },
    shuriken: { n: 'Shurikens', i: 'star', un: 'c', up: 'c', d: 'Shurikens em leque.', u: (L) => (L % 2 ? '+3 de dano' : '+1 shuriken e +3 de dano') },
    garras: { n: 'Garras sombrias', i: 'sword', un: 'c', up: 'c', d: 'Golpes rápidos de perto com muito crítico.', u: () => '+4 de dano' },
    dardo: { n: 'Dardos venenosos', i: 'drop', un: 'c', up: 'c', d: 'Dardos que envenenam e causam dano contínuo.', u: () => 'Veneno mais forte' },
    legiao: { n: 'Legião', i: 'book', un: 'c', up: 'c', d: 'Invoca lacaios mais fortes e em maior número.', u: () => '+1 lacaio e mais dano' },
    foice: { n: 'Foice', i: 'sword', un: 'c', up: 'c', d: 'Golpe de foice em arco que rouba vida.', u: () => '+6 de dano' },
    almas: { n: 'Almas errantes', i: 'orb', un: 'c', up: 'c', d: 'Caveiras de alma voam nos inimigos.', u: (L) => (L % 2 ? '+3 de dano' : '+1 alma e +3 de dano') },
    bencaoluz: { n: 'Luz curativa', i: 'heart', un: 'c', up: 'c', d: 'Luz sagrada que fere e cura bastante.', u: () => '+3 de dano e mais cura' },
    martelo: { n: 'Martelo sagrado', i: 'stomp', un: 'c', up: 'c', d: 'Martelo de luz que explode no alvo.', u: () => '+6 de dano' },
    raizes: { n: 'Raízes', i: 'drop', un: 'c', up: 'c', d: 'Raízes prendem e ferem 3 inimigos.', u: () => '+1 alvo e +3 de dano' },
  };
  Object.assign(ABILITY_CARDS, subclassCards);

  const subclassCasters: Record<string, (L: number) => number> = {
    arcolongo(L) {
      const ts = findNearestEnemies(1 + currentRun.player.proj, 720);
      if (!ts.length) return 0.2;
      ts.forEach((t) => {
        const a = Math.atan2(t.y - currentRun.player.y, t.x - currentRun.player.x);
        launchHeroProjectile({ k: 'big', x: currentRun.player.x, y: currentRun.player.y - 8, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, a, r: 7, dmg: 26 + 7 * L, pierce: 3 + currentRun.player.pierce, life: 1 });
      });
      return 0.95 * currentRun.player.cd;
    },
    pistola(L) {
      const n = 1 + Number(L >= 3) + Number(L >= 5) + currentRun.player.proj;
      const ts = findNearestEnemies(n, 560);
      if (!ts.length) return 0.2;
      ts.forEach((t) => {
        const a = Math.atan2(t.y - currentRun.player.y, t.x - currentRun.player.x);
        launchHeroProjectile({ k: 'knife', x: currentRun.player.x + Math.cos(a) * 14, y: currentRun.player.y - 10 + Math.sin(a) * 14, vx: Math.cos(a) * 820, vy: Math.sin(a) * 820, a, r: 4, dmg: 7 + 3 * L, pierce: currentRun.player.pierce, life: 0.8 });
        currentRun.effects.push({ k: 'ring', x: currentRun.player.x + Math.cos(a) * 18, y: currentRun.player.y - 10 + Math.sin(a) * 18, R: 8, t: 0.08, m: 0.08, c: '#ffd76b', fill: true });
      });
      return 0.3 * currentRun.player.cd;
    },
    bestas(L) {
      const n = 2 + Number(L >= 3) + Number(L >= 5) + currentRun.player.proj;
      const ts = findNearestEnemies(n, 620);
      if (!ts.length) return 0.2;
      for (let i = 0; i < n; i++) {
        const t = ts[i % ts.length];
        const ox = i % 2 ? 9 : -9;
        const a = Math.atan2(t.y - currentRun.player.y, t.x - currentRun.player.x - ox);
        launchHeroProjectile({ k: 'arrow', x: currentRun.player.x + ox, y: currentRun.player.y - 8, vx: Math.cos(a) * 700, vy: Math.sin(a) * 700, a, r: 5, dmg: 9 + 3 * L, pierce: currentRun.player.pierce, life: 1 });
      }
      return 0.6 * currentRun.player.cd;
    },
    chama(L) {
      const t = findNearestEnemy(currentRun.player.x, currentRun.player.y, 560);
      if (!t) return 0.2;
      for (let i = 0; i < 1 + currentRun.player.proj; i++) {
        const a = Math.atan2(t.y - currentRun.player.y, t.x - currentRun.player.x) + (i ? (randomUnit() - 0.5) * 0.4 : 0);
        launchHeroProjectile({ k: 'fire', x: currentRun.player.x, y: currentRun.player.y - 10, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, r: 8, dmg: 15 + 5 * L, R: (50 + 6 * L) * currentRun.player.area, pierce: 0, life: 1.3 });
      }
      return 0.95 * currentRun.player.cd;
    },
    cristal(L) {
      const t = findNearestEnemy(currentRun.player.x, currentRun.player.y, 560);
      if (!t) return 0.2;
      const a0 = Math.atan2(t.y - currentRun.player.y, t.x - currentRun.player.x);
      const n = 3 + currentRun.player.proj;
      for (let i = 0; i < n; i++) {
        const a = a0 + (i - (n - 1) / 2) * 0.18;
        launchHeroProjectile({ k: 'knife', ice: 1, x: currentRun.player.x, y: currentRun.player.y - 10, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, a, r: 5, dmg: 8 + 3 * L, pierce: currentRun.player.pierce, life: 1, slow: 1 });
      }
      return 0.7 * currentRun.player.cd;
    },
    faisca(L) {
      let cur = findNearestEnemy(currentRun.player.x, currentRun.player.y, 360);
      if (!cur) return 0.2;
      const hs = new Set<unknown>();
      const pts: [number, number][] = [[currentRun.player.x, currentRun.player.y - 12]];
      const n = 3 + Math.floor(L / 2) + currentRun.player.proj;
      for (let i = 0; i < n && cur; i++) {
        damageEnemy(cur, 10 + 3 * L, 2);
        hs.add(cur);
        pts.push([cur.x, cur.y]);
        cur = findNearestEnemy(cur.x, cur.y, 170, hs);
      }
      currentRun.effects.push({ k: 'bolt', pts, t: 0.18, m: 0.18 });
      return 0.85 * currentRun.player.cd;
    },
    escudada(L) {
      const r = AUTO_ABILITY_CASTERS.espada(L);
      currentRun.player.shield = Math.min(currentRun.player.maxHp * 0.3, (currentRun.player.shield || 0) + 2 + L);
      return r;
    },
    machados(L) {
      const Rr = (90 + 8 * L) * currentRun.player.area;
      for (const e of currentRun.enemies) if (!e.dead && distanceBetween(e, currentRun.player) < Rr + e.r) damageEnemy(e, 17 + 6 * L, 5);
      currentRun.effects.push({ k: 'slash', x: currentRun.player.x, y: currentRun.player.y, a: clock.time * 8, R: Rr, arc: TAU, t: 0.2, m: 0.2 });
      return 1.05 * currentRun.player.cd;
    },
    lanca(L) {
      const t = findNearestEnemy(currentRun.player.x, currentRun.player.y, 260);
      const a = t ? Math.atan2(t.y - currentRun.player.y, t.x - currentRun.player.x) : currentRun.player.fa;
      const len = (200 + 15 * L) * currentRun.player.area;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      for (const e of currentRun.enemies) {
        if (e.dead) continue;
        const rx = e.x - currentRun.player.x;
        const ry = e.y - currentRun.player.y;
        const tt = rx * dx + ry * dy;
        if (tt > 0 && tt < len && Math.abs(rx * dy - ry * dx) < 22 + e.r) damageEnemy(e, 22 + 7 * L, 8);
      }
      for (let j = 1; j <= 6; j++) currentRun.effects.push({ k: 'ring', x: currentRun.player.x + (dx * len * j) / 6, y: currentRun.player.y + (dy * len * j) / 6, R: 10, t: 0.15, m: 0.15, c: '#e8e0d0', fill: true });
      return 0.85 * currentRun.player.cd;
    },
    shuriken(L) {
      const t = findNearestEnemy(currentRun.player.x, currentRun.player.y, 560);
      if (!t) return 0.2;
      const a0 = Math.atan2(t.y - currentRun.player.y, t.x - currentRun.player.x);
      const n = 3 + Math.floor(L / 2) + currentRun.player.proj;
      for (let i = 0; i < n; i++) {
        const a = a0 + (i - (n - 1) / 2) * 0.22;
        launchHeroProjectile({ k: 'knife', x: currentRun.player.x, y: currentRun.player.y - 8, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, a, r: 5, dmg: 7 + 3 * L, pierce: currentRun.player.pierce + 1, life: 1 });
      }
      return 0.6 * currentRun.player.cd;
    },
    garras(L) {
      const ts = findNearestEnemies(2, 150);
      if (!ts.length) return 0.15;
      ts.forEach((t) => {
        damageEnemy(t, (13 + 4 * L) * (randomUnit() < 0.35 ? 1.8 : 1), 3);
        const a = Math.atan2(t.y - currentRun.player.y, t.x - currentRun.player.x);
        currentRun.effects.push({ k: 'slash', x: currentRun.player.x, y: currentRun.player.y, a, R: 60, arc: 1.6, t: 0.14, m: 0.14 });
      });
      return 0.38 * currentRun.player.cd;
    },
    dardo(L) {
      const ts = findNearestEnemies(2 + currentRun.player.proj, 560);
      if (!ts.length) return 0.2;
      ts.forEach((t) => {
        const a = Math.atan2(t.y - currentRun.player.y, t.x - currentRun.player.x);
        launchHeroProjectile({ k: 'knife', poison: 5 + 2 * L, x: currentRun.player.x, y: currentRun.player.y - 8, vx: Math.cos(a) * 600, vy: Math.sin(a) * 600, a, r: 4, dmg: 5 + 2 * L, pierce: currentRun.player.pierce, life: 1 });
      });
      return 0.65 * currentRun.player.cd;
    },
    legiao(L) {
      currentRun.player.minMul = Math.max(currentRun.player.minMul || 1, 1.35);
      currentRun.player.minExtra = Math.max(currentRun.player.minExtra || 0, 2);
      return AUTO_ABILITY_CASTERS.invocar(L);
    },
    foice(L) {
      const t = findNearestEnemy(currentRun.player.x, currentRun.player.y, 220);
      const a = t ? Math.atan2(t.y - currentRun.player.y, t.x - currentRun.player.x) : currentRun.player.fa;
      const Rr = (105 + 6 * L) * currentRun.player.area;
      let n = 0;
      for (const e of currentRun.enemies) {
        if (e.dead) continue;
        const d = distanceBetween(e, currentRun.player);
        if (d > Rr + e.r) continue;
        let da = Math.atan2(e.y - currentRun.player.y, e.x - currentRun.player.x) - a;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) < 1.5) {
          damageEnemy(e, 17 + 6 * L, 5);
          n++;
        }
      }
      currentRun.player.hp = Math.min(currentRun.player.maxHp, currentRun.player.hp + n * 1.5);
      currentRun.effects.push({ k: 'slash', x: currentRun.player.x, y: currentRun.player.y, a, R: Rr, arc: 3, t: 0.2, m: 0.2 });
      return 0.9 * currentRun.player.cd;
    },
    almas(L) {
      const n = 2 + Math.floor(L / 2) + currentRun.player.proj;
      const ts = findNearestEnemies(n, 600);
      if (!ts.length) return 0.2;
      for (let i = 0; i < n; i++) {
        const t = ts[i % ts.length];
        const a = Math.atan2(t.y - currentRun.player.y, t.x - currentRun.player.x) + (i - (n - 1) / 2) * 0.15;
        launchHeroProjectile({ k: 'holy', x: currentRun.player.x, y: currentRun.player.y - 10, vx: Math.cos(a) * 460, vy: Math.sin(a) * 460, r: 6, dmg: 10 + 3 * L, pierce: currentRun.player.pierce, life: 1.3 });
      }
      return 0.8 * currentRun.player.cd;
    },
    bencaoluz(L) {
      const r = AUTO_ABILITY_CASTERS.luz(L);
      currentRun.player.hp = Math.min(currentRun.player.maxHp, currentRun.player.hp + 0.6 + L * 0.3);
      return r;
    },
    martelo(L) {
      const t = findNearestEnemy(currentRun.player.x, currentRun.player.y, 480);
      if (!t) return 0.2;
      explodeAt(t.x, t.y, (60 + 6 * L) * currentRun.player.area, 20 + 6 * L, '#fff3a0');
      return 1.1 * currentRun.player.cd;
    },
    raizes(L) {
      const ts = findNearestEnemies(3 + Math.floor(L / 2) + currentRun.player.proj, 420);
      if (!ts.length) return 0.2;
      ts.forEach((t) => {
        damageEnemy(t, 9 + 3 * L, 0);
        t.stun = Math.max(t.stun || 0, 0.9);
        currentRun.effects.push({ k: 'ring', x: t.x, y: t.y, R: 22, t: 0.4, m: 0.4, c: '#7ddf6a', fill: true });
      });
      return 1.1 * currentRun.player.cd;
    },
  };
  Object.assign(AUTO_ABILITY_CASTERS, subclassCasters);

  ENEMY_STATS.ore = { r: 16, hp: 30, spd: 0, dmg: 0, xp: 0 };
  ENEMY_NAMES.ore = 'Veio de minério';

  for (const c in ACTIVE_SKILLS_BY_CLASS) {
    for (const sk of ACTIVE_SKILLS_BY_CLASS[c]) sk[5] *= 3;
  }
}
