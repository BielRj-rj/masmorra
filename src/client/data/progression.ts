/** Economy and progression tables: base stats, upgrades, talents, chests, modes, daily quests and prices. */

import type { StatModifier } from './stat-modifiers';

export type TalentDef = readonly [
  id: string,
  name: string,
  description: string,
  maxRank: number,
  apply: StatModifier,
];
export type TalentTree = readonly [title: string, talents: readonly TalentDef[]];

export interface QuestReward {
  /** Coins. */
  c?: number;
  /** Explicit XP; derived from coins when absent. */
  x?: number;
  /** Keys per rarity (common, rare, epic). */
  k?: readonly number[];
  /** Diamonds. */
  d?: number;
  /** Bonus talent points. */
  tal?: number;
}

/** One quest of an NPC or zone quest line. */
export interface QuestStep {
  t: string;
  /** Current progress. */
  v: () => number;
  /** Target progress. */
  n: number;
  r: QuestReward;
  /** Phase the quest expects the player to have reached. */
  prog?: number;
  w?: number;
}

/** Starting stats per class: [max HP, speed, armor, crit chance, signature ability, regen]. */
export const CLASS_BASE_STATS: Record<
  string,
  readonly [maxHp: number, speed: number, armor: number, crit: number, signatureAbility: string, regen: number]
> = {
  mago: [100, 178, 0, 0.05, 'missil', 0],
  guerreiro: [130, 168, 0.1, 0.05, 'espada', 0],
  assassino: [85, 195, 0, 0.1, 'adagas', 0],
  arqueiro: [95, 182, 0, 0.08, 'flecha', 0],
  curandeiro: [110, 172, 0.05, 0.05, 'luz', 0.5],
  necromante: [95, 175, 0, 0.05, 'invocar', 0],
};

/** Permanent upgrades bought with coins: levels of HP, damage, speed and magnet. */
export interface PermanentUpgrades {
  vida: number;
  dano: number;
  vel: number;
  ima: number;
}

export const PERMANENT_UPGRADES: readonly (readonly [key: keyof PermanentUpgrades, name: string, description: string])[] = [
  ['vida', 'Vida', '+15 de vida máxima'],
  ['dano', 'Dano', '+8% de dano'],
  ['vel', 'Velocidade', '+5% de velocidade'],
  ['ima', 'Ímã', '+20% de alcance de coleta'],
];

export const upgradeCost = (upgradeLevel: number) => [15, 30, 50, 80, 120][upgradeLevel];

export const KEY_RARITY_NAMES = ['comum', 'rara', 'épica'],
  KEY_RARITY_FILTERS = [
    'grayscale(1) brightness(1.5)',
    'hue-rotate(175deg) saturate(1.6)',
    'hue-rotate(235deg) saturate(1.8)',
  ];

export const TALENT_TREE_COLORS = ['#ff6a4a', '#4fb3ff', '#7dff8a'];

export const TALENT_TREES: readonly TalentTree[] = [
  [
    'Ataque',
    [
      ['furia', 'Fúria', '+3% de dano', 5, (q) => (q.dmg += 0.03)],
      ['precisao', 'Precisão', '+2% de crítico', 5, (q) => (q.crit += 0.02)],
      ['rapidez', 'Rapidez', 'Recarga 3% mais rápida', 3, (q) => (q.cd *= 0.97)],
      [
        'maestria',
        'Maestria',
        '+10% de dano e +10% de área',
        1,
        (q) => {
          q.dmg += 0.1;
          q.area *= 1.1;
        },
      ],
    ],
  ],
  [
    'Defesa',
    [
      ['vigor', 'Vigor', '+8 de vida', 5, (q) => (q.maxHp += 8)],
      ['couraca', 'Couraça', '+2% de armadura', 5, (q) => (q.armor = Math.min(0.6, q.armor + 0.02))],
      ['recup', 'Recuperação', '+0,3 de vida por segundo', 3, (q) => (q.regen += 0.3)],
      ['segunda', 'Segunda chance', 'Uma vez por partida, volta com 30% da vida', 1, (q) => (q.revive = 1)],
    ],
  ],
  [
    'Sorte',
    [
      ['agil', 'Agilidade', '+2% de velocidade', 5, (q) => (q.spd *= 1.02)],
      ['ganancia', 'Ganância', '+10% de moedas', 3, (q) => (q.coinMul = (q.coinMul || 1) + 0.1)],
      ['saber', 'Sabedoria', '+5% de XP', 3, (q) => (q.xpMul *= 1.05)],
      [
        'escolha',
        'Mestria',
        '+8% de dano e +8% de vida',
        1,
        (q) => {
          q.dmg *= 1.08;
          q.maxHp *= 1.08;
        },
      ],
    ],
  ],
];

/** The last field is not read anywhere; kept so the table matches saved shop data. */
export type ChestTier = readonly [
  name: string,
  price: number,
  minRarity: number,
  color: string,
  description: string,
  legacyUnused: number,
];

export const CHEST_TIERS: readonly ChestTier[] = [
  ['Baú comum', 100, 0, '#b8b0a4', 'Qualquer cor', 1],
  ['Baú raro', 375, 1, '#4fb3ff', 'Raro ou melhor', 1],
  ['Baú épico', 1000, 2, '#b07cff', 'Épico ou melhor', 2],
];

export const DUNGEON_MODES = [
  [
    'boss',
    'Desafio do chefe',
    'Chefe reforçado, você começa com 8 cartas. Prêmio: moedas, chave e item épico+.',
    1,
  ],
  ['gold', 'Masmorra do ouro', 'Inimigos que derrubam muito mais moedas.', 1],
  ['inf', 'Modo infinito', 'Andares sem fim, cada vez mais difíceis. Vale ranking.', 0],
];

export const DAILY_QUESTS = [
  { t: 'Derrote 25 Esqueletos hoje', k: 't_esq', n: 25, r: { c: 180, k: [1, 0, 0] } },
  { t: 'Derrote 150 inimigos hoje', k: 'kill', n: 150, r: { c: 200, k: [1, 0, 0] } },
  { t: 'Complete 3 fases hoje', k: 'phase', n: 3, r: { c: 250, k: [1, 0, 0] } },
  { t: 'Abra 2 baús hoje', k: 'chest', n: 2, r: { c: 200, d: 1 } },
];

export const scaledCoinReward = (coins: number) => Math.round((coins * 0.5) / 10) * 10;

export const questRewardXp = (reward: QuestReward) =>
  reward.x != null ? reward.x : Math.round(((reward.c || 60) * 1.2) / 10) * 10;

export const RARITY_PRICES = [270, 660, 1650, 3900, 9600];

export const FURNITURE_CATALOG: readonly (readonly [id: string, name: string, price: number, icon: string])[] = [
  ['cama2', 'Cama real com dossel', 900, '🛏'],
  ['tapete', 'Tapete persa', 300, '🟥'],
  ['lareira', 'Lareira de pedra', 1200, '🔥'],
  ['estante', 'Estante de livros', 500, '📚'],
  ['planta', 'Vasos de planta', 150, '🪴'],
  ['quadro', 'Quadro do herói', 400, '🖼'],
  ['armadura', 'Armadura decorativa', 900, '🛡'],
  ['mesa', 'Mesa com cadeiras', 350, '🪑'],
  ['bau', 'Baú do tesouro', 600, '🧰'],
  ['lustre', 'Lustre de velas', 700, '🕯'],
];

export const characterSlotPrice = (slotIndex: number) =>
  [0, 3000, 7500, 15000, 27000, 45000][slotIndex] || 60000;
