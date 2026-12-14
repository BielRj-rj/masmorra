/** World themes, story chapters and tutorial steps. */

/** Per world: [name, floor tint, wall colour, accent colour]. */
export const WORLD_THEMES: Record<
  number,
  readonly [name: string, tint: string, wall: string, accent: string]
> = {
  1: ['Castelo do Rei Lich', 'rgba(60,30,10,.18)', '#8a5a2a', '#f5b83d'],
  2: ['Cripta Gelada', 'rgba(90,150,230,.35)', '#4a7ab0', '#9be7ff'],
  3: ['Pântano Venenoso', 'rgba(70,140,40,.35)', '#3a7a2a', '#9dff6a'],
  4: ['Deserto de Ossos', 'rgba(220,180,90,.35)', '#b08a3a', '#ffd27a'],
  5: ['Vulcão de Brasa', 'rgba(230,70,20,.35)', '#a8341a', '#ff8a3c'],
  6: ['Floresta Sombria', 'rgba(40,90,60,.45)', '#24503a', '#7dffb0'],
  7: ['Abismo Arcano', 'rgba(130,60,220,.38)', '#5a2aa0', '#c9a7ff'],
  8: ['Geleira Eterna', 'rgba(200,240,255,.4)', '#8ab8d0', '#e6fbff'],
  9: ['Cidade Afundada', 'rgba(30,140,150,.38)', '#1e6a72', '#6af0ff'],
  10: ['Trono do Vazio', 'rgba(120,20,90,.45)', '#4a0a3a', '#ff6ad0'],
};

/** A world's story: title, intro text, phase names (n) and lore lines (l). */
export interface StoryChapter {
  t: string;
  i: string;
  n: string[];
  l: string[];
}

export const STORY_CHAPTERS: Record<number, StoryChapter> = {
  1: {
    t: 'Mundo 1: Castelo do Rei Lich',
    i: 'O Rei Lich tomou o castelo e encheu os salões de mortos-vivos. Atravesse os portões e suba sala por sala até a torre pra acabar com ele.',
    n: [
      'Portões do castelo',
      'Pátio em ruínas',
      'Salão dos guardas',
      'Corredores sombrios',
      'Forja do Golem',
      'Biblioteca proibida',
      'Catacumbas',
      'Capela profana',
      'Escadaria da torre',
      'Trono do Rei Lich',
    ],
    l: [
      'Os portões estão abertos. Algo te espera lá dentro.',
      'O pátio virou cemitério. Os ossos começam a se mexer.',
      'Os antigos guardas do castelo agora servem ao Lich.',
      'Nos corredores, morcegos e arqueiros esperam no escuro.',
      'Um golem de pedra guarda a forja. Ele não vai te deixar passar.',
      'Os livros proibidos sussurram. Foi aqui que o Lich nasceu.',
      'Debaixo do castelo, os mortos não param de levantar.',
      'A capela foi corrompida. O ar pesa.',
      'A escadaria leva ao topo da torre. Falta pouco.',
      'O Rei Lich te espera no trono. Acabe com isso.',
    ],
  },
  2: {
    t: 'Mundo 2: Cripta gelada',
    i: 'Com o Lich derrotado, a maldição fugiu pro norte e se escondeu numa cripta coberta de gelo. Os mortos de lá são bem mais fortes.',
    n: [
      'Entrada congelada',
      'Túneis de gelo',
      'Salão dos cristais',
      'Ponte de gelo',
      'Covil do Golem',
      'Galeria dos espelhos',
      'Poço sem fundo',
      'Altar congelado',
      'Portão do inverno',
      'Trono gelado',
    ],
    l: [
      'O vento gelado corta. Dá pra ouvir passos lá dentro.',
      'Os túneis brilham. Não é gelo, são olhos.',
      'Os cristais refletem mil inimigos. Alguns são de verdade.',
      'A ponte range a cada passo.',
      'Outro golem, ainda maior, protege o caminho.',
      'Cuidado com o que você vê nos espelhos.',
      'Do fundo do poço, eles sobem sem parar.',
      'O altar ainda pulsa com a magia do Lich.',
      'O último portão. Depois dele, o trono.',
      'A maldição tomou forma no trono gelado. É agora.',
    ],
  },
};

export const TUTORIAL_STEP_NPCS = ['', 'rei', 'ferreiro', 'mercador', 'mestre', 'portal'];

export const TUTORIAL_STEP_HINTS = [
  '',
  'Fale com o Rei Aldric no castelo',
  'Visite Borin, o ferreiro',
  'Visite Zara, a mercadora',
  'Fale com o Mestre Orin',
  'Entre no portal do Mundo 1',
];
