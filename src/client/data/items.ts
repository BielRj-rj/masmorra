import type { EquipSlot, HeroClassId } from '@shared/types';

export type ItemStatKey = 'dmg' | 'hp' | 'spd' | 'crit' | 'cd' | 'area';

export interface ItemRecord {
  lv?: number;
  u: string;
  s: EquipSlot;
  c: number;
  p: number;
  st: Partial<Record<ItemStatKey, number>>;
  set?: boolean;
  cl?: HeroClassId;
}

export const RARITY_TIERS: readonly (readonly [label: string, color: string])[] = [
  ['Comum', '#b8b0a4'],
  ['Rara', '#4fb3ff'],
  ['Épica', '#b07cff'],
  ['Lendária', '#ffb703'],
  ['Mítica', '#ff5a5a'],
];

export const RARITY_MULTIPLIERS: readonly number[] = [1, 1.6, 2.4, 3.5, 5];

export const CLASS_SLOT_NAMES: Record<HeroClassId, Record<EquipSlot, string>> = {
  mago: { arma: 'Cajado', armadura: 'Manto', amuleto: 'Orbe' },
  guerreiro: { arma: 'Espada', armadura: 'Armadura', amuleto: 'Medalhão' },
  assassino: { arma: 'Adagas', armadura: 'Capa sombria', amuleto: 'Anel' },
  arqueiro: { arma: 'Arco', armadura: 'Gibão', amuleto: 'Aljava' },
  curandeiro: { arma: 'Cetro', armadura: 'Túnica', amuleto: 'Relicário' },
  necromante: { arma: 'Foice', armadura: 'Mortalha', amuleto: 'Crânio' },
};

export const CLASS_SET_NAMES: Record<HeroClassId, string> = {
  mago: 'do Arquimago',
  guerreiro: 'do Rei',
  assassino: 'da Sombra',
  arqueiro: 'do Falcão',
  curandeiro: 'da Luz',
  necromante: 'da Cripta',
};

export const ITEM_STAT_DEFS: Record<ItemStatKey, readonly [label: string, isPercent: 0 | 1, base: number]> = {
  dmg: ['Dano', 1, 0.06],
  hp: ['Vida', 0, 12],
  spd: ['Velocidade', 1, 0.03],
  crit: ['Crítico', 1, 0.025],
  cd: ['Recarga', 1, 0.03],
  area: ['Área', 1, 0.04],
};

export const SLOT_PRIMARY_STAT: Record<EquipSlot, ItemStatKey> = {
  arma: 'dmg',
  armadura: 'hp',
  amuleto: 'crit',
};

export const EQUIP_SLOTS: readonly EquipSlot[] = ['arma', 'armadura', 'amuleto'];

export const RARITY_ADJECTIVES: readonly string[] = [
  ' do Recruta',
  ' do Veterano',
  ' do Campeão',
  ' dos Antigos',
  ' do Caos',
];

export const CLASS_ITEM_NAMES: Record<HeroClassId, Record<EquipSlot, readonly string[]>> = {
  mago: {
    arma: ['Varinha', 'Cajado', 'Cajado de Cristal', 'Cetro Arcano', 'Báculo Estelar'],
    armadura: ['Túnica de Aprendiz', 'Manto', 'Manto Rúnico', 'Vestes Arcanas', 'Manto Celestial'],
    amuleto: ['Pingente', 'Orbe', 'Grimório', 'Cristal Flutuante', 'Olho do Cosmos'],
  },
  guerreiro: {
    arma: ['Espada Curta', 'Espada Longa', 'Machado de Batalha', 'Martelo de Guerra', 'Montante Rúnico'],
    armadura: ['Gibão de Couro', 'Cota de Malha', 'Armadura de Placas', 'Armadura Real', 'Armadura do Dragão'],
    amuleto: ['Broquel', 'Escudo Redondo', 'Escudo de Torre', 'Escudo Real', 'Égide Dourada'],
  },
  assassino: {
    arma: ['Adaga', 'Kunais', 'Garras', 'Katana', 'Lâminas Gêmeas'],
    armadura: ['Capuz de Couro', 'Capa Sombria', 'Couro Noturno', 'Manto da Sombra', 'Véu do Vazio'],
    amuleto: ['Anel de Ferro', 'Anel de Prata', 'Anel de Rubi', 'Anel Sombrio', 'Anel do Eclipse'],
  },
  arqueiro: {
    arma: ['Arco Curto', 'Arco Longo', 'Besta', 'Pistola de Pederneira', 'Bacamarte Dourado'],
    armadura: ['Colete de Couro', 'Gibão', 'Couro de Caçador', 'Cota do Patrulheiro', 'Manto do Falcão'],
    amuleto: ['Aljava', 'Aljava Reforçada', 'Bolsa de Virotes', 'Cartucheira', 'Cartucheira Dourada'],
  },
  curandeiro: {
    arma: ['Maça', 'Cetro', 'Martelo Sagrado', 'Báculo da Luz', 'Cetro Solar'],
    armadura: ['Túnica', 'Hábito', 'Túnica Sagrada', 'Armadura de Templário', 'Vestes Divinas'],
    amuleto: ['Rosário', 'Relicário', 'Livro de Orações', 'Cálice Sagrado', 'Auréola'],
  },
  necromante: {
    arma: ['Foice Pequena', 'Foice', 'Cajado de Osso', 'Foice Ceifadora', 'Foice do Lich'],
    armadura: ['Mortalha', 'Manto de Ossos', 'Manto da Cripta', 'Couraça Óssea', 'Mortalha do Lich'],
    amuleto: ['Crânio', 'Lanterna de Almas', 'Tomo Proibido', 'Filactéria', 'Coroa de Ossos'],
  },
};

export const CLASS_ITEM_ICON_KINDS: Record<HeroClassId, Record<EquipSlot, readonly string[]>> = {
  mago: {
    arma: ['wand', 'staff', 'cstaff', 'scepter', 'starstaff'],
    armadura: ['robe', 'robe', 'robe', 'robe', 'robe'],
    amuleto: ['pendant', 'orb', 'tome', 'crystal', 'eye'],
  },
  guerreiro: {
    arma: ['ssword', 'lsword', 'axe', 'hammer', 'gsword'],
    armadura: ['leather', 'chain', 'plate', 'plate', 'plate'],
    amuleto: ['buckler', 'rshield', 'tshield', 'rshield', 'aegis'],
  },
  assassino: {
    arma: ['dagger', 'kunai', 'claws', 'katana', 'twin'],
    armadura: ['hood', 'cloak', 'leather', 'cloak', 'cloak'],
    amuleto: ['ring', 'ring', 'ring', 'ring', 'ring'],
  },
  arqueiro: {
    arma: ['sbow', 'lbow', 'xbow', 'pistol', 'blunder'],
    armadura: ['leather', 'leather', 'leather', 'chain', 'cloak'],
    amuleto: ['quiver', 'quiver', 'bag', 'bandolier', 'bandolier'],
  },
  curandeiro: {
    arma: ['mace', 'hscepter', 'hhammer', 'lstaff', 'sunscepter'],
    armadura: ['robe', 'robe', 'robe', 'plate', 'robe'],
    amuleto: ['rosary', 'reliq', 'pbook', 'chalice', 'halo'],
  },
  necromante: {
    arma: ['sickle', 'scythe', 'bstaff', 'scythe', 'lscythe'],
    armadura: ['robe', 'bone', 'robe', 'bone', 'bone'],
    amuleto: ['skull', 'lantern', 'tome', 'phyl', 'bcrown'],
  },
};

export const RARITY_METAL_PALETTES: readonly (readonly [base: string, light: string])[] = [
  ['#8d939c', '#b7bdc6'],
  ['#a9c4dc', '#e1eef9'],
  ['#b49ad8', '#e6dcff'],
  ['#e3ad3c', '#ffe08a'],
  ['#e2524f', '#ffb3a6'],
];

export const RARITY_GEM_COLORS: readonly string[] = ['#7ec8ff', '#4aa6ff', '#c070ff', '#ff9a2a', '#ff3050'];

export const CLASS_CLOTH_PALETTES: Record<HeroClassId, readonly string[]> = {
  mago: ['#5a4ab0', '#3a6ad0', '#6a3ab8', '#2a2a7a', '#1a1446'],
  guerreiro: ['#8a5a32', '#7a7a8a', '#9aa0aa', '#d4a52a', '#b0302a'],
  assassino: ['#4a3a30', '#3a3446', '#2a2a3a', '#2a1a3a', '#140a24'],
  arqueiro: ['#7a5a32', '#4a7a3a', '#3a6a2a', '#5a5a4a', '#2f6a4a'],
  curandeiro: ['#e8e0d0', '#d8c8a0', '#f4f0e8', '#c9ccd6', '#fff6d8'],
  necromante: ['#3a3a3a', '#4a4a3a', '#2a3a2a', '#3a2a3a', '#1a1a1a'],
};

export const RARITY_WOOD_COLORS: readonly string[] = ['#7a5030', '#8a5a32', '#6a3a2a', '#4a2a1a', '#2a1a2a'];

export function itemStatValue(it: ItemRecord, statKey: ItemStatKey): number {
  const roll = it.st[statKey] ?? 0;
  return ITEM_STAT_DEFS[statKey][2] * roll * RARITY_MULTIPLIERS[it.c] * (1 + 0.15 * it.p) * (1 + 0.05 * ((it.lv || 1) - 1));
}

export function formatItemStats(it: ItemRecord): string {
  return (Object.keys(it.st) as ItemStatKey[])
    .map((k) => {
      const v = itemStatValue(it, k);
      return `${ITEM_STAT_DEFS[k][0]} +${ITEM_STAT_DEFS[k][1] ? `${Math.round(v * 100)}%` : Math.round(v)}`;
    })
    .join(' · ');
}

export function pixelate(cv: HTMLCanvasElement): HTMLCanvasElement {
  const g = cv.getContext('2d')!;
  const W = cv.width;
  const H = cv.height;
  const d = g.getImageData(0, 0, W, H);
  const a = d.data;
  const o = new Uint8ClampedArray(a.length);
  const op = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < W && y < H && a[(y * W + x) * 4 + 3] > 110;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (op(x, y)) {
        let r = a[i];
        let gg = a[i + 1];
        let b = a[i + 2];
        const al = a[i + 3] / 255;
        r /= al;
        gg /= al;
        b /= al;
        let k = 1;
        if (!op(x, y - 1) || !op(x - 1, y)) k = 1.28;
        else if (!op(x, y + 1) || !op(x + 1, y)) k = 0.68;
        o[i] = Math.min(255, r * k);
        o[i + 1] = Math.min(255, gg * k);
        o[i + 2] = Math.min(255, b * k);
        o[i + 3] = 255;
      } else if (op(x - 1, y) || op(x + 1, y) || op(x, y - 1) || op(x, y + 1)) {
        o[i] = 26;
        o[i + 1] = 14;
        o[i + 2] = 38;
        o[i + 3] = 255;
      }
    }
  }
  d.data.set(o);
  g.putImageData(d, 0, 0);
  return cv;
}

const ICACHE: Record<string, string> = {};

export function renderItemIconDataUrl(c: HeroClassId, sl: EquipSlot, col: number): string {
  const k = `${c}|${sl}|${col}`;
  if (ICACHE[k]) return ICACHE[k];

  const cv = document.createElement('canvas');
  cv.width = cv.height = 32;
  const g = cv.getContext('2d')!;
  const kind = (CLASS_ITEM_ICON_KINDS[c] || CLASS_ITEM_ICON_KINDS.mago)[sl][col] || 'orb';
  const [M, M2] = RARITY_METAL_PALETTES[col];
  const G = RARITY_GEM_COLORS[col];
  const CL = (CLASS_CLOTH_PALETTES[c] || CLASS_CLOTH_PALETTES.mago)[col];
  const W = RARITY_WOOD_COLORS[col];

  const R = (x: number, y: number, w: number, h: number, f: string) => {
    g.fillStyle = f;
    g.fillRect(x, y, w, h);
  };
  const C = (x: number, y: number, r: number, f: string) => {
    g.fillStyle = f;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  const E = (x: number, y: number, rx: number, ry: number, f: string) => {
    g.fillStyle = f;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  };
  const P = (pts: readonly (readonly [number, number])[], f: string) => {
    g.fillStyle = f;
    g.beginPath();
    pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
    g.closePath();
    g.fill();
  };
  const L = (x1: number, y1: number, x2: number, y2: number, w: number, f: string) => {
    g.strokeStyle = f;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
  };
  const A = (x: number, y: number, r: number, a0: number, a1: number, w: number, f: string) => {
    g.strokeStyle = f;
    g.lineWidth = w;
    g.beginPath();
    g.arc(x, y, r, a0, a1);
    g.stroke();
  };
  const diag = (fn: () => void) => {
    g.save();
    g.translate(16, 16);
    g.rotate(Math.PI / 4);
    fn();
    g.restore();
  };
  const gem = (x: number, y: number, r: number) => {
    C(x, y, r, G);
    C(x - r * 0.35, y - r * 0.35, r * 0.4, '#ffffff');
  };

  g.lineCap = 'butt';
  switch (kind) {
    case 'wand':
      diag(() => { R(-1.5, -6, 3, 19, W); R(-2.5, 10, 5, 3, M); gem(0, -8, 3); });
      break;
    case 'staff':
      diag(() => { R(-1.5, -10, 3, 25, W); A(0, -11, 4, Math.PI * 0.9, Math.PI * 2.1, 2.5, W); gem(0, -11, 2.6); R(-2.5, 1, 5, 2, M); });
      break;
    case 'cstaff':
      diag(() => { R(-1.5, -7, 3, 22, W); P([[0, -16], [4, -10], [0, -4], [-4, -10]], G); P([[0, -16], [1.5, -10], [0, -5], [-1, -10]], '#ffffffaa'); R(-3, -5, 6, 2, M); R(-3, 4, 6, 2, M); });
      break;
    case 'scepter':
      diag(() => { R(-1.5, -6, 3, 21, M); C(0, -9, 5.5, M); C(0, -9, 3.2, G); R(-4, -4, 8, 2.5, M2); R(-2.5, 12, 5, 3, M2); });
      break;
    case 'starstaff':
      diag(() => { R(-1.5, -6, 3, 21, '#2a2a5a'); A(0, -10, 6, 0, Math.PI * 2, 2, M); P([[0, -17], [1.8, -12], [7, -11], [2.8, -8], [4, -3], [0, -6], [-4, -3], [-2.8, -8], [-7, -11], [-1.8, -12]], M2); C(0, -10, 2, G); });
      break;
    case 'ssword':
      diag(() => { P([[-2.5, -9], [0, -14], [2.5, -9], [2.5, 5], [-2.5, 5]], M); R(-0.5, -11, 1, 15, M2); R(-6, 5, 12, 2.5, W); R(-1.5, 7, 3, 6, '#5a3a22'); C(0, 14, 2, M); });
      break;
    case 'lsword':
      diag(() => { P([[-2.5, -11], [0, -16], [2.5, -11], [2.5, 5], [-2.5, 5]], M); R(-0.5, -13, 1, 17, M2); P([[-7, 4], [7, 4], [5, 7], [-5, 7]], M2); gem(0, 5.5, 1.6); R(-1.5, 7, 3, 7, '#4a2a1a'); C(0, 15, 2.2, M2); });
      break;
    case 'axe':
      diag(() => { R(-1.5, -12, 3, 27, W); P([[1, -12], [9, -16], [11, -8], [9, 0], [1, -4]], M); P([[8, -15], [10, -8], [8, -1]], M2); P([[-1, -11], [-6, -13], [-6, -5], [-1, -6]], M); R(-2.5, 12, 5, 2, M); });
      break;
    case 'hammer':
      diag(() => { R(-1.5, -8, 3, 23, W); R(-8, -15, 16, 9, M); R(-8, -15, 16, 2.5, M2); R(-9, -12, 2, 3, M2); R(7, -12, 2, 3, M2); gem(0, -10.5, 2); R(-2.5, 10, 5, 2, M); });
      break;
    case 'gsword':
      diag(() => { P([[-3.5, -11], [0, -17], [3.5, -11], [3.5, 4], [-3.5, 4]], M); R(-0.7, -14, 1.4, 17, G); P([[-9, 3], [9, 3], [7, 7], [-7, 7]], M2); P([[-9, 3], [-11, 0], [-8, 4]], M2); P([[9, 3], [11, 0], [8, 4]], M2); gem(0, 5, 2); R(-1.5, 7, 3, 7, '#3a1a1a'); C(0, 15, 2.4, M2); });
      break;
    case 'dagger':
      diag(() => { P([[-2, -4], [0, -12], [2, -4], [2, 4], [-2, 4]], M); R(-0.4, -9, 0.8, 12, M2); R(-5, 4, 10, 2, W); R(-1.2, 6, 2.4, 6, '#3a2a1a'); C(0, 13, 1.6, M); });
      break;
    case 'kunai':
      for (const [dx, dy, r] of [[-5, 2, 0.5], [5, -2, 0.9]]) {
        g.save(); g.translate(16 + dx, 16 + dy); g.rotate(r);
        P([[-2.5, -3], [0, -12], [2.5, -3], [1, 3], [-1, 3]], M);
        R(-0.4, -9, 0.8, 9, M2); R(-1, 3, 2, 6, '#2a2a2a'); A(0, 11, 2, 0, Math.PI * 2, 1.2, M);
        g.restore();
      }
      break;
    case 'claws':
      R(9, 18, 14, 8, '#3a2a3a'); R(9, 17, 14, 2, M);
      for (let k2 = 0; k2 < 3; k2++) {
        P([[11 + k2 * 4.5, 17], [13 + k2 * 4.5, 17], [9 + k2 * 5, 3 + k2], [8.5 + k2 * 5, 4 + k2]], M);
        L(10 + k2 * 4.6, 15, 9 + k2 * 5, 6 + k2, 0.8, M2);
      }
      break;
    case 'katana':
      diag(() => { g.save(); g.rotate(0.06); P([[-1.6, -15], [1.8, -11], [1.8, 6], [-1.6, 6]], M); R(0.6, -12, 0.8, 17, M2); E(0, 6.5, 4.5, 1.6, M2); R(-1.5, 8, 3, 8, '#2a1a3a'); for (let k2 = 0; k2 < 3; k2++) R(-1.5, 9 + k2 * 2.5, 3, 1, G); g.restore(); });
      break;
    case 'twin':
      for (const s of [-1, 1]) {
        g.save(); g.translate(16, 16); g.rotate((s * Math.PI) / 4);
        P([[-2, -4], [0, -14], [2, -4], [2, 5], [-2, 5]], M);
        R(-0.4, -11, 0.8, 14, G); R(-5, 5, 10, 2, M2); R(-1.2, 7, 2.4, 6, '#2a1a2a');
        g.restore();
      }
      break;
    case 'sbow':
      A(10, 16, 11, -1.1, 1.1, 3, W); L(14.8, 6, 14.8, 26, 1, '#e8e0d0'); L(4, 16, 26, 16, 1.5, W); P([[26, 16], [22, 13.5], [22, 18.5]], M); R(4, 14.5, 3, 3, '#c0303a');
      break;
    case 'lbow':
      A(8, 16, 14, -1.15, 1.15, 3.2, W); L(13, 3.5, 13, 28.5, 1, '#e8e0d0'); R(19, 13, 3, 6, M); L(3, 16, 28, 16, 1.5, W); P([[29, 16], [25, 13], [25, 19]], M2); R(3, 14.5, 3, 3, '#3a8a4a');
      break;
    case 'xbow':
      R(6, 14, 22, 4, W); R(20, 12, 9, 8, W); A(10, 16, 9, -1.3, 1.3, 3, M); L(12, 8, 12, 24, 1, '#e8e0d0'); R(6, 15, 18, 1.5, M2); P([[4, 16], [8, 14], [8, 18]], M2); R(24, 20, 4, 6, '#4a2a1a');
      break;
    case 'pistol':
      R(4, 10, 20, 5, M); R(4, 10, 20, 1.5, M2); R(2, 9.5, 3, 6, M2); P([[16, 14], [24, 14], [27, 26], [21, 27]], W); R(15, 15, 4, 4, M); A(17, 18, 3, 0, Math.PI, 1.2, M); R(22, 7, 3, 4, M); gem(22, 17, 1.4);
      break;
    case 'blunder':
      P([[2, 8], [8, 10], [8, 15], [2, 17]], M2); R(6, 10, 18, 5, M); R(6, 10, 18, 1.5, M2); P([[18, 14], [26, 13], [29, 24], [22, 26]], W); R(17, 15, 4, 4, M2);
      for (let k2 = 0; k2 < 3; k2++) R(9 + k2 * 4, 10, 1, 5, '#8a5a1a');
      gem(24, 19, 1.6);
      break;
    case 'mace':
      diag(() => { R(-1.5, -6, 3, 21, W); C(0, -10, 6, M); for (let k2 = 0; k2 < 6; k2++) { const a = (k2 / 6) * Math.PI * 2; P([[Math.cos(a) * 5, -10 + Math.sin(a) * 5], [Math.cos(a + 0.25) * 9, -10 + Math.sin(a + 0.25) * 9], [Math.cos(a + 0.5) * 5, -10 + Math.sin(a + 0.5) * 5]], M2); } R(-2.5, 12, 5, 3, M); });
      break;
    case 'hscepter':
      diag(() => { R(-1.5, -5, 3, 20, M2); R(-1.5, -16, 3, 12, M); R(-6, -12, 12, 3, M); gem(0, -10.5, 2); R(-3, 12, 6, 2.5, M); });
      break;
    case 'hhammer':
      diag(() => { R(-1.5, -8, 3, 23, '#f4efe6'); R(-8, -15, 16, 9, M); R(-2, -15, 4, 9, M2); R(-8, -11.5, 16, 2, M2); gem(0, -10.5, 1.8); R(-2.5, 10, 5, 2, M); });
      break;
    case 'lstaff':
      diag(() => { R(-1.5, -6, 3, 21, '#f4efe6'); A(0, -11, 5.5, 0, Math.PI * 2, 2.5, M); P([[0, -18], [1.5, -11], [0, -4], [-1.5, -11]], M2); P([[-7, -11], [0, -12.5], [7, -11], [0, -9.5]], M2); C(0, -11, 2, '#fff6c0'); });
      break;
    case 'sunscepter':
      diag(() => { R(-1.5, -5, 3, 20, M); for (let k2 = 0; k2 < 8; k2++) { const a = (k2 / 8) * Math.PI * 2; P([[Math.cos(a - 0.2) * 5, -11 + Math.sin(a - 0.2) * 5], [Math.cos(a) * 10, -11 + Math.sin(a) * 10], [Math.cos(a + 0.2) * 5, -11 + Math.sin(a + 0.2) * 5]], M2); } C(0, -11, 5, M); C(0, -11, 3, G); R(-3, 11, 6, 3, M2); });
      break;
    case 'sickle':
      diag(() => { R(-1.5, -4, 3, 19, W); A(4, -6, 7, Math.PI * 0.95, Math.PI * 1.9, 3.2, M); A(4, -6, 7, Math.PI * 1.1, Math.PI * 1.7, 1, M2); });
      break;
    case 'scythe':
      diag(() => { R(-1.5, -15, 3, 30, W); P([[0, -15], [13, -12], [16, -6], [9, -10], [1, -11]], M); L(3, -13.5, 13, -11.5, 1, M2); R(-3, -4, 6, 2, M); });
      break;
    case 'bstaff':
      diag(() => { R(-1.5, -6, 3, 21, '#e8e0d0'); for (let k2 = 0; k2 < 4; k2++) R(-2.5, -2 + k2 * 5, 5, 1.5, '#c8c0b0'); C(0, -10, 5, '#e8e0d0'); R(-3, -11, 2.2, 2.2, '#1a0f26'); R(0.8, -11, 2.2, 2.2, '#1a0f26'); R(-1, -7, 2, 1.5, '#1a0f26'); C(-1.9, -9.9, 0.8, G); C(1.9, -9.9, 0.8, G); });
      break;
    case 'lscythe':
      diag(() => { R(-1.5, -15, 3, 30, '#2a1a2a'); P([[0, -15], [15, -13], [18, -5], [10, -10], [1, -10]], M); L(3, -13.5, 15, -12, 1, G); C(0, -15, 3, '#e8e0d0'); R(-1.6, -16, 1.2, 1.2, '#1a0f26'); R(0.4, -16, 1.2, 1.2, '#1a0f26'); gem(0, -6, 1.8); });
      break;
    case 'robe':
      P([[9, 6], [23, 6], [27, 29], [5, 29]], CL); P([[12, 6], [20, 6], [16, 14]], M2); R(7, 15, 18, 3, M); gem(16, 16.5, 1.6);
      for (let k2 = 0; k2 < col; k2++) R(6, 26, 20, 1.5, M2);
      P([[9, 6], [5, 13], [7, 15], [11, 9]], CL); P([[23, 6], [27, 13], [25, 15], [21, 9]], CL);
      if (col >= 2) R(15, 18, 2, 11, M2);
      break;
    case 'leather':
      P([[9, 6], [23, 6], [24, 26], [8, 26]], CL); P([[9, 6], [4, 10], [6, 16], [10, 11]], CL); P([[23, 6], [28, 10], [26, 16], [22, 11]], CL); R(15.5, 6, 1, 20, '#2a1a10');
      for (let k2 = 0; k2 < 4; k2++) R(13, 9 + k2 * 4, 6, 1, '#2a1a10');
      R(8, 19, 16, 3, '#4a2a14'); R(14.5, 19, 3, 3, M);
      if (col >= 3) { R(4, 9, 5, 3, M); R(23, 9, 5, 3, M); }
      break;
    case 'chain':
      P([[9, 6], [23, 6], [25, 27], [7, 27]], M);
      for (let y = 8; y < 27; y += 3) for (let x = 8 + (y % 2); x < 25; x += 3) R(x, y, 1.5, 1.5, '#4a4e58');
      P([[9, 6], [3, 10], [5, 17], [10, 11]], M2); P([[23, 6], [29, 10], [27, 17], [22, 11]], M2); R(7, 18, 18, 3, '#5a3a22'); R(14.5, 18, 3, 3, M2);
      if (col >= 3) R(13, 8, 6, 6, CL);
      break;
    case 'plate':
      P([[9, 7], [23, 7], [24, 26], [8, 26]], M); P([[10, 7], [22, 7], [16, 13]], M2); R(15.3, 13, 1.4, 13, M2); P([[3, 7], [11, 5], [11, 13], [4, 14]], M2); P([[29, 7], [21, 5], [21, 13], [28, 14]], M2); R(8, 19, 16, 3, CL); gem(16, 20.5, 1.8);
      if (col >= 3) P([[16, 9], [19, 12], [16, 15], [13, 12]], CL);
      if (col >= 4) { P([[3, 7], [1, 2], [7, 5]], M2); P([[29, 7], [31, 2], [25, 5]], M2); }
      break;
    case 'cloak':
      P([[10, 5], [22, 5], [28, 30], [4, 30]], CL); P([[10, 5], [22, 5], [20, 14], [12, 14]], '#0a0614'); C(16, 6, 6, CL); E(16, 9, 3.5, 3, '#0a0614'); C(14.5, 9, 0.8, G); C(17.5, 9, 0.8, G); R(9, 14, 14, 2, M);
      for (let k2 = 0; k2 < col; k2++) L(8 + k2 * 4, 30, 10 + k2 * 3, 18, 1, M);
      break;
    case 'hood':
      P([[16, 3], [27, 13], [26, 28], [6, 28], [5, 13]], CL); E(16, 15, 6, 7, '#0a0614'); C(13.5, 15, 1, G); C(18.5, 15, 1, G); R(6, 24, 20, 2, M);
      break;
    case 'bone':
      P([[9, 6], [23, 6], [25, 28], [7, 28]], CL);
      for (let k2 = 0; k2 < 4; k2++) A(16, 11 + k2 * 4, 7, Math.PI * 0.15, Math.PI * 0.85, 1.6, '#e8e0d0');
      R(15, 8, 2, 18, '#e8e0d0'); C(5, 9, 4, '#e8e0d0'); C(27, 9, 4, '#e8e0d0'); R(4, 8, 2, 2, '#1a0f26'); R(26, 8, 2, 2, '#1a0f26'); gem(16, 8, 1.6);
      break;
    case 'pendant':
      A(16, 8, 8, Math.PI * 0.1, Math.PI * 0.9, 1.2, M2); A(16, 8, 8, Math.PI * 1.1, Math.PI * 1.9, 1.2, M2); P([[16, 12], [21, 18], [16, 26], [11, 18]], M); gem(16, 19, 3);
      break;
    case 'orb':
      E(16, 27, 8, 3, M); P([[10, 27], [22, 27], [19, 22], [13, 22]], M2); C(16, 14, 9, G); C(13, 11, 3, '#ffffffbb'); C(19, 17, 1.5, '#ffffff88');
      break;
    case 'tome':
      P([[6, 6], [24, 4], [26, 26], [8, 28]], CL); P([[8, 8], [22, 6], [24, 24], [10, 26]], '#f4efe6'); P([[9, 9], [21, 7], [23, 23], [11, 25]], CL); R(14, 12, 6, 6, M); gem(17, 15, 2); R(25, 8, 2, 16, M2);
      break;
    case 'crystal':
      P([[16, 2], [22, 12], [16, 26], [10, 12]], G); P([[16, 2], [18, 12], [16, 24], [14, 12]], '#ffffff88');
      for (const [x, y] of [[6, 8], [26, 10], [8, 22], [24, 22]]) P([[x, y - 3], [x + 2, y], [x, y + 3], [x - 2, y]], M2);
      E(16, 29, 7, 2, '#00000055');
      break;
    case 'eye':
      P([[2, 16], [16, 6], [30, 16], [16, 26]], M2); C(16, 16, 7, '#f4efe6'); C(16, 16, 5, G); C(16, 16, 2.4, '#1a0f26'); C(14.5, 14.5, 1.2, '#ffffff');
      for (let k2 = 0; k2 < 8; k2++) { const a = (k2 / 8) * Math.PI * 2; R(16 + Math.cos(a) * 13 - 1, 16 + Math.sin(a) * 11 - 1, 2, 2, M); }
      break;
    case 'buckler':
      C(16, 16, 11, W); C(16, 16, 8, M); C(16, 16, 3.5, M2);
      for (let k2 = 0; k2 < 4; k2++) { const a = (k2 / 4) * Math.PI * 2 + 0.8; C(16 + Math.cos(a) * 9.5, 16 + Math.sin(a) * 9.5, 1.2, M2); }
      break;
    case 'rshield':
      C(16, 16, 13, M); C(16, 16, 10.5, CL); R(14.5, 4, 3, 24, M2); R(4, 14.5, 24, 3, M2); C(16, 16, 4, M); gem(16, 16, 2.4);
      break;
    case 'tshield':
      P([[6, 3], [26, 3], [26, 22], [16, 30], [6, 22]], M); P([[8, 5], [24, 5], [24, 21], [16, 27], [8, 21]], CL); R(15, 5, 2, 22, M2); R(8, 12, 16, 2, M2); gem(16, 13, 2.2);
      break;
    case 'aegis':
      P([[5, 3], [27, 3], [27, 20], [16, 31], [5, 20]], M); P([[8, 6], [24, 6], [24, 19], [16, 27], [8, 19]], M2); P([[16, 8], [21, 14], [16, 24], [11, 14]], G); C(16, 15, 2.2, '#ffffff'); P([[5, 3], [2, 0], [9, 3]], M); P([[27, 3], [30, 0], [23, 3]], M);
      break;
    case 'ring':
      A(16, 19, 8, 0, Math.PI * 2, 3.2, M); A(16, 19, 8, Math.PI * 1.1, Math.PI * 1.6, 1.2, M2); P([[16, 4], [21, 9], [16, 14], [11, 9]], M2); gem(16, 9, 3.2 - (col < 1 ? 1 : 0));
      if (col >= 3) { P([[9, 7], [12, 9], [9, 11]], M); P([[23, 7], [20, 9], [23, 11]], M); }
      break;
    case 'quiver':
      P([[9, 10], [19, 6], [25, 26], [15, 30]], W); P([[10, 12], [19, 8], [20, 11], [11, 15]], M); L(12, 8, 8, 1, 1.4, '#e8e0d0'); L(15, 7, 13, 0, 1.4, '#e8e0d0'); L(18, 6, 18, 0, 1.4, '#e8e0d0'); P([[6, 0], [10, 1], [8, 4]], '#c0303a'); P([[11, -1], [15, 0], [13, 3]], '#c0303a'); P([[16, -1], [20, 0], [18, 3]], '#c0303a');
      if (col >= 1) R(13, 18, 6, 2, M2);
      break;
    case 'bag':
      P([[7, 10], [25, 10], [27, 28], [5, 28]], W); P([[7, 10], [25, 10], [23, 16], [9, 16]], '#5a3a22'); R(14, 14, 4, 4, M); L(9, 2, 9, 10, 1.4, M2); L(13, 2, 13, 10, 1.4, M2); P([[8, 0], [10, 0], [10, 3], [8, 3]], M); P([[12, 0], [14, 0], [14, 3], [12, 3]], M);
      break;
    case 'bandolier':
      L(4, 4, 28, 28, 5, W);
      for (let k2 = 0; k2 < 5; k2++) { const x = 7 + k2 * 4.5; const y = 7 + k2 * 4.5; R(x - 2, y - 4, 4, 6, M2); R(x - 2, y - 5, 4, 1.5, '#c08a2a'); }
      if (col >= 4) gem(26, 26, 2.2);
      break;
    case 'rosary':
      A(16, 14, 10, 0, Math.PI * 2, 1, M2);
      for (let k2 = 0; k2 < 14; k2++) { const a = (k2 / 14) * Math.PI * 2; C(16 + Math.cos(a) * 10, 14 + Math.sin(a) * 10, 1.7, k2 % 4 ? M : G); }
      R(15, 24, 2, 8, M2); R(12, 26, 8, 2, M2);
      break;
    case 'reliq':
      P([[10, 8], [22, 8], [24, 26], [8, 26]], M); P([[12, 10], [20, 10], [21, 24], [11, 24]], CL); R(14.5, 12, 3, 10, M2); R(12, 15, 8, 2.5, M2); P([[10, 8], [16, 2], [22, 8]], M2); gem(16, 5.5, 1.4);
      break;
    case 'pbook':
      P([[5, 7], [16, 9], [27, 7], [27, 26], [16, 28], [5, 26]], '#f4efe6'); L(16, 9, 16, 28, 1.2, '#c8c0a8');
      for (let k2 = 0; k2 < 4; k2++) { R(8, 12 + k2 * 3, 6, 1, '#8a8070'); R(18, 12 + k2 * 3, 6, 1, '#8a8070'); }
      R(14, 2, 4, 8, G);
      break;
    case 'chalice':
      P([[8, 5], [24, 5], [21, 15], [11, 15]], M); E(16, 6, 8, 2.5, '#c0303a'); R(14.5, 15, 3, 8, M); E(16, 26, 8, 3, M); gem(16, 10, 2); P([[10, 6], [12, 6], [12, 13]], M2);
      break;
    case 'halo':
      A(16, 14, 11, 0, Math.PI * 2, 3.5, M2); A(16, 14, 11, Math.PI * 1.1, Math.PI * 1.7, 1.4, '#ffffff');
      for (let k2 = 0; k2 < 4; k2++) { const a = (k2 / 4) * Math.PI * 2 + Math.PI / 4; P([[16 + Math.cos(a) * 14, 14 + Math.sin(a) * 14], [16 + Math.cos(a + 0.15) * 11, 14 + Math.sin(a + 0.15) * 11], [16 + Math.cos(a - 0.15) * 11, 14 + Math.sin(a - 0.15) * 11]], M2); }
      gem(16, 3, 2);
      break;
    case 'skull':
      C(16, 14, 10, '#e8e0d0'); R(10, 20, 12, 7, '#e8e0d0'); E(12, 14, 3, 3.5, '#1a0f26'); E(20, 14, 3, 3.5, '#1a0f26'); P([[16, 17], [17.5, 20], [14.5, 20]], '#1a0f26');
      for (let k2 = 0; k2 < 4; k2++) R(11.5 + k2 * 2.6, 23, 1, 4, '#1a0f26');
      C(12, 14, 1, G); C(20, 14, 1, G);
      break;
    case 'lantern':
      R(15, 1, 2, 4, M); A(16, 5, 3, Math.PI, 0, 1.4, M); P([[9, 8], [23, 8], [21, 26], [11, 26]], M); P([[11, 10], [21, 10], [19.5, 24], [12.5, 24]], G); C(16, 17, 3, '#e6fff0'); R(15.3, 10, 1.4, 14, M); R(8, 26, 16, 3, M2);
      break;
    case 'phyl':
      P([[16, 1], [23, 10], [23, 22], [16, 31], [9, 22], [9, 10]], M); P([[16, 4], [20, 11], [20, 21], [16, 27], [12, 21], [12, 11]], G); C(16, 16, 3, '#ffffff');
      for (const y of [10, 22]) R(9, y, 14, 1.5, M2);
      break;
    case 'bcrown':
      R(6, 18, 20, 7, '#e8e0d0');
      for (let k2 = 0; k2 < 5; k2++) P([[6 + k2 * 5, 18], [8.5 + k2 * 5, 6 + (k2 % 2) * 4], [11 + k2 * 5, 18]], '#e8e0d0');
      for (let k2 = 0; k2 < 3; k2++) C(9 + k2 * 7, 21.5, 1.6, G);
      R(6, 24, 20, 2, M);
      break;
    default:
      C(16, 16, 10, G);
  }

  if (col >= 3) {
    g.globalCompositeOperation = 'destination-over';
    C(16, 16, 15, 'rgba(255,255,255,0)');
    g.globalCompositeOperation = 'source-over';
  }

  pixelate(cv);
  const url = cv.toDataURL();
  ICACHE[k] = url;
  return url;
}

export function itemIconHtml(c: HeroClassId, sl: EquipSlot, px = 48, col = 0): string {
  return `<img class="ic2${col >= 3 ? ' ic2g' : ''}" src="${renderItemIconDataUrl(c, sl, col)}" width="${px}" height="${px}" alt="" draggable="false" style="--rc:${RARITY_TIERS[col][1]}">`;
}
