# Fases do Projeto (Roadmap Vivo)

Este documento é a **fonte de verdade de progresso** entre os sócios e os
agentes de IA. Sempre atualize os checkboxes aqui e o resumo em
[CLAUDE.md](../CLAUDE.md) ao concluir qualquer entrega.

---

## Fase 0 — Protótipo Jogável Original
**Status:** ✅ Concluída

- [x] Jogo completo em Canvas 2D (`jogo/index.html`) com 6 classes, subclasses, equipamentos, talentos e baús
- [x] Reino (cidade com NPCs, casas, lago, fazenda, porto, guilda, loja e interiores)
- [x] Modo História/Exploração (10 fases por mundo, mini-chefe, chefão) e Zona Aberta
- [x] Controles desktop + joystick virtual mobile + botão de ataque estilo Wild Rift
- [x] Servidor Node.js (`server.js`) com contas, saves, clãs, grupos, chat, auto-update GitHub e `iniciar.bat`

---

## Fase 1 — Organização do Repo, Skills, Documentação & Fundação TypeScript
**Status:** ✅ Concluída

**Objetivo:** Estruturar o repositório para trabalho em dupla com agentes de IA,
padronizar build/testes em TypeScript sem quebrar o `iniciar.bat` e portar as
primeiras invariantes de segurança do `gvi_auth`.

- [x] Configurar TypeScript (`tsconfig.json`), Vite (`vite.config.ts`), esbuild (`scripts/build-server.mjs`) e Vitest (`vitest.config.ts`)
- [x] Criar camada pura compartilhada `src/shared/` (`types.ts`, `protocol.ts`, `math.ts` com `Circle vs AABB/Circle`)
- [x] Modularizar 100% do servidor em `src/server/` (`config`, `crypto`, `rate-limit`, `db`, `ws`, `routes`, `updater`, `http`, `index`) mantendo bundle zero-deps em `server.js`
- [x] Portar invariantes iniciais de segurança do `gvi_auth`: digests SHA-256 de tokens no banco, `timingSafeEqual` + dummy hash anti-enumeração, endpoint `/api/ws-ticket` de uso único e headers de segurança HTTP
- [x] Extrair HTML (`src/client/index.html`) e CSS em 5 módulos (`src/client/styles/*.css`), corrigindo caminho `/lpc/items.png`
- [x] Isolar runtime legado em `src/client/game/runtime.ts` e criar cliente REST tipado `src/client/net/api.ts`
- [x] Versionar 30 skills em `.agents/skills/` (9 skills proprietárias de ARPG Web + 21 skills globais de engenharia/web/UI/animação) com sync automático para `.claude/skills/`
- [x] Criar documentação viva: `README.md`, `CLAUDE.md`, `AGENTS.md`, `CONTEXT.md`, `docs/FASES.md`, `docs/ARQUITETURA.md`, `docs/SEGURANCA.md`, `docs/agents/*` e ADRs `0001`–`0003`
- [x] Criar suíte de testes headless em Vitest (`tests/shared/` e `tests/server/`)

**Critério de aceite:** `npm run typecheck && npm test && npm run build` passando 100% e `node server.js` servindo o jogo normalmente.

---

## Fase 2 — Desmembramento Completo do Cliente em TypeScript Estrito + CI/CD
**Status:** ✅ Entregue (2026-12-14)

**Objetivo:** Eliminar `// @ts-nocheck` de `src/client/game/runtime.ts`, quebrar
o monólito em módulos limpos e deixar CI/CD + empacotamento prontos.

- [x] Criar GitHub Actions CI (`.github/workflows/ci.yml`: typecheck, testes, build, sync de skills e smoke test)
- [x] Criar pipeline de Release/Deploy preparado (`.github/workflows/release.yml` gerando `masmorra-servidor.zip` + `Dockerfile` multi-stage pronto para VPS)
- [x] Extrair primeiros módulos estritos: `src/client/data/assets.ts`, `src/client/data/classes.ts`, `src/client/data/items.ts`, `src/client/render/glow.ts`
- [x] Implementar Fixed Timestep Accumulator (`src/client/game/loop.ts`, `1/60s`) conectado ao loop principal
- [x] Migrar handshake WebSocket do cliente para ticket efêmero (`POST /api/ws-ticket`) com fallback seguro
- [x] Pente fino de qualidade (2026-12-14), primeira rodada:
  - [x] Lobby em tela cheia no navegador (antes era uma coluna de 640px); painéis de leitura centralizados em 720px (`src/client/styles/layout.css`)
  - [x] Teclado na cidade/Mundo Aberto/interiores: movimento contínuo com diagonais (antes andava 60px por toque e ignorava diagonais)
  - [x] `Esc` fecha chat, jogadores, diálogo, mapa e menus fora da partida
  - [x] Nome de personagem obrigatório (antes virava o nome da classe: "Então você é Guerreiro?")
  - [x] Aviso de "Nova missão" não fica mais por cima do rastreador de missão
  - [x] HUD só escreve no DOM quando o valor muda (barra de vida/XP/chefe e painel da fase)
  - [x] WebSocket: convite de grupo obrigatório e de uso único, limite de chat, limpeza de nomes/mensagens, vaga de grupo liberada após 60s offline (`tests/server/realtime-hub.test.ts`)
- [x] Pente fino, segunda rodada (2026-12-14):
  - [x] Balanceamento da Fase 1 e Mundo Aberto inicial: profundidade 1 do Mundo 1 começa em Nv 2 (antes Nv 5), sem elites em bandos comuns perto do acampamento nem na Fase 1, e acampamentos iniciais suavizados (`open-world.ts`, `dungeon-generation.ts`)
  - [x] Nomes sobrepostos na cidade: `drawNonOverlappingLabel` / `resolveLabelY` em `render/top-layer.ts` desloca rótulos colidentes verticalmente a cada frame (testado em `tests/client/classes-and-loop.test.ts`)
  - [x] Diálogo de NPC acessível: balão `#tdsay` convertido de `div` para `<button type="button">` com `:focus-visible`, `role="dialog"` + `aria-modal="true"` no `#tdlg`
  - [x] Prévia da criação de personagem não fica mais de costas (`[2, 3, 2, 1]` em `character-flow.ts`)
  - [x] Diálogo de NPC avança com `Enter`/`Espaço` (termina a digitação ou avança a página quando nenhum campo/botão tem o foco)
  - [ ] _(Movido para Fase 3)_ Herói fica preso na fileira de árvores da borda sul do Mundo Aberto e no pilar do arco da Praça dos Portais — resolvido pelo motor de colisão com *corner sliding* da Fase 3
- [x] Extrair tabelas restantes (onda 1, 2026-12-14): 76 declarações saíram do `runtime.ts` para módulos tipados sem `any` implícito:
  - `src/client/data/`: `abilities.ts` (cartas, evoluções, orbitais, skills Q/E/R, subclasses), `enemies.ts`, `progression.ts` (talentos, baús, modos, missões diárias, preços), `heroes.ts`, `story.ts`, `npcs.ts`, `stat-modifiers.ts` (contrato `HeroCombatStats`/`StatModifier`)
  - `src/client/world/`: `town-layout.ts` (coordenadas do Reino; substituído por LDtk/Tiled na Fase 3) e `open-world-layout.ts`
  - `src/client/ui/dom.ts`: `getElement`, `setText`, `setHtml`, `setWidth`
  - Exports renomeados para inglês descritivo via TypeScript Language Service (respeita escopo): `AB` → `ABILITY_CARDS`, `SKL` → `ACTIVE_SKILLS_BY_CLASS`, `ED` → `ENEMY_STATS`, `TAL` → `TALENT_TREES`, `TW`/`TH` → `TOWN_WIDTH`/`TOWN_HEIGHT`, `$` → `getElement` etc. Campos curtos dos objetos (`n`, `i`, `d`…) ficam por enquanto, documentados nas interfaces, porque o `runtime.ts` sem tipos ainda os lê
  - Código morto removido: `need`, `TCOL`, `TALI` e imports sem uso
  - Bug corrigido no caminho: o listener de `Enter`/`Espaço` da tela de título nunca era removido, então cada `Enter` ou `Espaço` dentro do jogo reabria o fluxo de login/criação de personagem
- [x] Renomear para inglês os exports dos módulos da Fase 1 (2026-12-14, 318 renomes via TypeScript Language Service): `classes.ts` (`CLASS_NAMES`, `ATTRIBUTE_DEFS`, `computeAttributeEffects`, `xpRequiredForLevel`…), `items.ts` (`RARITY_TIERS`, `EQUIP_SLOTS`, `itemStatValue`, `itemIconHtml`…) e `assets.ts` (`PROP_SPRITE_RECTS`, `EFFECT_FRAME_COUNTS`, `LPC_CHARACTER_KEYS`)
- [x] Estado compartilhado explícito (onda 2, 2026-12-14): 55 variáveis soltas do `runtime.ts` viraram objetos tipados, um por responsabilidade (em vez de um único `GameState` "faz-tudo"):
  - `render/view.ts` → `view` (contexto de desenho, tamanho, zoom, câmera, tremor de tela)
  - `game/clock.ts` → `clock.time` (relógio das animações)
  - `game/session.ts` → `session` (save, tela atual, classe, mundo, modo)
  - `game/current-run.ts` → `currentRun` (herói, inimigos, projéteis, efeitos, fase, chefe, recompensas, sub-área)
  - `world/hub-location.ts` → `hubLocation` (zona do Mundo Aberto ou interior visitado)
  - Formas ainda não modeladas ficam como aliases em `game/legacy-types.ts` (`RunHero`, `Enemy`, `LevelMap`…), a dívida de tipagem num lugar só
  - Feito por script com o *checker* do TypeScript (respeita escopo) e verificado: desfazendo a troca, o arquivo volta idêntico ao original, fora declarações e imports
  - Resultado: código extraível do `runtime.ts` subiu de 91 para 309 blocos (23 KB → ~206 KB)
- [x] Onda 3: mover funções para módulos de domínio, já tipadas e com nomes descritivos, um domínio por vez:
  - [x] 3a — Cidade (2026-12-14): 70 blocos saíram do `runtime.ts` para `world/town-render.ts` (prédios, lago, portais, luzes, vida ambiente), `world/town-state.ts` (`townHero`, `townCamera`, `townWalkers`…), `world/town-collision.ts` (`isDecorationBlocked`, `isOnPavement`, `isInSea`), `render/sprites.ts`, `render/canvas-shapes.ts`, `render/lighting.ts` e `game/world-progress.ts`. Sem `any` implícito; tipos novos `TownWalker` (moradores × patrulhas), `TownHouse`, `WorldPortal`, `LightSource`. 6 funções mortas apagadas (`*_old`, `drawPortal0`). Comparado lado a lado com a versão anterior (dia, noite forçada, praça, centro): idêntico
  - [x] 3b — Mundo Aberto e masmorras (2026-12-14): 91 blocos saíram do `runtime.ts` para 22 módulos:
    - Mundo Aberto: `world/open-world.ts` (`buildOpenWorld`, `populateOpenWorld`), `world/open-world-render.ts` e `world/sub-areas.ts` (`enterSubArea`/`exitSubArea`, minas e masmorras laterais).
    - Masmorras: `world/dungeon-generation.ts` (`buildExplorationLevel`, `buildCorridorLevel`, `spawnEnemyPack`), `world/dungeon-floors.ts` e `world/level-collision.ts` (`isWalkable`, `movePlayer`).
    - Mapas de zona e interiores: `world/zone-map.ts`, `world/zone-render.ts`, `game/zone-quests.ts`, `world/rooms.ts` e `world/room-render.ts`.
    - Dependências que vieram junto: `combat/enemy-spawning.ts`, `game/{random,run-effects,save-storage,character-save,item-factory,quest-counters}.ts`, `render/{game-canvas,world-shapes,top-layer}.ts` e `ui/run-hud.ts`.
    - Tipos reais: `ZoneMap`/`ZoneMob`/`ZoneNode`, `InteriorRoom`, `PackMember`/`PackOptions`, `ZoneQuest`, `CraftingMaterials`, `ReservedArea`; `PHASE_SPAWN_TABLES` tipado. Formas ainda soltas viraram aliases em `legacy-types.ts` (`LevelRoom`, `MapFeature`, `Item`…).
    - O runtime reatribuía `save` para sincronizar com o servidor. Agora `persistSave` expõe `onSavePersisted(listener)`, porque um import não pode ser reatribuído.
    - `distanceBetween` foi para `@shared/math`.
    - Comparado lado a lado com a 3a (taverna, mapas de zona 1 e 3, modo infinito, Mundo Aberto, mina, masmorra lateral e volta): equivalente, sem erros.
  - [x] 3c — Combate e IA (2026-12-14): 32 blocos saíram do `runtime.ts` para 11 módulos:
    - `combat/damage.ts` (`damageEnemy`, `killEnemy`, `explodeAt`, `damageHero`), `combat/targeting.ts` (`findNearestEnemy`, `hasLineOfSight`, `heroAttackRange`) e `combat/projectiles.ts`.
    - `combat/auto-abilities.ts` (`AUTO_ABILITY_CASTERS`) e `combat/active-skills.ts` (`castActiveSkill`, `SkillLoadout`).
    - `ai/enemy-ai.ts` (`updateIdleEnemy`, `alertEnemyPack`, `updateBossAttacks`) e `render/impact-effects.ts`.
    - Também `combat/enemy-placement.ts`, `combat/hero-dash.ts`, `game/subclasses.ts` e `world/exit-portal.ts`.
    - `damageHero` não chama mais a tela de fim de jogo: avisa `combat/hero-defeat.ts` (`onHeroDefeated`), e o runtime escuta. Assim o combate não depende de menus.
    - A flag `kill.d`, pendurada na própria função, virou `isCorpseExplosionChaining`.
    - O alias duplicado `R2` de `Math.random` foi trocado por `randomUnit`, com referências resolvidas pelo checker.
    - Tipados `CLASS_BASE_STATS` (tupla nomeada), `RANGED_ENEMY_ATTACKS` (`RangedEnemyAttack`) e `ENEMY_PARTICLE_COLORS`.
    - Comparado lado a lado com a 3b (bando puxado no modo infinito, skill ativa, morte, Golem de Pedra): equivalente, sem erros.
  - [x] 3d — Itens, missões e progressão (2026-12-14): 41 blocos saíram do `runtime.ts` para 13 módulos:
    - Progressão: `game/run-hero-factory.ts` (`createRunHero`), `game/upgrade-cards.ts` (`SHARED_STAT_CARDS`, `CLASS_UPGRADE_CARDS`, `upgradeCardPool`), `game/experience.ts`, `game/attributes.ts` e `game/talents.ts`.
    - Itens: `game/equipment.ts` (`itemDisplayName`, `forgeItems`, `itemSellPrice`) e `game/dungeon-keys.ts`.
    - Missões: `game/npc-quests.ts` (`npcQuestLine`, `getDailyQuestState`, `grantReward`).
    - Também `game/reputation.ts`, `game/mount.ts`, `game/furniture.ts`, `ui/notifications.ts` e `net/net-session.ts` (`netSession`, antes `NET`).
    - O save por classe ganhou modelo real (`ClassSave`, `PermanentUpgrades`) e o item passou a usar `ItemRecord`; os aliases `Item` e `ClassSave` saíram de `legacy-types.ts`.
    - Recompensas usam um só `QuestReward`/`QuestStep` (em `data/progression.ts`), no lugar da cópia que existia nas missões de zona.
    - `HeroCombatStats` lista os atributos que as cartas alteram; `ABILITY_EVOLUTIONS` ganhou tipo.
    - Imports que tinham ficado abaixo de declarações voltaram ao topo dos módulos.
    - Comparado com a 3c chamando as mesmas funções no mesmo save: 514 valores idênticos (herói inicial, 50 etapas de missão de 8 NPCs, 28 cartas, nomes e preços de 15 itens, diárias, reputação, pontos, chaves). Painéis de Herói e Equipamento idênticos.
  - [x] 3e — UI e rede:
    - [x] 3e-1 — Blocos livres de UI e rede (2026-12-14): 84 blocos saíram do `runtime.ts` (314 KB → 268 KB) para 23 módulos:
      - Rede: `net/server-api.ts` (`callServerApi`, `pingServer`, `pushSaveToServer`, `reloadForNewVersion`) e `net/socket.ts` (`sendSocketMessage`). O `netSession` ganhou tipo (`NetSession`, `RemotePlayer`, `ChatMessage`, `ClanInfo`).
      - Chat e social: `ui/chat.ts` (`receiveChatMessage`, `renderChatLog`, `sendChatInput`, `showPartyInvite`), `ui/social-panel.ts` (`renderSocialPanel`, `refreshClanList`), `ui/escape.ts` (`escapeHtml`, `escapeUserText`) e `ui/login.ts`.
      - Painéis: `ui/hero-panel.ts`, `ui/talent-panel.ts`, `ui/shop-panel.ts`, `ui/attribute-panel.ts`, `ui/npc-services.ts`, `ui/quest-cards.ts`, `ui/item-icons.ts`, `ui/character-select.ts` e `ui/run-announcements.ts`.
      - Desenho: `render/procedural-sprites.ts` (`PROCEDURAL_HERO_DRAWERS`, `drawSkeleton`…), `render/held-weapon.ts` (`drawHeldWeapon`, `drawSpriteSheetFrame`), `render/world-map-art.ts` (`renderWorldMapBackground`, `bossPortrait`) e `render/sparkles.ts`.
      - Jogo: `game/input-state.ts` (`pressedKeys`, `attackInput`, `virtualJoystick`), `game/run-end.ts` (`finishRun`, `exportDamageLog`), `game/tutorial.ts` e `game/characters.ts` (`CharacterSlot`).
      - `ui/dom.ts` ganhou `requireElement(id)`, para elementos que o `index.html` sempre tem: se faltar, o erro aparece na hora, em vez de um `null` silencioso.
      - `session.heroClass` passou a ser `HeroClassId`. `PermanentUpgrades` foi para `data/progression.ts`, junto da tabela que o usa. `CHEST_TIERS`, `PERMANENT_UPGRADES`, `CLASS_ORDER` e `STORY_CHAPTERS` ganharam tipo.
      - Achado no caminho: o script de extração tinha apagado `EQI` (cache das imagens de equipamento) como código morto, mas `eqImg` ainda o usava. O `@ts-nocheck` escondia o erro, e a declaração foi restaurada. A validação de cada onda passou a incluir um `tsc` do `runtime.ts` sem `@ts-nocheck`, procurando nomes não declarados.
      - Comparado com a 3d chamando as mesmas funções no mesmo save: 36 saídas idênticas (linhas e cards de missão, recompensas, painel de atributos, serviços de NPC, falas do tutorial, ícones SVG, ícones de talento, fundo do mapa do mundo, retratos de chefe, painéis de Herói, Talentos e Loja, canvases dos baús, chat e social). Telas de lobby, seleção, cidade, painéis, run e "Você caiu!" equivalentes. Chat real pelo WebSocket com escape correto, sem erros no console.
    - [x] 3e-2 — Estado mutável de UI e da cidade (2026-12-14): as 43 variáveis `let` que restavam no topo do `runtime.ts` saíram, e não sobrou nenhuma:
      - Viraram campos de objetos tipados, um por responsabilidade: `ui/menu-state.ts` (`menuState`: aba, nó do mapa, item selecionado, pausa; `heroPreview`), `ui/dialogue-state.ts` (`dialogueState`: NPC, aba, texto digitado, história), `world/town-state.ts` (`townScene`, `townInput`), `ui/character-select.ts` (`characterSelect`) e `game/frame-timers.ts` (`frameTimers`: HUD e autosave).
      - Também ganharam campos `view` (`vignette`, `minimapBounds`), `currentRun.awaitingIntro`, `netSession.connecting`, `spriteSheetState` e `openWorldRenderCache`.
      - Feito com o *checker* do TypeScript (301 referências, respeitando escopo). Os valores iniciais foram conferidos contra os do runtime.
      - Código morto removido: `bigMap`, `MAPI`, `spawned` e `OPENBACK` eram só escritos, nunca lidos.
      - Resultado: os 105 blocos nomeados que restam no runtime (191 KB) ficaram livres para mover. Ainda presos: 197 blocos sem nome (62 KB de listeners e inicialização).
      - Comparado com a 3e-1 jogando: mapa do mundo, início da run, pausa e suas abas, toque no minimapa, autosave da run, morte, volta ao menu, diálogo com o Borin e suas abas, andar pelo teclado, painéis de Herói, Equipamento e Talentos. Tudo equivalente, sem erros no console. A fala de entrada dos NPCs é sorteada, por isso difere entre execuções.
  - [x] 3f — Camada de baixo do runtime (2026-12-14). As funções restantes dependem umas das outras em cadeia (a cidade chama `startRun`, que chama `buildMenu`…), então a extração segue por camadas de dependência, não por domínio. Esta onda levou os 38 blocos cujo fecho de dependências cabe em 3 KB (runtime 272 KB → 235 KB), para 22 módulos:
    - Cidade e mundo: `world/town-background.ts` (`buildTownBackground`, `townBackgroundChunk`), `world/town-scenery.ts` (`queueTownScenery`), `world/open-world-ground.ts` (`openWorldGroundChunk`, `drawOpenWorldEntity`) e `world/hub-pointer.ts`.
    - Diálogo: `ui/dialogue-box.ts` (`typeDialogueLine`, `finishTypingLine`, `showStoryPage`, `showDialoguePortrait`).
    - Painéis: `ui/equipment-panel.ts`, `ui/game-modes-panel.ts`, `ui/subclass-trainer.ts`, `ui/zara-shop.ts`, `ui/character-create.ts`, `ui/level-up.ts`, `ui/game-over.ts`, `ui/overlays.ts` (`showOverlay`), `ui/skill-buttons.ts`, `ui/hero-tabs.ts` e `ui/world-map-info.ts`.
    - Também `render/lpc-sprites.ts` (`drawLpcSprite`), `render/remote-players.ts`, `render/viewport.ts`, `net/online-mode.ts` (`connectRealtime`, `enterOnlineMode`), `game/phase-start.ts` e `game/open-world-run-end.ts`.
    - Tipos novos: `DepthSortedDraw` (fila de desenho ordenada por y), `ZaraOffer`/`ZaraDailyStock`, `TownDecorations` corrigido. `ICON_PATHS`, `FURNITURE_CATALOG` e `characterSelect` ganharam tipo.
    - Achado no caminho: o runtime reatribuía 4 funções no boot (`openDlg`, `fillDlg`, `storyDlg`, `storyPage`). A versão nova substituía a antiga, e um módulo ES não aceita isso. A versão nova foi dobrada na declaração, porque a antiga nunca rodava. `fillDlg` era um decorador (`const fillDlg0=fillDlg`): a primeira dobra causou recursão infinita ao abrir o diálogo de um NPC, e o A/B pegou. A versão antiga virou a função `fillDlg0`, e a ferramenta de dobra agora recusa funções capturadas como valor.
    - Comparado com a 3e-2: 13 saídas idênticas (painéis de equipamento, Zara, subclasse e modos, fundo da cidade, banners, custos de melhoria). Também jogado: criação de personagem, mochila, diálogos da Zara e do Mestre Orin com suas abas, Mundo Aberto, level-up, volta ao acampamento, morte e redimensionar. Tudo equivalente, sem erros no console.
  - [x] 3g — Camada de cenas, menus, diálogos e fluxo de run (2026-12-14): 60 blocos saíram do `runtime.ts` (236 KB → 147 KB) para 17 módulos tipados:
    - Cidade, interiores e zonas: `world/town-npcs.ts` (`TOWN_NPCS`, `drawTownNpc`, `isTownBlocked`), `world/town-scene.ts` (`drawTown`, `runTownAction`), `world/room-scene.ts` (`enterRoom`, `exitRoom`, `drawRoom`, `runRoomAction`, `queueHouseInterior`), `world/zone-scene.ts` (`enterZone`, `exitZone`, `drawZone`, `runZoneAction`) e `world/open-world-tick.ts` (`tickOpenWorld`, `tickExploration`).
    - Menus, HUD e diálogos: `ui/menu.ts` (`refreshMainMenu`, `returnToMainMenu`, `checkDailyReward`, `openWorldSheet`, `setTab`, `navigateSidebar`), `ui/world-map.ts` (`renderWorldMap`, `drawFloatingIsland`), `ui/dialogue.ts` (`openNpcDialogue`, `renderNpcDialogue`, `renderNpcQuestTab`, `openStoryDialogue`, `openChoiceDialogue`, `drawDialogueStage`), `ui/town-hud.ts` (`renderTownHud`, `closeDialogue`), `ui/combat-hud.ts` (`updateCombatHud`), `ui/pause-menu.ts` (`togglePause`, `renderPauseStatsPanel`), `ui/chest-opening.ts` (`buyChest`, `playChestOpenAnimation`) e `ui/character-flow.ts` (`openCharacterSelect`, `renderCharacterList`, `renderSelectedCharacterPreview`, `enterCharacter`, `animateCharacterSelect`).
    - Fluxo de jogo, sprites e auth: `game/run-flow.ts` (`startRun`, `continueRun`, `nextPhase`, `clearPhase`), `game/tutorial-flow.ts` (`startTutorialIntro`, `tryTutorialTalk`, `completeTutorialAtPortal`, `drawTutorialIndicator`), `render/hero-sprites.ts` (`drawHero`, `drawTownHero`, `loadEquipmentSheet`) e `net/auth-flow.ts` (`applyCloudSave`, `completeLogin`, `submitLoginForm`).
    - Higiene de estado e tipos: propriedades penduradas em funções (`buildMenu.dc`/`dc2`, `hud.pt`, `ccAnim.c`/`k`) migraram para `menuState` e estado interno de módulo; `getElement<T>`, `RunMode`, `ChestTier`, `TownNpc`, `InteriorResident`, `INTERIOR_RESIDENTS`, `DIALOGUE_THEMES`, `NPC_SERVICE_TABS`, `TOWN_DOORS` e `equipmentSheetCache` tipados estritamente. Foram 290 renomes via TypeScript Language Service.
    - Restam no `runtime.ts` apenas 7 declarações nomeadas (`drawOpenFloor`, `drawEnemy`, `update`, `draw`, `portraits`, `simClock`, `loop`) + 193 blocos de listeners/inicialização.
    - Comparado com a 3f (`74d0957`): 12/12 saídas do probe determinístico idênticas (grade de colisão da cidade, NPCs, alvo do tutorial, `refreshMainMenu`, `renderWorldMap`, `renderTownHud`, lista de personagens, diálogos de Zara/Orin/Ferreiro e portal trancado). Roteiro jogado (seleção, cidade, Zara + aba Vender, Taverna + fala da Rosa + saída, Mundo Aberto + HUD + painel de pausa + volta ao menu) idêntico, sem erros no console.
  - [x] 3h — Núcleo de simulação, renderização de combate e loop principal (2026-12-14): as últimas 7 declarações nomeadas saíram do `runtime.ts` (147 KB → 74 KB) para 6 módulos tipados:
    - Renderização e terreno: `world/open-world-floor.ts` (`drawOpenWorldFloor`), `render/enemy-render.ts` (`drawEnemy`), `render/combat-scene.ts` (`drawCombatScene`) e `render/portraits.ts` (`renderMenuPortraits`).
    - Simulação e loop: `game/simulation-step.ts` (`stepCombatSimulation`) e `game/frame-loop.ts` (`simulationClock`, `runMainLoop`).
    - Também tipado `ENEMY_NAMES: Record<string, string>` em `data/enemies.ts`; 23 renomes via TypeScript Language Service.
    - **0 declarações nomeadas restam no `runtime.ts`** — sobraram apenas os 193 blocos de listeners e boot para a onda final 3i.
    - Comparado com a 3g (`59c89f3`): aba Herói (`renderMenuPortraits`), Mundo Aberto (`drawOpenWorldFloor` + `drawCombatScene` + `drawEnemy`), História (`Mundo 1 · Fase 1`) e Modo Infinito (`Andar 1`) equivalentes, com 0 erros no console.
  - [x] 3i — Fim do `runtime.ts` e 0 `@ts-nocheck` (2026-12-14): os últimos 74 KB (listeners, inicialização da cidade/subclasses e tela de abertura) viraram 10 módulos estritamente tipados:
    - Bootstrap e registro: `game/bootstrap.ts` (`startGame`, substituindo `runtime.ts`), `combat/subclass-abilities.ts` (`registerSubclassAbilities`) e `world/town-bootstrap.ts` (`initTownWorld`).
    - Wiring de eventos por domínio: `game/wire-combat-input.ts`, `ui/wire-menu-events.ts`, `world/wire-town-input.ts`, `ui/wire-dialogue-events.ts`, `ui/wire-character-events.ts`, `net/wire-online-events.ts` e `ui/boot-screen.ts` (`startBootScreen`).
    - `src/client/game/runtime.ts` removido; `src/client/main.ts` chama `bootstrap.ts`; **zero `@ts-nocheck`** em todo `src/`.
    - Comparado ponta a ponta com a 3h (`13e8801`): tela de boot, login, seleção, cidade + andar por teclado, chat WebSocket real, painel social, abas Herói/Equipamento/Talentos, Mundo Aberto via `#qplay`, dash/skill Q/pausa (`Escape`) e retorno ao reino — tudo idêntico e com 0 erros no console.
- [x] Separar módulos restantes por domínio:
  - [x] `src/client/render/` (sprites LPC, equipamentos na mão, FX, câmera, chunks)
  - [x] `src/client/world/` (Reino, Zona Aberta, Masmorra/Exploração, Interiores)
  - [x] `src/client/combat/` (ataques, skills ativas Q/E/R, projéteis, dano, cartas)
  - [x] `src/client/ai/` (estados de monstros, telegrafia de golpe, cerco, chefes)
  - [x] `src/client/ui/` (HUD, menus, inventário, diálogos, criação de personagem, chat/online)
- [x] Remover `src/client/game/runtime.ts` legado e garantir `tsc --noEmit` estrito em 100% do cliente
- [x] Sincronização com `origin/main` (`dce6121..261d9bc`, 2026-12-14):
  - Arte Tiny Tileset (`jogo/lpc/` + `ferramentas-arte/`), bestiário de 80 inimigos (`WORLD_ENEMY_ROSTERS`, `WORLD_BOSSES`, `FLYING_ENEMY_TYPES` em `data/enemies.ts`) com mini-chefe e chefe próprios por mundo e carregamento sob demanda (`ensureSpriteLoaded` / `preloadWorldSprites`).
  - Iluminação crepuscular com postes no Mundo Aberto + névoa suave viva (`world/open-world-lighting.ts`), jogadores online visíveis dentro das runs (`currentOnlineRunLocation`), ataque no botão esquerdo e dash no botão direito do mouse, card clicável de recompensa sem piscar (`ui/town-hud.ts`) e movimento em blocos de 32px (`world/grid-movement.ts`).

- [x] Menu contextual do botão direito + sussurro privado `/w` (2026-12-14, commit `111fae7`):
  - Menu contextual flutuante no Reino, Zonas e Interiores (`ui/context-menu.ts`, `styles/context-menu.css`, `world/town-context-menu.ts`) com clamping de bordas, navegação por teclado e ações contextuais para jogadores online, NPCs (com atalhos diretos para cada aba de serviço), portais, portas e chão; botão direito no combate preservado como Dash.
  - Sussurro privado real no servidor (`ws.ts`: `t: 'whisper'`, sanitizado e com rate-limit) e no chat (`/w <usuario> <msg>` em `ui/chat.ts`).

---

## Fase 3 — Estilo Drakantos: Movimento 360°, Mapas LDtk & Combate Tátil
**Status:** 🚧 Em andamento — Spec pai: [#1](https://github.com/BielRj-rj/masmorra/issues/1) ([docs/fases/fase-3/spec.md](fases/fase-3/spec.md)) · Sub-issues no GitHub (`#2`–`#10`)

**Objetivo:** Consolidar a identidade de ARPG de ação estilo *Drakantos* — movimento livre 360° com *corner sliding*, mapas editáveis no **LDtk** (usando *Tiny Tileset*), renderização em 6 camadas com lightmap 2D, combate tátil (mira dual desktop/mobile, input buffer, hitstop seletivo, Trauma² shake, Web Audio), IA com Combat Director + telegraphs de AoE e paridade mobile/tablet.

- [x] [#2](https://github.com/BielRj-rj/masmorra/issues/2) — [01: Movimento Livre 360° com Corner Sliding no Reino, Interiores e Zonas](fases/fase-3/issues/01-movimento-360-reino-e-spatial-hash.md) *(entregue 2026-12-14: `src/shared/spatial-hash.ts` zero-allocation, `town-colliders.ts`, `free-movement.ts`, overlay de debug `F3` e 7 testes headless)*
- [x] [#3](https://github.com/BielRj-rj/masmorra/issues/3) — [02: Movimento 360° em Combate + Mira Dual + Dash Direcional](fases/fase-3/issues/02-combate-360-mira-dual-e-dash.md) *(entregue 2026-12-14: `world/run-hero-movement.ts` (360° com deslize nas masmorras e no Mundo Aberto), `combat/hero-aim.ts` + `combat/aim-math.ts` (mira no cursor no desktop, auto-mira no touch, cartas passivas sempre automáticas), dash direcional, `stepFreeMovement` agora encosta no obstáculo antes de deslizar e não trava com entrada num eixo só, grade de 32px removida, mira com trava no monstro sob o cursor (clicar no corpo acerta, não só no pé) e 20 testes headless novos)*
- [ ] [#4](https://github.com/BielRj-rj/masmorra/issues/4) — [03: Tracer Bullet LDtk — Compilador + Interiores Editáveis (Taverna e Casa)](fases/fase-3/issues/03-pipeline-ldtk-e-interiores.md) *(frontier — desbloqueado)*
- [ ] [#5](https://github.com/BielRj-rj/masmorra/issues/5) — [04: Reino de Valdoria Editável no LDtk (Tiles + Entidades Animadas)](fases/fase-3/issues/04-reino-valdoria-ldtk.md) *(blocked by `#4`)*
- [ ] [#6](https://github.com/BielRj-rj/masmorra/issues/6) — [05: Renderização em 6 Camadas, Câmera Sem Pixel Swimming & Lightmap 2D](fases/fase-3/issues/05-render-6-camadas-e-lightmap.md) *(blocked by `#4`)*
- [ ] [#7](https://github.com/BielRj-rj/masmorra/issues/7) — [06: Combate Tátil — Input Buffer (120 ms), Dodge-Cancel, Hitstop Seletivo, Trauma² Shake & Pools Zero-GC](fases/fase-3/issues/06-combate-tatil-buffer-hitstop-pools.md) *(frontier — desbloqueado)*
- [x] [#8](https://github.com/BielRj-rj/masmorra/issues/8) — [07: Engine de Áudio Web Audio (SFX Procedurais + Controles no Menu de Pausa)](fases/fase-3/issues/07-engine-web-audio-sfx.md) *(entregue 2026-12-14: `audio/sound-engine.ts` com 16 vozes, cooldown 40 ms, pitch variation, fallback `.ogg`/`.mp3`, pause/resume em `visibilitychange`, controles no menu de pausa e 6 testes headless)*
- [ ] [#9](https://github.com/BielRj-rj/masmorra/issues/9) — [08: IA Tática — Combat Director (Tokens), Separação via Spatial Hash, Leashing & Telegraphs de Chefes](fases/fase-3/issues/08-ia-tatica-combat-director-e-telegraphs.md) *(blocked by `#6`)*
- [ ] [#10](https://github.com/BielRj-rj/masmorra/issues/10) — [09: Paridade Mobile/Tablet, Benchmark (200 Mobs) & ADR Canvas 2D vs PixiJS v8](fases/fase-3/issues/09-paridade-mobile-benchmark-e-adr-render.md) *(blocked by `#5`, `#6`, `#7`, `#9`)*

### Mecânicas de ARPG inspiradas em Path of Exile e Diablo

Pesquisa em [pesquisa/mecanicas-poe-diablo.md](pesquisa/mecanicas-poe-diablo.md). Issue-mãe [#15](https://github.com/BielRj-rj/masmorra/issues/15), que também guarda a lista das ideias para analisar depois.

- [x] [#16](https://github.com/BielRj-rj/masmorra/issues/16) — Mira por cursor: destaque do alvo, magnetismo e mira antecipada *(entregue 2026-12-14: anel dourado no pé + barra de vida do alvo (`render/aim-marker.ts`), ímã de 12 px em volta do sprite, mira antecipada por interceptação (0/24 → 24/24 acertos contra alvo andando de lado a 250 px), prioridade no touch chefe > elite > à frente > mais próximo com chevron; "atacar parado com Shift" saiu do escopo, Shift continua sendo dash)*
- [ ] [#17](https://github.com/BielRj-rj/masmorra/issues/17) — Monstros mágicos, raros e únicos com modificadores *(desbloqueado)*
- [ ] [#18](https://github.com/BielRj-rj/masmorra/issues/18) — Loot enxuto e legível: brilho e som por raridade + filtro simples *(desbloqueado)*
- [ ] [#19](https://github.com/BielRj-rj/masmorra/issues/19) — Dash vira esquiva: cargas, invulnerabilidade seletiva e cancelamento *(blocked by `#7`)*

### Contas, moderação e ferramentas de teste

- [x] [#20](https://github.com/BielRj-rj/masmorra/issues/20) — Cargos `player`/`mod`/`admin`, comandos no chat e auditoria *(entregue 2026-12-14: porta `AccountAuthority` + permissões em `src/server/permissions.ts`, prontas para o RBAC do `gvi_auth` ([ADR-0004](adr/0004-cargos-moderacao-e-porta-account-authority.md)); `/mute`, `/kick`, `/ban`, `/unban`, `/role`, `/announce`, `/audit`, `/tp`, `/god`, `/give` e `/ajuda`; banido não loga nem pega ticket do WebSocket; primeiro admin via `npm run set-role`)*
- [x] [#21](https://github.com/BielRj-rj/masmorra/issues/21) — Mundo 0: Limbo dos Portais (sandbox de testes para admins) *(entregue 2026-12-15 na branch `v2-hibrido`: comando `/limbo` validado por `debug.tools` + Portal 0 na Praça dos Portais em 2D e 2.5D, módulos isolados em `src/client/limbo/`, visual Vazio Arcano com grade 64/256 px, pista de movimento integrada ao `F3`, bonecos de treino com vida infinita e DPS/último golpe, invocador de monstros/elites/chefes dos Mundos 1–10, customizador de classe/subclasse/nível/skills/cartas/cooldowns, câmera lenta `0.25×–2×`, teste dos 12 SFX, painel HTML recolhível e isolamento total do save + 12 testes headless)*

---

## Fase Godot — Migração do Cliente 2.5D Híbrido para Godot 4.8 (`v3-godot`)
**Status:** 🚧 Em andamento — ADR: [ADR-0006](adr/0006-migracao-cliente-godot-4.md) · Spec pai: [#25](https://github.com/BielRj-rj/masmorra/issues/25) ([docs/fases/fase-godot/spec.md](fases/fase-godot/spec.md)) · Sub-issues (`#26`–`#30`)

**Objetivo:** Migrar o cliente para **Godot 4.8 Standard (GDScript + Forward+)** em `client-godot/` mantendo o servidor Node.js (`src/server/`) intacto, câmera padrão **26° HD-2D** (`26° / 34° / Ortho`) e começando de forma enxuta por **apenas 2 mapas: Lobby (Reino 2.5D) + Mundo 0 (Limbo)**.

- [x] [#26](https://github.com/BielRj-rj/masmorra/issues/26) — 01: Fundação `client-godot/` + Login/WebSocket Real + Lobby 2.5D + Mundo 0 (Limbo) *(entregue 2026-12-15 na `v3-godot`: autoloads `GameState` e `NetClient` falando `/api/login`, `/api/register`, `/api/ws-ticket` e `/ws?ticket=...`, cross-play de posição Web↔Godot, chat funcional, Lobby 2.5D com 5 classes/câmeras/Dia-Tarde-Noite/FPS `F2`, Mundo 0 com 2 bonecos de DPS 5s e invocador de monstros; validado com smoke headless + teste de integração real contra `localhost:8085`)*
- [x] Direção de Arte Hades Modular + Iluminação HD-2D + **Masmorra Sprite Studio** *(entregue 2026-12-15 na `v3-godot`: iluminação AgX/contraste quente-frio em `lighting_presets.gd`; comparador de 4 estilos `V`; Paper-Doll modular Hades `body_male`/`body_female` + 12 peças de gear + 4 VFX tintáveis + tela `character_creator.tscn` com Hexágono de Aura interativo e `SubViewport → Sprite3D` no Reino/Mundo 0; ferramenta local `npm run studio` em `ferramentas-arte/sprite-studio/` com 4 abas: Sprite Animator, Paper-Doll 17 camadas, Cena→Assets e 2D→3D PBR Relight WebGL + export direto para `client-godot/assets/studio/`)*
- [x] **Herói de Valdoria** no cliente Godot, primeiro personagem feito pelo Sprite Studio *(2026-12-15, `v3-godot`: andar e atacar em 4 direções, estilo padrão; recorte automático do Studio corrigido)*
- [ ] **Sprite Forge**: sprites fluidos a partir de 3D *(prova jogável em 2026-12-15: guerreiro com parado, corrida e combo de 3 golpes em 8 direções; faltam esquiva, dano, morte, outras classes e a aba no Studio)*
- [ ] **Direção de arte 3D**: escolher estilo e mundos para o jogo em 3D *(2026-12-15: Style Lab `client-godot/tools/style_lab/` + página `docs/visao/guia-3d/` com 9 estilos × 3 mundos (inclui "MMO clássico", chibi dos anos 2000), incluindo a cidade de hoje; armadura do herói exportada em peças `.glb` separadas e jogável no estilo "Peças", com guarda-roupa no Mundo 0 para vestir e tirar cada peça; **Model Studio** (`npm run model-studio`): modelo a partir de imagem (TripoSR local grátis ou Meshy pago), esqueleto e pesos automáticos no Blender, animações da biblioteca por ação, conjuntos com cor, e Bestiário no Mundo 0 que carrega esses modelos; 2026-12-16: corpos base jogáveis `chr_player_base_{m,f}.glb` (Hunyuan3D-2mv, 1,78 m e 1,66 m) cortados nos 6 slots modulares do doc de arquitetura com couro cabeludo, teste `verify_player_base`; viraram o herói padrão, com modo calmo/ataque na tecla R (espada nas costas ou na mão, combo de 3 golpes; teste `verify_combat_stance`) e movimento sem deslizar (passo e ritmo pela velocidade real, aceleração, corpo interpolado entre passos de física; teste `verify_locomotion`); 2026-12-16 tarde: bases refeitas na Tripo (masculina promovida), herói começa no Kimono do Guardião (trocado pela roupa do Camponês em 17/12), guarda-roupa do Mundo 0 e Criação de Personagem vestem a base com peças do Model Studio (conformadas à pele, cabelos Quaternius CC0 com cor trocável), estilos antigos fora do Mundo 0; teste `verify_wardrobe`; 2026-12-16 noite: elmos MakeHuman encaixados pelo oco que escondem o cabelo, dash/rolamento, reação a golpe e gestos de pegar/interagir na base (teste `verify_body_actions`), esqueletos KayKit CC0 com rig próprio no Bestiário, Aura Nen pela forma com cor escolhida pelo jogador (`NenAuraVfx`, teste `verify_aura`) e Model Studio no estilo Tripo/Meshy; esqueleto da base encaixado nas juntas reais do corpo (`limb_fit.py`) e kimono refeito sem rasgos, com a pele coberta removida (`CoveredSkin`); 2026-12-17: estilo escolhido para teste, "Estilizado Planar (PBR leve)": o herói jogável é um corpo só (Quaternius planar) com 5 trajes na tecla O (`PlayerBody.PLANAR_OUTFITS`, teste `verify_hero_outfits`), a troca de corpo na tecla B saiu, e a verificação de trajes (`ferramentas-arte/outfit-check/`: peças, testes, pele em cor chapada, comparativo e FPS) valida um traje novo de uma vez; guia em `docs/GUIA_TRAJES_PLANARES.md`; falta o corpo feminino planar, vestir as armaduras na base nova e a Armaria 3D modular ligada ao Hexágono)*
- [ ] [#27](https://github.com/BielRj-rj/masmorra/issues/27) — 02: Painel Dev do Mundo 0 (Limbo) — Câmera Lenta, Herói Sob Medida, Pista F3 e Áudio *(desbloqueado)*
- [x] [#28](https://github.com/BielRj-rj/masmorra/issues/28) — 03: Interações do Lobby — NPCs, Diálogos, Save Persistido e Mochila/Equipamentos *(entregue: `AccountSave` no formato do save Web via `GET /api/me`/`PUT /api/save`, 6 NPCs com balão, mochila `I`; testes `verify_account_save`, `verify_save_net`, `verify_lobby`)*
- [ ] [#29](https://github.com/BielRj-rj/masmorra/issues/29) — 04: Protótipo do Sistema de Aura (Hexágono + Habilidades Modulares + Pactos) no Mundo 0 *(parcialmente iniciado: Hexágono de 6 Auras 100/80/60/40% + Criador Modular + selo/aura/multiplicadores no Mundo 0; falta montador de habilidades + Pactos de Risco; blocked by `#27`)*
- [ ] [#30](https://github.com/BielRj-rj/masmorra/issues/30) — 05: Empacotamento PC (Windows `.exe` / Linux) + Controles Touch Mobile + CI Godot Headless *(desbloqueado)*

---

## Fase 4 — Multiplayer Autoritativo & Combate Sincronizado
**Status:** 📋 Planejada

**Objetivo:** Evoluir o multiplayer de "espelho de posição 6 Hz" para ARPG
online responsivo de verdade.

- [ ] Subir tickrate do servidor para `20–30 Hz` com simulação compartilhada de movimento/colisão (`src/shared/`)
- [ ] Implementar **Client-Side Prediction + Server Reconciliation** no jogador local
- [ ] Implementar **Entity Interpolation** (buffer ~100 ms) para jogadores remotos e monstros
- [ ] Migrar sincronização de posições para formato binário compacto / delta compression (ou adotar Colyseus v0.18)
- [ ] Implementar **Area of Interest (Spatial Hash Grid)** por zona/instância
- [ ] Sincronizar monstros, dano, skills, loot e dungeons em grupo no servidor (autoridade contra cheat)

---

## Fase 5 — Produção Online, Identidade (`gvi_auth`) & Escala
**Status:** 📋 Planejada

**Objetivo:** Preparar o jogo para abrir para público geral em VPS com segurança
de produção.

- [ ] Separar **Auth/Account Service** (usando o template `gvi_auth`: NestJS + Fastify + PostgreSQL + Argon2id + cookies `HttpOnly` + email verificado + 2FA/RBAC para GMs) do **Game Server** (WebSocket stateful)
- [ ] Migrar persistência de contas/personagens/clãs de `dados/banco.json` para PostgreSQL
- [ ] Deploy em VPS com TLS, monitoramento, backups automáticos e observabilidade

---

## Como Sincronizar Trabalho Entre os Sócios

1. Antes de começar a mexer: `git pull`, consulte `gh issue list --state open` e leia `CLAUDE.md` + a fase ativa aqui em `docs/FASES.md`.
2. **Centralização de quem faz o quê:** toda tarefa/ticket vive nas **GitHub Issues** de `BielRj-rj/masmorra` (ver [docs/agents/issue-tracker.md](agents/issue-tracker.md)). Antes de codar, faça *claim* (`gh issue edit <n> --add-assignee @me --add-label in-progress`) para os dois sócios (e agentes) nunca pegarem o mesmo ticket.
3. Antes de subir código: `npm run typecheck && npm test && npm run build`.
4. Ao concluir: comente o commit/PR e feche a issue no GitHub, marque o checkbox neste arquivo e atualize o resumo em `CLAUDE.md` no mesmo commit.
