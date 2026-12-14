/** Enemy stats, names, ranged behaviour, spawn tables per phase and accent colours. */

export interface EnemyBaseStats {
  r: number;
  hp: number;
  spd: number;
  dmg: number;
  xp: number;
}

export const ENEMY_STATS: Record<string, EnemyBaseStats> = {
  esq: { r: 12, hp: 12, spd: 78, dmg: 8, xp: 1 },
  bat: { r: 9, hp: 8, spd: 105, dmg: 3, xp: 1 },
  ogro: { r: 20, hp: 75, spd: 50, dmg: 15, xp: 4 },
  arq: { r: 12, hp: 16, spd: 68, dmg: 6, xp: 2 },
  slime: { r: 11, hp: 16, spd: 55, dmg: 6, xp: 2 },
  snake: { r: 9, hp: 10, spd: 118, dmg: 4, xp: 1 },
  garq: { r: 12, hp: 18, spd: 66, dmg: 6, xp: 2 },
  eye: { r: 11, hp: 22, spd: 50, dmg: 8, xp: 3 },
  bee: { r: 8, hp: 7, spd: 138, dmg: 3, xp: 1 },
  ghost: { r: 12, hp: 30, spd: 85, dmg: 9, xp: 3 },
  skmago: { r: 12, hp: 30, spd: 55, dmg: 9, xp: 4 },
  flor: { r: 16, hp: 60, spd: 0, dmg: 10, xp: 5 },
  golem: { r: 40, hp: 2500, spd: 62, dmg: 20, xp: 60 },
  lich: { r: 38, hp: 7000, spd: 52, dmg: 22, xp: 150 },
};

export const ENEMY_NAMES: Record<string, string> = {
  esq: 'Esqueleto',
  bat: 'Morcego',
  ogro: 'Ogro',
  arq: 'Esqueleto Arqueiro',
  slime: 'Gosma',
  snake: 'Serpente',
  garq: 'Goblin',
  eye: 'Olho Maldito',
  bee: 'Vespa',
  ghost: 'Fantasma',
  skmago: 'Esqueleto Mago',
  flor: 'Planta Carnívora',
  golem: 'Golem',
  lich: 'Rei Lich',
};

/** How a ranged enemy shoots: keeps between `near` and `far`, fires `n` projectiles of kind `k` every `cd` s. */
export interface RangedEnemyAttack {
  near?: number;
  far: number;
  cd: number;
  k: string;
  sp: number;
  n?: number;
  /** Never moves. */
  turret?: number;
}

export const RANGED_ENEMY_ATTACKS: Record<string, RangedEnemyAttack> = {
  arq: { near: 200, far: 270, cd: 2.4, k: 'arrow', sp: 230 },
  garq: { near: 170, far: 250, cd: 2.2, k: 'arrow', sp: 220 },
  eye: { near: 220, far: 300, cd: 2.6, k: 'orb', sp: 180 },
  skmago: { near: 230, far: 320, cd: 3.2, k: 'fire', sp: 165, n: 3 },
  flor: { cd: 3, k: 'seed', sp: 150, n: 5, turret: 1, far: 330 },
};

/** Weighted enemy picks per difficulty tier (1-10): [enemy type, weight]. */
export const PHASE_SPAWN_TABLES: Record<number, readonly (readonly [type: string, weight: number])[]> = {
  1: [
    ['esq', 5],
    ['slime', 4],
    ['bat', 2],
  ],
  2: [
    ['slime', 3],
    ['bat', 3],
    ['snake', 3],
    ['esq', 2],
  ],
  3: [
    ['snake', 3],
    ['garq', 3],
    ['eye', 2],
    ['esq', 2],
  ],
  4: [
    ['garq', 3],
    ['ogro', 2],
    ['arq', 3],
    ['eye', 2],
  ],
  5: [
    ['esq', 3],
    ['garq', 3],
    ['ogro', 2],
  ],
  6: [
    ['ghost', 3],
    ['skmago', 2],
    ['bee', 3],
    ['arq', 2],
  ],
  7: [
    ['bee', 3],
    ['flor', 1],
    ['ghost', 3],
    ['ogro', 2],
    ['garq', 2],
  ],
  8: [
    ['skmago', 3],
    ['eye', 3],
    ['flor', 2],
    ['ghost', 2],
    ['arq', 2],
  ],
  9: [
    ['ogro', 3],
    ['skmago', 3],
    ['arq', 2],
    ['flor', 2],
    ['bee', 2],
    ['ghost', 2],
  ],
  10: [
    ['esq', 2],
    ['skmago', 3],
    ['ghost', 3],
  ],
};

export const ENEMY_PARTICLE_COLORS: Record<string, string> = {
  slime: '#5fbf6a',
  snake: '#7fb04a',
  garq: '#7fa34a',
  eye: '#f0d0c0',
  bee: '#ffd23f',
  ghost: '#e8f5c8',
  skmago: '#e9e3cf',
  flor: '#c84a6a',
  esq: '#e9e3cf',
  bat: '#7a5aa8',
  ogro: '#7fa34a',
  arq: '#c2364a',
  golem: '#ff8a2a',
  lich: '#7dff6a',
};

/** Mini-boss and final boss sprite keys and display names for each of the 10 worlds. */
export interface WorldBossPair {
  mini: string;
  fin: string;
  mn: string;
  fn: string;
}

export const WORLD_ENEMY_ROSTERS: Record<number, readonly string[]> = {
  1: ['n_skeleton', 'n_zombie', 'n_bat', 'n_ghost', 'n_cultist', 'n_flame_skull', 'n_black_knight', 'n_reaper'],
  2: ['n_spider', 'n_giant_spider', 'n_cave_bat', 'n_gel_cube', 'n_warlock', 'n_skeleton_minion', 'n_mimic', 'n_spiderling'],
  3: ['n_slime', 'n_sporeling', 'n_snapjaw', 'n_lizardman', 'n_frog', 'n_crocodile', 'n_snake', 'n_living_stump'],
  4: ['n_giant_scorpion', 'n_giant_beetle', 'n_lizard', 'n_goblin', 'n_powder_keg', 'n_rockling', 'n_giant_rat', 'n_crow'],
  5: ['n_lava_slime', 'n_hellbat', 'n_flaming_skull', 'n_salamander', 'n_imp', 'n_hell_grunt', 'n_hellhound', 'n_blood_fiend'],
  6: ['n_goblin_stabber', 'n_goblin_bomber', 'n_goblin_shaman', 'n_orc_brute', 'n_orc_archer', 'n_orc_shield_bearer', 'n_wolf_rider', 'n_dire_wolf'],
  7: ['n_floating_eye', 'n_ghost', 'n_sylph', 'n_kitsune', 'n_owl', 'n_eagle', 'n_boar', 'n_stag'],
  8: ['n_wolf', 'n_sabertooth', 'n_bear', 'n_orc', 'n_giant_spider', 'n_turtle', 'n_deer', 'n_goat'],
  9: ['n_crab', 'n_slime_minion', 'n_lizard_lancer', 'n_frog_monk', 'n_undine', 'n_crocodile', 'n_snake', 'n_gel_cube'],
  10: ['n_imp', 'n_hell_grunt', 'n_hell_knight', 'n_hellhound', 'n_succubus', 'n_tormentor', 'n_gargoyle', 'n_reaper'],
};

export const WORLD_BOSSES: Record<number, WorldBossPair> = {
  1: { mini: 'n_golem', fin: 'n_lich', mn: 'Golem de Pedra', fn: 'Rei Lich' },
  2: { mini: 'n_undine', fin: 'n_spider_queen', mn: 'Ondina Gélida', fn: 'Rainha Aranha' },
  3: { mini: 'n_dryad', fin: 'n_king_slime', mn: 'Dríade do Pântano', fn: 'Rei Gosma' },
  4: { mini: 'n_gnome', fin: 'n_minotaur', mn: 'Gnomo das Areias', fn: 'Minotauro' },
  5: { mini: 'n_efreet', fin: 'n_dragon', mn: 'Efreet', fn: 'Dragão de Brasa' },
  6: { mini: 'n_orc_war_drummer', fin: 'n_orc_chieftain', mn: 'Tambor de Guerra', fn: 'Chefe Orc' },
  7: { mini: 'n_fallen_angel', fin: 'n_demon', mn: 'Anjo Caído', fn: 'Demônio Arcano' },
  8: { mini: 'n_gargoyle', fin: 'n_pit_behemoth', mn: 'Gárgula Ancestral', fn: 'Behemoth do Abismo' },
  9: { mini: 'n_succubus', fin: 'n_archfiend', mn: 'Rainha Súcubo', fn: 'Arquidemônio' },
  10: { mini: 'n_hell_knight', fin: 'n_demon_lord', mn: 'Cavaleiro do Vazio', fn: 'Senhor do Vazio' },
};

export const FLYING_ENEMY_TYPES: ReadonlySet<string> = new Set([
  'n_bat', 'n_cave_bat', 'n_hellbat', 'n_ghost', 'n_floating_eye',
  'n_flame_skull', 'n_flaming_skull', 'n_imp', 'n_sylph', 'n_owl', 'n_eagle', 'n_crow',
]);

export function bossDisplayName(e: { bname?: string; type: string }): string {
  return e.bname || (e.type === 'golem' ? 'Golem de pedra' : 'Rei Lich');
}

// Tiny Tileset bestiary (71 enemy definitions merged into the main tables)
Object.assign(ENEMY_STATS, {
  n_bat: { r: 10, hp: 9, spd: 102, dmg: 5, xp: 1 },
  n_bear: { r: 21, hp: 45, spd: 52, dmg: 13, xp: 3 },
  n_black_knight: { r: 16, hp: 45, spd: 52, dmg: 13, xp: 3 },
  n_blood_fiend: { r: 12, hp: 14, spd: 76, dmg: 8, xp: 1 },
  n_boar: { r: 13, hp: 10, spd: 112, dmg: 6, xp: 1 },
  n_cave_bat: { r: 10, hp: 9, spd: 102, dmg: 5, xp: 1 },
  n_crab: { r: 12, hp: 14, spd: 76, dmg: 8, xp: 1 },
  n_crocodile: { r: 21, hp: 45, spd: 52, dmg: 13, xp: 3 },
  n_crow: { r: 10, hp: 9, spd: 102, dmg: 5, xp: 1 },
  n_cultist: { r: 12, hp: 16, spd: 62, dmg: 7, xp: 2 },
  n_deer: { r: 13, hp: 10, spd: 112, dmg: 6, xp: 1 },
  n_dire_wolf: { r: 14, hp: 10, spd: 112, dmg: 6, xp: 1 },
  n_eagle: { r: 12, hp: 9, spd: 102, dmg: 5, xp: 1 },
  n_flame_skull: { r: 12, hp: 16, spd: 62, dmg: 7, xp: 2 },
  n_flaming_skull: { r: 16, hp: 16, spd: 62, dmg: 7, xp: 2 },
  n_floating_eye: { r: 12, hp: 16, spd: 62, dmg: 7, xp: 2 },
  n_frog: { r: 11, hp: 10, spd: 112, dmg: 6, xp: 1 },
  n_frog_monk: { r: 12, hp: 14, spd: 76, dmg: 8, xp: 1 },
  n_gargoyle: { r: 21, hp: 45, spd: 52, dmg: 13, xp: 3 },
  n_gel_cube: { r: 16, hp: 45, spd: 52, dmg: 13, xp: 3 },
  n_ghost: { r: 10, hp: 9, spd: 102, dmg: 5, xp: 1 },
  n_giant_beetle: { r: 18, hp: 45, spd: 52, dmg: 13, xp: 3 },
  n_giant_rat: { r: 13, hp: 10, spd: 112, dmg: 6, xp: 1 },
  n_giant_scorpion: { r: 14, hp: 14, spd: 76, dmg: 8, xp: 1 },
  n_giant_spider: { r: 14, hp: 14, spd: 76, dmg: 8, xp: 1 },
  n_goat: { r: 14, hp: 14, spd: 76, dmg: 8, xp: 1 },
  n_goblin: { r: 12, hp: 14, spd: 76, dmg: 8, xp: 1 },
  n_goblin_bomber: { r: 14, hp: 16, spd: 62, dmg: 7, xp: 2 },
  n_goblin_shaman: { r: 14, hp: 16, spd: 62, dmg: 7, xp: 2 },
  n_goblin_stabber: { r: 13, hp: 10, spd: 112, dmg: 6, xp: 1 },
  n_hell_grunt: { r: 21, hp: 45, spd: 52, dmg: 13, xp: 3 },
  n_hell_knight: { r: 21, hp: 45, spd: 52, dmg: 13, xp: 3 },
  n_hellbat: { r: 10, hp: 9, spd: 102, dmg: 5, xp: 1 },
  n_hellhound: { r: 14, hp: 10, spd: 112, dmg: 6, xp: 1 },
  n_imp: { r: 16, hp: 16, spd: 62, dmg: 7, xp: 2 },
  n_kitsune: { r: 14, hp: 14, spd: 76, dmg: 8, xp: 1 },
  n_lava_slime: { r: 12, hp: 14, spd: 76, dmg: 8, xp: 1 },
  n_living_stump: { r: 16, hp: 45, spd: 52, dmg: 13, xp: 3 },
  n_lizard: { r: 11, hp: 10, spd: 112, dmg: 6, xp: 1 },
  n_lizard_lancer: { r: 12, hp: 14, spd: 76, dmg: 8, xp: 1 },
  n_lizardman: { r: 12, hp: 14, spd: 76, dmg: 8, xp: 1 },
  n_mimic: { r: 16, hp: 45, spd: 52, dmg: 13, xp: 3 },
  n_orc: { r: 12, hp: 14, spd: 76, dmg: 8, xp: 1 },
  n_orc_archer: { r: 14, hp: 16, spd: 62, dmg: 7, xp: 2 },
  n_orc_brute: { r: 18, hp: 45, spd: 52, dmg: 13, xp: 3 },
  n_orc_shield_bearer: { r: 18, hp: 45, spd: 52, dmg: 13, xp: 3 },
  n_owl: { r: 14, hp: 16, spd: 62, dmg: 7, xp: 2 },
  n_powder_keg: { r: 12, hp: 14, spd: 76, dmg: 8, xp: 1 },
  n_reaper: { r: 12, hp: 14, spd: 76, dmg: 8, xp: 1 },
  n_rockling: { r: 16, hp: 45, spd: 52, dmg: 13, xp: 3 },
  n_sabertooth: { r: 14, hp: 10, spd: 112, dmg: 6, xp: 1 },
  n_salamander: { r: 14, hp: 16, spd: 62, dmg: 7, xp: 2 },
  n_skeleton: { r: 12, hp: 14, spd: 76, dmg: 8, xp: 1 },
  n_skeleton_minion: { r: 9, hp: 7, spd: 95, dmg: 4, xp: 1 },
  n_slime: { r: 12, hp: 14, spd: 76, dmg: 8, xp: 1 },
  n_slime_minion: { r: 9, hp: 7, spd: 95, dmg: 4, xp: 1 },
  n_snake: { r: 11, hp: 10, spd: 112, dmg: 6, xp: 1 },
  n_snapjaw: { r: 12, hp: 16, spd: 62, dmg: 7, xp: 2 },
  n_spider: { r: 11, hp: 10, spd: 112, dmg: 6, xp: 1 },
  n_spiderling: { r: 11, hp: 10, spd: 112, dmg: 6, xp: 1 },
  n_sporeling: { r: 12, hp: 14, spd: 76, dmg: 8, xp: 1 },
  n_stag: { r: 16, hp: 14, spd: 76, dmg: 8, xp: 1 },
  n_succubus: { r: 16, hp: 16, spd: 62, dmg: 7, xp: 2 },
  n_sylph: { r: 14, hp: 16, spd: 62, dmg: 7, xp: 2 },
  n_tormentor: { r: 21, hp: 45, spd: 52, dmg: 13, xp: 3 },
  n_turtle: { r: 16, hp: 45, spd: 52, dmg: 13, xp: 3 },
  n_undine: { r: 14, hp: 16, spd: 62, dmg: 7, xp: 2 },
  n_warlock: { r: 12, hp: 16, spd: 62, dmg: 7, xp: 2 },
  n_wolf: { r: 13, hp: 10, spd: 112, dmg: 6, xp: 1 },
  n_wolf_rider: { r: 13, hp: 10, spd: 112, dmg: 6, xp: 1 },
  n_zombie: { r: 12, hp: 14, spd: 76, dmg: 8, xp: 1 },
});

Object.assign(ENEMY_NAMES, {
  n_bat: 'Morcego',
  n_bear: 'Urso',
  n_black_knight: 'Cavaleiro Negro',
  n_blood_fiend: 'Demônio de Sangue',
  n_boar: 'Javali',
  n_cave_bat: 'Morcego da Caverna',
  n_crab: 'Caranguejo',
  n_crocodile: 'Crocodilo',
  n_crow: 'Corvo',
  n_cultist: 'Cultista',
  n_deer: 'Cervo Selvagem',
  n_dire_wolf: 'Lobo Terrível',
  n_eagle: 'Águia',
  n_flame_skull: 'Caveira de Fogo',
  n_flaming_skull: 'Caveira Infernal',
  n_floating_eye: 'Olho Flutuante',
  n_frog: 'Sapo',
  n_frog_monk: 'Sapo Monge',
  n_gargoyle: 'Gárgula',
  n_gel_cube: 'Cubo Gelatinoso',
  n_ghost: 'Fantasma',
  n_giant_beetle: 'Besouro Gigante',
  n_giant_rat: 'Rato Gigante',
  n_giant_scorpion: 'Escorpião Gigante',
  n_giant_spider: 'Aranha Gigante',
  n_goat: 'Bode Bravo',
  n_goblin: 'Goblin',
  n_goblin_bomber: 'Goblin Bombardeiro',
  n_goblin_shaman: 'Goblin Xamã',
  n_goblin_stabber: 'Goblin Apunhalador',
  n_hell_grunt: 'Soldado Infernal',
  n_hell_knight: 'Cavaleiro Infernal',
  n_hellbat: 'Morcego Infernal',
  n_hellhound: 'Cão Infernal',
  n_imp: 'Diabrete',
  n_kitsune: 'Kitsune',
  n_lava_slime: 'Gosma de Lava',
  n_living_stump: 'Toco Vivo',
  n_lizard: 'Lagarto',
  n_lizard_lancer: 'Lanceiro Lagarto',
  n_lizardman: 'Homem-Lagarto',
  n_mimic: 'Mímico',
  n_orc: 'Orc',
  n_orc_archer: 'Orc Arqueiro',
  n_orc_brute: 'Orc Brutamontes',
  n_orc_shield_bearer: 'Orc Escudeiro',
  n_owl: 'Coruja Arcana',
  n_powder_keg: 'Barril de Pólvora',
  n_reaper: 'Ceifador',
  n_rockling: 'Pedregulho',
  n_sabertooth: 'Dente-de-Sabre',
  n_salamander: 'Salamandra',
  n_skeleton: 'Esqueleto',
  n_skeleton_minion: 'Esqueletinho',
  n_slime: 'Gosma',
  n_slime_minion: 'Gosminha',
  n_snake: 'Serpente',
  n_snapjaw: 'Planta Carnívora',
  n_spider: 'Aranha',
  n_spiderling: 'Filhote de Aranha',
  n_sporeling: 'Cogumelo Vivo',
  n_stag: 'Alce Feroz',
  n_succubus: 'Súcubo',
  n_sylph: 'Sílfide',
  n_tormentor: 'Atormentador',
  n_turtle: 'Tartaruga Blindada',
  n_undine: 'Ondina',
  n_warlock: 'Bruxo',
  n_wolf: 'Lobo',
  n_wolf_rider: 'Cavaleiro de Lobo',
  n_zombie: 'Zumbi',
});

Object.assign(RANGED_ENEMY_ATTACKS, {
  n_cultist: { near: 220, far: 310, cd: 3, k: 'fire', sp: 170, n: 2 },
  n_flame_skull: { near: 220, far: 310, cd: 3, k: 'fire', sp: 170, n: 2 },
  n_flaming_skull: { near: 220, far: 310, cd: 3, k: 'fire', sp: 170, n: 2 },
  n_floating_eye: { near: 220, far: 300, cd: 2.6, k: 'orb', sp: 180 },
  n_goblin_bomber: { near: 220, far: 310, cd: 3, k: 'fire', sp: 170, n: 2 },
  n_goblin_shaman: { near: 220, far: 300, cd: 2.6, k: 'orb', sp: 180 },
  n_imp: { near: 220, far: 310, cd: 3, k: 'fire', sp: 170, n: 2 },
  n_orc_archer: { near: 190, far: 270, cd: 2.4, k: 'arrow', sp: 230 },
  n_owl: { near: 220, far: 300, cd: 2.6, k: 'orb', sp: 180 },
  n_salamander: { near: 220, far: 310, cd: 3, k: 'fire', sp: 170, n: 2 },
  n_snapjaw: { cd: 3, k: 'seed', sp: 150, n: 5, turret: 1, far: 330 },
  n_succubus: { near: 220, far: 300, cd: 2.6, k: 'orb', sp: 180 },
  n_sylph: { near: 220, far: 300, cd: 2.6, k: 'orb', sp: 180 },
  n_undine: { near: 220, far: 300, cd: 2.6, k: 'orb', sp: 180 },
  n_warlock: { near: 220, far: 300, cd: 2.6, k: 'orb', sp: 180 },
});
