# Pesquisa: mecânicas essenciais de um MMORPG para o recomeço da Masmorra

Data: 17/12/2026. Para quê: preparar o recomeço do projeto do zero depois da escolha do estilo de arte. Diz o que construir, em que ordem e o que deixar de fora, para uma dupla, desktop primeiro e celular depois.

Complementa [mecanicas-poe-diablo.md](mecanicas-poe-diablo.md), que já cobre o combate e o loot do ARPG (mira, raridade de monstros, affixes, evade, telegraphs, endgame com chaves). Aqui o foco é o que torna o jogo **online e persistente**: servidor, mundo, social, economia, PvP, operação e escala.

---

## Resumo: a recomendação em 10 linhas

1. **Servidor autoritativo desde o primeiro commit.** O cliente manda só a intenção (andar, usar skill). O servidor simula a 20 Hz e decide movimento, dano, loot, XP e moedas. Hoje a posição e o save vêm do cliente (`src/server/ws.ts`, `PUT /api/save`).
2. **Transporte: WebSocket.** Já funciona no Godot (nativo e Web) e no Node. UDP/ENet não compensa agora.
3. **Framework:** fazer um teste curto (1–2 semanas) com **Colyseus 0.18** (MIT, TypeScript, com predição, lag compensation e filtro por área já prontos). Se o SDK do Godot, que está em beta, falhar, seguir com servidor próprio no mesmo desenho.
4. **PostgreSQL desde o início.** Cada item tem ID único e toda mudança de moeda ou item é uma transação com chave de idempotência. Isso diverge do [ADR-0002](../adr/0002-seguranca-baseada-no-gvi-auth.md), que deixa o Postgres para a Fase 5.
5. **MVP:** Reino + 1 Zona Aberta + 1 Masmorra instanciada para Grupo de até 4, com loot, inventário, loja NPC e morte no servidor, mais chat, Grupo e Clã (que já existem).
6. **Depois do MVP:** troca direta, crafting determinístico, arena e duelos, chefe de mundo. **Mercado/leilão e PvP aberto só quando houver muitos jogadores.**
7. **Cortar da dupla:** base de clã, PvP aberto com loot total, habilidades montáveis completas, vários mundos, celular no MVP e serviço de login separado (NestJS).
8. **Lei brasileira:** não vender caixas de recompensa (ECA Digital, art. 20, em vigor desde 17/03/2026). Chat com moderação. Decidir a faixa etária antes de abrir para o público.
9. **Prazo:** times de 2 a 8 pessoas levaram de meses (protótipo) a anos (versão completa). Planejar um *closed test* pequeno, não um lançamento.

---

## 1. O que já existe e o que já foi decidido

Conferido no código da branch `v3-godot` em 17/12/2026.

**Servidor (`src/server/`, Node/TypeScript):**
- Contas com `scrypt`, tokens guardados só como digest e ticket efêmero de WebSocket: `src/server/routes.ts`, `src/server/crypto.ts`.
- Cargos `player`/`mod`/`admin`, sanções e auditoria pela porta `AccountAuthority`: `src/server/account-authority.ts`, `src/server/permissions.ts`, `src/server/chat-commands.ts`, `src/server/db.ts`.
- Chat `all`/`clan`/`party`/`whisper`, Grupo de até 4 com convite de uso único, anti-flood e broadcast de presença a cada 166 ms (cerca de 6 Hz): `src/server/ws.ts`.
- Clãs: `src/server/routes.ts` (`/api/clan/*`).
- Persistência em `dados/banco.json` com gravação atômica `.tmp` + `.bak`: `src/server/db.ts`.

**Lacunas do servidor:**
- O servidor **aceita a posição que o cliente manda** (`case 'pos'` em `src/server/ws.ts`).
- Ele **grava o save inteiro que o cliente manda** (`/api/save` em `src/server/routes.ts`).
- O broadcast manda **todos os jogadores para todos**, sem área de interesse (`broadcastPlayers` em `src/server/ws.ts`).
- Não há tick de simulação, combate, monstros, inventário nem economia no servidor.

**Cliente Godot (`client-godot/`):**
- Login, WebSocket e chat: `scripts/autoload/net_client.gd`.
- Jogadores remotos suavizados com `lerp` (não é um buffer de interpolação): `scripts/actors/remote_player.gd`.
- Save da conta, Mochila e NPCs: `scripts/data/account_save.gd`, `scripts/ui/inventory_panel.gd`, `scripts/world/town_npc.gd`.
- Combate local no Mundo 0: `scripts/actors/hero.gd`, `scripts/actors/enemy.gd`.
- Hexágono de Aura (dados e UI): `scripts/data/aura_hexagon.gd`, `scripts/ui/hexagon_picker.gd`.

**Cliente Web legado (`src/client/`, congelado):** missões, talentos, loja da Zara, materiais de crafting e masmorras, tudo rodando no navegador.

**Decisões registradas que este relatório usa:**
- [ADR-0003](../adr/0003-mapa-estilo-drakantos-e-movimento-livre.md): o mesmo mapa alimenta a renderização e a colisão no servidor, com footprint circular.
- [ADR-0004](../adr/0004-cargos-moderacao-e-porta-account-authority.md): o código pergunta por permissão, nunca por cargo.
- [ADR-0006](../adr/0006-migracao-cliente-godot-4.md): cliente Godot 4.8 em GDScript, servidor Node mantido, PC primeiro.
- [FASES.md](../FASES.md): a Fase 4 (autoritativo, 20–30 Hz, predição, interpolação, AoI, "ou adotar Colyseus v0.18") e a Fase 5 (Postgres, VPS).
- [Proposta Sandbox e Aura](../visao/proposta-sandbox-e-aura.md): sem classe fixa, Aura em hexágono, pactos, PvE cooperativo primeiro.

**Onde esta pesquisa discorda do que está registrado (dito de forma explícita):**

| Registro | O que diz | O que recomendo no recomeço | Por quê |
|---|---|---|---|
| ADR-0002 / Fase 5 | Postgres e serviço de login separado (`gvi_auth`, NestJS) só na produção | Postgres **desde o primeiro dia**; login **no mesmo processo** do jogo, atrás da porta `AccountAuthority` | Trocar o banco depois exige migrar itens e moedas já em circulação. Um segundo serviço é operação extra para dois. A porta já permite separar depois. |
| CLAUDE.md (invariante) | `server.js` sem dependências, rodando por `iniciar.bat` | Aceitar dependências (driver do Postgres e, se aprovado, Colyseus) e rodar em VPS ou Docker | Um MMO com economia precisa de banco transacional. O modelo "PC do host" não serve para jogadores públicos. |
| ADR-0006, item 5 | Cliente Godot fala exatamente o protocolo do cliente Web (cross-play no Lobby) | Protocolo novo, baseado em **inputs**, sem compromisso com o cliente Web | O protocolo atual (`pos` com x/y) é justamente o que permite trapaça. |
| ADR-0006, Contexto | Física 3D real do Godot (`CharacterBody3D`) | Física do Godot só para visual e para a predição local; a colisão que vale é a do servidor, em 2D no plano do chão | O servidor Node não roda a física do Godot. O ADR-0003 já pedia colisão compartilhada. |

---

## 2. Tabela de mecânicas

**Prioridade:**
- **MVP:** entra no primeiro teste fechado.
- **Depois:** depois do MVP.
- **Muitos:** só com muitos jogadores.
- **Não:** não fazer.

**Esforço para a dupla:** P = até 1 semana, M = 1 a 4 semanas, G = mais de 1 mês.

**"Existe hoje?"** foi conferido no código:
- **Sim:** existe no servidor e é aproveitável.
- **Cliente:** existe só no cliente, sem autoridade.
- **Não:** não existe.

### Fundação técnica

| Mecânica | Por que importa | Prioridade | Esforço | Depende de | Existe hoje? |
|---|---|---|---|---|---|
| Servidor autoritativo (input → simulação → estado) | Sem isso, qualquer cliente modificado vira trapaça, e corrigir depois exige reescrever tudo | MVP | G | — | Não: `src/server/ws.ts` aceita x/y do cliente |
| Tick fixo no servidor (20 Hz) | Base de movimento, IA, dano e cooldown no servidor | MVP | M | autoridade | Não: só timers de broadcast/manutenção em `src/server/ws.ts` |
| Predição do jogador local + reconciliação | Sem ela, cada passo espera o ping | MVP | M | tick, inputs numerados | Não |
| Interpolação dos remotos (buffer de ~100 ms) | Movimento suave dos outros jogadores e dos monstros | MVP | P | snapshots com tempo | Parcial: `lerp` em `client-godot/scripts/actors/remote_player.gd` |
| Colisão do mapa em dados compartilhados (2D no chão) | O servidor precisa saber onde dá para andar | MVP | M | pipeline de mapa | Parcial: `src/shared/math.ts` e `src/shared/spatial-hash.ts` (TS); o Godot usa física própria |
| Área de interesse (AoI) | Sem ela, o tráfego cresce com o quadrado dos jogadores | MVP (simples) | M | salas, grade espacial | Não no servidor: `broadcastPlayers` envia todos para todos |
| Salas/instâncias e canais | Reino, Zona e Masmorra em processos lógicos separados | MVP | M | autoridade | Não |
| Protocolo versionado (handshake de versão) | Evita cliente velho quebrando o servidor | MVP | P | — | Parcial: mensagem `reload` em `src/shared/protocol.ts` |

### Conta, persistência e operação

| Mecânica | Por que importa | Prioridade | Esforço | Depende de | Existe hoje? |
|---|---|---|---|---|---|
| Conta e login | Identidade | MVP | P (reaproveitar) | — | Sim: `src/server/routes.ts`, `src/server/crypto.ts` |
| Banco transacional (PostgreSQL) | Itens e moedas não podem sumir nem duplicar | MVP | M | — | Não: `dados/banco.json` em `src/server/db.ts` |
| Save no servidor (por evento + periódico) | Progresso não pode depender do cliente | MVP | M | banco | Não: o cliente envia o save (`/api/save`) |
| Reconexão com janela de retomada | Queda de Wi-Fi não pode custar a masmorra | MVP | M | salas | Parcial: vaga no Grupo por 60 s (`tick()` em `src/server/ws.ts`) |
| Cargos, moderação, sanções, auditoria | Punir abuso; registro do que a equipe fez | MVP | P (reaproveitar) | conta | Sim: `account-authority.ts`, `chat-commands.ts`, `db.ts` |
| Ferramentas de GM (ver inventário, devolver item, desligar troca) | Corrigir bug e fraude sem mexer no banco à mão | MVP (básico) | M | banco | Parcial: `/give` e `/tp` agem só no cliente do admin (`src/server/chat-commands.ts`) |
| Telemetria de eventos | Saber onde o jogador desiste e de onde vem e para onde vai o dinheiro | MVP | M | banco | Não |
| Backups automáticos com restauração testada | Um único incidente pode encerrar o jogo | MVP | P | banco | Parcial: só `.bak` do último save |
| Atualização do cliente e do servidor | Patch sem quebrar quem joga | MVP | P | protocolo versionado | Parcial: `src/server/updater.ts`; `client-godot/tools/updater/` |
| LGPD básica (política, exclusão de conta, incidente) | Obrigação legal | MVP | P | conta | Não: não há rota de exclusão de conta |
| Anti-cheat além da autoridade (checagens, rate limit, logs) | Bots e exploits | MVP (básico) | M | autoridade | Parcial: `src/server/rate-limit.ts`, anti-flood em `src/server/ws.ts` |

### Loop principal e progressão

| Mecânica | Por que importa | Prioridade | Esforço | Depende de | Existe hoje? |
|---|---|---|---|---|---|
| Monstros e IA no servidor (patrulha, perseguição, *leash*) | É o PvE | MVP | G | tick, colisão | Cliente: `src/client/ai/enemy-ai.ts`, `client-godot/scripts/actors/enemy.gd` |
| Skills e dano resolvidos no servidor | Combate justo | MVP | G | tick, monstros | Cliente: `src/client/combat/*`, `client-godot/scripts/actors/hero.gd` |
| Aggro simples (último atacante + dano) | Combate em grupo legível | MVP | P | monstros | Não |
| Nível e XP | Progressão básica | MVP | P | save no servidor | Cliente: `src/client/game/experience.ts` |
| Loot e itens instanciados (ID único) | Recompensa principal e base de toda a economia | MVP | M | banco | Cliente: `src/client/game/item-factory.ts`, `client-godot/scripts/data/item_catalog.gd` |
| Inventário e equipamento no servidor | O jogador não pode inventar itens | MVP | M | banco | Cliente: `client-godot/scripts/data/account_save.gd` |
| Aura (hexágono, estilo principal) | Identidade do personagem (proposta do sócio) | MVP (reduzido) | M | skills | Dados e UI: `client-godot/scripts/data/aura_hexagon.gd` |
| Habilidades montáveis (formato + efeito) | Diferencial do jogo | Depois | G | skills, balanceamento | Não |
| Pactos de risco | Diferencial | Depois (2–3 pactos no MVP, se der) | M | skills | Não |
| Morte leve no PvE (durabilidade/perde o loot da masmorra) | Dá peso ao risco sem frustrar | MVP | P | inventário | Cliente: `src/client/combat/hero-defeat.ts` |
| Respawn de monstros por área | Zona viva | MVP | P | monstros | Cliente |
| Missões curtas de NPC | Guiam o jogador novo | MVP (3–5) | M | servidor de eventos | Cliente: `src/client/game/npc-quests.ts`, `zone-quests.ts` |
| Masmorra instanciada para Grupo | Conteúdo cooperativo controlado | MVP | G | salas, monstros | Cliente: `src/client/game/run-flow.ts` |
| Chefe com telegraph | Clímax do loop | MVP (1) | M | monstros | Cliente (chefões do Web) |
| Endgame com chaves e modificadores | Retenção pós-nível máximo | Depois | G | masmorra | Não (proposta em `mecanicas-poe-diablo.md` §9) |
| Chefe de mundo (evento na Zona) | Momento social | Depois | M | AoI, salas | Não |
| Temporadas/leagues com reset | Renovam a economia | Muitos | G | economia madura | Não |

### Social

| Mecânica | Por que importa | Prioridade | Esforço | Depende de | Existe hoje? |
|---|---|---|---|---|---|
| Chat (geral, Clã, Grupo, sussurro) | Básico de MMO | MVP | P (reaproveitar) | — | Sim: `src/server/ws.ts` |
| Grupo (até 4) | Masmorra cooperativa | MVP | P (reaproveitar) | — | Sim: `src/server/ws.ts` |
| Clã | Laço que mais segura jogador | MVP | P (reaproveitar) | — | Sim: `src/server/routes.ts` |
| Lista de amigos e bloqueio | Rever quem jogou junto; bloquear abuso | MVP | P | banco | Não |
| Denúncia (report) com contexto | Moderação viável para dois | MVP | P | auditoria | Não (só comandos de mod) |
| Filtro de palavras e moderação para menores | Lei (ECA Digital, art. 21) | MVP | P | chat | Parcial: `cleanPlayerText()` remove só caracteres invisíveis |
| Busca de grupo (fila para masmorra) | Junta gente sem chat | Depois | M | salas | Não |
| Correio entre jogadores | Comodidade, mas também canal de RMT | Depois | M | economia transacional | Não |
| Base/Casa do Clã | Prevista na proposta | Não (por ora) | G | muito conteúdo | Não |

### Economia

| Mecânica | Por que importa | Prioridade | Esforço | Depende de | Existe hoje? |
|---|---|---|---|---|---|
| Uma moeda (Moedas) + livro-razão (ledger) | Rastreia de onde vem cada moeda e para onde vai | MVP | M | banco | Cliente: `coins` no save |
| Fontes (drop, missão, venda a NPC) e drenos (reparo, loja, taxas) | Sem drenos, há inflação | MVP | P | ledger | Parcial: loja da Zara no cliente Web (`src/client/ui/zara-shop.ts`) |
| Transações com idempotência e kill switch por sistema | Evitam duplicação; permitem desligar a troca sem derrubar o jogo | MVP | M | banco | Não |
| Crafting determinístico simples | Uso para materiais e dreno de moeda | Depois | M | itens instanciados | Cliente: materiais em `src/client/game/character-save.ts` |
| Coleta (*gathering*) dedicada | A proposta diz que os recursos vêm da aventura | Não (como profissão) | — | — | — |
| Troca direta com dupla confirmação | Economia entre jogadores | Depois | M | transações | Não |
| Mercado/leilão | Liquidez, mas exige muitos jogadores e engole o "achar item" | Muitos | G | troca, telemetria | Não |
| Caixas de recompensa pagas (*loot box*) | Proibidas para jogos acessíveis a menores no Brasil | Não | — | — | — |

### PvP

| Mecânica | Por que importa | Prioridade | Esforço | Depende de | Existe hoje? |
|---|---|---|---|---|---|
| Duelo combinado | PvP sem risco, testa o balanceamento | Depois | P | combate no servidor | Não |
| Arena 1v1/3v3 instanciada com rating | PvP organizado | Depois | M | salas, matchmaking | Não |
| Lag compensation para PvP | Justiça em acertos rápidos | Depois | M | tick, histórico | Não |
| PvP aberto com bandeiras | Risco no mundo; precisa de população e moderação | Muitos | G | economia, denúncia | Não |
| Loot total ao morrer (estilo zona vermelha/preta da Albion) | Atrai um nicho e afasta a maioria | Não (só em zona opcional, muito depois) | G | tudo acima | Não |
| Guerra de clãs / território | Endgame social | Muitos | G | PvP aberto | Não |

---

## 3. O que a pesquisa encontrou, tema por tema

### 3.1 Loop principal e progressão
- O loop de um ARPG online é **matar → achar item → ficar mais forte → enfrentar algo mais difícil**. Quando a troca rende mais do que jogar, o loop quebra. O caso do Diablo III é o mais documentado: o designer Kevin Martens disse que "jogar o jogo sempre deve ser o meio mais eficaz" de conseguir item, e a Blizzard mudou o loot para "cortar as pernas da casa de leilão" ([PC Gamer](https://www.pcgamer.com/diablo-3-reaper-of-souls-loot-system-designed-to-cut-the-legs-out-from-the-auction-house)).
- A identidade do personagem vem da **Aura**, e o **equipamento** é o eixo principal de poder. O nível só serve para abrir conteúdo. Detalhes de itens, raridade e endgame estão em `mecanicas-poe-diablo.md`.
- **Para o Masmorra:** no MVP, nível máximo baixo (20–30), 1 estilo de Aura jogável com 4–6 skills fixas (os outros estilos depois) e loot com poucos affixes. O endgame (chaves com modificadores) fica para depois do MVP.

### 3.2 Combate online (ação isométrica)
- **O servidor decide; o cliente prevê.** Gambetta resume: o cliente manda inputs e o servidor roda o jogo; isso "impede uma grande variedade de hacks", mas exige predição para não parecer lento ([Gambetta, parte I](https://www.gabrielgambetta.com/client-server-game-architecture.html)). A regra clássica de Raph Koster é: "o cliente está nas mãos do inimigo" ([Laws of Online World Design](https://www.raphkoster.com/games/laws-of-online-world-design/the-laws-of-online-world-design/)).
- **Predição e reconciliação:** o cliente numera cada input. O servidor devolve o número do último input que processou, e o cliente reaplica os que ainda não foram confirmados ([Gambetta, parte II](https://www.gabrielgambetta.com/client-side-prediction-server-reconciliation.html)).
- **Lag compensation:** quem mira mira "no passado", porque o alvo na tela está atrasado. O servidor volta o alvo no tempo para julgar o acerto ([Gambetta, lag compensation](https://www.gabrielgambetta.com/lag-compensation.html); [Colyseus, Lag Compensation](https://docs.colyseus.io/netcode/lag-compensation)). O custo é que às vezes o alvo leva o golpe "depois de já ter se escondido".
- **A Albion separa a simulação da engine.** O núcleo de simulação é "completamente independente da Unity". O cliente tem três camadas (input, simulação que prevê e manda ao servidor autoritativo, visual), e a equipe roda bots locais para testar batalhas grandes ([Unity, Architecting Albion Online](https://unity.com/blog/albion-online-cross-platform-pvp-mmo-architecture)).
- **Aggro e papéis:** sem classes fixas (proposta Sandbox), os papéis vêm do estilo de Aura: Fortalecimento segura, Projeção causa dano à distância, Controle prende. Aggro simples basta: alvo = quem causou mais dano nos últimos N segundos, com bônus para quem provocou, e o monstro volta para casa se for puxado longe demais. É conhecimento geral do gênero, sem fonte única.
- **Controle de grupo (CC):** em chefes, use uma barra de stagger em vez de stun repetido (ver `mecanicas-poe-diablo.md` §6). No PvP, use retornos decrescentes (o mesmo CC dura menos se repetido). É prática comum do gênero; não procurei fonte específica.
- **Morte:** o Tibia é o exemplo de penalidade dura (perda de XP, reduzida por bênçãos). Os números da fonte são da wiki da comunidade (não verificado na fonte oficial: [TibiaWiki](https://tibia.fandom.com/wiki/Death_Penalty)). A Albion separa por zona: nas azuis e amarelas não se perde o equipamento, e nas vermelhas e pretas o loot é total (fontes da comunidade, não verificado no site oficial: [Albion Free Market](https://albionfreemarket.com/articles/view/albion-online-guide-to-zones-and-flagging)).
- **Para o Masmorra:**
  - No PvE, sem rebobinar os monstros. Eles são do servidor, e telegraphs mais hitboxes um pouco generosas resolvem.
  - A rebobinada (limitada a ~200 ms) só entra com o PvP.
  - Morte leve: perder o loot ainda não guardado da masmorra mais um pouco de durabilidade.
  - O cliente pode tocar a animação da skill na hora, mas **nunca** decide o dano.

### 3.3 Mundo: zonas, canais, instâncias, AoI
- **Uma sala por espaço lógico:**
  - Reino = sala compartilhada com canais (cópias) de N jogadores.
  - Zona Aberta = sala compartilhada com canais.
  - Masmorra = sala por Grupo.
  - Arena = sala por partida.
- **Canais:** o Guild Wars 2 trocou os *overflows* por um "balanceador de carga ponderado" que escolhe a cópia do mapa pelo grupo, guilda e idioma do jogador ([anúncio oficial, cópia na wiki](https://wiki.guildwars2.com/wiki/Introducing_the_Megaserver_System); [original](https://www.guildwars2.com/en/news/introducing-the-megaserver-system/)). Para o Masmorra basta a versão simples: entrar no canal onde estão o Grupo e o Clã; se estiver cheio, no menos cheio.
- **Área de interesse:** cada jogador só recebe as entidades perto dele, usando a grade espacial (o `SpatialHashGrid` de `src/shared/spatial-hash.ts` serve). O Colyseus já filtra estado por cliente com `StateView`, mas avisa que ainda não é otimizado para conjuntos grandes ([Colyseus, State View](https://docs.colyseus.io/state/view)).
- **Escala inicial:** a Albion rodou anos num servidor global único nos EUA, até a reclamação de latência levar a nós na Ásia e na Europa ([Unity](https://unity.com/blog/albion-online-cross-platform-pvp-mmo-architecture)). Segundo trechos de busca da palestra de 2016 (slides não abertos, não verificado), usar dois datacenters no início foi "um erro". **Para o Masmorra:** um servidor, em São Paulo, de preferência um processo só no começo.
- **Chefe de mundo e respawn:** o chefe de mundo é um evento com horário na Zona Aberta e precisa de AoI e de canais (depois do MVP). Respawn por área, com timer e limite por canal.

### 3.4 Social
- O que já existe (chat, Grupo, Clã, moderação) cobre boa parte do MVP. Falta lista de amigos, bloqueio, denúncia e filtro de palavras.
- **ECA Digital (Lei 15.211/2025), art. 21:** jogos "direcionados a crianças e a adolescentes ou de acesso provável por eles" com chat ou troca de conteúdo devem seguir salvaguardas de moderação e, "por padrão, limitar as funcionalidades de interação" para garantir o consentimento dos pais ([texto no Planalto](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15211.htm)). Isso pesa na decisão de faixa etária (seção 6).
- **Matchmaking** de masmorra (fila) e de arena só faz sentido com população; para rating de arena, o Glicko-2 é o padrão aberto ([glicko2.pdf](http://www.glicko.net/glicko/glicko2.pdf)).

### 3.5 Economia
- **Fontes e drenos:** o termo "faucet-drain economy" vem da análise de Zach Simpson sobre o Ultima Online ([Simpson, 1999](https://gwern.net/doc/economics/mechanism-design/1999-04-07-simpson-theingameconomicsofultimaonline.html)). Koster: sem gastos contínuos obrigatórios, vem a "acumulação infinita de riqueza" ([Laws](https://www.raphkoster.com/games/laws-of-online-world-design/the-laws-of-online-world-design/)). A EVE publica todo mês um relatório com os gráficos de fontes e drenos ([Monthly Economic Report, mar/2026](https://forums.eveonline.com/t/monthly-economic-report-march-2026/509891)). É o modelo de telemetria a copiar, em pequeno.
- **Duplicação acontece até em jogo grande.** Em novembro de 2021, a Amazon desligou "todas as formas de transferência de riqueza" do New World (troca, correio, tesouro de guilda, mercado) por causa de um exploit de duplicação de ouro ([PC Gamer](https://www.pcgamer.com/amazon-disables-new-world-wealth-transfers-to-fight-gold-dupe-exploit)). Lições:
  1. toda transferência é uma transação atômica no banco;
  2. cada pedido tem uma chave única, e repetir o pedido não repete o efeito (idempotência);
  3. cada sistema de transferência tem um interruptor (kill switch) para desligar sem derrubar o jogo.
- **No Postgres:** transações `SERIALIZABLE` (ou `SELECT ... FOR UPDATE` nas linhas envolvidas) e repetir a transação quando der falha de serialização ([PostgreSQL, Transaction Isolation](https://www.postgresql.org/docs/current/transaction-iso.html)). Itens são linhas com UUID e dono, nunca um número dentro de um JSON de save.
- **RMT e bots:** a Jagex trata a compra de ouro como regra quebrada e passou a punir também quem compra, porque a compra financia os bots ([mensagem oficial de 16/09/2025, cópia na wiki](https://oldschool.runescape.wiki/w/Update:A_Message_about_Real_World_Trading)). Medidas baratas para o Masmorra:
  - troca liberada só depois de X horas de conta;
  - itens de chefe presos ao personagem (*bind on pickup*);
  - limites por hora e logs de toda transferência.
- **Leilão:** a lição do Diablo III vale. Começar sem leilão, e com troca direta só depois do MVP.
- **Crafting determinístico** em vez de "orbs" aleatórios (já recomendado em `mecanicas-poe-diablo.md` §11), servindo de dreno de moeda e de materiais.

### 3.6 PvP
- Ordem recomendada:
  1. duelo combinado;
  2. arena instanciada com rating;
  3. bem depois, PvP aberto com bandeiras em zonas opcionais.

  É o que a própria proposta Sandbox sugere ("começamos focados em PvE cooperativo [...] e duelos combinados").
- O loot total ao morrer (zonas vermelha e preta da Albion) é o pilar de um jogo PvP com 35 a 50 pessoas na equipe (ver 3.8). Para dois, gera mais moderação, mais reclamação e mais incentivo a trapaça do que retorno.

### 3.7 Persistência e operação
- **Estado quente na memória, durável no banco.** O servidor mantém o personagem na memória da sala e grava:
  - imediatamente: tudo que envolve moeda, item ou troca;
  - periodicamente (30–60 s): posição e XP;
  - ao sair: o resto.

  Se o processo cair, perde-se no máximo o último intervalo de XP, nunca um item. É recomendação de desenho, sem fonte única.
- **Reconexão:** ao cair, o personagem fica na sala por ~60 s (o Grupo já faz isso em `src/server/ws.ts`) e o cliente volta com um ticket novo. O Colyseus 0.17 trouxe a reconexão automática no SDK ([Colyseus 0.17](https://colyseus.io/blog/colyseus-017-is-here/)).
- **Anti-cheat:** a defesa principal é a autoridade. Somar a ela:
  - limite de inputs por segundo;
  - checagens de sanidade (velocidade, alcance, cooldown);
  - logs de toda economia;
  - detecção simples de bot (horas seguidas, rotas repetidas).

  Anti-cheat no cliente não vale o esforço para dois.
- **GM:** aproveitar `AccountAuthority`. Acrescentar: ver o inventário de alguém, devolver ou remover item com registro na auditoria, desligar sistemas (kill switch) e anunciar manutenção.
- **Telemetria:** uma tabela de eventos (login, nível, morte, chefe, moeda que entra e sai, item criado ou destruído) e um painel simples. Dá para saber onde o jogador novo desiste e se a economia infla.
- **Atualização:** handshake de versão. Cliente velho recebe "atualize". O servidor avisa e fecha com elegância, salvando tudo.
- **Backups:** dump diário do Postgres fora da máquina e **teste de restauração** mensal. O `.bak` atual protege só contra gravação corrompida.
- **LGPD (Lei 13.709/2018):**
  - tratar dados de crianças e adolescentes "em seu melhor interesse" (art. 14);
  - garantir os direitos do titular, como acesso e eliminação (art. 18);
  - indicar um encarregado (art. 41);
  - adotar medidas de segurança (art. 46);
  - comunicar incidentes à ANPD e ao titular (art. 48).

  Texto no [Planalto](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm). Na prática para o MVP:
  - coletar o mínimo (usuário, senha, e-mail opcional);
  - política de privacidade;
  - botão "excluir conta";
  - logs sem dados pessoais desnecessários.

  Possível dispensa de encarregado para agentes de pequeno porte (Resolução CD/ANPD nº 2/2022): **não verificado**.
- **ECA Digital:**
  - art. 20: proíbe caixas de recompensa em jogos "de acesso provável" por menores;
  - art. 9º: pede verificação de idade confiável, sem autodeclaração, para conteúdo impróprio a menores;
  - a lei entrou em vigor em 17/03/2026 (art. 41-A) ([Planalto](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15211.htm)).

### 3.8 Escala realista: o que times pequenos lançaram primeiro

| Jogo | Equipe | O que saiu primeiro | Tempo | Fonte |
|---|---|---|---|---|
| **Tibia** | 4 estudantes, projeto de hobby | Alfa "com pouquíssimo conteúdo" num servidor da universidade (1997); código reescrito do zero em 1998; empresa só em 2001 | ~2 anos até a alfa; 4 até virar empresa | [Wikipedia CipSoft](https://en.wikipedia.org/wiki/CipSoft); detalhes da alfa por trechos de busca ([Engadget](https://www.engadget.com/2014-05-03-the-game-archaeologist-the-silent-world-of-tibia.html), não verificado na página) |
| **Realm of the Mad God** | 2 engenheiros + ajuda eventual; depois a Spry Fox no design, arte e negócio | Nasceu numa game jam (out/2009); beta público em jan/2010 no navegador (Flash); servidores pequenos ("60 jogadores por servidor, não 600"); morte permanente | ~3 meses até o beta; 1,5 ano até a versão final (jun/2011) | [Wikipedia](https://en.wikipedia.org/wiki/Realm_of_the_Mad_God); [Game Developer, Edery](https://www.gamedeveloper.com/design/bucking-convention-with-em-realm-of-the-mad-god-em-); equipe por trecho de entrevista de 2012 (não verificado) |
| **Project: Gorgon** | Casal de veteranos (Asheron's Call, EverQuest II) | Early Access em mar/2018, depois de Kickstarters fracassados e um bem-sucedido | ~8 anos de Early Access até a 1.0 (28/01/2026) | [PC Gamer](https://www.pcgamer.com/games/mmo/old-school-mmo-project-gorgon-launches-into-1-0-with-an-update-that-adds-by-far-the-largest-and-most-complex-map-weve-ever-made/); [Massively OP](https://massivelyop.com/2015/08/07/heimburg-project-gorgon-is-the-most-ambitious-thing-ive-ever-attempted/) |
| **Brighter Shores** | 8 desenvolvedores, sem investidor | Early Access em nov/2024 **sem troca entre jogadores** (prometida para depois) | ~8–10 anos | [GamesRadar](https://gamesradar.com/runescape-creator-says-his-new-mmo-doesnt-have-to-worry-about-investors-theres-no-publishers-no-one-breathing-down-my-neck-i-want-people-to-enjoy-my-game); lista do Early Access por trecho de busca (não verificado na Steam) |
| **Albion Online** | 35 pessoas em 2016, mais de 50 no lançamento, 31 depois dos cortes | Servidor global único; simulação separada da engine | 2012 → lançamento em 2017 | [Unity](https://unity.com/blog/albion-online-cross-platform-pvp-mmo-architecture); números de equipe por trechos de busca ([palestra 2016](https://es.slideshare.net/davidsalz54/albion-online-software-architecture-of-an-mmo-talk-at-quo-vadis-2016-berlin), [Massively OP](https://massivelyop.com/2018/01/18/albion-online-characterizes-layoffs-as-downsizing-to-pre-release-beta-testing-levels/), não verificados nas páginas) |
| **Drakantos** (referência do projeto) | Wingeon, Curitiba (tamanho não encontrado) | Closed betas curtos de 3 dias (jul/2025; mai/2026, com o primeiro teste de PvP) | Sem data de lançamento | [Massively OP](https://massivelyop.com/2025/07/25/betawatch-drakantos-closed-beta-has-begun-blue-protocol-star-resonance-opens-signups/); [Niche Gamer](https://nichegamer.com/drakantos-gets-second-closed-beta-this-week/) |

**Lições para a dupla:**
1. Os menores (Tibia, RotMG) lançaram cedo, **pequenos e feios**, com um loop só, e cresceram com os jogadores.
2. O RotMG cortou a escala (60 por servidor) e a persistência pesada (morte permanente encurta as sessões e simplifica a economia).
3. O Brighter Shores lançou **sem troca entre jogadores**.
4. Os que tentaram muito com pouca gente (Gorgon) levaram quase uma década.
5. O PvP massivo de verdade (Albion) foi feito com 35 a 50 pessoas.

### 3.9 Rede: transporte e frameworks

**Transporte (Godot 4 + servidor Node):**

| Opção | No Godot 4 | No Node | Prós | Contras | Veredito |
|---|---|---|---|---|---|
| **WebSocket (TCP)** | Nativo, inclusive no export Web ([Godot, WebSocket](https://docs.godotengine.org/en/stable/tutorials/networking/websocket.html)) | Já implementado (`src/server/ws.ts`) | Simples, atravessa firewall/proxy, já testado no projeto | Um pacote perdido segura os seguintes (*head-of-line*) ([Gaffer On Games](https://gafferongames.com/post/udp_vs_tcp/)) | **Usar.** Com interpolação de 100 ms e combate isométrico, os picos ficam aceitáveis |
| **ENet (UDP)** | Nativo, mas o Godot usa "uma versão modificada do ENet" ([Godot, High-level multiplayer](https://docs.godotengine.org/en/stable/tutorials/networking/high_level_multiplayer.html)) | Sem suporte oficial; falar com o ENet modificado do Godot exigiria reimplementar (inferência minha) | Latência menor com perda de pacotes | Força o servidor a ser Godot headless ou a reescrever o protocolo; sem Web | Não agora |
| **WebRTC (DataChannel UDP)** | No nativo exige plugin GDExtension externo ([Godot, WebRTC](https://docs.godotengine.org/en/stable/tutorials/networking/webrtc.html)) | Libs de terceiros | Funciona no navegador | Sinalização, STUN/TURN; complexidade alta | Não |
| **WebTransport** | Sem suporte nativo encontrado (não verificado) | O Colyseus 0.18 lista um transporte WebTransport ([docs](https://docs.colyseus.io/cloud/pricing-billing), menu "Transport") | UDP-like no navegador | Imaturo para Godot | Não |

**Frameworks e serviços** (licença e preço conferidos nas páginas oficiais em 17/12/2026):

| Opção | Licença / preço | Encaixe com o Masmorra | Riscos |
|---|---|---|---|
| **Servidor próprio** (evoluir `src/server/`) | Grátis | Controle total; o time já conhece; reaproveita contas, chat, Grupo, Clã e moderação | Escrever do zero salas, tick, AoI, predição, reconexão e matchmaking: semanas de trabalho de infraestrutura |
| **Colyseus 0.18** (Node/TS) | **MIT**, grátis para auto-hospedar, inclusive comercial. Colyseus Cloud opcional "a partir de US$ 15/mês por local", sem limite de CCU, sem plano grátis ([preços](https://colyseus.io/pricing); [licença](https://github.com/colyseus/colyseus)) | Salas, matchmaking, reconexão, filtro por cliente (`StateView`) e, desde a 0.18 (lançada em 23/11/2026), predição, reconciliação e lag compensation embutidas, com exemplos em GDScript ([blog](https://colyseus.io/blog/); [Client Prediction](https://docs.colyseus.io/netcode/client-prediction)) | **SDK do Godot é GDExtension em beta**, "pode não ser estável", com aviso de "breaking changes" no SDK nativo ([Godot SDK](https://docs.colyseus.io/getting-started/godot)). Versões quebram compatibilidade com frequência (guias de migração 0.15→0.18). `StateView` não otimizado para muitos dados |
| **Nakama** (Go; lógica em TS, Lua ou Go) | **Apache-2.0**, grátis para auto-hospedar ([GitHub](https://github.com/heroiclabs/nakama)). Heroic Cloud cobra por CPU, com valor só pela calculadora/vendas; Satori "a partir de US$ 600/mês"; suporte Studio Basic US$ 2.000 ([preços](https://heroiclabs.com/pricing)) | Cliente oficial para Godot 4 ([nakama-godot](https://github.com/heroiclabs/nakama-godot)); já traz contas, amigos, grupos, chat persistente, storage, matchmaker, partidas autoritativas com tick configurável e **carteira com livro-razão** ([Authoritative Multiplayer](https://heroiclabs.com/docs/nakama/concepts/multiplayer/authoritative/); [User accounts](https://heroiclabs.com/docs/nakama/concepts/user-accounts/)) | Outro stack para operar (Go, Docker, Postgres ou CockroachDB). Joga fora o servidor TS atual. Desempenho do runtime TS num combate de ação com muitos monstros: não verificado |
| **Servidor Godot headless** (GDScript nos dois lados) | Grátis | Simulação e colisão realmente compartilhadas; usa a física do Godot | Contraria o ADR-0006 (servidor Node). Contas, chat e economia teriam de morar noutro lugar. Desempenho de GDScript no servidor: não verificado |

**Um problema que nenhum framework resolve sozinho:** a predição só funciona se o cliente (GDScript) e o servidor (TypeScript) moverem o personagem **com a mesma regra**. O Colyseus diz isso no exemplo: "a MESMA função que o servidor roda" ([Client Prediction](https://docs.colyseus.io/netcode/client-prediction)). Com duas linguagens, recomendo:
- manter a regra de movimento e colisão **pequena** (círculo contra caixas e círculos no plano do chão, como `src/shared/math.ts`);
- portar essa regra para GDScript;
- travar as duas versões com os mesmos casos de teste num JSON (mesma entrada, mesma saída nos dois testes).

Skills e dano não precisam disso: o cliente só prevê a animação.

**Recomendação:** começar com um **teste curto de Colyseus 0.18** (critérios na fase A da seção 4). Se o SDK do Godot travar o teste, ficar com o servidor próprio sobre WebSocket, com o mesmo desenho (salas, tick, inputs numerados, snapshots com tempo). O Nakama é a melhor opção para social e economia prontos, mas troca o stack inteiro. Só faz sentido se os sócios preferirem operar Go/Docker a escrever esse lado em TS.

---

## 4. Ordem de construção recomendada

Estas fases recomeçam a numeração do roadmap. Elas antecipam o essencial das Fases 4 e 5 de `FASES.md`, porque autoridade e banco viram a fundação.

### Fase A — Fundação autoritativa no Mundo 0 (2–4 semanas)
- Teste curto do Colyseus 0.18 (ou servidor próprio): uma sala Mundo 0 com tick de 20 Hz.
- O cliente manda inputs numerados; o servidor move com a colisão 2D; o cliente prevê e reconcilia; os remotos são interpolados com buffer de 100 ms.
- Colisão do mapa exportada do Godot como dado (polígonos e círculos no plano do chão) e lida pelos dois lados.

**Pronto quando:**
1. Dois clientes Godot andam juntos com 150 ms de latência e 2% de perda simuladas, sem correção visível maior que meio metro em andar normal.
2. Um teste automatizado manda posições falsas e inputs acelerados, e o personagem não atravessa parede nem anda mais rápido que o permitido.
3. Os casos de teste de movimento passam iguais em TS e em GDScript.

### Fase B — Combate no servidor (4–6 semanas)
- Monstros com IA (patrulha, perseguição, leash), aggro simples, 4–6 skills de um estilo de Aura, dano, morte e respawn, tudo no servidor.
- O cliente só mostra o resultado; o servidor manda os telegraphs dos chefes.

**Pronto quando:**
1. 4 jogadores e 50 monstros numa sala, com o tick do servidor em menos de 25 ms de 50 (medido).
2. Uma mensagem de dano ou de morte forjada pelo cliente é ignorada (teste).
3. Um chefe com 2 ataques telegrafados é vencível em Grupo.

### Fase C — Persistência, conta e economia mínima (3–5 semanas)
- PostgreSQL: contas (migrar o que é útil de `db.ts`), personagens, itens instanciados (UUID), livro-razão de moedas, auditoria.
- Save por evento + periódico, reconexão com janela de 60 s, idempotência em todo pedido que mexe com moeda ou item, kill switch por sistema.

**Pronto quando:**
1. Matar o processo do servidor (`kill -9`) durante o jogo perde no máximo 60 s de XP e posição, e nenhum item ou moeda confirmado.
2. Repetir o mesmo pedido de compra ou venda duas vezes (mesma chave) não duplica nada (teste).
3. A soma do livro-razão bate com os saldos (verificação automática).

### Fase D — Loop mínimo jogável (6–10 semanas)
- Reino (hub com canais), 1 Zona Aberta com respawn e 3–5 missões curtas, 1 Masmorra instanciada para Grupo de até 4 com chefe.
- Loot com poucos affixes, nível e XP, loja NPC (compra, venda e reparo como drenos), morte leve.

**Pronto quando:**
1. Uma pessoa que nunca jogou vai do login ao chefe da Masmorra e volta ao Reino em 30–45 min, sem ajuda.
2. A telemetria registra cada passo desse caminho.
3. O relatório de fontes e drenos mostra que a moeda que sai é pelo menos 60% da que entra numa sessão típica (meta inicial a calibrar).

### Fase E — Social, operação e teste fechado (3–5 semanas)
- Amigos, bloqueio, denúncia com contexto, filtro de palavras.
- Ferramentas de GM: ver inventário, devolver item, desligar troca.
- Painel de telemetria, backups automáticos, deploy em VPS em São Paulo com TLS, handshake de versão.
- Política de privacidade, botão "excluir conta", decisão de faixa etária aplicada.

**Pronto quando:**
1. Uma restauração de backup foi testada e cronometrada.
2. Um closed test com 20–50 pessoas por 2 semanas termina sem perda de dados nem duplicação.
3. Toda ação de GM aparece na auditoria.

### Depois do MVP (em ordem)
1. Crafting determinístico.
2. Troca direta com dupla confirmação (só para contas com X horas).
3. Mais estilos de Aura e 2–3 pactos.
4. Duelos e arena com Glicko-2.
5. Chefe de mundo.
6. Endgame com chaves.
7. Busca de grupo.
8. Celular: controles de toque e UI própria. A Albion projeta no desktop, mas usa o Android como base de desempenho ([Unity](https://unity.com/blog/albion-online-cross-platform-pvp-mmo-architecture)).

### Só com muitos jogadores
- Mercado/leilão com taxa.
- PvP aberto com bandeiras.
- Guerra de clãs.
- Vários canais por zona e vários servidores.
- Temporadas.

---

## 5. O que precisa nascer no dia 1 (remendar depois sai caro)

1. **Autoridade do servidor.** Movimento, dano, loot, XP e moedas calculados no servidor. *Por quê:* retirar a confiança do cliente depois significa reescrever o protocolo, o cliente e a economia. Os itens já trapaceados continuam no banco.
2. **Regra de movimento pequena e testada nos dois lados.** *Por quê:* a predição depende dela. Se a colisão de gameplay usar a física 3D do Godot, o servidor Node não consegue validar.
3. **Mapa como dado.** A colisão e os pontos de spawn são exportados do editor para um arquivo que o servidor lê (ADR-0003). *Por quê:* sem isso, cada mapa novo vira trabalho duplicado.
4. **Banco transacional, itens com ID e livro-razão.** *Por quê:* o dinheiro e os itens não podem viver num JSON de save. Migrar uma economia viva é a parte mais arriscada de qualquer refactor.
5. **Idempotência e kill switch na economia.** *Por quê:* o New World mostrou que a duplicação aparece em produção e que é preciso desligar só a troca, rápido.
6. **Salas e canais desde o início**, mesmo com uma sala só. *Por quê:* adicionar instâncias a um servidor de "mundo único global" obriga a mexer em todo o estado.
7. **Inputs numerados e snapshots com tempo do servidor.** *Por quê:* predição, interpolação e lag compensation precisam disso, e mudar o formato depois quebra todos os clientes.
8. **Protocolo com versão.** *Por quê:* deixa atualizar o servidor sem que clientes antigos corrompam o estado.
9. **Telemetria de eventos e auditoria** (a auditoria já existe). *Por quê:* sem dados não dá para balancear a economia nem achar exploits.
10. **Input abstrato (ação, não tecla) e UI separada por plataforma.** *Por quê:* o celular é desejado. A Albion entrega o mesmo jogo em todas as plataformas trocando só os perfis de UI.
11. **Faixa etária, privacidade e exclusão de conta.** *Por quê:* o ECA Digital e a LGPD mudam o que o chat, a monetização e o cadastro podem ter. Mudar depois significa refazer o fluxo de conta.

---

## 6. Riscos principais e o que cortar

**Riscos:**
- **Escopo:** é o maior. A proposta Sandbox (Aura com 6 estilos, habilidades montáveis, pactos, base de clã, economia viva, PvP) é o projeto de um time de 30. Os exemplos de 2 a 8 pessoas levaram de 3 meses (beta do RotMG, com um loop só) a 8–10 anos (Gorgon, Brighter Shores).
- **Arte antes do jogo:** o histórico recente do repositório (PASSAGEM, 14–17/12) é quase todo pipeline de arte e corpo base. Sem o loop autoritativo pronto, a arte não tem onde ser testada.
- **Duas linguagens (GDScript + TS):** risco de a predição divergir. Mitigação: regra pequena e casos de teste compartilhados.
- **SDK beta (Colyseus Godot):** risco de travar. Mitigação: teste curto com critério de saída e plano B (servidor próprio).
- **Operação para dois:** banco, backups, deploy, moderação, suporte. Mitigação: um processo só, um banco só, automação de backup e de deploy desde a fase E.
- **Lei:** chat aberto para menores sem moderação e qualquer caixa de recompensa paga. Mitigação: decidir a faixa etária (seção 7) e não ter loot box.
- **População baixa:** mercado, PvP e matchmaking morrem sem gente. Mitigação: só fazê-los quando houver gente, e um mundo único com canais.

**O que cortar (ou adiar) para uma dupla:**
- Base/Casa do Clã, construção, housing.
- Habilidades montáveis completas no MVP: começar com skills fixas por estilo; o "montar" entra depois.
- PvP aberto e loot total.
- Mercado/leilão e correio.
- Profissões de coleta separadas do combate (a proposta já corta).
- Vários mundos e todo o conteúdo do cliente Web legado: começar por Reino + 1 Zona + 1 Masmorra (o espírito do *Tracer Bullet* do ADR-0006).
- Serviço de login separado (NestJS/`gvi_auth`): manter a porta `AccountAuthority` e separar só se precisar.
- UDP/ENet, WebRTC, vários datacenters.
- Celular no MVP (mas o input abstrato fica pronto).
- Temporadas com reset.
- Anti-cheat no cliente.

---

## 7. Perguntas que só os sócios podem decidir

| # | Pergunta | Recomendação |
|---|---|---|
| 1 | **Classes fixas (`HeroClassId`, 6 classes) ou Aura livre?** (Proposta Sandbox, ponto 1) | Aura livre com uma **"origem" inicial** que só define as skills dos primeiros minutos. No MVP, só 1 estilo de Aura jogável por completo. |
| 2 | **PvP no começo?** (Proposta, ponto 3) | Não. PvE cooperativo no MVP; duelos e arena depois; PvP aberto só com muitos jogadores. |
| 3 | **Framework de rede:** servidor próprio, Colyseus ou Nakama? | Teste curto de Colyseus 0.18 com critério de saída; plano B servidor próprio. Nakama só se preferirem operar Go/Docker em troca de social e economia prontos. |
| 4 | **Postgres já** (diverge do ADR-0002) e **abrir mão do `server.js` sem dependências / `iniciar.bat`** (invariante do CLAUDE.md)? | Sim aos dois. Registrar num ADR novo que substitui as partes do ADR-0002 e do ADR-0006 citadas na seção 1. |
| 5 | **Manter cross-play com o cliente Web?** (ADR-0006) | Não. O cliente Web fica como referência de balanceamento. |
| 6 | **Público-alvo e faixa etária** (afeta chat, cadastro e monetização pelo ECA Digital) | Classificação que permita adolescentes, mas sem loot box, com chat moderado e filtro ligado por padrão. Se quiserem 18+, preparar a verificação de idade (art. 9º). Consultar um advogado antes de abrir ao público. |
| 7 | **Modelo de negócio** (F2P com cosméticos, compra única, assinatura) | Compra única barata ou F2P **só com cosméticos de preço fixo**. Nada que dê poder e nada aleatório pago. Reduz RMT e risco legal. |
| 8 | **Penalidade de morte** | Leve no PvE: perde o loot não guardado da masmorra e um pouco de durabilidade. Nada de perder XP ou nível. |
| 9 | **Troca entre jogadores: quando e quão livre?** | Depois do MVP. Troca direta com dupla confirmação, só para contas com X horas. Itens de chefe presos ao personagem. Sem leilão até haver população. |
| 10 | **Um mundo com canais ou vários servidores?** | Um mundo, um servidor em São Paulo, canais por zona. Vários servidores só se um encher. |
| 11 | **Hospedagem** (VPS própria ou Colyseus Cloud) | VPS própria no Brasil durante o teste fechado (custo e latência a medir; preços de VPS **não verificados** aqui). O Colyseus Cloud (a partir de US$ 15/mês por local) é uma opção se não quiserem operar servidor. Não contratar nada sem aprovar o custo antes. |
| 12 | **Quando o celular entra?** | Depois do MVP. A UI e o input abstratos ficam prontos desde a fase A. |
| 13 | **Meta do primeiro marco público** | Um closed test com 20–50 pessoas, não um lançamento. Como os closed betas de 3 dias do Drakantos. |

---

## 8. Fontes

Acessadas em 17/12/2026.

**Itens marcados como não verificado:**
- vieram só de trechos de busca, sem abrir a página;
- ou a página bloqueou a leitura automática.

**Netcode e arquitetura**
- Gabriel Gambetta, *Fast-Paced Multiplayer* (partes I, II e lag compensation):
  - https://www.gabrielgambetta.com/client-server-game-architecture.html
  - https://www.gabrielgambetta.com/client-side-prediction-server-reconciliation.html
  - https://www.gabrielgambetta.com/lag-compensation.html
- Glenn Fiedler, *UDP vs. TCP*: https://gafferongames.com/post/udp_vs_tcp/
- Raph Koster, *The Laws of Online World Design*: https://www.raphkoster.com/games/laws-of-online-world-design/the-laws-of-online-world-design/
- Unity, *Architecting Albion Online*: https://unity.com/blog/albion-online-cross-platform-pvp-mmo-architecture
- Albion, palestra Quo Vadis 2016 (equipe de 35, servidor único, Photon, Cassandra, "dois datacenters foi um erro"): https://es.slideshare.net/davidsalz54/albion-online-software-architecture-of-an-mmo-talk-at-quo-vadis-2016-berlin. **Não verificado**: a página não abriu, o conteúdo veio de trechos de busca.
- Guild Wars 2, *Introducing the Megaserver System*:
  - https://www.guildwars2.com/en/news/introducing-the-megaserver-system/
  - cópia: https://wiki.guildwars2.com/wiki/Introducing_the_Megaserver_System
- Valve, *Source Multiplayer Networking*: https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking. **Não verificado**: a página bloqueou a leitura automática; não usada nas afirmações.

**Godot**
- High-level multiplayer: https://docs.godotengine.org/en/stable/tutorials/networking/high_level_multiplayer.html
- WebSocket: https://docs.godotengine.org/en/stable/tutorials/networking/websocket.html
- WebRTC: https://docs.godotengine.org/en/stable/tutorials/networking/webrtc.html
- ENetMultiplayerPeer: https://docs.godotengine.org/en/stable/classes/class_enetmultiplayerpeer.html

**Colyseus**
- Preços: https://colyseus.io/pricing
- Cobrança: https://docs.colyseus.io/cloud/pricing-billing
- Licença MIT: https://github.com/colyseus/colyseus
- Blog (0.18 em 23/11/2026): https://colyseus.io/blog/
- 0.17: https://colyseus.io/blog/colyseus-017-is-here/
- SDK Godot: https://docs.colyseus.io/getting-started/godot
- Client Prediction: https://docs.colyseus.io/netcode/client-prediction
- Lag Compensation: https://docs.colyseus.io/netcode/lag-compensation
- State View: https://docs.colyseus.io/state/view

**Nakama / Heroic Labs**
- Preços: https://heroiclabs.com/pricing
- Licença Apache-2.0: https://github.com/heroiclabs/nakama
- Cliente Godot 4: https://github.com/heroiclabs/nakama-godot
- Authoritative Multiplayer: https://heroiclabs.com/docs/nakama/concepts/multiplayer/authoritative/
- User accounts / wallet: https://heroiclabs.com/docs/nakama/concepts/user-accounts/

**Economia, RMT, duplicação**
- Zach Simpson, *The In-Game Economics of Ultima Online* (1999): https://gwern.net/doc/economics/mechanism-design/1999-04-07-simpson-theingameconomicsofultimaonline.html
- EVE Online, Monthly Economic Report mar/2026: https://forums.eveonline.com/t/monthly-economic-report-march-2026/509891
- PC Gamer, New World desliga transferências de riqueza: https://www.pcgamer.com/amazon-disables-new-world-wealth-transfers-to-fight-gold-dupe-exploit
- PC Gamer, Diablo III e a casa de leilão: https://www.pcgamer.com/diablo-3-reaper-of-souls-loot-system-designed-to-cut-the-legs-out-from-the-auction-house
- Jagex, *A Message about Real World Trading* (16/09/2025, cópia na wiki oficial): https://oldschool.runescape.wiki/w/Update:A_Message_about_Real_World_Trading
- PostgreSQL, Transaction Isolation: https://www.postgresql.org/docs/current/transaction-iso.html
- Glicko-2: http://www.glicko.net/glicko/glicko2.pdf

**Jogos de time pequeno**
- Wikipedia, CipSoft: https://en.wikipedia.org/wiki/CipSoft
- Engadget, *The silent world of Tibia* (detalhes da alfa de 1997 por trecho de busca, **não verificado** na página): https://www.engadget.com/2014-05-03-the-game-archaeologist-the-silent-world-of-tibia.html
- Wikipedia, Realm of the Mad God: https://en.wikipedia.org/wiki/Realm_of_the_Mad_God
- Game Developer, David Edery sobre o RotMG: https://www.gamedeveloper.com/design/bucking-convention-with-em-realm-of-the-mad-god-em-
- Entrevista de 2012 com Alex Carobus ("dois engenheiros"), **não verificado**, visto por trecho de busca: https://gamedeveloper.com/design/road-to-the-igf-spry-fox-s-and-wild-shadow-studios-i-realm-of-the-mad-god-i-
- PC Gamer, Project: Gorgon 1.0: https://www.pcgamer.com/games/mmo/old-school-mmo-project-gorgon-launches-into-1-0-with-an-update-that-adds-by-far-the-largest-and-most-complex-map-weve-ever-made/
- Massively OP, Heimburg sobre o Gorgon: https://massivelyop.com/2015/08/07/heimburg-project-gorgon-is-the-most-ambitious-thing-ive-ever-attempted/
- GamesRadar, Brighter Shores (equipe de 8): https://gamesradar.com/runescape-creator-says-his-new-mmo-doesnt-have-to-worry-about-investors-theres-no-publishers-no-one-breathing-down-my-neck-i-want-people-to-enjoy-my-game
- Lista de recursos do Early Access do Brighter Shores (troca entre jogadores depois): **não verificado** na Steam, visto por trecho de busca.
- Massively OP, cortes na Albion (31 pessoas): https://massivelyop.com/2018/01/18/albion-online-characterizes-layoffs-as-downsizing-to-pre-release-beta-testing-levels/. **Não verificado**: a página não abriu.
- Drakantos:
  - https://massivelyop.com/2025/07/25/betawatch-drakantos-closed-beta-has-begun-blue-protocol-star-resonance-opens-signups/
  - https://nichegamer.com/drakantos-gets-second-closed-beta-this-week/

**Morte e zonas** (fontes da comunidade, **não verificado** no site oficial)
- Tibia, Death Penalty: https://tibia.fandom.com/wiki/Death_Penalty (a página bloqueou a leitura automática; números por trecho de busca)
- Albion, zonas: https://albionfreemarket.com/articles/view/albion-online-guide-to-zones-and-flagging

**Lei brasileira**
- Lei 15.211/2025 (ECA Digital), arts. 9º, 20, 21 e 41-A: https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15211.htm
- Lei 13.709/2018 (LGPD), arts. 14, 18, 41, 46 e 48: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm
- Dispensa de encarregado para agentes de pequeno porte (Resolução CD/ANPD nº 2/2022): **não verificado**.

**Documentos do próprio repositório**
- `CONTEXT.md`, `README.md`, `CLAUDE.md`
- `docs/FASES.md`, `docs/ARQUITETURA.md`, `docs/SEGURANCA.md`, `docs/PASSAGEM.md`
- `docs/adr/0001`–`0006`
- `docs/visao/proposta-sandbox-e-aura.md`
- `docs/pesquisa/mecanicas-poe-diablo.md`
- `docs/fases/fase-godot/spec.md`
