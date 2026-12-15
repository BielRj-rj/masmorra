/** Initializes world story chapters and the v3 town layout, colliders, portals, NPCs, doors and ambient walkers. */

import { ZONE_SCOUT } from '../data/npcs';
import { FURNITURE_CATALOG } from '../data/progression';
import { STORY_CHAPTERS, WORLD_THEMES } from '../data/story';
import { session } from '../game/session';
import { phasesInWorld } from '../game/world-progress';
import {
  relocateBox,
  NPC_HOMES,
  TOWN_ARCH,
  TOWN_BANNER_XS,
  TOWN_BARN,
  TOWN_BOX_COLLIDERS,
  TOWN_DOORS,
  TOWN_EAST_HOUSES,
  TOWN_GUARD_POST,
  TOWN_GUILD_HALL,
  TOWN_HEIGHT,
  TOWN_HOUSES,
  TOWN_LAKE,
  TOWN_MIN_X,
  TOWN_NPC_POSITIONS,
  TOWN_OBELISK,
  TOWN_PET_SHOP,
  TOWN_QUICK_TRAVEL_SPOT,
  TOWN_STREET_LAMPS,
  TOWN_WAYPOINT_GRAPH,
  TOWN_WELL,
  TOWN_WIDTH,
  TOWN_WINDMILL,
  WORLD_PORTALS,
} from './town-layout';
import { TOWN_NPCS } from './town-npcs';
import { driftingClouds, fireflies, townWalkers } from './town-state';

let initialized = false;

export function initTownWorld(): void {
  if (initialized) return;
  initialized = true;

  // Story chapters for worlds 3-10 and padding to phasesInWorld(w)
  for (let w = 3; w <= 10; w++) {
    const nm = WORLD_THEMES[w][0];
    const P = [
      'Entrada',
      'Trilha perdida',
      'Acampamento inimigo',
      'Ruínas antigas',
      'Covil do guardião',
      'Passagem escura',
      'Santuário corrompido',
      'Fortaleza',
      'Portão final',
      'Coração',
    ];
    STORY_CHAPTERS[w] = {
      t: `Mundo ${w}: ${nm}`,
      i: `O poder do Rei Lich se espalhou até o ${nm}. Os monstros daqui são mais fortes. Abra caminho até o fim.`,
      n: P.map((x) => `${x} · ${nm.split(' ')[0]}`),
      l: P.map((_x, k) =>
        k === 4
          ? 'Um guardião enorme bloqueia o caminho.'
          : k === 9
            ? 'O senhor deste mundo te espera.'
            : 'Cuidado: os inimigos aqui não perdoam.',
      ),
    };
  }
  for (let w = 1; w <= 10; w++) {
    if (!STORY_CHAPTERS[w]) {
      const nm0 = WORLD_THEMES[w][0];
      STORY_CHAPTERS[w] = { t: `Mundo ${w}: ${nm0}`, i: '', n: [], l: [] };
    }
    const ST = STORY_CHAPTERS[w];
    const nm = WORLD_THEMES[w][0].split(' ')[0];
    for (let k = ST.n.length; k < phasesInWorld(w); k++) {
      ST.n.push(['Trilha', 'Ruínas', 'Covil', 'Passagem', 'Santuário', 'Fortaleza', 'Abismo', 'Torre'][k % 8] + ' ' + (k + 1) + ' · ' + nm);
      ST.l.push((k + 1) % 5 === 0 ? 'Um guardião enorme bloqueia o caminho.' : 'Cuidado: os inimigos aqui não perdoam.');
    }
    if (phasesInWorld(w) > 10) {
      ST.n[9] = ST.n[9].replace('Coração', 'Portão ' + 10);
      ST.l[9] = 'Um guardião enorme bloqueia o caminho.';
      ST.n[phasesInWorld(w) - 1] = 'Trono · ' + nm;
      ST.l[phasesInWorld(w) - 1] = 'O senhor deste mundo te espera.';
    }
  }

  // Initial town walkers
  const pool = ['arqueiro', 'curandeiro', 'guerreiro', 'necromante', 'assassino', 'mago'].filter((c) => c !== session.heroClass);
  const NM = ['Lia', 'Bruno', 'Kael', 'Duda', 'Rafa'];
  const SAY = [
    'Alguém pro Mundo 2?',
    'Peguei um lendário!!',
    'Esse Golem é chato demais',
    'Bora arena?',
    'O Borin cobrou caro hein',
    'Cadê chave rara?',
    'Partiu masmorra',
    'Lich me matou de novo 😭',
    'Alguém faz as diárias comigo?',
  ];
  const WP: [number, number][] = [
    [480, 540], [360, 600], [600, 600], [480, 770], [260, 770], [700, 770],
    [480, 1000], [330, 1000], [630, 1000], [480, 1300], [300, 1300], [660, 1300],
    [380, 770], [580, 770], [1150, 770], [1150, 1000], [1150, 1300], [1150, 660],
  ];
  for (let i = 0; i < 4; i++) {
    const ni = [3, 6, 9, 0][i];
    const p = WP[ni];
    townWalkers.push({ spr: pool[i % pool.length], n: NM[i], x: p[0], y: p[1], tx: p[0], ty: p[1], ni, wait: 1 + i * 1.5, dir: 2, wt: 0, mv: false, say: '', sayT: 0, nextSay: 12 + i * 9, WP, SAY });
  }
  townWalkers.push({ spr: 'npc_guarda', n: 'Guarda', x: 120, y: 450, tx: 120, ty: 450, wait: 0, dir: 3, wt: 0, patrol: [[100, 450], [380, 450]], pi: 0, g: 1, sayT: 0 });
  townWalkers.push({ spr: 'npc_guarda', n: 'Guarda', x: 860, y: 450, tx: 860, ty: 450, wait: 2, dir: 1, wt: 0, patrol: [[860, 450], [580, 450]], pi: 0, g: 1, sayT: 0 });

  // Town v3 layout: world portals semicircle around the obelisk
  WORLD_PORTALS.length = 0;
  {
    const pt = (a: number): [number, number] => [TOWN_OBELISK.x + Math.cos(a) * 560, TOWN_OBELISK.y + Math.sin(a) * 300];
    const A0 = (242 * Math.PI) / 180;
    const A1 = (-62 * Math.PI) / 180;
    const N = 600;
    const acc = [0];
    for (let i = 1; i <= N; i++) {
      const p0 = pt(A0 + ((A1 - A0) * (i - 1)) / N);
      const p1 = pt(A0 + ((A1 - A0) * i) / N);
      acc.push(acc[i - 1] + Math.hypot(p1[0] - p0[0], p1[1] - p0[1]));
    }
    for (let k = 0; k < 10; k++) {
      const tg = (acc[N] * k) / 9;
      let i = 0;
      while (i < N && acc[i] < tg) i++;
      const p = pt(A0 + ((A1 - A0) * i) / N);
      WORLD_PORTALS.push({ w: k + 1, x: Math.round(p[0]), y: Math.round(p[1]) });
    }
  }

  TOWN_QUICK_TRAVEL_SPOT.x = -99999;
  TOWN_QUICK_TRAVEL_SPOT.y = -99999;

  TOWN_HOUSES[0].x = -650;
  TOWN_HOUSES[0].y = 1400;
  TOWN_HOUSES[0].w = 150;
  TOWN_HOUSES[0].h = 70;
  TOWN_HOUSES[1].x = -250;
  TOWN_HOUSES[1].y = 1400;
  TOWN_HOUSES[1].w = 170;
  TOWN_HOUSES[1].h = 80;
  TOWN_HOUSES[1].roof = '#2f6a8a';
  TOWN_HOUSES[1].wall = '#d8c09a';

  TOWN_GUILD_HALL.x = 1250;
  TOWN_GUILD_HALL.y = 1360;
  TOWN_PET_SHOP.x = 1830;
  TOWN_PET_SHOP.y = 1370;
  TOWN_EAST_HOUSES[0].x = 820;
  TOWN_EAST_HOUSES[0].y = 1390;
  TOWN_EAST_HOUSES[1].x = 150;
  TOWN_EAST_HOUSES[1].y = 1940;
  TOWN_LAKE.x = 1590;
  TOWN_LAKE.y = 540;
  TOWN_LAKE.rx = 235;
  TOWN_LAKE.ry = 98;
  TOWN_WELL.x = -20;
  TOWN_WELL.y = 1400;

  TOWN_BOX_COLLIDERS.length = 0;
  TOWN_BOX_COLLIDERS.push([TOWN_MIN_X, 0, TOWN_WIDTH, 410]);
  TOWN_BOX_COLLIDERS.push(
    relocateBox('forge', [66, 560, 234, 728]),
    relocateBox('stall', [724, 570, 896, 694]),
    relocateBox('magic', [90, 880, 250, 1016]),
    relocateBox('rack', [690, 860, 890, 1014]),
    relocateBox('board', [282, 795, 338, 815]),
    relocateBox('work', [566, 505, 694, 572]),
  );
  for (const b of [
    [160, 1218, 250, 1240],
    [240, 1272, 272, 1292],
    [166, 1262, 196, 1282],
  ] as [number, number, number, number][]) {
    TOWN_BOX_COLLIDERS.push(relocateBox('kiro', b));
  }
  for (const H of TOWN_HOUSES) TOWN_BOX_COLLIDERS.push([H.x - H.w / 2 - 4, H.y - H.h - 20, H.x + H.w / 2 + 4, H.y + 4]);
  for (const H of TOWN_EAST_HOUSES) TOWN_BOX_COLLIDERS.push([H.x - H.w / 2 - 4, H.y - H.h - 20, H.x + H.w / 2 + 4, H.y + 4]);
  TOWN_BOX_COLLIDERS.push(
    [TOWN_GUILD_HALL.x - 85, TOWN_GUILD_HALL.y - 85, TOWN_GUILD_HALL.x + 85, TOWN_GUILD_HALL.y + 25],
    [TOWN_PET_SHOP.x - 75, TOWN_PET_SHOP.y - 85, TOWN_PET_SHOP.x + 75, TOWN_PET_SHOP.y + 5],
  );
  TOWN_BOX_COLLIDERS.push(
    [TOWN_GUARD_POST.x - 48, TOWN_GUARD_POST.y - 46, TOWN_GUARD_POST.x + 48, TOWN_GUARD_POST.y + 2],
    [TOWN_WELL.x - 28, TOWN_WELL.y - 28, TOWN_WELL.x + 28, TOWN_WELL.y + 6],
    [TOWN_WINDMILL.x - 46, TOWN_WINDMILL.y - 60, TOWN_WINDMILL.x + 46, TOWN_WINDMILL.y + 4],
    [TOWN_BARN.x - 90, TOWN_BARN.y - 70, TOWN_BARN.x + 90, TOWN_BARN.y + 4],
    [TOWN_ARCH.x - 74, TOWN_ARCH.y - 18, TOWN_ARCH.x - 42, TOWN_ARCH.y + 4],
    [TOWN_ARCH.x + 42, TOWN_ARCH.y - 18, TOWN_ARCH.x + 74, TOWN_ARCH.y + 4],
  );

  for (const [k, pos] of Object.entries(TOWN_NPC_POSITIONS)) {
    TOWN_NPCS[k].x = pos[0];
    TOWN_NPCS[k].y = pos[1];
  }
  // Borin now works inside his forge (talk to him through the forge door)
  for (const id of Object.keys(NPC_HOMES)) {
    TOWN_NPCS[id].x = -9999;
    TOWN_NPCS[id].y = -9999;
  }
  TOWN_NPCS.kiro.hi = [
    'Bem-vindo à Praça dos Portais! Cada portal leva a um mundo diferente.',
    'O portal do Mundo 1 fica à esquerda da entrada. Os outros abrem conforme você liberta os mundos.',
    'Cuidado com a Gangue dos Ogros. Se ver o ☠ no mapa, pense duas vezes.',
  ];
  TOWN_NPCS.rei.hi = [
    'Valdoria precisa de você, herói. Siga a avenida até a Praça dos Portais, lá no sul.',
    'Cada mundo libertado devolve um pedaço do reino. Não desista!',
  ];
  TOWN_NPCS.zona = {
    n: ZONE_SCOUT.n,
    r: ZONE_SCOUT.r,
    spr: ZONE_SCOUT.spr,
    x: -999,
    y: -999,
    dir: 2,
    hi1: [
      'Além daquele portão é tudo aberto. Ande, explore, e volte aqui pra me contar o que fez.',
      'Cuidado com a Gangue dos Ogros. Se ver o ☠ no mapa, pense duas vezes.',
      'O covil do Rei Lich fica no norte. Fique mais forte antes de ir.',
    ],
    hi: [
      'O acampamento é seguro. Lá fora, cada caverna é uma fase. A seta amarela mostra a próxima.',
      'Os monstros por aqui guardam as cavernas. Quanto mais fundo, mais fortes.',
      'Caverna com caveira é chefão. Vá preparado.',
    ],
  };

  TOWN_STREET_LAMPS.length = 0;
  for (const x of [-900, -450, -30, 300, 660, 1050, 1420, 1880]) TOWN_STREET_LAMPS.push([x, 946], [x, 1496]);
  for (const x of [-400, -60, 300, 660, 1050, 1400]) TOWN_STREET_LAMPS.push([x, 2046]);
  for (const y of [1180, 1730]) TOWN_STREET_LAMPS.push([430, y], [530, y]);
  for (const y of [1150, 1750]) TOWN_STREET_LAMPS.push([1640, y]);
  TOWN_STREET_LAMPS.push([370, 606], [590, 606]);

  TOWN_BANNER_XS.length = 0;
  TOWN_BANNER_XS.push(-1000, -820, -640, -460, -280, -100, 1010, 1190, 1370, 1550, 1730, 1910);

  // Street waypoint graph for town walkers
  const WP2: [number, number][] = [
    [480, 560], [330, 700], [630, 700], [480, 900], [-250, 900], [-650, 900],
    [880, 900], [1200, 900], [1590, 900], [480, 1450], [-250, 1450], [-700, 1450],
    [820, 1450], [1250, 1450], [1590, 1450], [480, 2000], [150, 2000], [820, 2000],
  ];
  const E: Record<number, number[]> = {
    0: [1, 2], 1: [0, 3], 2: [0, 3], 3: [1, 2, 4, 6, 9], 4: [3, 5], 5: [4],
    6: [3, 7], 7: [6, 8], 8: [7, 14], 9: [3, 10, 12, 15], 10: [9, 11], 11: [10],
    12: [9, 13], 13: [12, 14], 14: [13, 8], 15: [9, 16, 17], 16: [15], 17: [15],
  };
  for (const k of Object.keys(TOWN_WAYPOINT_GRAPH)) delete TOWN_WAYPOINT_GRAPH[Number(k)];
  Object.assign(TOWN_WAYPOINT_GRAPH, E);
  townWalkers.forEach((w, i) => {
    if ('WP' in w && w.WP) {
      w.WP = WP2;
      w.ni = [3, 6, 9, 10][i % 4];
      const p = WP2[w.ni];
      w.x = w.tx = p[0];
      w.y = w.ty = p[1];
    }
  });
  townWalkers.push({ spr: 'npc_tonho', n: 'Fazendeiro', x: -400, y: 1740, tx: -400, ty: 1740, wait: 1, dir: 2, wt: 0, patrol: [[-480, 1740], [-260, 1740], [-260, 1620], [-480, 1620]], pi: 0, sayT: 0 });
  townWalkers.push({ spr: 'npc_bardo', n: 'Marujo', x: 1590, y: 2160, tx: 1590, ty: 2160, wait: 3, dir: 0, wt: 0, patrol: [[1590, 2160], [1590, 2400], [1650, 2416], [1590, 2400]], pi: 0, sayT: 0 });
  townWalkers.push({ spr: 'npc_guarda', n: 'Guarda', x: 420, y: 2170, tx: 420, ty: 2170, wait: 2, dir: 2, wt: 0, patrol: [[420, 2170], [540, 2170]], pi: 0, g: 1, sayT: 0 });

  for (const f of fireflies) {
    f.x = TOWN_MIN_X + Math.random() * (TOWN_WIDTH - TOWN_MIN_X);
    f.y = 450 + Math.random() * (TOWN_HEIGHT - 500);
  }
  for (const c of driftingClouds) {
    c.x = TOWN_MIN_X + Math.random() * (TOWN_WIDTH - TOWN_MIN_X);
    c.y = Math.random() * TOWN_HEIGHT;
  }

  TOWN_DOORS.taverna.x = TOWN_HOUSES[0].x;
  TOWN_DOORS.taverna.y = TOWN_HOUSES[0].y + 8;
  TOWN_DOORS.casa.x = TOWN_HOUSES[1].x;
  TOWN_DOORS.casa.y = TOWN_HOUSES[1].y + 8;
  {
    const fb = relocateBox('forge', [66, 560, 234, 728]);
    TOWN_DOORS.ferraria.x = (fb[0] + fb[2]) / 2;
    TOWN_DOORS.ferraria.y = fb[3] + 4;
  }

  FURNITURE_CATALOG.forEach((f) => {
    f[2] *= 3;
  });
}
