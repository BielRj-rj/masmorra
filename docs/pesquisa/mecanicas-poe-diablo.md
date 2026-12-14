# Pesquisa: mecânicas de Path of Exile 1/2 e Diablo II/III/IV para a Masmorra

Data: 14/12/2026. Contexto atual: Path of Exile 2 saiu do Early Access na versão 1.0 em 11/12/2026. Diablo IV recebeu a expansão "Lord of Hatred" em 28/04/2026, que refez todas as árvores de habilidade e trouxe um loot filter.

Nota sobre as fontes: os wikis oficiais (poewiki.net e poe2wiki.net) bloqueiam leitura automática (proteção anti-bot). Por isso os dados de PoE vêm de Maxroll, Mobalytics, do fórum oficial, da imprensa (PC Gamer, PCGamesN) e de trechos dos wikis que apareceram nas buscas. Algumas regras clássicas (por exemplo a fórmula de acerto do Diablo II) são conhecimento consolidado da comunidade e não foram reconferidas página a página. Números exatos mudam com patches, então trate-os como ordem de grandeza.

---

## 1. Pilares de design de cada jogo

### Path of Exile 1 (2013 até hoje)
- **Build-craft extremo.** Tem uma passive tree gigante (mais de 1.300 nós) compartilhada por todas as classes, ascendancies que especializam a classe, e skill gems que ficam em sockets dos itens, ligados (links) a support gems que mudam a skill: mais projéteis, chain, trigger e assim por diante.
- **Currency = crafting = economia.** Não existe ouro. Os "orbs" rerolam, adicionam ou melhoram affixes, e são essas mesmas orbs que circulam como moeda no trade entre jogadores.
- **Velocidade.** No endgame o jogador limpa a tela inteira com uma skill ("zoom zoom"). O loot cai em quantidade enorme, e um loot filter feito pela comunidade virou praticamente obrigatório.
- **Leagues a cada ~3–4 meses.** Cada league é um reset econômico com uma mecânica nova. O endgame é o Atlas of Worlds (mapas com modificadores).
- **Determinismo onde dói.** A evasion usa um sistema de "entropia": o jogador não leva uma sequência de azar de acertos ou erros. Sobre o netcode, a GGG passou de "predictive" para "lockstep" depois que o desync virou, nas palavras de Chris Wilson, "a game-killing problem".

### Path of Exile 2 (EA 12/2024, 1.0 em 12/2026)
- **Combate deliberado e legível.** As prioridades declaradas pelo diretor Jonathan Rogers: o combate deve recompensar reagir ao que se vê, e não limpar a tela com um botão. Os bosses têm ataques telegrafados, e a meta de design citada é morrer "umas duas vezes por boss" até aprender.
- **Dodge roll sem cooldown.** Evita projéteis e golpes melee, mas não evita dano em área. Foi criado "para as skills terem mais diferença entre si", porque skills lentas ficam jogáveis quando existe uma saída confiável.
- **Combos e weapon sets.** Cada arma tem seu set de skills, e o weapon swap é instantâneo. Pontos da passive tree podem valer só para um dos sets. As skills criam estados que outras skills consomem: freeze buildup, heavy stun "primed", armour break, e assim por diante.
- **Gems reformuladas.** Os sockets de support ficam na própria skill gem (2 de base, até 5 com orbs). As uncut gems caem no chão e o jogador escolhe qualquer skill do nível dela. Spirit é um recurso que se "reserva" para buffs permanentes e minions.
- **WASD nativo**, além do click-to-move e do suporte a controle.
- **Endgame:** Atlas com waystones (chaves de mapa com affixes de risco e recompensa), towers e precursor tablets. Desde a 0.4 os tablets vão direto no map device.

### Diablo II (2000; Resurrected em 2021)
- **Clique no monstro.** O personagem anda até o alvo e ataca. Shift ataca parado. O acerto é rolado contra Attack Rating × Defense.
- **Progressão rígida e legível:** 5 pontos de atributo e 1 ponto de skill por nível, mais pontos de quests. Cada classe tem 3 árvores, com tiers liberados nos níveis 1/6/12/18/24/30. Desde o patch 1.10 existem synergies: pontos numa skill fortalecem outra.
- **Itens são o jogo.** Bases com sockets, rarities (normal/magic/rare/set/unique), runewords (combinações de runas em bases específicas) e magic find farming em runs curtas de boss.
- **Pouco respec.** No original não havia respec. Jay Wilson resumiu o problema assim: "a lot of opportunities to make mistakes, and there's no respec". Isso foi corrigido mais tarde com um reset por dificuldade e com um item raro de respec.
- **Imunidades de monstros** em dificuldades altas forçam o jogador a ter um segundo elemento ou a jogar em party.

### Diablo III (2012; Reaper of Souls em 2014)
- **Acessibilidade e liberdade.** A skill pode ser trocada a qualquer momento, sem custo. Cada skill tem 5 runes que mudam o comportamento (elemento, forma, efeito). A filosofia era "builds viáveis, não ótimas".
- **Recurso por classe** com ritmos diferentes: Fury sobe batendo, Mana regenera, Spirit é gerado por golpes básicos, Hatred/Discipline são duas barras, e assim por diante.
- **Lição do Auction House.** O loot foi desenhado em função do AH. A Blizzard concluiu que o AH "undermines Diablo's core gameplay: kill monsters to get cool loot" e o removeu. O Loot 2.0 trouxe "menos drops, melhores" e smart drop (itens tendem à sua classe).
- **Endgame infinito e mensurável:** Rifts, Greater Rifts (corrida cronometrada com tier crescente), Paragon infinito e seasons.
- **Sets com multiplicadores enormes** (milhares de %), que se tornaram o exemplo clássico de power creep.

### Diablo IV (2023; Vessel of Hatred em 2024; Lord of Hatred em 2026)
- **Mundo aberto compartilhado** com eventos (Helltide, world bosses) ao lado de dungeons instanciadas.
- **Evade para todas as classes**, com tecla e cooldown ou cargas. Por padrão vai na direção do cursor, com opção de ir na direção do movimento.
- **Progressão em camadas:** skill tree até o cap, depois Paragon boards (tabuleiros com nós normal/magic/rare/legendary, glyphs em sockets que fortalecem os nós num raio, e gates que conectam o próximo tabuleiro).
- **Aspects.** O poder de um legendary é extraído e guardado num Codex para ser reaplicado em outro item.
- **Season 4 "Loot Reborn".** Caíram menos itens, os legendaries passaram a ter 3 affixes e os rares 2, e os affixes viraram bônus simples e diretos. Entraram os Greater Affixes (1,5× e com som próprio ao cair), o Tempering (adiciona um affix de uma "receita" com tentativas limitadas) e o Masterworking (ranks que melhoram os affixes, com um salto grande a cada 4 ranks). O objetivo declarado: "passar mais tempo obliterando e menos tempo separando itens".
- **Lord of Hatred (2026).** Cada skill virou um galho com modificadores que mudam a forma de jogar. A própria Blizzard criticou a árvore antiga como um "skill twig" com "uma escolha obviamente melhor". A expansão também trouxe um loot filter oficial, talismãs com bônus de set e o nível máximo 70.

---

## 2. Tabela comparativa

| Mecânica | PoE 1 | PoE 2 | Diablo II | Diablo III | Diablo IV |
|---|---|---|---|---|---|
| **Mira** | Cursor: clicar no monstro trava o alvo; skills de projétil vão na direção do cursor. Shift = attack in place | Igual ao PoE1, mais WASD; skills mirando o cursor; controle com assistência | Clique no alvo (lock); Shift parado | Clique no alvo + direcional; console com stick e assistência | Clique no alvo ou "force move" separado; controle com seleção do inimigo mais próximo |
| **Hit detection** | Projéteis colidem de verdade; melee em área/arco a partir do ponto de impacto; lockstep evita "fantasma" | Igual, com mais telegraph | Golpe resolvido contra a entidade alvo (rolagem de acerto) | Melee em arco/cone, projéteis com colisão generosa | Arco/área, projéteis com colisão |
| **Acerto/defesa** | Accuracy × Evasion com entropia (sem azar em sequência); spells não são evadidas; block; armour reduz golpes pequenos | Mesmo núcleo; armour e evasion revisados; block ativo com escudo | Attack Rating × Defense aleatório; block; frames de hit recovery | Sem miss para o jogador; dodge % passivo; armor/resists | Sem miss; armor, resists, Barrier/Fortify; Unstoppable contra CC |
| **CC/ailments** | Freeze/shock/ignite/stun por threshold | Buildup: barras de freeze e heavy stun; "primed"; armour break; bosses têm barra de stagger | Freeze/stun/knockback; hit recovery | CC com resistência crescente em elites | CC com "stagger bar" nos bosses |
| **Mobilidade** | Movement skills (leap, dash, blink) em gems | Dodge roll sem cooldown + movement skills | Teleport (sorc) e charge; sem dash universal | Skills de mobilidade por classe; roll no console | Evade universal com cooldown/cargas |
| **Skills** | Skill gems em sockets de itens + support gems por links | Supports na própria gem (2–5); uncut gems (escolha livre); spirit para buffs e minions; weapon sets | 3 árvores × 10 skills; 1 ponto/nível; synergies | 6 slots, troca livre; 5 runes por skill | Árvore com galhos e modificadores por skill (2026); aspects |
| **Recurso** | Mana (reserva para auras) + life/ES | Mana + Spirit (reserva) | Mana | Recurso único por classe | Recurso por classe (Fury, Spirit, Essence...) |
| **Progressão passiva** | Passive tree gigante + ascendancy; respec com moeda | Passive tree + ascendancy + pontos por weapon set; respec com ouro | 5 atributos + 1 skill/nível; respec raro | Sem árvore; Paragon infinito | Skill tree + Paragon boards com glyphs; respec com ouro |
| **Itens** | Prefix/suffix (até 3+3), tiers por item level, bases com sockets/links, uniques que mudam skills | Igual, sem links em itens; runes em sockets | Magic/rare/set/unique; runewords | Smart drop, sets massivos, legendaries com poderes | Poucos affixes, Greater Affixes, aspects, tempering, masterworking, uniques, talismãs com bônus de set |
| **Crafting** | Currency orbs aleatórios + bench determinístico | Orbs simplificados + runes/essences | Cube recipes, runewords | Mystic (reroll de 1 affix), Kanai's Cube (extrai poder) | Enchant (reroll de 1), tempering, masterworking, Codex |
| **Loot filter** | Comunidade (NeverSink/FilterBlade) praticamente obrigatório | Comunidade; meta de "dá pra chegar no endgame sem filtro" | Nenhum (D2R tem só básico) | Menos drop (Loot 2.0) | Oficial desde 2026 |
| **Endgame** | Atlas de mapas com modificadores | Atlas com waystones, towers e tablets | Runs de boss/MF, Baal runs | Rifts, Greater Rifts cronometrados | Helltide, Nightmare Dungeons (sigils), Pit (cronometrado, 200 níveis), Infernal Hordes |
| **Monstros** | Normal/magic/rare/unique com modifiers | Mesmo; rares com até 4 mods; pool por tipo de monstro | Champions, uniques com affixes, imunidades | Elites com affixes (muito criticados) | Elites/champions com 1–3 affixes, alguns telegrafados |
| **Bosses** | Fases e mecânicas, muito dano | Telegrafados, "aprenda e vença", sem fuga por logout | Fortes por números | Fáceis, pouca mecânica | Telegrafados, world bosses em grupo |
| **Modelo** | Leagues + trade livre | Leagues + trade | Ladder + trade por runas | Seasons, sem trade de lendários | Seasons, trade limitado |

---

## 3. Mecânicas recomendadas para a Masmorra (em ordem de prioridade)

Ponto de partida, verificado no código só para entender o contexto, sem mexer em nada:
- O `src/client/combat/hero-aim.ts` já faz mira dupla: o cursor no desktop e o inimigo visível mais próximo no touch. O `aim-math.ts` já tem um cone de mira (`pickInAimCone`, cerca de 50°) para golpes diretos.
- Os projéteis do ataque assinatura vão para o **ponto** do cursor.
- O equipamento tem só 3 slots (`arma`, `armadura`, `amuleto`).
- Já existem `dungeon-keys.ts` e `upgrade-cards.ts`.

"Mobile" abaixo quer dizer: funciona bem com auto-aim e sem cursor.

### 1. Mira híbrida: "hover target" macio + direcional + assistência (PRIORIDADE MÁXIMA)
- **O que é:** se o cursor estiver sobre um monstro ou perto dele, trava nesse alvo: destaque com contorno e barra de vida. Ataques e skills de alvo único vão nele, e os projéteis miram a posição prevista do alvo. Se não houver monstro sob o cursor, vale a mira direcional pura, como hoje. Uma tecla tipo Shift ou "attack in place" segura o herói parado. No mobile, o auto-aim escolhe o alvo por prioridade (boss e rare primeiro, depois o mais próximo dentro do cone da direção do movimento) e mostra uma seta sobre o alvo. Um toque no inimigo troca o alvo.
- **Como esses jogos fazem o acerto parecer confiável:**
  - Os Diablos resolvem o golpe clicado **contra a entidade**, não contra a geometria. Se clicou no monstro, o golpe vai nele.
  - No PoE, o "lockstep" garante que o monstro está onde você vê. Sem isso, a GGG chamou o desync de "game-killing".
  - Melee em arco ou área perdoa erro de alguns pixels. Projéteis têm raio de colisão maior que o sprite.
  - O PoE usa entropia na evasion, então não existe sequência de azar.
  - Diablo III e IV praticamente não têm "miss" para o jogador.
  - Feedback forte: flash branco, hit stop curto, número de dano e som.
  - No controle do D4, a reclamação recorrente é que a proximidade pura escolhe barris em vez de inimigos. A lição é dar prioridade por tipo de alvo e usar um cone, não só a distância.
- **Recomendação para a Masmorra:** **hover-to-target macio**, com hitbox de seleção generosa (sprite + ~12–16 px) e magnetismo leve, e **fallback direcional**. A mira direcional pura funciona bem para skillshots, mas em pixel art com sprites pequenos e muitas unidades na tela ela gera "eu mirei e não pegou". Já o lock puro no estilo D2 tira a liberdade dos 360°. O híbrido é o padrão que PoE 1 e 2 usam no mouse. **Evite chance de erro aleatória nos ataques do jogador.** Se quiser uma stat de evasão nos monstros, use entropia determinística.
- **Por que encaixa:** o código já tem metade disso (o cone e o fallback do mais próximo). É o que mais melhora a sensação no desktop sem prejudicar o mobile.
- **Complexidade:** média.
- **Depende de:** `hero-aim.ts`/`targeting.ts`, bounds dos sprites para o picking, render de destaque, previsão de posição (velocidade do inimigo) e, no futuro, netcode com servidor autoritativo e reconciliação.
- **Riscos:** conflito entre skills de área no chão e skills de alvo (defina por skill qual modo ela usa); o lock "grudar" quando o jogador quer mirar no vazio (solte o lock ao mover o mouse para longe); no multiplayer, a latência faz o alvo travado divergir (o servidor precisa validar o alvo, não a coordenada).
- **Mobile:** sim, é o principal ganho.

### 2. Raridade de monstros com modificadores (magic/rare/unique)
- **O que é:** packs normais, monstros "magic" com 1 modificador, rares com 2–3 modificadores (por exemplo: rápido, escudo de energia, aura que fortalece aliados, explode ao morrer, invoca) e uniques (chefes de covil). A raridade do monstro aumenta o loot.
- **Por que encaixa:** dá variedade sem nova arte (só tinta, aura e nome colorido), cria "mini-objetivos" dentro de uma sala e funciona em sessões curtas.
- **Complexidade:** baixa a média.
- **Depende de:** `enemies.ts`, `enemy-spawning.ts`, `enemy-ai.ts`, tabela de drop e render de aura/nome.
- **Riscos:** combinações ilegíveis ou injustas (o D3 foi muito criticado por isso). Limite o pool por tipo de monstro como o PoE2 faz, use poucos mods em tela pequena e dê telegraph visível para os mods perigosos.
- **Mobile:** sim.

### 3. Itens com affixes: prefix/suffix, tiers, item level, bases e raridades
- **O que é:** raridades normal → magic (1–2 affixes) → rare (3–4) → unique (fixo, com poder especial). Cada affix tem tiers liberados pelo item level, que vem do nível da área. As bases diferem entre si (por exemplo: arco leve rápido vs. arco pesado com dano alto).
- **Recomendação:** seguir o caminho do D4 Season 4. Poucos affixes, bônus simples e "flat" que dão para avaliar de relance na tela de celular, e um "Greater Affix" raro com som e brilho próprios. Aumentar os slots aos poucos: anel, botas e luvas.
- **Complexidade:** média.
- **Depende de:** `items.ts`, `item-factory.ts`, `equipment.ts`, `stat-modifiers.ts`, migração do save (`masmorra.v1`) e UI de comparação de itens.
- **Riscos:** inventário inchado no mobile, inflação de stats e migração de saves antigos.
- **Mobile:** sim, se a UI comparar automaticamente ("+12% dano vs. atual").

### 4. Menos loot, melhor loot + apresentação e filtro simples
- **O que é:** drops raros mas relevantes. Coleta automática de moedas e materiais. Cores, feixes e sons por raridade. Smart drop (tendência a itens úteis para a classe). Um filtro simples nas opções: "esconder comuns/magic".
- **Por que encaixa:** em sessões curtas e telas pequenas, separar loot é perda de tempo. O D4 e o D3 Loot 2.0 foram justamente nessa direção, e o PoE sofre com o loot filter obrigatório.
- **Complexidade:** baixa.
- **Depende de:** tabela de drop, render de itens no chão e opções do jogador.
- **Riscos:** se cair pouco demais, a sensação de recompensa some (foi uma das críticas ao PoE2 0.2).
- **Mobile:** sim.

### 5. Dash vira "evade": cargas, invulnerabilidade seletiva e cancelamento
- **O que é:** o dash atual ganha 1–2 cargas, alguns frames de invulnerabilidade **contra projéteis e golpes**, mas **não contra área no chão** (regra do PoE2), e pode cancelar a recuperação de um ataque. A direção segue o movimento, e o cursor quando parado (o código já faz isso).
- **Por que encaixa:** é a base para telegraphs justos (item 6) e dá habilidade ao jogador sem exigir mira precisa.
- **Complexidade:** baixa.
- **Depende de:** `hero-dash.ts`, `damage.ts` (marcar o dano como "área" ou "projétil/golpe") e o estado de invulnerabilidade.
- **Riscos:** se for forte demais, o combate vira "souls-like" e cansa. Essa foi a crítica ao PoE2 0.2 ("depende demais de esquivar").
- **Mobile:** sim (botão dedicado).

### 6. Telegraphs e barra de stagger em bosses e elites
- **O que é:** ataques fortes de chefes e de alguns mods mostram uma área no chão antes de bater. Os bosses têm uma barra de "stagger" que enche com dano e CC e, quando cheia, os deixa atordoados por alguns segundos (janela de dano).
- **Por que encaixa:** mantém os bosses legíveis em pixel art, funciona em multiplayer (todos veem o aviso) e transforma o CC em algo útil contra bosses, em vez de inútil.
- **Complexidade:** média.
- **Depende de:** IA dos chefes, render de decals no chão, sistema de dano por tipo e estado de stun.
- **Riscos:** custo de VFX; poluição visual quando há muitos efeitos ao mesmo tempo (dê prioridade de camada aos telegraphs inimigos e diminua os efeitos aliados).
- **Mobile:** sim.

### 7. Uniques que mudam skills + "Codex" de poderes extraídos
- **O que é:** itens únicos com efeitos que alteram uma skill (por exemplo: "a skill de dash deixa um rastro de fogo" ou "o ataque básico divide em 3 projéteis"). Ao desmontar um unique ou legendary, o poder vai para uma coleção e pode ser aplicado em outro item, como os aspects do D4.
- **Por que encaixa:** cria momentos "minha build mudou" mesmo em runs curtas, e a coleção dá meta-progressão permanente.
- **Complexidade:** média.
- **Depende de:** hooks nas skills (eventos on-hit, on-cast, on-dash), `subclass-abilities.ts`/`active-skills.ts` e o save.
- **Riscos:** power creep (os sets do D3) e combinações quebradas. Defina um teto de multiplicadores e prefira efeitos que mudam a forma de jogar, não só números.
- **Mobile:** sim (é passivo).

### 8. Modificadores de skill (support gems / runes / galhos)
- **O que é:** cada skill Q/E/R ganha 2–3 slots de "modificador": mais projéteis, chain, área maior, converter em gelo, disparar ao dar dash, e assim por diante. Variante mais simples: cada skill tem 3–5 variantes fixas para escolher, como as runes do D3 ou os galhos do D4 2026.
- **Ligação com o que já existe:** as cartas no estilo Vampire Survivors podem ser os modificadores temporários da run, e os slots permanentes viriam do equipamento ou da progressão.
- **Por que encaixa:** é o coração do build-craft do PoE, e as cartas já vão nessa direção.
- **Complexidade:** média com variantes fixas, alta com supports livres.
- **Depende de:** uma camada de "parâmetros de skill" (quantidade de projéteis, área, elemento, gatilhos) desacoplada da implementação de cada skill; `upgrade-cards.ts`; UI.
- **Riscos:** explosão combinatória de balanceamento e bugs de interação. Comece com variantes fixas por skill.
- **Mobile:** sim (a escolha acontece fora do combate).

### 9. Endgame com chaves modificáveis + corrida cronometrada escalável
- **O que é:** chaves de masmorra com affixes que aumentam risco e recompensa (por exemplo: "monstros +30% velocidade, +40% loot"), como os waystones do PoE2 e os sigils do D4. Mais um modo cronometrado curto (~10 minutos, como o Pit e as Greater Rifts): mate monstros até o boss aparecer, e quem termina rápido sobe de tier. O tier não tem teto e alimenta um ranking.
- **Por que encaixa:** sessões curtas, ranking, replay infinito, co-op de até 4, e reaproveita `dungeon-keys.ts`.
- **Complexidade:** média.
- **Depende de:** gerador de salas, escala de monstros por tier, tabela de drop e, para o ranking, validação no servidor.
- **Riscos:** escala exponencial exige números grandes e cuidado com o balanceamento. Quem pula tiers fica entediado. É preciso prevenir trapaça no ranking se ele valer algo.
- **Mobile:** sim.

### 10. Ailments por acúmulo e combos entre skills
- **O que é:** gelo enche uma barra de freeze, físico enche a de stun, e o monstro "primed" recebe bônus de uma skill finalizadora. Exemplos: armour break e depois golpe pesado; congelar e depois estilhaçar. Combos entre classes funcionam no co-op: o mago congela e o guerreiro estilhaça.
- **Por que encaixa:** dá profundidade às 3 skills ativas sem exigir mira precisa, e é a melhor ideia do PoE2.
- **Complexidade:** média.
- **Depende de:** status no inimigo (barras e timers), tipos de dano em `damage.ts` e indicadores visuais sobre o monstro.
- **Riscos:** se o combo for obrigatório, o combate fica lento. Essa foi a crítica central ao PoE2 0.2: inimigos "tankudos" e lentos para morrer. Mantenha o combo como bônus e deixe os monstros normais morrerem rápido.
- **Mobile:** parcial (funciona, mas exige botões de skill bem posicionados).

### 11. Crafting determinístico em vez de "orbs" aleatórios
- **O que é:** poucas ações claras. Rerolar 1 affix escolhido (como o enchant do D4 e o mystic do D3). Adicionar um affix de uma "receita" aprendida, com tentativas limitadas (tempering). Melhorar ranks do item com material de endgame (masterworking, sem chance de falha; a Blizzard tirou a falha depois do feedback do PTR).
- **Por que encaixa:** crafting ao estilo PoE é profundo, mas confuso para iniciantes e depende de uma economia de trade. Isso fica para depois, quando o multiplayer existir.
- **Complexidade:** média.
- **Depende de:** o sistema de affixes (item 3), materiais e UI do ferreiro.
- **Riscos:** se for determinístico demais, o jogador "termina" o item rápido. Limite as tentativas.
- **Mobile:** sim.

### 12. Progressão pós-cap em "tabuleiro" + respec barato
- **O que é:** depois do nível máximo, pontos vão para um tabuleiro de nós (normais +atributo, raros, e um "lendário" que muda regras, como os keystones do PoE). Sockets recebem "glifos" que fortalecem nós vizinhos. O respec custa pouco ouro.
- **Por que encaixa:** dá progressão infinita sem inflar o nível. Respec barato evita o problema do D2 ("muitas chances de errar, sem respec") e incentiva experimentar.
- **Complexidade:** média a alta (a UI no mobile é a parte cara).
- **Depende de:** `talents.ts`, `attributes.ts`, `stat-modifiers.ts`, save e uma UI de grafo com pan/zoom.
- **Riscos:** "noob traps" (nós ruins), poder exponencial e a árvore virar planilha. O D4 passou de árvore para galhos dentro das skills justamente por causa da "escolha obviamente melhor".
- **Mobile:** parcial (a UI de grafo em tela pequena é difícil).

### Não recomendado agora
- **Trade livre e economia de currency estilo PoE:** só depois do multiplayer estável. O caso do Auction House do D3 mostra como o trade pode engolir o loop de "matar e achar item".
- **Leagues/seasons com reset:** exigem conteúdo novo a cada 3–4 meses, o que é caro para um time pequeno.
- **Recurso por classe (Fury, Spirit...):** é bom para o sabor da classe, mas soma complexidade ao loop de cooldowns e ao ataque automático segurado. Se for fazer, prefira 1 classe piloto (por exemplo um guerreiro com fúria que sobe batendo).

---

## 4. O que funciona e o que falha, segundo jogadores e desenvolvedores

- **Combate lento demais afasta.** O patch 0.2 do PoE2 ("Dawn of the Hunt", abril de 2025) deixou as reviews recentes no Steam como "Mostly Negative". Houve críticas a inimigos tankudos, nerfs pesados e combate "souls-like". Os devs admitiram "some blatant f-ups" e reverteram parte das mudanças. A PC Gamer resumiu a tensão como "combate significativo vs. jogadores que só querem explodir monstros" (Notebookcheck, PC Gamer, Gamepressure).
- **Clareza visual.** O PoE2 declarou como meta "menos projéteis e partículas na tela" (Shacknews). Mesmo assim há tópicos no fórum dizendo que a clareza visual ficou pior que no PoE1, e reclamações de objetos baixos escondendo telegraphs.
- **Loot demais vira trabalho.** O D4 Season 4 cortou drops e affixes para que o jogador saiba "de relance" se o item é melhor. O PoE1 tornou o filtro de loot obrigatório, e o diretor do PoE2 quer que "dê pra chegar no endgame sem filtro" (Blizzard, Maxroll).
- **O trade pode matar o loop.** A Blizzard removeu o Auction House do D3 porque ele "undermines Diablo's core gameplay" (PC Gamer, Diablo Wiki).
- **Power creep.** Os sets do D3 com multiplicadores gigantes e a escala infinita de Greater Rift/Paragon são o exemplo citado de números que perdem significado. No D4 a lição foi recalibrar com reworks a cada temporada.
- **Árvores com "escolha óbvia" não são escolha.** É a crítica da própria Blizzard ao "skill twig" do D4 antes de 2026.
- **Netcode.** O desync do PoE1 foi "game-killing" segundo Chris Wilson. Para combate com mira, posição confiável vale mais que resposta instantânea.
- **Mira no controle.** A seleção por proximidade do D4 escolhe objetos quebráveis em vez de inimigos, e a comunidade pede prioridade por cone (fórum Blizzard).
- **Time to kill.** Para a Blizzard, no D4 o "time to kill" é uma das métricas centrais do combate, e eles buscam o "sweet spot" (IGN/Wowhead, 2022).

---

## 5. Fontes

**Path of Exile 2 (combate, design, recepção)**
- https://maxroll.gg/poe/news/pax-west-path-of-exile-2-interview-with-jonathan-rogers
- https://www.pcgamer.com/path-of-exile-2-is-building-on-a-decade-of-action-rpg-depth-but-its-the-no-cooldown-dodge-roll-im-really-psyched-about
- https://massivelyop.com/2023/07/28/exilecon-2023-path-of-exile-2-introduces-dodge-rolling-and-instant-weapon-skill-swapping/
- https://mein-mmo.de/path-of-exile-2-combos-statt-1-button/
- https://www.shacknews.com/article/136923/path-of-exile-2-interview-closed-beta-pc-ps5-xbox-series-x-s
- https://www.pcgamesn.com/path-of-exile-2/drops-crafting-uncut-gems
- https://mobalytics.gg/poe-2/guides/stun
- https://mobalytics.gg/poe-2/guides/freeze
- https://mobalytics.gg/poe-2/guides/evasion
- https://mobalytics.gg/poe-2/guides/0-3-support-changes
- https://maxroll.gg/poe2/resources/skills-in-path-of-exile-2
- https://www.poe2wiki.net/wiki/Spirit_Gem
- https://maxroll.gg/poe2/resources/atlas-of-worlds-and-mapping
- https://www.poe-vault.com/poe2/guides/atlas-guide
- https://www.pcgamer.com/games/rpg/path-of-exile-2s-disastrous-new-update-reveals-the-core-tension-at-the-heart-of-its-design-how-do-you-make-a-game-with-meaningful-combat-when-everyone-just-wants-to-blast-monsters
- https://www.notebookcheck.net/Recent-Path-of-Exile-2-reviews-on-Steam-criticize-Dawn-of-the-Hunt-update.994057.0.html
- https://www.gamepressure.com/newsroom/there-were-some-blatant-f-ups-the-poe-2-devs-admit-their-mistakes/z57cd7
- https://www.pathofexile.com/forum/view-thread/3906258 (tópico de jogadores sobre clareza visual)
- https://www.rpgsite.net/news/21188-path-of-exile-2-reaches-its-10-full-release-on-december-11
- https://www.notebookcheck.net/Path-of-Exile-2-is-going-1-0-but-I-m-still-wondering-where-the-rest-of-the-game-is.1379931.0.html
- https://poe2db.tw/us/Monster_Modifiers
- https://maxroll.gg/poe2/news/loot-filter-support-for-path-of-exile-2

**Path of Exile 1**
- https://www.poewiki.net/wiki/Accuracy e https://www.poewiki.net/wiki/Evasion (bloqueados para leitura automática; conteúdo visto por trechos de busca)
- https://poewiki.net/wiki/Desync
- https://www.pcgamesn.com/path-of-exile/path-of-exile-s-new-lockstep-mode-banishes-desync-problems
- https://www.pcgamer.com/the-making-of-path-of-exile
- https://pathofexile.fandom.com/wiki/Monster_modifiers
- https://filterblade.xyz

**Diablo II**
- https://diablo2.diablowiki.net/Synergy
- https://www.gamerguides.com/diablo-ii-resurrected/guide/characters/builds/skill-points
- https://www.pcgamer.com/au/diablo-3s-secret-move-key-saved-my-hardcore-monks-life-last-night

**Diablo III**
- https://www.pcgamer.com/diablo-3-reaper-of-souls-loot-system-designed-to-cut-the-legs-out-from-the-auction-house
- https://diablo.fandom.com/wiki/Loot_2.0
- https://www.pcgamer.com/diablo-iii-interview-lead-designers-reflect-on-their-mistakes-look-ahead-to-reaper-of-souls
- https://www.shacknews.com/article/55258/diablo-3-lead-designer-reveals
- https://kotaku.com/diablo-iiis-coolest-feature-the-rune-system-5062731
- https://www.gamedeveloper.com/design/video-iterating-on-i-diablo-iii-i-s-game-systems (GDC 2013, Wyatt Cheng)
- https://www.gamebanshee.com/xffa (painel sobre controles de console)

**Diablo IV**
- https://news.blizzard.com/en-us/article/24077223 (Season 4: Loot Reborn, fonte oficial)
- https://www.wowhead.com/news=339150/diablo-4-season-4-loot-reborn-developer-update-livestream-summary
- https://maxroll.gg/d4/resources/paragon-boards
- https://maxroll.gg/d4/resources/elites-affixes
- https://news.xbox.com/en-us/2026/04/22/diablo-4-skill-tree-overhaul/
- https://news.blizzard.com/en-us/article/24267729/prepare-for-the-reckoning-lord-of-hatred-draws-near
- https://www.icy-veins.com/d4/news/diablo-4-skill-tree-rework-deepens-buildcraft-like-never-before/
- https://www.wowhead.com/fr/news/diablo-iv-ign-interview-combat-design-and-visuals-information-versus-immersion-329803
- https://primagames.com/tips/how-to-dodge-and-evade-in-diablo-4
- https://primagames.com/tips/how-to-attack-without-a-target-in-diablo-4
- https://us.forums.blizzard.com/en/d4/t/d4-directional-evade-with-wasd/146083
- https://us.forums.blizzard.com/en/d4/t/mob-targeting-with-controller/202573
- https://maxroll.gg/d4/news/diablo-4-endgame-update-server-slam-event

**Game feel (hit feedback)**
- https://faculty.washington.edu/zkwen/articles/lin22features.pdf
- https://arxiv.org/pdf/2011.09201 (Pichlmair & Johansen, "Designing Game Feel")
