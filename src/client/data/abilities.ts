/** Hero abilities: level-up cards, evolutions, orbiting skills, active skills (Q/E/R) and subclasses. */

import type { StatModifier } from './stat-modifiers';

/** Short field names are read by the untyped runtime; documented here until that code is typed. */
export interface AbilityCard {
  /** Display name. */
  n: string;
  /** Icon key in the icon path table. */
  i: string;
  /** Rarity required to unlock the card. */
  un: string;
  /** Rarity of the card's upgrades. */
  up: string;
  /** Description shown on the card. */
  d: string;
  /** Upgrade text for the level being reached. */
  u: (level: number) => string;
}

export interface OrbitingAbility {
  /** Orbit radius in pixels. */
  R: number;
  /** Angular speed in radians per second (negative spins clockwise). */
  s: number;
  /** Number of orbiting projectiles at a given ability level. */
  n: (level: number) => number;
  /** Damage per hit at a given ability level. */
  d: (level: number) => number;
  en: number;
  ed: number;
}

export type ActiveSkillDef = readonly [
  id: string,
  name: string,
  icon: string,
  description: string,
  cooldownSeconds: number,
  unlockPrice: number,
  requiredLevel: number,
];

export interface Subclass {
  id: string;
  /** Display name. */
  n: string;
  /** Weapon name. */
  w: string;
  /** Ability granted by the subclass weapon. */
  ab: string;
  /** Description. */
  d: string;
  mod: StatModifier;
  /** Quest counter key, required amount and quest text that unlock the subclass. */
  qt: string;
  qn: number;
  qd: string;
}

export const ICON_PATHS: Record<string, string> = {
  bolt: 'M13 2 5 13h6l-1 9 8-12h-6z',
  flame: 'M12 3c3 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-3-1-5 0-7z',
  snow: 'M12 2v20M3.5 7l17 10M3.5 17l17-10',
  orb: 'M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 2v3M12 19v3M2 12h3M19 12h3',
  star: 'M12 2l3 7 7 .5-5.5 4.5 2 7-6.5-4-6.5 4 2-7L2 9.5 9 9z',
  sword: 'M19 3 8 14M6 12l6 6M4 20l3-3M19 3h2v2',
  axe: 'M7 21 17 7M13 4c4-1 7 2 6 6-2-1-4-3-6-6z',
  spin: 'M12 3a9 9 0 1 1-9 9M12 7a5 5 0 1 1-5 5',
  wave: 'M2 10c3-4 6-4 9 0s6 4 9 0M2 16c3-4 6-4 9 0s6 4 9 0',
  shield: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z',
  heart: 'M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z',
  boot: 'M7 3v10l-3 4v3h15v-3l-6-2V3z',
  magnet: 'M6 3v9a6 6 0 0 0 12 0V3M6 7h4M14 7h4',
  fist: 'M5 12l7-9 7 9-7 9z',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  clock: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l3 3',
  drop: 'M12 2s7 8 7 13a7 7 0 0 1-14 0c0-5 7-13 7-13z',
  book: 'M4 4h7v16H4zM13 4h7v16h-7z',
  meteor: 'M10 15a5 5 0 1 0 10 0a5 5 0 1 0-10 0M3 3l8 8M7 2l5 5M2 7l5 5',
  stomp: 'M3 20h18M7 16l5-12 5 12M4 13l3 3M20 13l-3 3',
  arrow: 'M4 20 20 4M13 4h7v7M4 20l2-5 3 3z',
  rain: 'M6 3v9M12 6v9M18 3v9M3 20h18',
};

export const ABILITY_CARDS: Record<string, AbilityCard> = {
  missil: {
    n: 'Míssil arcano',
    i: 'star',
    un: 'c',
    up: 'c',
    d: 'Dispara mísseis mágicos no inimigo mais perto.',
    u: (level) => (level === 2 || level === 4 ? '+1 míssil e +3 de dano' : '+3 de dano'),
  },
  fogo: {
    n: 'Bola de fogo',
    i: 'flame',
    un: 'r',
    up: 'c',
    d: 'Lança uma bola de fogo que explode em área.',
    u: () => 'Explosão maior e +8 de dano',
  },
  raio: {
    n: 'Raio em cadeia',
    i: 'bolt',
    un: 'r',
    up: 'c',
    d: 'Um raio que pula de inimigo em inimigo.',
    u: () => '+1 salto e +5 de dano',
  },
  gelo: {
    n: 'Nova de gelo',
    i: 'snow',
    un: 'r',
    up: 'c',
    d: 'Onda de gelo à sua volta: dano e inimigos lentos.',
    u: () => 'Onda maior e +5 de dano',
  },
  orbes: {
    n: 'Orbes arcanos',
    i: 'orb',
    un: 'r',
    up: 'c',
    d: 'Orbes giram ao seu redor e acertam quem encostar.',
    u: () => '+1 orbe e +3 de dano',
  },
  meteoro: {
    n: 'Chuva de meteoros',
    i: 'meteor',
    un: 'l',
    up: 'r',
    d: 'Meteoros caem em cima dos inimigos.',
    u: (level) => (level % 2 ? '+12 de dano' : '+1 meteoro e +12 de dano'),
  },
  espada: {
    n: 'Espadada',
    i: 'sword',
    un: 'c',
    up: 'c',
    d: 'Golpe em arco no inimigo mais perto.',
    u: () => 'Golpe mais largo e +6 de dano',
  },
  redemoinho: {
    n: 'Redemoinho',
    i: 'spin',
    un: 'r',
    up: 'c',
    d: 'Gira com a espada acertando tudo em volta.',
    u: () => 'Gira por mais tempo, área maior, +4 de dano',
  },
  machado: {
    n: 'Machado bumerangue',
    i: 'axe',
    un: 'r',
    up: 'c',
    d: 'Arremessa um machado que vai e volta.',
    u: (level) => (level === 3 ? '+1 machado e +6 de dano' : '+6 de dano'),
  },
  pisao: {
    n: 'Pisão sísmico',
    i: 'stomp',
    un: 'r',
    up: 'c',
    d: 'Pisa no chão: dano em área e atordoa.',
    u: () => 'Área maior, atordoa mais, +8 de dano',
  },
  espinhos: {
    n: 'Armadura de espinhos',
    i: 'shield',
    un: 'c',
    up: 'c',
    d: 'Quem encostar em você leva dano.',
    u: () => '+6 de dano dos espinhos',
  },
  adagas: {
    n: 'Adagas',
    i: 'sword',
    un: 'c',
    up: 'c',
    d: 'Arremessa adagas rápidas no inimigo mais perto.',
    u: (level) => (level === 2 || level === 4 ? '+1 adaga e +3 de dano' : '+3 de dano'),
  },
  passo: {
    n: 'Passo sombrio',
    i: 'eye',
    un: 'r',
    up: 'c',
    d: 'Golpeia vários inimigos perto de uma vez, das sombras.',
    u: () => '+1 alvo e +10 de dano',
  },
  veneno: {
    n: 'Nuvem de veneno',
    i: 'drop',
    un: 'r',
    up: 'c',
    d: 'Solta uma nuvem venenosa que machuca quem ficar dentro.',
    u: () => 'Nuvem maior e +3 de dano',
  },
  leque: {
    n: 'Leque de facas',
    i: 'star',
    un: 'r',
    up: 'c',
    d: 'Solta facas pra todos os lados.',
    u: () => '+2 facas e +4 de dano',
  },
  shuriken: {
    n: 'Shuriken',
    i: 'spin',
    un: 'r',
    up: 'c',
    d: 'Uma shuriken que vai e volta atravessando inimigos.',
    u: (level) => (level === 3 ? '+1 shuriken e +6 de dano' : '+6 de dano'),
  },
  execucao: {
    n: 'Execução',
    i: 'fist',
    un: 'l',
    up: 'r',
    d: 'Mata na hora inimigos perto com pouca vida. Chefes levam dano alto.',
    u: () => 'Executa com mais vida e +15 de dano em chefes',
  },
  flecha: {
    n: 'Flecha',
    i: 'arrow',
    un: 'c',
    up: 'c',
    d: 'Atira flechas no inimigo mais perto.',
    u: (level) => (level === 2 || level === 4 ? '+1 flecha e +4 de dano' : '+4 de dano'),
  },
  chuva: {
    n: 'Chuva de flechas',
    i: 'rain',
    un: 'r',
    up: 'c',
    d: 'Faz chover flechas numa área cheia de inimigos.',
    u: () => 'Área maior e +3 de dano',
  },
  perfurante: {
    n: 'Flecha perfurante',
    i: 'arrow',
    un: 'r',
    up: 'c',
    d: 'Uma flecha enorme que atravessa todo mundo na linha.',
    u: () => '+10 de dano',
  },
  armadilha: {
    n: 'Armadilha',
    i: 'stomp',
    un: 'r',
    up: 'c',
    d: 'Deixa armadilhas no chão que explodem e atordoam.',
    u: () => '+10 de dano e explosão maior',
  },
  explosiva: {
    n: 'Flecha explosiva',
    i: 'flame',
    un: 'r',
    up: 'c',
    d: 'Flecha que explode ao acertar.',
    u: () => '+8 de dano e explosão maior',
  },
  falcao: {
    n: 'Falcão',
    i: 'eye',
    un: 'l',
    up: 'r',
    d: 'Um falcão voa à sua volta atacando os inimigos.',
    u: (level) => (level === 2 || level === 4 ? '+1 falcão e +6 de dano' : '+6 de dano'),
  },
  luz: {
    n: 'Luz sagrada',
    i: 'star',
    un: 'c',
    up: 'c',
    d: 'Dispara luz no inimigo mais perto e cura um pouco a cada acerto.',
    u: (level) => (level === 2 || level === 4 ? '+1 raio de luz e +3 de dano' : '+3 de dano'),
  },
  aura: {
    n: 'Aura sagrada',
    i: 'orb',
    un: 'r',
    up: 'c',
    d: 'Aura à sua volta que queima os inimigos perto.',
    u: () => 'Aura maior e +3 de dano',
  },
  prece: {
    n: 'Prece',
    i: 'heart',
    un: 'c',
    up: 'c',
    d: 'A cada 6 segundos cura sua vida.',
    u: () => '+5 de cura',
  },
  martelo: {
    n: 'Martelo sagrado',
    i: 'bolt',
    un: 'r',
    up: 'c',
    d: 'Raios de luz caem do céu nos inimigos.',
    u: () => '+10 de dano, mais raios',
  },
  escudo: {
    n: 'Escudo divino',
    i: 'shield',
    un: 'r',
    up: 'c',
    d: 'A cada 8 segundos ganha um escudo que absorve dano.',
    u: () => '+10 de escudo',
  },
  anjo: {
    n: 'Anjo guardião',
    i: 'star',
    un: 'l',
    up: 'r',
    d: 'Anjos giram à sua volta e acertam os inimigos.',
    u: (level) => (level === 2 || level === 4 ? '+1 anjo e +5 de dano' : '+5 de dano'),
  },
  invocar: {
    n: 'Erguer mortos',
    i: 'fist',
    un: 'c',
    up: 'c',
    d: 'Invoca esqueletos que lutam por você.',
    u: () => '+1 esqueleto e +3 de dano deles',
  },
  drenar: {
    n: 'Drenar vida',
    i: 'drop',
    un: 'r',
    up: 'c',
    d: 'Suga a vida de um inimigo e cura você.',
    u: () => '+4 de dano e mais cura',
  },
  ossos: {
    n: 'Lança de osso',
    i: 'arrow',
    un: 'r',
    up: 'c',
    d: 'Atira lanças de osso que atravessam inimigos.',
    u: (level) => (level === 2 || level === 4 ? '+1 lança e +5 de dano' : '+5 de dano'),
  },
  maldicao: {
    n: 'Maldição',
    i: 'eye',
    un: 'r',
    up: 'c',
    d: 'Amaldiçoa uma área: dano contínuo e inimigos lentos.',
    u: () => 'Área maior e +2 de dano',
  },
  cadaver: {
    n: 'Explosão de cadáver',
    i: 'flame',
    un: 'r',
    up: 'c',
    d: 'Inimigos que morrem podem explodir e machucar os outros.',
    u: () => '+10% de chance e +6 de dano',
  },
  ceifador: {
    n: 'Foice do ceifador',
    i: 'spin',
    un: 'l',
    up: 'r',
    d: 'Gira uma foice enorme à sua volta.',
    u: () => 'Foice maior e +15 de dano',
  },
  onda: {
    n: 'Onda de corte',
    i: 'wave',
    un: 'l',
    up: 'r',
    d: 'Cada espadada solta uma onda que atravessa os inimigos.',
    u: () => '+8 de dano da onda',
  },
};

export const createStatCard = (
  id: string,
  name: string,
  icon: string,
  rarity: string,
  maxLevel: number,
  description: string,
  apply: StatModifier,
) => ({ id, n: name, i: icon, r: rarity, max: maxLevel, d: description, a: apply, kind: 'st' as const });

/** Evolution per ability: [stat card required, evolution name, description]. */
export const ABILITY_EVOLUTIONS: Record<string, readonly [requiredCard: string, name: string, description: string]> = {
  missil: ['mente', 'Tempestade arcana', 'Dobra os mísseis e eles atravessam +2 inimigos'],
  fogo: ['area', 'Inferno', '+2 bolas de fogo e explosões 60% maiores'],
  raio: ['crit', 'Fúria dos céus', 'O raio pula o dobro de vezes e paralisa'],
  gelo: ['barreira', 'Zero absoluto', 'Congela os inimigos no lugar, onda 30% maior'],
  orbes: ['canal', 'Constelação', '+3 orbes e dano dobrado'],
  meteoro: ['xp', 'Apocalipse', '+3 meteoros, 50% maiores'],
  espada: ['forca', 'Lâmina do rei', 'Golpe em 360° com 60% mais dano'],
  redemoinho: ['vel', 'Furacão', 'Gira 3 vezes mais tempo'],
  machado: ['pressa', 'Tempestade de machados', '+2 machados por arremesso'],
  pisao: ['arm', 'Terremoto', 'Área 80% maior e atordoa 1s a mais'],
  espinhos: ['muralha', 'Ouriço', 'Espinhos dão o triplo de dano'],
  adagas: ['letal', 'Mil lâminas', 'Dobra as adagas'],
  passo: ['sombra', 'Dança das sombras', 'Acerta o dobro de alvos'],
  veneno: ['vida', 'Peste', 'Nuvem 60% maior e dano dobrado'],
  leque: ['pressa', 'Tempestade de aço', 'Dobra as facas'],
  shuriken: ['frenesi', 'Estrela da morte', '+2 shurikens'],
  execucao: ['crit', 'Ceifador', 'Executa inimigos com 15% a mais de vida'],
  flecha: ['vento', 'Tempestade de flechas', 'Dobra as flechas'],
  chuva: ['mira', 'Dilúvio', 'Área 50% maior e dano dobrado'],
  perfurante: ['forca', 'Lança de luz', '3 flechas perfurantes com o dobro de dano'],
  armadilha: ['pressa', 'Campo minado', '2 armadilhas por vez, até 10 no chão'],
  explosiva: ['passos', 'Artilharia', '+2 flechas explosivas'],
  falcao: ['crit', 'Revoada', '+2 falcões'],
  luz: ['brilho', 'Raio celestial', 'Dobra os raios e eles atravessam +3'],
  aura: ['bencao', 'Santuário', 'Aura 50% maior e dano dobrado'],
  prece: ['fe', 'Milagre', 'Cura em dobro, duas vezes mais rápido'],
  martelo: ['forca', 'Julgamento', '+3 raios do céu'],
  escudo: ['vida', 'Égide', 'Escudo em dobro, recarrega na metade do tempo'],
  anjo: ['santo', 'Coro celestial', '+2 anjos'],
  invocar: ['horda', 'Exército dos mortos', '+3 esqueletos com dano dobrado'],
  drenar: ['vamp', 'Sifão', 'Drena 3 inimigos e cura em dobro'],
  ossos: ['forca', 'Lança do ossuário', 'Dano dobrado e atravessa todos'],
  maldicao: ['xp', 'Praga', 'Área 60% maior e dano dobrado'],
  cadaver: ['crit', 'Reação em cadeia', 'Dobro da chance e 50% mais dano'],
  ceifador: ['pressa', 'Colheita', 'Gira a foice duas vezes mais rápido'],
};

export const ORBITING_ABILITIES: Record<string, OrbitingAbility> = {
  orbes: { R: 75, s: 3, n: (level) => 1 + level, d: (level) => 8 + 3 * level, en: 3, ed: 2 },
  falcao: {
    R: 115,
    s: 2.2,
    n: (level) => 1 + Number(level >= 3) + Number(level >= 5),
    d: (level) => 15 + 6 * level,
    en: 2,
    ed: 1,
  },
  anjo: {
    R: 95,
    s: -2.6,
    n: (level) => 1 + Number(level >= 3) + Number(level >= 5),
    d: (level) => 12 + 5 * level,
    en: 2,
    ed: 1,
  },
};

export const ACTIVE_SKILLS_BY_CLASS: Record<string, readonly ActiveSkillDef[]> = {
  mago: [
    ['meteoro', 'Chuva de Meteoros', '☄', '6 meteoros caem nos inimigos perto', 14, 0, 1],
    ['nova', 'Nova de Gelo', '❄', 'Congela e fere tudo em volta', 12, 800, 3],
    ['escudoa', 'Escudo Arcano', '🔮', 'Escudo de 40% da vida', 20, 1500, 6],
    ['tempest', 'Tempestade', '⚡', '12 raios em inimigos próximos', 18, 3000, 10],
  ],
  guerreiro: [
    ['grito', 'Grito de Guerra', '📣', '+40% de dano por 6s e empurra todos', 15, 0, 1],
    ['terremoto', 'Terremoto', '🪨', 'Fere e atordoa em volta', 12, 800, 3],
    ['pele', 'Pele de Ferro', '🛡', 'Escudo de 50% da vida', 20, 1500, 6],
    ['redemo', 'Redemoinho', '🌀', 'Gira 3s cortando tudo perto', 16, 3000, 10],
  ],
  assassino: [
    ['sombras', 'Sumir nas Sombras', '🌑', 'Some por 2,5s e o próximo golpe dá 3x dano', 14, 0, 1],
    ['laminas', 'Lâminas Giratórias', '🗡', 'Corta os 6 inimigos mais perto', 10, 800, 3],
    ['marca', 'Marca da Morte', '🎯', 'Alvo mais forte leva 3x dano por 6s', 16, 1500, 6],
    ['veneno', 'Nuvem Tóxica', '☠', 'Nuvem de veneno por 5s', 15, 3000, 10],
  ],
  arqueiro: [
    ['chuvaf', 'Chuva de Flechas', '🏹', 'Flechas caem em área no alvo', 12, 0, 1],
    ['perfura', 'Disparo Perfurante', '➶', 'Linha de dano na sua frente', 10, 800, 3],
    ['armgelo', 'Armadilha de Gelo', '🧊', 'Congela os inimigos perto', 14, 1500, 6],
    ['falcao', 'Olho do Falcão', '🦅', '+60% de crítico por 6s', 18, 3000, 10],
  ],
  necromante: [
    ['exercito', 'Exército', '💀', 'Invoca 4 lacaios', 16, 0, 1],
    ['drenar', 'Drenar Almas', '🩸', 'Fere em volta e cura por inimigo', 12, 800, 3],
    ['maldicao', 'Maldição', '🕯', 'Inimigos perto lentos e +50% dano', 16, 1500, 6],
    ['ossos', 'Explosão de Ossos', '🦴', 'Grande explosão em volta', 14, 3000, 10],
  ],
  curandeiro: [
    ['luz', 'Luz Sagrada', '✨', 'Cura 40% e fere em volta', 16, 0, 1],
    ['santuario', 'Santuário', '⛪', 'Escudo de 50% da vida', 20, 800, 3],
    ['julgamento', 'Julgamento', '🔱', 'Pilares em 5 inimigos', 12, 1500, 6],
    ['bencao', 'Bênção', '💖', 'Regenera muita vida por 6s', 18, 3000, 10],
  ],
};

export const findActiveSkill = (skillId: string): ActiveSkillDef | null => {
  for (const skills of Object.values(ACTIVE_SKILLS_BY_CLASS))
    for (const skill of skills) if (skill[0] === skillId) return skill;
  return null;
};

export const SUBCLASSES_BY_CLASS: Record<string, Subclass[]> = {
  arqueiro: [
    {
      id: 'atirador',
      n: 'Atirador de Elite',
      w: 'Arco longo',
      ab: 'arcolongo',
      d: 'Tiros lentos, fortíssimos e perfurantes. +10% crítico.',
      mod: (q) => {
        q.crit += 0.1;
      },
      qt: 't_esq',
      qn: 50,
      qd: 'Derrote 50 Esqueletos',
    },
    {
      id: 'pistoleiro',
      n: 'Pistoleiro',
      w: 'Pistola',
      ab: 'pistola',
      d: 'Tiros muito rápidos. +8% velocidade.',
      mod: (q) => {
        q.spd *= 1.08;
      },
      qt: 't_garq',
      qn: 30,
      qd: 'Derrote 30 Goblins',
    },
    {
      id: 'bestas',
      n: 'Mestre das Bestas',
      w: 'Bestas duplas',
      ab: 'bestas',
      d: 'Duas armas: atira em vários alvos. +10% dano.',
      mod: (q) => {
        q.dmg += 0.1;
      },
      qt: 't_ogro',
      qn: 8,
      qd: 'Derrote 8 Ogros',
    },
  ],
  mago: [
    {
      id: 'piromante',
      n: 'Piromante',
      w: 'Cajado de fogo',
      ab: 'chama',
      d: 'Bolas de fogo que explodem. +10% área.',
      mod: (q) => {
        q.area *= 1.1;
      },
      qt: 't_esq',
      qn: 50,
      qd: 'Derrote 50 Esqueletos',
    },
    {
      id: 'criomante',
      n: 'Criomante',
      w: 'Varinha de gelo',
      ab: 'cristal',
      d: 'Estilhaços de gelo em leque. +20 de vida.',
      mod: (q) => {
        q.maxHp += 20;
      },
      qt: 't_garq',
      qn: 30,
      qd: 'Derrote 30 Goblins',
    },
    {
      id: 'arcanista',
      n: 'Arcanista',
      w: 'Orbe do trovão',
      ab: 'faisca',
      d: 'Raio que pula entre inimigos. +6% recarga.',
      mod: (q) => {
        q.cd *= 0.94;
      },
      qt: 't_ogro',
      qn: 8,
      qd: 'Derrote 8 Ogros',
    },
  ],
  guerreiro: [
    {
      id: 'cavaleiro',
      n: 'Cavaleiro',
      w: 'Espada e escudo',
      ab: 'escudada',
      d: 'Golpeia e ganha escudo. +10% armadura.',
      mod: (q) => {
        q.armor = Math.min(0.6, q.armor + 0.1);
      },
      qt: 't_esq',
      qn: 50,
      qd: 'Derrote 50 Esqueletos',
    },
    {
      id: 'berserker',
      n: 'Berserker',
      w: 'Machados duplos',
      ab: 'machados',
      d: 'Gira com dois machados. +15% dano, -10% vida.',
      mod: (q) => {
        q.dmg += 0.15;
        q.maxHp *= 0.9;
      },
      qt: 't_ogro',
      qn: 8,
      qd: 'Derrote 8 Ogros',
    },
    {
      id: 'lanceiro',
      n: 'Lanceiro',
      w: 'Lança',
      ab: 'lanca',
      d: 'Estocadas longas em linha. +8% velocidade.',
      mod: (q) => {
        q.spd *= 1.08;
      },
      qt: 't_garq',
      qn: 30,
      qd: 'Derrote 30 Goblins',
    },
  ],
  assassino: [
    {
      id: 'ninja',
      n: 'Ninja',
      w: 'Shurikens',
      ab: 'shuriken',
      d: 'Leque de shurikens. +8% velocidade.',
      mod: (q) => {
        q.spd *= 1.08;
      },
      qt: 't_garq',
      qn: 30,
      qd: 'Derrote 30 Goblins',
    },
    {
      id: 'sombra',
      n: 'Lâmina Sombria',
      w: 'Garras',
      ab: 'garras',
      d: 'Golpes rápidos de perto. +15% crítico.',
      mod: (q) => {
        q.crit += 0.15;
      },
      qt: 't_esq',
      qn: 50,
      qd: 'Derrote 50 Esqueletos',
    },
    {
      id: 'envenenador',
      n: 'Envenenador',
      w: 'Zarabatana',
      ab: 'dardo',
      d: 'Dardos com veneno contínuo. +10% dano.',
      mod: (q) => {
        q.dmg += 0.1;
      },
      qt: 't_ogro',
      qn: 8,
      qd: 'Derrote 8 Ogros',
    },
  ],
  necromante: [
    {
      id: 'senhor',
      n: 'Senhor dos Mortos',
      w: 'Grimório',
      ab: 'legiao',
      d: 'Mais lacaios e mais fortes. +10% vida.',
      mod: (q) => {
        q.maxHp *= 1.1;
      },
      qt: 't_esq',
      qn: 50,
      qd: 'Derrote 50 Esqueletos',
    },
    {
      id: 'ceifador',
      n: 'Ceifador',
      w: 'Foice',
      ab: 'foice',
      d: 'Foice de perto que rouba vida. +10% dano.',
      mod: (q) => {
        q.dmg += 0.1;
      },
      qt: 't_ogro',
      qn: 8,
      qd: 'Derrote 8 Ogros',
    },
    {
      id: 'bruxo',
      n: 'Bruxo das Almas',
      w: 'Crânio',
      ab: 'almas',
      d: 'Caveiras que voam nos inimigos. +6% recarga.',
      mod: (q) => {
        q.cd *= 0.94;
      },
      qt: 't_garq',
      qn: 30,
      qd: 'Derrote 30 Goblins',
    },
  ],
  curandeiro: [
    {
      id: 'sacerdote',
      n: 'Sacerdote',
      w: 'Cetro sagrado',
      ab: 'bencaoluz',
      d: 'Luz que fere e cura muito. +1 regeneração.',
      mod: (q) => {
        q.regen += 1;
      },
      qt: 't_esq',
      qn: 50,
      qd: 'Derrote 50 Esqueletos',
    },
    {
      id: 'inquisidor',
      n: 'Inquisidor',
      w: 'Martelo de guerra',
      ab: 'martelo',
      d: 'Martelo que explode em área. +10% dano.',
      mod: (q) => {
        q.dmg += 0.1;
      },
      qt: 't_ogro',
      qn: 8,
      qd: 'Derrote 8 Ogros',
    },
    {
      id: 'druida',
      n: 'Druida',
      w: 'Cajado de raiz',
      ab: 'raizes',
      d: 'Raízes prendem os inimigos. +15 de vida.',
      mod: (q) => {
        q.maxHp += 15;
      },
      qt: 't_garq',
      qn: 30,
      qd: 'Derrote 30 Goblins',
    },
  ],
};

export const SUBCLASS_UNLOCK_LEVEL = 25;
