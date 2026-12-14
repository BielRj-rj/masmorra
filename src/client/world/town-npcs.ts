/** Town NPC definitions, sprite/quest-marker rendering and town collision resolution. */


import type { Direction } from '@shared/types';
import { clock } from '../game/clock';
import { hasQuestReady } from '../game/npc-quests';
import { drawGroundShadow } from '../render/canvas-shapes';
import { dirOfA } from '../render/glow';
import { drawLpcSprite } from '../render/lpc-sprites';
import { drawNonOverlappingLabel, topLayerQueue } from '../render/top-layer';
import { view } from '../render/view';
import { selectHeroSubTab } from '../ui/hero-tabs';
import { setTab } from '../ui/menu';
import { closeDialogue } from '../ui/town-hud';
import { isInSea } from './town-collision';
import { isOnDock, TOWN_BOX_COLLIDERS, TOWN_HEIGHT, TOWN_LAKE, TOWN_MIN_X, TOWN_OBELISK, TOWN_WIDTH, WORLD_PORTALS } from './town-layout';
import { townHero, townScene } from './town-state';

export interface TownNpc {
  n: string;
  r: string;
  spr: string;
  x: number;
  y: number;
  dir: Direction;
  hi: string[];
  hi1?: string[];
  act?: [label: string, handler: () => void][];
}

export const TOWN_NPCS: Record<string, TownNpc> = {
 rei:{n:'Rei Aldric',r:'Rei de Valdoria',spr:'npc_rei',x:480,y:476,dir:2,hi:['Valdoria precisa de você, herói. Os portais ao sul levam aos mundos tomados pelas trevas.','Cada mundo libertado devolve um pedaço do reino. Não desista!']},
 ferreiro:{n:'Borin',r:'Ferreiro',spr:'npc_ferreiro',x:160,y:700,dir:2,hi:['Ferro quente, herói! Traga 3 itens iguais que eu fundo num melhor.','Equipamento bom muda a sua cara e a sua força. Bora melhorar isso aí.'],act:[['Abrir equipamento e forja',()=>{closeDialogue();setTab('heroi');selectHeroSubTab('equip')}]]},
 mercador:{n:'Zara',r:'Mercadora',spr:'npc_mercador',x:810,y:668,dir:2,hi:['Baús fresquinhos! Traga chaves que eu abro pra você.','Quanto melhor a chave, melhor o que sai do baú.'],act:[['Abrir loja de baús',()=>{closeDialogue();setTab('loja')}]]},
 mestre:{n:'Mestre Orin',r:'Mestre das Classes',spr:'npc_sabio',x:170,y:992,dir:2,hi:['Cada classe tem seu caminho. Mostre do que o seu herói é capaz.','Treine sua classe e eu te ensino segredos: pontos de talento extra.'],act:[['Ver talentos',()=>{closeDialogue();setTab('heroi');selectHeroSubTab('tal')}]]},
 arena:{n:'Gruk',r:'Mestre da Arena',spr:'npc_orc',x:790,y:988,dir:2,hi:['GRUK GOSTA DE LUTA! Vença arenas, saqueie acampamentos.','Elites são fortes. Gruk paga bem por cada uma.'],act:[['Abrir masmorras',()=>{closeDialogue();setTab('masm')}]]},
 kiro:{n:'Batedor Kiro',r:'Batedor dos Mundos',spr:'npc_kiro',x:217,y:1262,dir:2,hi:['O portal do Mundo 1 leva direto pra floresta. É tudo aberto lá: ande, explore e volte aqui me contar.','Cuidado com a Gangue dos Ogros. Se ver o ☠ no mapa, pense duas vezes.','O covil do Rei Lich fica no norte da floresta. Fique forte antes.']},
 brok:{n:'Brok',r:'Chefe dos Mineradores',spr:'npc_brok',x:1255,y:1003,dir:2,hi:['Pedra boa dá minério bom! Achou mina nos mundos? Traz tudo pra cá.','As minas ficam no mundo aberto, marcadas com picareta no mapa.','Cristal azul vale ouro, herói.']},
 pescador:{n:'Zé',r:'Pescador',spr:'npc_tonho',x:1160,y:612,dir:0,hi:['Shhh... os peixes estão mordendo hoje.','Dizem que tem um peixe dourado nesse lago.','Pescar acalma a alma, herói.']},
 marceneiro:{n:'Tião',r:'Marceneiro',spr:'npc_marceneiro',x:630,y:585,dir:2,hi:['Cadeira, mesa, cama de rei... eu faço de tudo!','Sua casa tá vazia? Deixa comigo.','Madeira boa é madeira de carvalho, herói.']},
 capitao:{n:'Capitão Tor',r:'Capitão da Guarda',spr:'npc_guarda',x:356,y:858,dir:2,hi:['Missões do dia no quadro! Elas renovam toda meia-noite.','Faça as três e ganhe um bônus extra.']}
};

export function drawTownNpc(g: CanvasRenderingContext2D, id: string){const N=TOWN_NPCS[id];drawGroundShadow(g,N.x,N.y,15,6);g.save();g.translate(N.x,N.y);const o=view.ctx;view.ctx=g;const d=Math.hypot(townHero.x-N.x,townHero.y-N.y)<110?dirOfA(Math.atan2(townHero.y-N.y,townHero.x-N.x)):N.dir;drawLpcSprite(N.spr,d,false,0,1);view.ctx=o;g.restore();
 topLayerQueue.push(()=>{const ly=drawNonOverlappingLabel(g,N.x,N.y-60,N.n,'#fff',10);if(hasQuestReady(id)){const b=Math.sin(clock.time*5)*3;g.fillStyle='#ffd76b';g.strokeStyle='#0c0a2e';g.lineWidth=3;g.font='900 22px Fredoka,sans-serif';g.textAlign='center';g.strokeText('!',N.x,ly-10+b);g.fillText('!',N.x,ly-10+b)}});}

export function isTownBlocked(x: number, y: number){if(x<TOWN_MIN_X+40||x>TOWN_WIDTH-40||y<430||y>TOWN_HEIGHT-40)return true;if(isInSea(x,y)&&!isOnDock(x,y))return true;if(Math.hypot((x-TOWN_OBELISK.x)/40,(y-TOWN_OBELISK.y)/16)<1)return true;for(const b of TOWN_BOX_COLLIDERS)if(x>b[0]&&x<b[2]&&y>b[1]&&y<b[3])return true;if(Math.hypot((x-480)/90,(y-660)/42)<1)return true;if(Math.hypot((x-TOWN_LAKE.x)/TOWN_LAKE.rx,(y-TOWN_LAKE.y)/TOWN_LAKE.ry)<1&&!(Math.abs(x-TOWN_LAKE.x)<22&&y>TOWN_LAKE.y+10))return true;for(const P of WORLD_PORTALS)if(Math.abs(x-P.x)<36&&y>P.y-12&&y<P.y+6)return true;for(const id in TOWN_NPCS){const N=TOWN_NPCS[id];if(Math.hypot(x-N.x,(y-N.y)*1.6)<16)return true}for(const t of townScene.trees)if(Math.hypot(x-t[0],(y-t[1])*1.5)<18)return true;return false}
