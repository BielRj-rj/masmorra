/** NPC dialogue themes, services and interior residents. */

export const ZONE_SCOUT = { n: 'Batedor Kiro', r: 'Batedor do Reino', spr: 'npc_guarda' };

export interface InteriorResident {
  n: string;
  r: string;
  spr: string;
  hi: string[];
}

export const INTERIOR_RESIDENTS: Record<string, InteriorResident> = {
  ferreiro: {
    n: 'Borin',
    r: 'Ferreiro',
    spr: 'npc_ferreiro',
    hi: ['Ferro quente, herói! Chega mais perto da forja.'],
  },
  rosa: {
    n: 'Rosa',
    r: 'Taberneira',
    spr: 'npc_rosa',
    hi: [
      'Senta aí, herói! Aqui todo mundo conta história.',
      'Ouvi dizer que tem um baú esquisito no porão...',
      'Cerveja de cevada ou suco de amora?',
    ],
  },
  tonho: {
    n: 'Seu Tonho',
    r: 'Fazendeiro',
    spr: 'npc_tonho',
    hi: ['Ai, meus joelhos... e minha fazenda...', 'Os monstros comeram metade da minha plantação!'],
  },
  bardo: {
    n: 'Lírio',
    r: 'Bardo',
    spr: 'npc_bardo',
    hi: [
      '♪ Lá no castelo do Rei Lich, um herói vai chegar... ♪',
      'Me dá uma moeda que eu canto sua história!',
    ],
  },
};

export const DIALOGUE_THEMES: Record<string, readonly [string, string, string, string]> = {
  brok: ['#1a140e', '#6a5a4a', '232,176,74', 'ember'],
  pescador: ['#081a30', '#2e6fb0', '150,210,255', 'leaf'],
  marceneiro: ['#2a1a0a', '#8a5a32', '255,200,120', 'leaf'],
  ferreiro: ['#2a0c04', '#8a2e10', '255,140,40', 'ember'],
  mercador: ['#082a1e', '#2f9a5e', '255,215,107', 'coin'],
  mestre: ['#120a3a', '#5a2aa0', '190,160,255', 'rune'],
  arena: ['#2a0606', '#a8303a', '255,90,70', 'ember'],
  rei: ['#2a1e06', '#c9a640', '255,230,150', 'ray'],
  capitao: ['#081430', '#3b5fa0', '150,200,255', 'ray'],
  kiro: ['#08200c', '#3f8a4a', '170,230,120', 'leaf'],
  zona: ['#08200c', '#3f8a4a', '170,230,120', 'leaf'],
  _: ['#1a0e2a', '#7a4a3a', '255,200,120', 'ember'],
};

export const NPC_SERVICE_TABS: Record<string, readonly (readonly [string, string])[]> = {
  mercador: [
    ['q', 'Missões'],
    ['buy', 'Comprar'],
    ['sell', 'Vender'],
    ['bau', 'Baús'],
  ],
  marceneiro: [['casa', 'Móveis']],
  brok: [
    ['q', 'Missões'],
    ['ore', 'Vender minério'],
  ],
  pescador: [['pz', 'Conversa']],
  ferreiro: [
    ['q', 'Missões'],
    ['forja', 'Forja'],
    ['up', 'Melhorar'],
    ['minf', 'Minério'],
  ],
  mestre: [
    ['q', 'Missões'],
    ['sub', 'Classe'],
    ['sk', 'Habilidades'],
    ['tal', 'Talentos'],
  ],
  arena: [
    ['q', 'Missões'],
    ['msm', 'Masmorras'],
  ],
  rei: [['q', 'Missões']],
  capitao: [
    ['q', 'Diárias'],
    ['rk', 'Ranking'],
  ],
};
