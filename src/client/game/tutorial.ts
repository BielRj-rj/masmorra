/** Tutorial progress per class and the prompts of each step. */


import { CLASS_NAMES } from '../data/classes';
import { heroDisplayName } from './characters';
import { session } from './session';

export const tutorialStep=()=>{session.save.tut=session.save.tut||{};return session.save.tut[session.heroClass]||0};

export const isTutorialActive=()=>tutorialStep()<6;

export function tutorialPrompts(k: string): string[] | undefined {const N=heroDisplayName(),C=CLASS_NAMES[session.heroClass];const prompts: Record<string, string[]> = {
 intro:[`Ei, você aí! Então você é ${N}, o herói que acabou de chegar em Valdoria? Bem-vindo!`,'As coisas estão feias. O Rei Lich abriu portais para as trevas e os monstros tomaram os 10 mundos aqui em volta.','Pra andar, arraste o dedo na tela: aparece uma bolinha pra guiar. Chegando perto de alguém, toque no botão de baixo pra conversar.','Primeiro, vá falar com o Rei Aldric, lá no castelo ao norte. É só seguir a seta amarela!'],
 rei:[`Então você é ${N}... Os guardas falaram de você. Valdoria precisa de um herói.`,'Cada mundo tem várias fases. Você explora o mapa, derrota monstros, sobe de nível e distribui pontos de atributo. Na fase 5 e na última tem chefão.','Eu vou te passar as missões principais. Sempre que tiver um "!" amarelo em cima de alguém do reino, tem recompensa pra pegar.','Mas não vá despreparado. Passe no Borin, o ferreiro, aqui à esquerda da praça.'],
 ferreiro:['Opa! Cara nova por aqui. Eu sou o Borin.','Os monstros derrubam armas, armaduras e amuletos. Equipar deixa você mais forte e muda até a sua aparência.','Traga 3 itens iguais que eu fundo num de raridade melhor: comum, raro, épico, lendário...','Agora passa na Zara, a mercadora, do outro lado da praça.'],
 mercador:['Bem-vindo, freguês! Eu sou a Zara e abro baús de equipamento.','Cada baú precisa de uma chave (comum, rara ou épica) e umas moedas. Chave você ganha em missões, acampamentos e arenas.','Toma umas moedinhas de boas-vindas. Agora vá ver o Mestre Orin, na torre arcana, lá embaixo à esquerda.'],
 mestre:[`Ah, um ${C}. Senti o seu poder de longe.`,'A cada nível você ganha pontos de talento. Comigo você também aprende habilidades especiais: elas viram botões do lado do Dash.','O Gruk, na arena, paga em chaves de masmorra. E o Capitão Tor coloca missões novas no quadro todo dia.','Agora vá! Os portais ficam no sul do reino. Fale com o Batedor Kiro do lado do portal do Mundo 1 e entre na floresta!']};return prompts[k]}
