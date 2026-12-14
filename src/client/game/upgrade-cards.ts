/** Cards offered on level-up during a run: shared and class cards, evolutions and rarity rolls. */

import type { StatModifier } from '../data/stat-modifiers';

import { ABILITY_CARDS, ABILITY_EVOLUTIONS, createStatCard } from '../data/abilities';
import { CLASS_BASE_STATS } from '../data/progression';
import { currentRun } from './current-run';
import { randomUnit } from './random';
import { getSubclassAbility } from './subclasses';

/** A card offered on level-up: an ability (`ab`), a stat card (`st`) or an evolution (`evo`). */
export interface UpgradeCard {
  id: string;
  kind: 'ab' | 'st' | 'evo';
  n: string;
  i: string;
  /** Rarity of stat cards. */
  r?: string;
  max?: number;
  d?: string;
  a?: StatModifier;
  /** Ability evolved by an `evo` card. */
  k?: string;
}

/** Abilities a class can learn and its class-only stat cards. */
export interface ClassUpgradeCards {
  abs: string[];
  st: UpgradeCard[];
}

export const SHARED_STAT_CARDS=[
 createStatCard('forca','Força','fist','c',5,'+10% de dano',p=>p.dmg*=1.1),
 createStatCard('forca2','Força bruta','fist','r',3,'+25% de dano',p=>p.dmg*=1.25),
 createStatCard('vel','Botas leves','boot','c',4,'+8% de velocidade',p=>p.spd*=1.08),
 createStatCard('vida','Pele grossa','heart','c',5,'+20 de vida máxima',p=>{p.maxHp+=20;p.hp+=20}),
 createStatCard('regen','Coração de troll','heart','r',3,'Regenera 2 de vida por segundo',p=>p.regen+=2),
 createStatCard('ima','Ímã','magnet','c',3,'+40% de alcance pra coletar XP',p=>p.magnet*=1.4),
 createStatCard('pressa','Pressa','clock','r',4,'Tudo recarrega 10% mais rápido',p=>p.cd*=.9),
 createStatCard('crit','Olho de águia','eye','r',4,'+8% de chance de crítico (dano dobrado)',p=>p.crit+=.08),
 createStatCard('xp','Sabedoria','book','c',4,'+15% de XP',p=>p.xpMul*=1.15),
 createStatCard('vamp','Sangue antigo','drop','l',2,'Cura 3% de todo dano que você causa',p=>p.ls+=.03),
 createStatCard('cura','Poção maior','heart','c',99,'Recupera toda a vida',p=>p.hp=p.maxHp),
 createStatCard('balsamo','Bálsamo','drop','c',3,'Regenera 1 de vida por segundo',p=>p.regen+=1),
 createStatCard('brasa','Brasas','flame','r',3,'Críticos põem fogo no inimigo por 3s. Combina com crítico',p=>p.burn=(p.burn||0)+1),
 createStatCard('gelido','Toque gélido','snow','r',2,'15% dos acertos deixam o inimigo lento',p=>p.chill=(p.chill||0)+1),
 createStatCard('carrasco','Carrasco','fist','r',3,'+30% de dano em inimigos com menos de 30% de vida',p=>p.exe=(p.exe||0)+1),
 createStatCard('gigante','Matador de gigantes','sword','r',3,'+25% de dano em elites e chefes',p=>p.giant=(p.giant||0)+1),
 createStatCard('embalo','Embalo','star','r',2,'Cada abate dá +1% de dano por 5s (acumula até 20)',p=>p.combo=(p.combo||0)+1),
 createStatCard('eco','Eco arcano','clock','l',2,'8% de chance de uma habilidade recarregar na hora',p=>p.echo=(p.echo||0)+1)
];

export const CLASS_UPGRADE_CARDS: Record<string, ClassUpgradeCards>={
 mago:{abs:['missil','fogo','raio','gelo','orbes','meteoro'],st:[
  createStatCard('barreira','Barreira de mana','shield','c',3,'+25 de vida máxima e recebe 5% menos dano',p=>{p.maxHp+=25;p.hp+=25;p.armor=Math.min(.6,p.armor+.05)}),
  createStatCard('area','Foco arcano','orb','r',4,'+15% de área das magias',p=>p.area*=1.15),
  createStatCard('canal','Canalização','star','l',2,'+1 projétil em todas as magias',p=>p.proj+=1),
  createStatCard('perf','Penetração arcana','bolt','r',3,'Mísseis atravessam +1 inimigo',p=>p.pierce+=1),
  createStatCard('mente','Mente veloz','clock','c',4,'Magias recarregam 6% mais rápido',p=>p.cd*=.94)]},
 guerreiro:{abs:['espada','redemoinho','machado','pisao','espinhos','onda'],st:[
  createStatCard('arm','Armadura','shield','c',5,'Recebe 7% menos dano',p=>p.armor=Math.min(.6,p.armor+.07)),
  createStatCard('larga','Lâmina larga','sword','r',4,'+15% de área dos golpes',p=>p.area*=1.15),
  createStatCard('furia','Fúria','fist','l',2,'+25% de dano e golpes 8% mais rápidos',p=>{p.dmg*=1.25;p.cd*=.92}),
  createStatCard('muralha','Muralha','shield','r',3,'+50 de vida máxima',p=>{p.maxHp+=50;p.hp+=50}),
  createStatCard('ambi','Ambidestro','sword','l',1,'Golpeia pra frente e pra trás, +1 machado',p=>p.proj+=1)]},
 assassino:{abs:['adagas','passo','veneno','leque','shuriken','execucao'],st:[
  createStatCard('letal','Golpe letal','fist','r',3,'Críticos dão +50% de dano',p=>p.critMul+=.5),
  createStatCard('sombra','Sombra','boot','c',4,'+6% de velocidade e +4% de crítico',p=>{p.spd*=1.06;p.crit+=.04}),
  createStatCard('reflexo','Reflexos','clock','r',3,'Dash recarrega 30% mais rápido',p=>p.dashMul*=.7),
  createStatCard('frenesi','Frenesi','star','l',1,'+1 projétil em tudo',p=>p.proj+=1)]},
 arqueiro:{abs:['flecha','chuva','perfurante','armadilha','explosiva','falcao'],st:[
  createStatCard('mira','Mira','eye','c',5,'+12% de dano',p=>p.dmg*=1.12),
  createStatCard('aljava','Aljava extra','arrow','l',2,'+1 flecha em tudo',p=>p.proj+=1),
  createStatCard('vento','Flechas do vento','wave','r',3,'Flechas atravessam +1 inimigo',p=>p.pierce+=1),
  createStatCard('passos','Passos leves','boot','c',3,'+8% de velocidade e dash 15% mais rápido',p=>{p.spd*=1.08;p.dashMul*=.85})]},
 curandeiro:{abs:['luz','aura','prece','martelo','escudo','anjo'],st:[
  createStatCard('fe','Fé','heart','c',4,'+15 de vida máxima e regenera +0,5 por segundo',p=>{p.maxHp+=15;p.hp+=15;p.regen+=.5}),
  createStatCard('bencao','Bênção','orb','r',4,'+15% de área',p=>p.area*=1.15),
  createStatCard('santo','Santidade','star','l',2,'+1 projétil em tudo',p=>p.proj+=1),
  createStatCard('brilho','Brilho','fist','c',5,'+10% de dano',p=>p.dmg*=1.1)]},
 necromante:{abs:['invocar','drenar','ossos','maldicao','cadaver','ceifador'],st:[
  createStatCard('horda','Horda','fist','r',3,'+1 esqueleto no máximo',p=>p.minExtra=(p.minExtra||0)+1),
  createStatCard('ossoduro','Ossos duros','shield','c',4,'Esqueletos duram +3s e dão +15% de dano',p=>{p.minDur=(p.minDur||0)+3;p.minMul=(p.minMul||1)*1.15}),
  createStatCard('pacto','Pacto sombrio','star','l',1,'+1 projétil em tudo',p=>p.proj+=1),
  createStatCard('sombria','Alma sombria','heart','c',4,'+15 de vida máxima e cura 1% do dano causado',p=>{p.maxHp+=15;p.hp+=15;p.ls+=.01})]}
};

export function upgradeCardPool(c: string): UpgradeCard[]{const sa=getSubclassAbility(c);return[...CLASS_UPGRADE_CARDS[c].abs.map(k=>k===CLASS_BASE_STATS[c][4]&&sa?sa:k).map(k=>({id:k,kind:'ab' as const,n:ABILITY_CARDS[k].n,i:ABILITY_CARDS[k].i})),...SHARED_STAT_CARDS,...CLASS_UPGRADE_CARDS[c].st]}

export const cardRarity=(c: UpgradeCard): string | undefined=>c.kind==='evo'?'e':c.kind==='ab'?((currentRun.player.ab[c.id]||0)?ABILITY_CARDS[c.id].up:ABILITY_CARDS[c.id].un):c.r;

export function availableEvolutionCards(): UpgradeCard[]{return Object.keys(ABILITY_EVOLUTIONS).filter(k=>(currentRun.player.ab[k]||0)>=5&&currentRun.player.taken[ABILITY_EVOLUTIONS[k][0]]&&!currentRun.player.evo[k]).map(k=>({id:'evo_'+k,k,kind:'evo' as const,n:ABILITY_EVOLUTIONS[k][1],i:ABILITY_CARDS[k].i,d:`Evolui ${ABILITY_CARDS[k].n}: ${ABILITY_EVOLUTIONS[k][2]}`}))}

export const canTakeCard=(c: UpgradeCard): boolean=>c.kind==='ab'?(currentRun.player.ab[c.id]||0)<5:(currentRun.player.taken[c.id]||0)<(c.max ?? 0);

export function rollCardRarity(): string{const l=currentRun.player.lvl,le=l>=8?Math.min(.08,l*.003):0,ra=Math.min(.35,.15+l*.012),r=randomUnit();return r<le?'l':r<le+ra?'r':'c'}
