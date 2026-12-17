# Registro de passagem (handoff)

> Pedido do Gabriel: ao terminar cada trabalho, atualizar este arquivo com o que foi feito e onde parou,
> pra qualquer outra conta/sessão do Claude continuar sem começar do zero.
> Leia também: CLAUDE.md, AGENTS.md, CONTEXT.md, docs/FASES.md e as Issues abertas.
>
> **Regra:** este arquivo cobre o trabalho de TODOS (Claude e o sócio). Ao atualizar, rode
> `git pull` e `git log` e registre também o que o sócio subiu desde a última atualização,
> pra quem chegar depois não ficar com uma visão desatualizada.

## Como trabalhar com o Gabriel
- Português simples, sem termos técnicos. Ele usa muito voz. Respostas curtas e diretas.
- Seguir o "Protocolo Obrigatório de Uso de Skills" do CLAUDE.md.
- Antes de qualquer trabalho: `git pull`, checar/criar a Issue no GitHub, marcar `in-progress` e assignee.
  (`gh issue list` não funciona; usar `gh api repos/BielRj-rj/masmorra/issues`.)
- Explicar cada passo de forma simples antes de mudanças grandes.
- Nunca editar `jogo/index.html` nem `server.js` na mão (são gerados por `npm run build`). Nunca apagar `jogo/lpc/`.
- Antes de push: `npm run typecheck`, `npm test`, `npm run build`.
- Sócio: VitorKaeZ (commits como "Vetto"). Ele também sobe código; sempre puxar antes.

## Servidor no PC do Gabriel
- Pasta: `C:\Users\HOME\Downloads\MasmorraServidor\MasmorraServidor` (roda `iniciar.bat`, se atualiza do GitHub a cada ~3 min).
- Link: ngrok (fixo) se `ngrok.exe` existir/instalado via `winget install ngrok.ngrok`; senão cai pro Cloudflare (link muda).
- O Windows Defender bloqueava o download do ngrok.zip; por isso o .bat não baixa mais o ngrok.

## O que o sócio (Vetto) subiu recentemente (até 14/12/2026)
- #20 servidor: papéis de conta (roles), moderação do chat e log de auditoria.
- #16 combate: destaque do alvo, "ímã" do cursor e mira com antecipação.
- #3 Fase 3: movimento 360° em combate, mira dupla com alvo no hover, dash direcional.
- #2/#8: movimento 360° na cidade com spatial hash, overlay de debug (F3) e motor de sons (Web Audio).
- Issues configuradas como quadro central do time; spec da Fase 3 e tickets #1–#10 publicados.
- Fase 2: cliente 100% em TypeScript (sem @ts-nocheck), arte Tiny Tileset integrada, menu de clique direito com sussurro.
- Issues abertas novas: #21 (Mundo 0: Limbo dos Portais, mundo de teste) e #15 (backlog ARPG estilo PoE/Diablo).

## Últimos trabalhos do Claude (14/12/2026)
- Issues #11–#14 fechadas: sprites nítidos (escala inteira), sem bolinhas brancas (retry infinito), sem linha na cabeça,
  link do túnel correto, `.bat` em CRLF, ngrok com verificação e fallback.

## Em discussão: migrar para 3D (estilo Tales of Pirates)
- Gabriel quer o visual 2.5D (câmera inclinada fixa, modelos 3D) e decidiu: **jogo instalado no PC**, depois talvez celular.
- Recomendação dada: **Godot 4** (grátis, o Claude consegue fazer quase tudo). Unity só se o sócio for fazer a maior parte.
  Distribuição: itch.io pra testes, Steam no lançamento. O servidor Node atual continua; só o cliente seria refeito.
- Ainda falta: o sócio opinar sobre a migração (é mudança grande).
- Protótipos (não mexem no jogo):
  - `prototipos/exemplo-threejs.html` — versão navegador (Three.js), robô CC0.
  - `prototipos/godot-2.5d/` — versão Godot com modelos Quaternius (ver LEIA-ME lá).
- Gabriel achou o resultado "cru". Motivos: animação provisória, chão/árvores feitos por código, sem props.
  Atualização 14/12 22h: exemplo Godot refeito com animações reais (UAL), props (Fantasy Props) e chão/caminho melhores; publicado no mesmo link do artefato do Claude. Ainda falta o Stylized Nature MegaKit. Próximo passo combinado: assim que ele baixar **Stylized Nature MegaKit** e **Fantasy Props MegaKit** (versões grátis)
  na pasta do servidor, montar um exemplo **para PC (.exe Windows, renderer Forward+)** com as animações reais
  da Universal Animation Library, vila cheia e luz caprichada, e mandar o zip pra ele testar.

## 14/12 23h — virada: 3D completo pausado, testar 2.5D HÍBRIDO
- Gabriel não gostou do 3D com modelos (Quaternius/Godot) e pediu pra esquecer o 3D por enquanto.
- O sócio escreveu uma proposta de design: sem classes fixas, "Aura" em hexágono de 6 estilos (eficiência 100/80/60/40%),
  habilidades montáveis (formato + efeito), "Pactos de Risco" e mundo aberto sandbox sem partes chatas; testar no Mundo 0 (#21).
- Gabriel pediu o jogo em **2.5D híbrido**: feito um teste separado (`prototipos/hibrido-2.5d/`), publicado como artefato
  "Masmorra — teste 2.5D híbrido". Aguardando a opinião dele e do sócio antes de abrir Issue e mexer no jogo.

## 14/12 23h30 — DECIDIDO: v2 = 2.5D híbrido + sistema de Aura/Sandbox do sócio (Issue #23)
- Gabriel aprovou mudar tudo: visual 2.5D híbrido + proposta do sócio, **tudo junto**.
- Decisões: sem classes (100% livre), estilo de Aura escolhido livremente, zonas de PvP já agora.
- Trabalho na branch **`v2-hibrido`** (a `main` continua sendo o jogo atual que o servidor do Gabriel baixa).
  Spec completa: `docs/fases/v2/spec.md` (na branch v2-hibrido).
- #6 e #10 do sócio mudam de rumo (renderização passa a ser Three.js) — avisado na #23.

## 14/12 23h50 — v2 começou (branch v2-hibrido)
- Feito: `src/client/render3d/town3d.ts` desenha o Reino em 2.5D por cima do canvas 2D (simulação continua a do 2D).
  Assets em `jogo/lpc/v2/` (tiles `t_*`, objetos `o_*`, `kit.json` com casas 3D). Clique no chão 3D via `ViewportCanvas._pick`.
  `localStorage.masmorra_visual='2d'` volta pro visual antigo. Testado com servidor local + Playwright (conta de teste local).
- Falta (ordem): interiores e zonas/mundo aberto em 2.5D → criação nova (arma + estilo de Aura) → habilidades montáveis
  e pactos → PvP → migração de saves → merge na main.

## 15/12 03h — v2: mundos/masmorras/Limbo em 2.5D (branch v2-hibrido, commit 02977c9)
- `src/client/render3d/combat3d.ts` + ganchos em `render/combat-scene.ts` (begin/end da camada de mundo e `captureCombatEntity`),
  `game/frame-loop.ts` (`renderCombat3D`), `combat/hero-aim.ts` (`view.pick`). ADR `docs/adr/0005-visual-25d-hibrido.md`.
- O sócio também está trabalhando na branch `v2-hibrido` (Limbo #21) — sempre `git pull` nela antes de mexer.
- Teste local: rodar o servidor com `DISABLE_AUTO_UPDATE=1` (senão o updater baixa a `main` por cima do build),
  conta admin via `node scripts/set-role.mjs <conta> admin --port 8099` e `/limbo` no chat.
- `GITHUB_BRANCH=v2-hibrido` faz o servidor se atualizar pela v2 (útil quando o Gabriel quiser testar no PC).
- Falta: interiores/zonas do Reino em 2.5D, paredes 3D das masmorras, otimização, e o sistema Aura/Pactos/PvP (spec v2).

## 15/12 03h40 — v2: mapas de zona em 2.5D (commit cda2441 na v2-hibrido)
- `src/client/render3d/hub3d.ts`; `DepthSortedDraw` ganhou `x` e `key` opcionais (top-layer.ts) e `zone-scene.ts` usa `let g`
  pra redirecionar cada desenho pro canvas do billboard.
- Já em 2.5D: Reino, mapas de zona, mundo aberto, masmorras e Limbo. Ainda 2D: interiores (room-scene).
- Próximo: interiores → paredes 3D das masmorras → otimização → sistema Aura/Pactos/PvP.

## 15/12 10h — v2: Reino 2.5D refeito fiel ao 2D + Ferraria com interior (commit 2762705 na v2-hibrido)
- Reclamação do Gabriel: lago no lugar errado (boneco travava), arena do Gruk e mercado sumidos, portais feios,
  prédios "de papelão" e dava pra ver dentro das casas, travamento ao entrar num reino.
- `town3d.ts` agora usa como chão o MESMO mapa 2D (`renderTownBackgroundArea` + lago/praça/arena) e o resto da arte
  original 2D vira billboard (`bake()`: mercado, arena, Kiro, portais animados, fonte, obelisco, moinho, postes…).
  Prédios 3D (`building(box)`) ocupam exatamente as caixas de colisão do 2D; paredes dos dois lados + interior escuro.
  Placas com nome (Taverna do Javali, Ferraria do Borin, Guilda, Pet Shop…). `ferramentas-arte/v2/build_kit.py` gera o kit.json.
- Borin mora dentro da Ferraria: porta `TOWN_DOORS.ferraria`, sala `ferraria` em `rooms.ts`, desenho em `room-scene.ts`,
  `NPC_HOMES` (town-layout) tira o NPC da rua e o tutorial aponta pra porta.
- Travamento: canvases de captura com `willReadFrequently` (evita leitura da GPU a cada frame), sombras 1024, pixel ratio ≤1.5.
- Falta: interiores em 2.5D, outras casas com interior (pedido do Gabriel: todos), paredes 3D das masmorras,
  sistema Aura/Pactos/PvP.

## 15/12 10h40 — v2: mundos voltaram pro 2D rápido (v2-hibrido)
- Gabriel: "nos mundos tá tudo travando, fps muito baixo". O 2.5D do combate (`combat3d.ts`) redesenha o chão inteiro e
  cada monstro em texturas a cada frame — pesado demais. `combat3DActive()` agora só liga com
  `localStorage.masmorra_combat3d='1'`; padrão = renderizador 2D (teste local: ~4 FPS → ~60 FPS).
- Reino continua 2.5D. Pra voltar o combate em 2.5D precisa reescrever: chão estático como textura única
  e monstros como sprites (sheets) em vez de capturar canvas por frame.

## 15/12 11h — v2: mais coisas em 3D, mochila no combate (v2-hibrido)
- Pedido do Gabriel (voz): bonecos pequenos, lentos, sem inventário no meio do mundo, pistola do arqueiro atirando flecha,
  mercado/arena "voando" (billboards 2D misturados com prédios 3D), barra de "Falar com" gigante.
- `town3d.ts`: mercado da Zara, arena do Gruk (portaria + anel de pedras + bonecos de treino), fonte, arco da Praça dos Portais,
  obelisco, postes, moinho (pás girando), poço, quadro de missões e acampamento do Kiro feitos em 3D. Ainda 2D: portais,
  navio, cais, espantalho, árvores (sprites do Tiny Tileset).
- Atores do Reino 2.5D ~56% maiores; zoom do combate até 1.9 (`viewport.ts`). Velocidades base +20% (`progression.ts`),
  Reino/zonas 215, interiores 175.
- Mochila no combate: botão `#bagbtn` 🎒 + tecla I → aba "Mochila" do menu de pausa; `game/midrun-equip.ts` troca o item e
  reescala os atributos da partida (proporção herói novo/velho, mantém bônus de cartas).
- Arqueiro com arma tier ≥3 (Pistola de Pederneira, Bacamarte Dourado) atira `bullet` em vez de flecha (`auto-abilities.ts`).
- Próximos pedidos: tela do Herói mais bonita (itens mostrando o que são; fundir só no Borin?), inimigos com ataques
  diferentes (orc ≠ esqueleto), sprites de itens que mudam a roupa do boneco.

## 15/12 12h15 — v2: otimização do Reino 2.5D + contador de FPS (Vetto, v2-hibrido)
- Diagnóstico (`diagnosing-bugs` + `performance-tuning`): a aba fechava no Reino 2.5D porque `Corner_Exterior_Brick`
  tinha 3.102 triângulos × ~165 peças (~511 mil tris), 56 materiais PBR duplicados e 3 renderers rodando juntos.
- `town3d.ts`, `town-scene.ts` e `frame-loop.ts`: pilar de tijolo de 12 tris mantendo a textura `MI_RockTrim`,
  deduplicação para 9 `MeshLambertMaterial` compartilhados, `InstancedMesh` espacial (32m) com `frustumCulled = true`
  para prédios/landmarks/árvores, sombra 1024, DPR ≤ 1.25 e skip do canvas 2D oculto (680k → 110k tris, 80 → 49 texturas).
- Adicionado seletor de câmera (`persp34` / `persp26` / `ortho`) e contador de FPS com detector de travadas (`F2`,
  `src/client/ui/fps-meter.ts` + testes unitários em `tests/client/fps-meter.test.ts`).
- **Decisão dos sócios:** após teste de protótipo em **Godot 4.8**, o cliente vai migrar para **Godot 4.8** em
  `client-godot/` na branch **`v3-godot`** (mantendo `src/server/` intacto e a Web atual congelada como referência).

## 15/12 12h25 — v3-godot: Fundação Godot 4.8 + Login/WS Real + Lobby + Mundo 0 (#25, #26)
- Criada a branch **`v3-godot`** com [ADR-0006](adr/0006-migracao-cliente-godot-4.md), spec em
  [docs/fases/fase-godot/spec.md](fases/fase-godot/spec.md) e Issues `#25` (pai) + `#26`–`#30` no GitHub.
- Escopo enxuto combinado pelos sócios: começar **apenas com 2 mapas (Lobby + Mundo 0)** para validar tudo rápido sem
  refazer todos os mundos legados de uma vez.
- **Entregue `#26` em `client-godot/` (Godot 4.8 Standard / GDScript + Forward+):**
  - `scripts/autoload/game_state.gd` e `net_client.gd`: conexão real ao servidor Node.js (`GET /api/ping`,
    `POST /api/login`, `POST /api/register`, `POST /api/ws-ticket` + `WebSocketPeer` em `/ws?ticket=...`),
    sincronizando posição cross-play Web ↔ Godot, jogadores online e chat (`/help`, `/limbo`).
  - `scenes/login.tscn`: login/registro real + botão **Entrar Offline (Lobby + Mundo 0)**.
  - `scenes/reino.tscn`: Lobby 2.5D com câmera padrão **26° HD-2D** (`26° / 34° / Ortho`), **Dia / Tarde / Noite**,
    contador de FPS (`F2`), 5 classes (`1`–`5`), jogadores remotos em tempo real e Portal 0 (`E`).
  - `scenes/mundo0.tscn`: Mundo 0 (Limbo dos Portais) com piso Vazio Arcano, **2 Bonecos de Treino com DPS 5s**,
    invocador rápido (`+ Slime`, `+ Esqueleto`, `+ Morcego`, `Limpar`) e retorno ao Lobby.
  - Validação: `--import`, smoke test nas 3 cenas (0 erros) e teste real `tests/verify_net.tscn` contra
    `http://localhost:8085` (ping → login → ws-ticket → WebSocket → players OK).
- **Como rodar na máquina do Gabriel:** instalar **Godot 4.8 Standard** (sem `.NET`), dar `git checkout v3-godot && git pull`,
  abrir `client-godot/project.godot` e apertar **F5** (o `iniciar.bat` do servidor continua igual).
- **Próximas issues desbloqueadas:** `#27` (painel dev Mundo 0), `#28` (NPCs/save/mochila no Lobby), `#30` (export `.exe` + touch + CI).

## 15/12 13h50 — v3-godot: Hades Modular Paper-Doll + Hexágono de Aura + Masmorra Sprite Studio (Vetto)
- **Direção de arte escolhida:** Estilo 4 (**Hades / Wakfu Stylized Action Fantasy**) com personagem modular genérico + acessórios/armaduras/armas + sistema de 6 Auras em Hexágono (`100% / 80% / 60% / 40%`).
- **Iluminação HD-2D corrigida (`client-godot/scripts/world/lighting_presets.gd`):** AgX tonemapping, contraste Sol quente vs Sombra fria, `Fill Light`, `glow_bloom = 0.0` (HDR-only), `FOG_MODE_DEPTH`, sombras 2-splits e sombras de contato; corrigido crash de projétil lambda via `scripts/actors/projectile.gd`.
- **Criação de Personagem Modular + Hexágono de Aura (`client-godot/`):**
  - Assets gerados e recortados em `client-godot/assets/hades/`: `body_male.png`, `body_female.png`, 12 peças em `gear/` (cabelos, capuz, elmo, 3 armaduras, capa, 4 armas) e 4 VFX tintáveis em `vfx/` (`hex_seal`, `aura_flames`, `slash_arc`, `impact_star`).
  - `scripts/data/aura_hexagon.gd`, `scripts/actors/modular_avatar.gd` (Paper-Doll 2D com empilhamento dinâmico de capa/arma/respiração), `scripts/ui/hexagon_picker.gd` (hexágono vetorial clicável) e `scenes/character_creator.tscn` (tela de 3 colunas).
  - `hero.gd` renderiza o `ModularAvatar` via `SubViewport` (`disable_3d = true`, `ALPHA_CUT_OPAQUE_PREPASS`) em 1 único `Sprite3D` + selo hexagonal rotativo no chão; ataques no Mundo 0 usam a arma e os multiplicadores/cor da Aura escolhida. Botão `🎨 Personagem & Aura` no HUD.
- **Masmorra Sprite Studio (`ferramentas-arte/sprite-studio/`, comando `npm run studio`, porta `8086`):**
  - Ferramenta web local zero-deps com suporte direto à API **Gemini / Nano Banana** (`GEMINI_API_KEY` via `.env` ou campo local — `.env` no `.gitignore`, nunca vai pro Git) + modo **100% Offline** com prompts copiáveis e importação direta da biblioteca `client-godot/assets/`.
  - 4 abas integradas: **(1) Sprite Animator (Sprite Hop)** (recorte BFS anti-halo, alinhamento de pés, Onion Skin, Squash/Bounce, export `.png` + `.json` + Godot `SpriteFrames .tres`), **(2) Paper-Doll 17 Camadas** (2 prompts Corpo+Rosto, preview respirando/piscando, export `layers.json`), **(3) Cena → Assets Jogáveis** (Gemini Vision + caixas manuais, inpaint de chão limpo, extração de props + `scene_layout.json`) e **(4) 2D → 3D PBR & Luz ao Vivo** (gerador Sobel instantâneo de Normal/Depth/Roughness + shader WebGL com luz 3D arrastável + export `StandardMaterial3D.tres`).
  - Exportação direta e isolada para `client-godot/assets/studio/<pack>/` + testes unitários em `tests/tools/sprite-studio-ops.test.ts` (117/117 testes verdes).




## 15/12 14h30 — Herói de Valdoria no Godot (branch v3-godot)
- Personagem gerado pelo Sprite Studio (andar e atacar, 4 direções × 4 quadros) e ligado no jogo como estilo "Herói" (tecla `V`).
- Corrigido no Studio: o recorte comia ~7% do sprite (calça escura sobre fundo azul). Agora a tolerância é automática,
  a franja do brilho vira transparência, "Manter posição da grade" evita tremor do corpo e o QC acusa recorte que come o sprite.
- Teste: `STUDIO_HERO_SHOTS=<pasta> godot --path client-godot res://tests/verify_studio_hero.tscn`.
- Falta: corrida de lado com passos mais variados (só há 2 poses diferentes), quadro próprio de parado, jogadores remotos com o
  herói novo e peças trocáveis (hoje a armadura faz parte do desenho).
- Não usar a chave de API da GVI; perguntar antes de qualquer geração paga.

## 15/12 15h — Sprite Forge, prova de sprites fluidos (branch v3-godot)
- Nova ferramenta em `ferramentas-arte/sprite-forge/` (ver README): anima um modelo 3D CC0 e exporta folhas de sprite. Custo zero.
- No jogo: estilo "Forja" (`V`), com 8 direções, combo de 3 golpes e dano no quadro do impacto. O estilo padrão não mudou.
- Teste: `FORGED_HERO_SHOTS=<pasta> godot --path client-godot res://tests/verify_forged_hero.tscn`.
- Falta decidir se vira o padrão; depois: esquiva, dano, morte, outras classes, mapa de relevo para a luz e aba no Sprite Studio.

## 15/12 15h40 — Códice de Estilos (guia para escolher estilo e tema)
- Página `docs/visao/guia-de-estilos/index.html` (abrir direto no navegador): 13 estilos (fundamentos, anime/cartoon,
  modernos como neon, flat e noir) e 12 temas (7 de fantasia; cyberpunk, synthwave, solarpunk, pós-apocalíptico e espacial),
  combinador estilo × tema e lista de favoritos com resumo para copiar. Sprites reais da Forja, gerados por
  `python3 ferramentas-arte/sprite-forge/style_guide.py` (cerca de 2 min).
- A Forja ganhou opções de estilo nas receitas (sombra macia, contorno, pixel art, chibi) e prévias WebP com `--preview-row`.
- Falta: o Vetto escolher estilo e tema; depois disso, produzir o herói final nesse caminho.

## 15/12 15h30 — Herói 3D ao vivo (estilo "3D") e Forja dentro do client-godot
- A Forja saiu de `ferramentas-arte/sprite-forge/` (lá ficaram README e `style_guide.py`) e foi para `client-godot/`
  (`tools/sprite_forge/`, `scripts/forge/`, `shaders/forge/`, `assets/forge3d/`), para jogo e Forja usarem os mesmos modelos.
- Estilo "3D" (`V` ou botão): o mesmo herói como modelo 3D, girando em 360°, capa simulada ao vivo (5 iterações) e rastro suavizado.
  O combo e os tempos de dano são os mesmos do estilo "Forja" (`HeroActionState`).
- Custo medido: a capa ao vivo leva cerca de 1,2 ms de CPU por quadro e por personagem; com muitos jogadores, simplificar ou desligar a capa nos remotos.

## 15/12 17h — Rumo ao 3D: armadura em peças e Mesa de Direção 3D (branch v3-godot)
- `export_raw.tscn` agora também separa o herói em `output/raw/<receita>_parts/`: `base.glb` (corpo animado), `armor_*.glb`
  (capuz, ombreira, braçadeiras, cintos, joelheiras, botas) e `weapon_sword.glb`. Todas na pose de repouso, com os mesmos 65 ossos.
- Style Lab (`client-godot/tools/style_lab/`): grava o mesmo momento de jogo em 8 estilos (realista, cel, anime, cartoon,
  low-poly, pixel 3D, pintado, noir) e 3 mundos (Valdoria, cidade de hoje de dia e à noite). Gerar tudo:
  `python3 ferramentas-arte/style-lab/build_guide.py` (cerca de 10 min). Página: `docs/visao/guia-3d/index.html`.
- Peças novas, todas CC0 e gratuitas, em `client-godot/assets/style_lab/`: Downtown City, Medieval Village (Quaternius)
  e quatro personagens com roupa atual (poly.pizza/Quaternius). Texturas reduzidas para 1024 px.
- Combinado com o Vetto: a ferramenta modular de 3D (Armaria) vai alimentar o Hexágono de Aura. Falta escolher o estilo na página
  e então construir: esqueleto padrão, catálogo de peças por espaço do hexágono, tela de montagem e modelo no Blender.
- Estilo novo "MMO clássico" (`classic_mmo`): chibi de cabeça grande, cor saturada com luz macia, sem contorno, sombra redonda
  no chão (sem sombras em tempo real) e câmera alta de 50°. Na linha dos MMOs 3D de 2005, como Tales of Pirates, sem copiar nenhum.

## 15/12 18h — Herói montado por peças + Guarda-roupa no Mundo 0 (branch v3-godot)
- Estilo novo "Peças" (`valdoria_pieces`, botão ou `V`): o herói é montado dos arquivos exportados em
  `client-godot/assets/hero3d/valdoria_warrior/` (`base.glb` animado e um `.glb` por peça), com os materiais originais.
  O `base.glb` é o corpo inteiro de roupa de baixo, cortado em regiões (`Body_Torso`, `Body_Feet`...); cada peça esconde só
  a pele que cobre (lista em `wardrobe.json`, lida por `HeroWardrobe`), então o herói nunca fica sem pé ou com buraco.
  Mesmo combo, capa e espada dos estilos "Forja" e "3D".
- Guarda-roupa no Mundo 0 (à esquerda do portal de volta): chegar perto e apertar `E` troca para o estilo "Peças", aproxima
  a câmera e abre o painel para vestir ou tirar a roupa (camisa, mangas e luvas, calça) e a armadura (capuz, ombreira,
  braçadeiras, cintos, joelheiras e botas), com a opção de girar
  o herói. O capuz esconde o cabelo. As peças escolhidas ficam salvas (`GameState.worn_pieces`).
- Código: `HeroWardrobe` (lista de peças), `CharacterRig.build_from_files` / `attach_piece`, `LiveHeroModel.wear`,
  `scripts/ui/wardrobe_panel.gd`. Teste: `client-godot/tests/verify_wardrobe.tscn`.
- Detalhe conhecido: o capuz do pacote original tem algumas manchas claras na textura do topo.

## 15/12 tarde — Model Studio: modelos 3D sem saber modelar (branch v3-godot, ainda sem commit)
- Ferramenta nova `npm run model-studio` (porta 8087, só no próprio PC), guia em `ferramentas-arte/model-studio/README.md`.
  Cinco abas: gerar modelo a partir de uma imagem, importar `.glb` e ligar ao esqueleto do herói (Blender sozinho),
  armaria do herói com cores, animações da biblioteca escolhidas por ação, e prévia em 5 estilos.
- Gerador a partir de imagem:
  - Local e grátis (TripoSR na placa de vídeo), instalado em `/mnt/Storage/masmorra-tools`, porque o disco principal está cheio.
  - Meshy, pago (~30 créditos por modelo). Só roda com a chave digitada na tela e a caixa de custo marcada.
- O Blender 4.5 LTS também fica em `/mnt/Storage/masmorra-tools`, com um atalho em `~/.local/opt/blender`.
- No jogo (Mundo 0):
  - **Bestiário** à direita do portal de volta: cada modelo salvo no Studio aparece num pedestal, tocando as ações escolhidas
    (`StudioCreature`, `StudioBestiary`; teste `client-godot/tests/verify_bestiary.tscn`).
  - O guarda-roupa ganhou "Conjuntos do Model Studio", que aplica as peças e as cores
    (`LiveHeroModel.tint`, `GameState.piece_tints`).
- Depois:
  - **Aba Ângulos:** a partir da frente, gera pose T e costas e lados. Grátis com InstantMesh ou com o prompt para o app do Gemini; pago com o Gemini direto.
  - **TRELLIS grátis multi-ângulo** (Hugging Face, como no projeto do cardápio).
  - **Pagos prontos:** Meshy, Tripo, Hunyuan3D, Rodin e Tripo P1.
  - **Ajuste do esqueleto para cabeçudos**, mais animação só por rotação (`RotationOnlyRetarget`).
  - **Esqueleto 3D:** é o primeiro monstro que usa modelo do Studio no lugar do sprite (`Enemy.STUDIO_MODELS`). Foi gerado no TRELLIS a partir de uma imagem genérica de esqueleto fofo, com 4 ângulos.
  - **Ficha técnica do esqueleto** (skill `build-rigged-game-assets`): `assets/model_studio/models/esqueleto/asset-manifest.json`,
    com o cartão `card.png`. Para conferir: `python3 .agents/skills/build-rigged-game-assets/scripts/validate_asset_manifest.py <ficha> --root .`.
    - O `verify_bestiary` confere a ficha contra o jogo: as 5 ações (parado, andar, ataque, dano, morte), os sockets e as durações.
    - A janela do golpe foi medida no clipe: o pico da mão fica em 0,48 s, dentro da janela de 0,35 a 0,60 s.
    - A morte agora toca no jogo: o corpo cai, fica parado no chão e some (`Enemy._die`, `StudioCreature.FINAL_ACTIONS`).
    - Ainda falta:
      - o ataque causar dano de verdade no herói;
      - um controle de estado de combate no Studio;
      - gerar de novo em pose T;
      - confirmar a licença da imagem de referência.
  - **Pose padrão:** a pose T é o padrão em todo o Studio (aba Ângulos, prompts e predefinições); a pose A é opcional.
    O auto-rig aceita as duas.
  - **Botão "Custos dos serviços"** no topo do Studio: tabela com o preço de cada serviço grátis e pago, montada do catálogo do servidor.
  - **TRELLIS.2:** o Space passou a exigir alvo de redução de pelo menos 100 mil triângulos; o Studio manda 100 mil e o Blender reduz depois.
- Documentos de referência 3D trazidos dos PDFs da equipe:
  - `docs/BIBLIA_ESTILO_3D.md`;
  - `docs/ARQUITETURA_PERSONAGEM_MODULAR.md`;
  - `docs/GUIA_PROMPTS_3D.md`.
  O CLAUDE.md aponta para os três.
- Modelo de exemplo `assets/model_studio/models/punk_teste/` (personagem CC0 da biblioteca, ligado ao esqueleto pelo Studio)
  e conjunto `outfits/patrulheiro.json`.

## 16/12 — Corpos base jogáveis no padrão dos docs (branch v3-godot, ainda sem commit)
- Os corpos MakeHuman foram trocados por corpos novos, um masculino e um feminino:
  - referência de 3 ângulos feita no Nano Banana (Gemini);
  - modelo 3D feito no Hunyuan3D-2mv, rodando no Google Colab (T4 com RAM alta);
  - esqueleto UAL e pesos ligados pelo Model Studio.
- Exigências do Colab: Python 3.13 com `transformers==4.49.0`, `diffusers==0.32.2` e `huggingface_hub==0.29.3`.
  A geração roda num subprocesso. Na T4 padrão (12,7 GB) a memória acaba; é preciso a RAM alta.
- Licença: Tencent Hunyuan 3D 2.0 Community License. Ela não vale na UE, no Reino Unido nem na Coreia do Sul; revisar antes de vender o jogo.
- **Modular, como pede o `docs/ARQUITETURA_PERSONAGEM_MODULAR.md`:**
  - cada corpo vem cortado em `Slot_Head`, `Slot_Hair`, `Slot_Torso`, `Slot_Hands`, `Slot_Legs` e `Slot_Feet`, sobre um só esqueleto;
  - tem couro cabeludo debaixo do cabelo, para o capacete não deixar buraco;
  - script `ferramentas-arte/model-studio/blender/split_body_slots.py`, chamado pelo botão "Base" do Model Studio.
- Números:
  - masculino: 1,78 m, 19.276 triângulos;
  - feminino: 1,66 m, 19.648 triângulos;
  - textura 2048;
  - ações: parado, andar, correr, atacar, dano, esquiva e morte.
- Onde ficam os arquivos:
  - corpos: `client-godot/assets/characters/player/chr_player_base_{m,f}.glb`;
  - cópias usadas pelo jogo: `assets/model_studio/models/heroi_{masculino,feminino}/`, cada uma com a ficha `asset-manifest.json`;
  - backup dos MakeHuman: `/mnt/Storage/masmorra-tools/backup-player-base-makehuman/`.
- Teste novo: `client-godot/tests/verify_player_base.tscn`. Ele confere esqueleto, slots, triângulos, altura, pivô, couro cabeludo, ações e as fotos de QA a 50°.
- Testes rodados e todos passaram: `verify_player_base`, `verify_bestiary`, `verify_wardrobe` e `verify_forged_hero`, mais `npm run typecheck` e `npm test`.
- **Corpo novo é o herói padrão** (estilo `base_3d`, pacote "Semi-Realista Modular" na Criação). Quem já tinha save
  passa uma vez para ele (`GameState.SETTINGS_VERSION = 2`); dá para trocar de estilo depois com `V`.
- **Modo calmo e modo ataque** (tecla `R`, `PlayerBody` em `client-godot/scripts/actors/player_body.gd`):
  - calmo: espada nas costas (`BoneAttachment3D` no `spine_03`), sem ataques; clicar mostra "Aperte R para puxar a arma";
  - ataque: puxa a espada para a mão (`hand_r`), fica em guarda (`Sword_Idle`) e ataca num combo de 3 golpes
    (`Sword_Regular_A`, `Sword_Regular_B`, `Sword_Attack`);
  - o dano cai no instante do golpe (`impactAt`, medido no pico de velocidade da lâmina), não no clique;
  - a biblioteca não tem animação de sacar espada: usamos o começo do `OverhandThrow` (mão vai às costas) e a espada
    desliza entre costas e mão (`weaponGlide`), sem pular;
  - o HUD mostra o modo atual; o Model Studio grava essas ações em todo corpo promovido a "Base".
- Ao fechar o guarda-roupa do Mundo 0, o herói volta ao estilo que estava jogando.
- **Movimento sem deslizar** (o herói andava a 6,8 u/s tocando a caminhada, feita para ~1,2 u/s):
  - o corpo usa a escala do mundo dos outros heróis 3D (1,28, `ForgedAnimator.PIXEL_SCALE`);
  - o passo (andar, correr, disparar) é escolhido pela velocidade real, e o ritmo da animação é ajustado a ela
    (`groundSpeed` no `meta.json`, medido no pé de apoio; sem medida, usa a altura do corpo);
  - acelera e freia em ~0,1 s; fica parado enquanto golpeia (estilo Diablo/PoE); o dash cancela o golpe;
  - corpo e câmera são desenhados entre os passos de física (`hero.visual_position()`), porque a tela desenha
    mais de 60 quadros por segundo e o corpo andava aos trancos;
  - teste `client-godot/tests/verify_locomotion.tscn`: o pé de apoio desliza 2–3% da velocidade (antes, ~80%).
- Falta no movimento: camada só do tronco para sacar/guardar a arma andando (hoje os pés deslizam ~0,3 s) e animações
  de início, parada e virada.
- Teste novo: `client-godot/tests/verify_combat_stance.tscn` (`STANCE_BODY=female` para o corpo feminino).
- **Arsenal no Mundo 0 + 4 armas 3D** (`WeaponRack`, `WeaponModel`, `WeaponKits` em `scripts/world/weapon_rack.gd`, `scripts/actors/weapon_model.gd`, `scripts/data/weapon_kits.gd`):
  - Estante "Arsenal" à esquerda dos bonecos de treino (`Vector3(-10.5, 0, -7.0)`), exibindo todas as 4 armas (`Espada Rúnica`, `Cajado de Cristal`, `Arco Composto` e `Adagas Gêmeas`); chegar perto e apertar **`E`** equipa na hora (e salva no `GameState`), com a arma atual marcada em verde `(em uso)` e mostrada no HUD.
  - Cada arma tem modelo 3D próprio, posição guardada (`spine_03` nas costas ou `spine_01` cruzadas na lombar para as Adagas Gêmeas), pose de guarda (`combat_idle` / `staff_idle` / `bow_idle`) e golpes/projéteis próprios (`Sword` combo 3 golpes, `Adagas` jab+cross nas duas mãos, `Cajado` e `Arco` disparando projéteis).
  - Teste novo: `client-godot/tests/verify_armory.tscn` (`ARMORY: OK`, 48 checagens) + `verify_combat_stance.tscn` (`COMBAT STANCE: OK`).
- Falta:
  - tintas de pele e cabelo por slot;
  - trocar slots na Criação de Personagem;
  - as roupas e armaduras de cada slot;
  - refazer o esqueleto monstro em pose T.

## 16/12 02h10 — Servidor do Gabriel segue a v3-godot (Claude)
- `ramo.txt` no PC do Gabriel trocado de `v2-hibrido` para `v3-godot` (vale no próximo `iniciar.bat`).
- Conferido: `server.js` e `jogo/index.html` do PC já eram idênticos aos da `v3-godot` (servidor e web não mudaram desde a v2).

## 16/12 12h30 — Masmorra Model Studio PRO (Fábrica 3D R$ 0) + Padrão AAA Base Careca + Catálogo VFX & Animações (Vetto)
- **Model Studio PRO (`ferramentas-arte/model-studio/`, `npm run model-studio`, porta 8087):**
  - **Aba 1 (Recortador Automático de Turnaround R$ 0):** `public/sheet-splitter.js` remove fundo por BFS anti-halo, recorta 3–4 vistas alinhadas em 1024×1024 e exporta `.zip` puro JS pronto para o Google Colab. Prompts oficiais atualizados para **Base Jogável 100% Careca (palmas abertas / 5 dedos separados)**, Monstro e Roupa/Cabelo isolado.
  - **Aba 2 (Hunyuan3D-2mv R$ 0):** adicionado provedor grátis `tencent/Hunyuan3D-2mv` multi-view em `hugging_face_providers.mjs` + notebook pronto `colab/masmorra_hunyuan3d_2mv.ipynb` (Octree 384³, 45 passos, textura multi-view em subprocessos separados, sem FaceReducer prematuro).
  - **Blender Alta Definição (`blender/process_model.py`, `split_body_slots.py`, `render_card.py`, `fit_wearable.py`):**
    - `process_model.py` protege geometria de **Rosto, Mãos/Dedos e Tórax** na decimação e assa **Normal Map 2K** (alta → baixa) no `.glb`.
    - `split_body_slots.py` detecta `bald_base` automaticamente (sem cortar sobrancelha/inventar calota) e grava **5 Shape Keys nativos** (`Muscular`, `Slim`, `BroadShoulders`, `JawStrong`, `Cheekbones`) para sliders de customização na Godot.
    - `render_card.py` renderiza `card.png` transparente em estúdio; `fit_wearable.py` alinha qualquer `.glb` de roupa/cabelo ao slot e transfere pesos dos 65 ossos UAL (`0` vértices soltos) via `POST /api/wearables`.
  - **Aba 3 (QA & Biblioteca) + Aba 4 (Modular/Roupas) + Viewport Fluido:** semáforo QA da Bíblia 3D (`qa.mjs`), Publicar QA 1-clique (`card.png` + `asset-manifest.json`), Renomear/Excluir, inspetor de slots + sliders de Shape Keys ao vivo, transições suaves (`crossFadeTo`), timeline scrubber, Play/Pause (`Espaço`), botões rápidos de ação, câmeras (`Frente/Rosto/Lado/Costas/Iso 50°/3/4`), Malha e Ossos, e Auto-preencher ações (Herói/Monstro).
- **Documentação & Catálogo R$ 0:**
  - `docs/CATALOGO_ASSETS_GRATIS_VFX_ANIMACOES.md` (VFX/partículas/projéteis CC0/MIT + animações 3D CC0/MIT/Mixamo/Kevin Iglesias + regras de licença e retargeting Godot 4.8).
  - `docs/BIBLIA_ESTILO_3D.md`, `docs/ARQUITETURA_PERSONAGEM_MODULAR.md` e `CLAUDE.md` atualizados com o padrão de mercado (bases jogáveis 100% carecas + palmas abertas + 5 Shape Keys + Normal Map 2K).
- **Verificação:** `npm run typecheck` (0 erros), `npm test` (18/18 arquivos, 130/130 testes incluindo `tests/tools/model-studio.test.ts`), Blender 4.5 testado em `split_body_slots.py`, `render_card.py` e `fit_wearable.py`, e verificação visual no browser sem erros de console.

## 16/12 14h30 — #28 Lobby: save da conta, NPCs com diálogo e Mochila (Claude, branch v3-godot)
- **Save da conta igual ao Web** (`scripts/data/account_save.gd`, `AccountSave`): lê e grava o mesmo JSON do cliente Web
  (`chars`, `lastCls`, `cl[classe].inv/eq/xp`), preserva tudo que o Godot não usa e guarda o que é só dele em `save.godot`
  (posição no Lobby em pixels do mapa 2D, `godot.pos`). Nomes, raridades e atributos dos itens portados de `items.ts`
  (`scripts/data/item_catalog.gd`, `ItemCatalog`).
- **Sincronização** (`GameState`): login aplica o save da conta; trocar classe, andar no Lobby ou equipar marca o save, que vai
  junto ~1,5 s depois por `PUT /api/save` (`NetClient.push_save`); ao sair da cena, deslogar ou fechar a janela ele é enviado
  na hora (`set_auto_accept_quit(false)` + espera de até 3 s). `NetClient.fetch_me()` faz `GET /api/me`.
  Offline o save fica em `user://offline_save.json`. Conta nova começa na classe escolhida no login; conta existente, na
  última classe jogada (Web ou Godot).
- **NPCs da praça** (`scripts/data/town_npc_catalog.gd`, `scripts/world/town_npc.gd`): Rei Aldric, Borin, Zara, Mestre Orin,
  Capitão Tor e Gruk, com as falas do Web, sprites LPC (`assets/sprites/npcs/`) e colisão; viram para o herói.
  Chegando perto: aviso + botão "💬 Falar com …" (mouse/toque) ou `E`. Balão (`scripts/ui/dialogue_panel.gd`):
  Próximo/Tchau com E, Enter ou Espaço; Esc fecha; fecha sozinho se o herói se afastar.
- **Mochila `I`** (`scripts/ui/inventory_panel.gd`, também no botão "🎒 Mochila (I)" e no Mundo 0): 3 espaços equipados e
  os itens da classe, melhores primeiro, com raridade escrita (não só cor) e atributos; "Equipar" salva na conta.
- Testes novos: `tests/verify_account_save.tscn` (formato Web, ida e volta), `tests/verify_save_net.tscn` (conta real contra
  `PORT=8085 DISABLE_AUTO_UPDATE=1 DISABLE_TUNNEL_WATCHER=1 node server.js`), `tests/verify_lobby.tscn` (NPCs, balão, mochila
  e reabrir o Lobby com classe/posição/arma salvas; fotos com `LOBBY_SHOTS=<pasta>`). Todos OK; `npm run typecheck`,
  `npm test` (130) e `npm run build` OK.
- Observação: aqui (sem placa de vídeo, `--rendering-driver opengl3` no Xvfb) `verify_player_base`, `verify_combat_stance` e
  `verify_armory` já falhavam antes desta mudança (mesmas falhas com o código da 4b8e1a3); rodar no PC com GPU.
- Falta: comprar/vender com a Zara e forja com o Borin no Godot, missões dos NPCs, e itens ganhos no Mundo 0.

## 17/12 madrugada — Base realista com as proporções do Quaternius, rig do próprio Quaternius e packs CC0 (Claude, branch v3-godot)
- **Nova base masculina jogável:** corpo Tripo P2 (US$ 1,30, aprovado) gerado das vistas do Quaternius original, depois Gemini fotorrealista.
  - Fica em `model_studio/models/base_careca_masculina_quaternius`, promovida a `chr_player_base_m.glb` e `heroi_masculino`.
  - Tem 1,78 m e 18 mil triângulos.
  - Backup da base anterior e das roupas: `/mnt/Storage/masmorra-tools/backups/base_m_20261217_0014`.
- **Rig por template (`blender/template_bind.py`, `rigTemplate=quaternius_male`):** usa esqueleto e pesos do Quaternius em vez do auto-rig.
  - Corrigiu os dedos esticados e o cotovelo torto.
  - As regras estão na Bíblia de Estilo, seção 7, item 6.
- **Medição por área no auto-rig (`process_model.py`):** pescoço e queda do braço agora são medidos por área. Antes a malha esparsa da Tripo encolhia o esqueleto.
- **Reajuste das roupas (`POST /api/wearables/refit?gender=m`):** roda sozinho ao promover uma base.
  - Cada peça guarda o primeiro encaixe em `wearables/.sources/fitted/` e reajusta a partir dele.
  - Camponês e Patrulheiro foram refeitos direto do pack Quaternius, em modo `rig`.
- **Model Studio:** carrega `model-studio/.env` (`TRIPO_API_KEY`, ignorado pelo git).
  - Ganhou 6 modelos Quaternius para comparação: corpos masculino e feminino, Camponês(a) e Patrulheiro(a).
- **Packs baixados (só versões Standard grátis) em `/mnt/Storage/masmorra-tools/cc0-packs/`:**
  - Quaternius (CC0): Universal Base Characters, UAL2, Modular Character Outfits Fantasy, Fantasy Races, Bestiary Dungeon Monsters.
  - polyyai (CC0): 25 arcos, com versão low.
  - CGTrader "Ultimate Medieval Fantasy Character Pack" (Royalty Free): vieram o leão com rig e os modelos sem rig. Faltam `DwarfRIGGED`, `knightRIGGED`, `stoneRIGGED` e o README (o Chrome bloqueou downloads em sequência; baixar à mão).
- **Roupas do pack Modular Outfits no guarda-roupa, com a gola corrigida:**
  - Camponês e Patrulheiro (masculino, 7 peças) e Camponesa e Patrulheira (feminino, 7 peças). O pack só tem esses dois trajes por gênero: os "54 arquivos" são as mesmas peças soltas, montadas e em versão antiga.
  - `sourceBody` em `POST /api/wearables` (`blender/body_difference.py`): a roupa segue a diferença entre os corpos. Regra na Bíblia, seção 7, item 6.
  - `CoveredSkin` (Godot): esconde a pele que atravessa o pano e não apaga mais o antebraço e o decote quando o torso está quase todo coberto.
  - O Model Studio roda como serviço: `systemctl --user status masmorra-model-studio`.
- **Testes Godot OK:** `player_base`, `wardrobe`, `body_actions`, `combat_stance`, `armory`.
- **Falta:**
  - Camponesa rasgada na base feminina antiga (corpo muito diferente do Quaternius, até 7 cm); refazer a base feminina pelo mesmo fluxo e promover reajusta as peças sozinho.
  - Mangas do kimono rasgadas (gerar o kimono de novo vestido na base nova).
  - Mancha na textura do dorso da mão.
  - Máscara de íris para trocar a cor dos olhos.

## 16/12 noite — Elmos, animações UAL paradas e esqueletos KayKit no Bestiário (Claude, branch v3-godot)
- **Elmos (MakeHuman, slot Head):**
  - Entraram **Elmo do Guerreiro** (CC-0) e **Elmo de Batalha** (CC-BY, crédito culturalibre), com créditos em `client-godot/assets/characters/wearables/CREDITS.md`.
  - O Elmo Caveira ficou de fora: a textura é recortada por transparência e parece renda.
  - `fit_wearable.py`: elmo com oco encaixa **pelo lado de dentro** (`find_head_cavity`: largura interna ×1,04 do crânio, teto interno na coroa), então chifres e cristas não encolhem o elmo.
  - O JSON da peça ganhou `hidesWornSlots`: o elmo esconde o cabelo vestido e o cabelo volta ao tirar o elmo (`PlayerBody._update_hidden_slots`).
- **Animações UAL que estavam paradas** (padrão do Model Studio, `PLAYER_STANCE_ACTIONS`; a base masculina foi re-promovida):
  - `dash` (Sword_Dash, em guarda) e `dodge` (Roll ×1,8, relaxado) no Espaço;
  - `hit` / `hit_head` / `knockback`: o herói recua quando o golpe **mostrado** de um monstro chega (ainda sem dano); monstros de 2 m ou mais derrubam;
  - `pick_up` (PickUp_Table) ao pegar arma no arsenal e `interact` ao abrir o guarda-roupa. Os gestos só tocam fora de guarda e andar os encerra;
  - teste novo `tests/verify_body_actions.tscn`.
- **Monstros CC0 no Bestiário:**
  - KayKit Skeletons (Kay Lousberg, CC0): Lacaio, Guerreiro, Mago e Ladino, com rig próprio e os clipes do pacote Rig_Medium;
  - nova etapa no Model Studio: `POST /api/models?...&animationPack=kaykit_rig_medium` (`merge_animation_packs` em `process_model.py`, pacotes em `ferramentas-arte/model-studio/animation_packs/`);
  - o Bestiário mostra os monstros primeiro (`StudioBestiary.showcase_order`);
  - **atenção ao estilo:** os KayKit são chibi (cabeção), fora da Bíblia semi-realista; servem de teste e de bestiário, não de monstro final;
  - Lacaio e Ladino têm ~5,3k tris, um pouco acima do teto de monstro comum (5k);
  - o pacote Quaternius Ultimate Monsters veio vazio no download.
- **Model Studio:** o sub-agente redesenhou a interface no estilo Tripo/Meshy (skills impeccable + emil-design-eng): painel de geração à esquerda com custo antes de gerar, viewport grande com Textura/Argila/Malha/Normais, trilha Rig → Otimizar → Animar → Vestir → QA no topo, fila e biblioteca com miniaturas à direita. Novos módulos em `public/` (`dom.js`, `job-queue.js`, `thumbnails.js`, `bible-prompts.js`). Ele parou no limite de uso antes do relatório final; a página abre sem erro no console, mas falta revisar a versão estreita/mobile.
- **Aura Nen refeita (pedido do Vetto: a aura não se mostra pela cor):**
  - a cor saiu dos tipos e virou escolha do jogador (`avatar_config.aura_color`, paleta `AuraHex.AURA_COLORS` + "Outra cor…" na Criação de Personagem); o hexágono ficou neutro e desenha na cor do jogador;
  - `scripts/vfx/nen_aura_vfx.gd` (`NenAuraVfx`): névoa comum + assinatura por tipo (chamas, pulsos, raios, órbitas, anéis de invocação, explosões) com texturas Kenney CC0; segue o quadril; Ten no modo calmo, Ren com a arma na mão;
  - saiu o selo vermelho do chão do herói 3D; o contorno no corpo ficou sutil e só em Ren;
  - golpes e projéteis usam a cor do jogador;
  - teste novo `tests/verify_aura.tscn` (`AURA_SHOTS=<dir>` tira uma foto por tipo).
- **Testes Godot OK:** body_actions, wardrobe (com elmo), combat_stance, armory, bestiary, forged_hero, studio_hero, player_base. Uma vez, com janela, o `bestiary` falhou em "the skeleton attacks next to the hero (walk)"; passou ao repetir (timing).
- **Pendente:** consertar o rig para armaduras (juntas ajustadas ao corpo) e os cabelos do HF quando a cota ZeroGPU renovar.

## 16/12 tarde — Bases Tripo, kimono inicial, guarda-roupa da base, cabelos com cor e pipeline de roupas automático (Claude, branch v3-godot)
- **Bases Tripo:** masculina (US$ 1,30) promovida a `chr_player_base_m.glb` (18k tris, 2K, 65 ossos, careca com `Slot_Hair` = capa de pele). A feminina (US$ 1,30) está em `model_studio/models/base_careca_feminina_tripo/` e **ainda não foi promovida**.
- **Model Studio (`ferramentas-arte/model-studio/`)**, tudo automático:
  - preços Tripo por categoria (`tripo_pricing.mjs`) e geração no orçamento da Bíblia; teto de textura por categoria em `process_model.py`; correção de vazamento de peso do braço na pose A;
  - roupa completa: `POST /api/outfits` → `extract_outfit_slots.py`, que tira a pele e o rosto do corpo gerado e junta gola e punho ao Torso;
  - `fit_wearable.py`:
    - **conform**: a peça é empurrada para fora da pele;
    - **encaixe no crânio** para Hair/Head;
    - **teto de textura** por slot;
    - limpa shape keys e a "Icosphere";
    - **corrige a escala do pai**: antes, toda peça encolhia 2,7% e afundava ~4 cm nos ombros.
  - O JSON da peça ganhou `hidesBaseSlots`: só o cabelo esconde a capa de pele.
- **Godot:**
  - `BodyWardrobe` (catálogo de `assets/characters/wearables/`); `PlayerBody.wear/dress/set_hair_color`; `shaders/hair_tint.gdshader`;
  - o herói começa no **Kimono do Guardião** (`GameState.worn_wearables`, settings v3);
  - o guarda-roupa do Mundo 0 veste a base jogável (uma peça por slot);
  - o Mundo 0 não oferece mais os estilos antigos (sem botões de estilo e sem a tecla V); o Lobby ainda tem;
  - o criador de personagem mostra a base vestida, com Cabelo/Cor/Roupa inicial vindos do Model Studio; o pacote Quaternius saiu das opções.
- **Peças:** Kimono do Guardião (Torso/Legs/Feet, Colab grátis) e 4 cabelos Quaternius CC0 (Raspado, Repartido, Longo, Coque), tudo para a base masculina.
- **Testes:**
  - `npm run typecheck` 0 erros; `npm test` 136/136;
  - Godot OK: wardrobe (reescrito, com cabelo e cor), combat_stance, armory, bestiary, forged_hero, studio_hero, player_base;
  - **`verify_locomotion` trava no headless** depois de "run plays at 1.03x" (já travava antes destas mudanças; investigar o `await RenderingServer.frame_pre_draw`).
- **Pendente:**
  - **armadura Valdoria/Quaternius não encaixa**: o esqueleto da base é o molde UAL só escalado (juntas não ajustadas ao corpo de 1,78 m), então nem retarget por osso nem escala uniforme servem. Caminhos: ajustar as juntas no auto-rig (mexe nas animações) ou deformar corpo→corpo;
  - os 3 cabelos de referência do Gemini (`~/Downloads/masmorra_hair/`) esperam a cota ZeroGPU do Hugging Face renovar (esgotou hoje);
  - pacotes baixados (sem relatório final) em `/mnt/Storage/masmorra-tools/scratch-packs/armor_packs/` (biomas em `biome_packs/`);
  - runtime do Colab ainda ligado.

## 16/12 noite (2) — Esqueleto encaixado no corpo, kimono sem rasgos e botão da Criação de Personagem (Claude, branch v3-godot)
- **Criação de Personagem:** os botões de confirmar ("Testar direto no Mundo 0" e "Entrar no Reino") tinham saído da tela (o seletor de cor da aura alongou a coluna). A coluna do Hexágono agora rola, como a do meio.
- **Auto-rig com juntas reais** (`ferramentas-arte/model-studio/blender/limb_fit.py`, chamado pelo `autorig` do `process_model.py`): acha na malha ponta dos dedos, cotovelo, punho, joelho e tornozelo, alinha e move as juntas antes dos pesos e depois endireita na pose T com o comprimento de cada segmento do corpo (pernas mantêm o total). Corrigiu mão 10 cm fora dos ossos (dedos "quebrados", braço torto) e pernas abertas. Base masculina refeita pelo endpoint (`/api/models` com `yaw=90`, a fonte Tripo vem de lado) e promovida (`/api/player-base`).
- **Kimono refeito** (`/api/outfits` com `.sources/kimono_do_guardiao_outfit/source.glb`), com regras novas no corte (`extract_outfit_slots.py`): mãos geradas saem pelo peso, pele só sai em manchas grandes (as pequenas são repintadas com o tecido vizinho), pescoço e garganta gerados saem (era a "barba"). `fit_wearable.py`: tecido dupla face e roupa de corpo nunca segue o osso `Head`. Pernas/pés de roupa completa escondem `Slot_Legs`/`Slot_Feet` (`OUTFIT_REPLACES_BASE` no `server.mjs`).
- **`CoveredSkin`** (`client-godot/scripts/actors/covered_skin.gd`, usado pelo `PlayerBody`): tira a pele da base coberta pela roupa (e esconde a parte inteira se 80%+ coberta), então a pele não atravessa o pano em movimento.
- Testes: todos os `verify_*` OK (o `verify_wardrobe` agora espera cabeça e mãos visíveis e a pele coberta removida); `npm run typecheck`, `npm test` (136) OK.
- **Falta:** armadura de Valdoria e Quaternius Modular Outfits por cima da base nova (o esqueleto agora bate com o corpo); base feminina ainda no auto-rig antigo (refazer quando for promovida); o lado de dentro da gola aparece escuro sob o queixo.

## 17/12 — Troca de corpo, zoom no rosto, kimono retirado e modelos baixados no jogo (Claude, branch v3-godot)
- **Tecla B (Mundo 0):** troca na hora entre o corpo **Realista** e o **Quaternius original** (`GameState.body_variant`, `BodyWardrobe.BODY_VARIANTS`). As roupas do segundo corpo ficam em `assets/characters/wearables_quaternius/`; refazer com `POST /api/wearables/refit?gender=m&variant=quaternius`.
- **Zoom até o rosto:** `scripts/world/close_up_view.gd` (roda; de perto, Z/X giram e o botão do meio arrasta).
- **Kimono retirado** do guarda-roupa; saves que o usavam voltam para a roupa do Camponês (`GameState.RETIRED_OUTFIT`).
- **10 modelos novos:** Orc, Orc Guerreira, Elfo, Elfa, Diabrete, Puglin, Brutamontes, Cavaleiro Negro, Golem de Pedra e Homem Leão. **Fora do git** pela licença (ver `assets/model_studio/models/CREDITS.md`).
  - `CharacterRig` agora liga a pele aos ossos pelo **nome** (Diabrete e Puglin têm quatro dedos; pelo número saíam agachados).
  - `blender/original_rig.py`: personagem com esqueleto Character Creator mantém os pesos do autor. A malha fica presa na pose esculpida e os ossos são gravados na pose T (`export_rest_position_armature=False`).
- **Bestiário:** até 15 monstros e NPCs em 3 fileiras, os mais altos atrás, lidos em segundo plano (`StudioCreature.setup_in_background`). Só aparece modelo com categoria de monstro ou NPC.
- **25 arcos** (`assets/weapons/bow/`, `WeaponSkins`, seção "Arco" do guarda-roupa; a escolha fica em `GameState.weapon_skins`). Mudam só a aparência.
- **Cabelos refeitos** pelo encaixe do próprio pack (antes flutuavam ao lado do rosto), **barba** nos dois corpos masculinos e 4 cabelos para a base feminina.
- **Testes:** `verify_locomotion` precisa de janela (espera `frame_pre_draw`, que não existe no headless e trava).
- **Falta:** base feminina nova (a antiga tem cabelo pintado na pele e a roupa da Camponesa rasga nela); os 4 do CGTrader não têm textura, só cor e relevo; mancha na mão do corpo Realista; disco `/` com menos de 1 GB.

### Pescoço "esticado" no corpo Quaternius (17/12)
- **Causa:** `RotationOnlyRetarget` copiava o ângulo absoluto dos clipes, feitos para o manequim UAL, que tem o peito a 11° e o pescoço a 6° dos corpos Quaternius. A malha e o rig do arquivo estão certos (bind = descanso).
- **Correção:** a rotação agora é relativa ao descanso de cada corpo (`read_rests` + `setup(library_rests)`). Vale para as duas bases e para todo modelo no rig UAL. Distância ombro-cabeça parado: 16,9 → 15,8 cm (14,4 em T-pose). O que sobra é do próprio clipe Idle (o manequim também curva as costas e baixa os ombros).
- `verify_bestiary`: a espera do ataque do esqueleto passou a ser em segundos (150 quadros headless acabavam antes do golpe; falhava também com o retarget antigo).

### Bioma realista, estilos de luz e pele (17/12)
- **Clareira Realista** (`scripts/world/realistic_biome.gd`, nordeste do Mundo 0): só peças escaneadas CC0 do Poly Haven, céu HDRI, capim modelado com vento. Serve para o dono comparar com os 4 biomas estilizados; **a direção de arte ainda não foi decidida**.
- **Pipeline:** `BLENDER=... ferramentas-arte/realistic-biome/build.sh <pasta das fontes>` baixa, otimiza (folhas viram cartões planos, sólidos são decimados) e copia. Fontes em `/mnt/Storage/masmorra-tools/polyhaven-source`. Um Blender por modelo: as árvores pedem até 5,5 GB de RAM. Depois de importar no Godot, rode `tune_imports.py` e importe de novo.
- **Tecla T** pula de bioma, **tecla L** troca a luz (`scripts/world/lighting_styles.gd`): Bioma, Natural, Cinema, Anime, ARPG claro, ARPG sombrio, Diorama. Salvo em `GameState.lighting_style`. Corpos ficam também na camada 2, iluminada à parte (`CHARACTER_LAYER`).
- **Corpo com "metade de cada cor":** era a luz (sol de um lado, luz fria do outro, corte seco), não a textura. `CharacterRig._soften_shading` (Lambert Wrap) + `PlayerBody._warm_skin_shadows`; luz de preenchimento do laboratório menos roxa.
- **Desempenho (GTX 1060, 1280x720):** realista 55 a 87 FPS conforme a luz; vila 104 a 200 (medida em 960x540). `assets/biomes/realistic` tem 98 MB.
- **Testes não gravam mais nas preferências do jogador** (`TEST_SETTINGS_PATH`).

## 16/12 19h10 — Atualizador automático do cliente Godot no PC do Gabriel (Claude)
- `client-godot/tools/updater/` (`atualizar-godot.mjs`, `Jogar Masmorra.bat`, `Editar Masmorra.bat`, `LEIA-ME.md`).
  No PC do Gabriel ficam em `MasmorraServidor\Godot\` junto do `Godot_v4.8-stable_win64.exe`; o jogo fica em
  `MasmorraServidor\Godot\client-godot`. Ao abrir pelo `.bat`, baixa do GitHub só os arquivos de `client-godot/` que mudaram
  (ramo de `ramo.txt`, hoje `v3-godot`; token de `token-github.txt`, os mesmos do servidor), roda `--import` se algo mudou
  e abre o jogo. Sem internet, abre o que já tem. Testado: trouxe as 236 mudanças do Vetto de 16/12 à tarde.

## 17/12 — Enviado para o GitHub: o que o Gabriel precisa saber (Claude, branch v3-godot)
- **Para ver:** abrir pelo `Jogar Masmorra.bat` (a primeira vez baixa centenas de MB e importa por alguns minutos) e entrar no Mundo 0.
  **T** = próximo bioma, **L** = próxima luz, **B** = troca o corpo (Realista ou Quaternius), roda do mouse = zoom até o rosto.
- **Precisamos da opinião dele:** qual bioma e qual luz chegam mais perto do jogo, e qual corpo fica.
- **Fora do git:** os 10 modelos que a licença não deixa redistribuir (o Bestiário dele mostra menos monstros), os pacotes originais das
  roupas, os `source.glb` dos modelos `quaternius_*` de consulta e o teste `teste_wrap_quaternius`. Motivos no `.gitignore`.
- O ramo `v3-quaternius` não foi misturado aqui.

## 17/12 madrugada — Candidatos a corpo base para decidir o estilo de arte (Claude, branch v3-godot)
- **Galeria de corpos** no fundo do laboratório do Mundo 0 (`BodyGallery`, reaproveita o `StudioBestiary`): todos os candidatos lado a lado; chegar perto faz o corpo golpear.
- **Tecla B** agora passa por 10 corpos (`BodyWardrobe.BODY_VARIANTS`): Realista, Quaternius, MakeHuman, 5 KayKit (chibi), VRoid (anime, sombreamento de desenho) e G6 (PS1, textura pixelada). Os de fora vêm vestidos e não usam o guarda-roupa.
- **Model Studio:**
  - `original_rig.py` virou perfis de esqueleto (`RIG_PROFILES`): Character Creator, MPFB `game_engine`, KayKit Rig_Medium, System G6 e VRM. Todos passam para o esqueleto UAL mantendo os pesos do autor.
  - `POST /api/player-base` aceita `"dressed": true` (não corta em slots nem reajusta roupas). Variantes novas em `BASE_VARIANTS`.
  - `split_body_slots.py` exporta sem gravar a pose de escultura como repouso (o corpo MakeHuman ficava de braços cruzados).
  - `process_model.py` aplica as shape keys sem o operador (falhava nos rostos VRM).
  - `blender/makehuman_base.py` monta o corpo MakeHuman careca com o MPFB.
- Pacotes baixados em `/mnt/Storage/masmorra-tools/cc0-packs/` (`kaykit-adventurers`, `vroid-cc0-samples`, `systemg6-modular-rpg-characters`, `dezrasdragons-voxel-kit`). O voxel não entrou: o rig dele é cru demais.
- Material de comparação: `/mnt/Storage/masmorra-tools/comparacao-bases/v2/`.
- O dono vai decidir o estilo e depois **zerar o projeto** e recomeçar a partir dele.
- **Jogo pronto para Windows** (`client-godot/export_presets.cfg`): `godot --headless --path client-godot --export-release Windows <pasta>/Masmorra.exe`. Leva dentro os 10 monstros que não podem ir como arquivo no repositório público; a entrega é por release em rascunho no GitHub. No jogo exportado o `StudioCreature` carrega a versão importada do `model.glb`.
- Pilares do laboratório retirados (atravessavam a galeria e o Puglin); ficaram só as luzes. Esqueletos chibi não congelam mais no idle.

## 17/12 — Estilo "Estilizado Planar (PBR leve)": corpo, materiais e trajes (Claude, branch v3-godot, ainda NÃO commitado)
- **Direção:** o estilo se chama "Estilizado Planar (PBR leve)". O Sifu é só referência de técnica (planos, luz recortada); o jogo não tem tema de artes marciais. O templo é só um cenário de teste.
- **Ver no jogo (Mundo 0):** o herói já é o corpo planar; **O** (ou a linha "Traje planar" do HUD) troca o traje, salvo em `GameState.planar_outfit`; **T** até o templo e **L** até "Planar" para a luz completa. (A tecla B de troca de corpo foi retirada depois; ver a entrada seguinte.)
- **Corpo e roupas:** `ferramentas-arte/model-studio/planar_variant.sh` (precisa `BLENDER=<caminho>`) refaz `heroi_masculino_planar` e `wearables_planar` com `blender/planar_sculpt.py`:
  - malha e rig originais (sem Decimate) e quinas firmes só acima de 58°;
  - sombra de contato pintada só nas dobras, inclusive onde encosta em outra peça (`--beside`);
  - mangas de baixo recolhidas sob a de cima (`--tuck`) e faixa marcada no UV2 (`--sash`).
  - O cabelo neutro (`cabelo_repartido`, aprovado) é a base do criador de personagem.
  - O glTF precisa de `default_color_name`, senão a sombra pintada nos vértices não chega ao Godot.
- **Materiais:** `shaders/planar_matte.gdshader` + `scripts/world/planar_matte.gd`.
  - `PlanarMatte.SURFACES`: tecido, couro, pele com tom quente na borda da sombra, cabelo com brilho em faixa, metal pelo mapa da textura, cenário.
  - Dentro de uma mesma peça, couro e metal se separam do tecido pela textura ORM (canal verde: couro é menos rugoso; canal azul: metal), com as cores `leather` e `metal` do traje.
  - Trajes e cores ficam em `PlayerBody.PLANAR_OUTFITS`. O sol clareia as cores na tela, por isso os valores no código são mais escuros que o resultado.
- **Correções gerais:**
  - a aura fica apagada em repouso no corpo planar (era o risco azul no peito);
  - a espada guardada desceu um pouco (a guarda dourada aparecia pela gola);
  - `CoveredSkin` não deixa mais a pele furar o peito da camisa nem a borda serrilhada na gola.
- **Comparativos:** `/mnt/Storage/masmorra-tools/comparacao-bases/`. O mais recente é `campones-x-ranger.jpg`; as poses do Ranger (parado, corrida, braços erguidos) estão em `ranger-poses.jpg`.
- **FPS (GTX 1060, templo, luz Planar):** 103 na isométrica e 90–91 no close, iguais com os dois trajes.
- **Roupa urbana (Ultimate Modular Men, CC0): abandonada.**
  - Usa outro esqueleto (braços mais curtos, perna e tênis espelhados) e precisava de adaptação demais.
  - O pack está em `/mnt/Storage/masmorra-tools/cc0-packs/quaternius-ultimate-modular-men/`. A tentativa de script (encaixe por mapa de ossos + Data Transfer) ficou fora do repo, em `/mnt/Storage/masmorra-tools/urban-outfit-attempt/`.
- **Pendências anotadas:**
  - **Camponês, se voltar a ter close-up:**
    - ajuste fino da faixa (saturação) e do off-white;
    - o degrau na lateral do cabelo neutro.
  - **Sombra de contato da pele:** é pintada no corpo com as roupas do Camponês. Com outro traje ela continua nas bordas do Camponês (quase sempre coberta), então vale torná-la independente do traje quando houver mais trajes.
  - **Templo:** trocar as falésias trianguladas de `ferramentas-arte/martial-temple/build_temple.py` por volumes limpos e tirar o `sash.glb`, que saiu de uso (README da pasta).
  - **Limpeza do código:** substituir o termo "Nen" nos comentários e logs (`NenAuraVfx`, `nen_vfx`, `assets/vfx/nen/`).
- **Pesquisa:** `docs/pesquisa/mecanicas-essenciais-mmorpg.md` (mecânicas de MMORPG, ordem de construção e perguntas para os donos).

## 17/12 — Padrão planar em personagens de outros packs, com esqueleto próprio (Claude, branch v3-godot)
- **Decisão posterior:** Urban Man e City Folks (Alstra) foram **descartados** e não estão no repositório nem no jogo; o registro abaixo fica só como histórico.
- **Ver:** `godot --path client-godot res://tools/style_lab/style_lineup.tscn` (1 parado, 2 corrida, 3 braços erguidos, V troca a câmera). Antes, baixe os packs e rode `BLENDER=<blender> ferramentas-arte/style-lineup/build.sh` (ver `ferramentas-arte/assets-teste/README.md`).
- **Como funciona:**
  - `style-lineup/native_character.py` mantém malha e esqueleto do pack, põe a cabeça a 1,80 m com os pés em 0 e troca a paleta de cores por materiais `Planar_<superfície>_<parte>`. As cores ficam em `characters.json`.
  - A armadura rosa na Godot vinha dessa paleta de 128×128: o mipmap misturava cores vizinhas.
  - `PlanarMatte` lê a superfície no nome do material. `tools/style_lab/native_body.gd` toca os clipes do herói no esqueleto do pack.
- **Auditoria:** os dois esqueletos têm os 17 ossos obrigatórios do `SkeletonProfileHumanoid`; importados com `BoneMap`, tocaram a corrida da UAL1.

| Modelo | Triângulos | Peças trocáveis | Ossos |
|---|---|---|---|
| Urban Man | 3.716 | cabeça, torso, mãos, pernas, pés; boné e óculos | 59 |
| City Folks (Deportista) | 5.713 | as mesmas, no mesmo esqueleto | 59 |
| Modular Warrior (ferro 004) | 8.822 | elmo, peito, ombros, manoplas, cinto, pernas, botas, cabelo, barba, armas (5 conjuntos × 5 materiais) | 80, com encaixes de arma |

- **Licenças:** Alstra Infinite (Urban Man, City Folks) permite jogo comercial com crédito, mas **proíbe subir os arquivos para repositório**; o nosso é público, por isso `assets-teste/` está no `.gitignore`. Modular Warrior é CC BY 4.0: pode ir, com crédito.
- **Limites vistos:** os rostos da PolyMate não têm olhos (nem boca, no Urban Man); as placas dos dedos do Warrior se cruzam com o punho fechado.
- **Luvas do Ranger:** a mão é a do nosso corpo, pintada de couro (`"gloves"` em `PlayerBody.PLANAR_OUTFITS`); a mão sem dedos da peça é cortada por `--bare-hands`.
- **Jaqueta urbana feita da casca do corpo: pausada.** A primeira versão ficou colada nos músculos e com a abertura serrilhada. O script foi arquivado fora do repo, em `/mnt/Storage/masmorra-tools/urban-outfit-attempt/scripts/shell_outfit_builder.py`; as peças saíram do guarda-roupa, para `/mnt/Storage/masmorra-tools/urban-outfit-attempt/body-shell/`.
- **Comparativos:** `packs-com-rig-proprio.jpg`, `packs-poses.jpg` e `ranger-luvas.jpg` em `/mnt/Storage/masmorra-tools/comparacao-bases/`.

## 17/12 noite — Cinco trajes do herói planar e verificação automática de trajes (Claude, branch v3-godot)
**Para o sócio, em resumo:** o herói jogável agora é um corpo só, o Quaternius no estilo planar, com 5 roupas. Para testar:
abra o jogo, entre no Mundo 0 e aperte **O** para trocar a roupa (Camponês → Patrulheiro → Viajante → Batedor → Sentinela).
A tecla **B** (trocar de corpo) não existe mais. As fotos lado a lado estão na seção "Comparativo" abaixo.

- **Decisões:**
  - o corpo jogável é só o Quaternius planar (`heroi_masculino_planar`); o Realista e os outros candidatos saíram da tecla B, e a galeria de corpos (`BodyGallery`) e o teste `verify_body_variant` foram apagados;
  - o **Modular Warrior** (CH0SAN, CC BY 4.0) serve só para inimigos/guardas e para peças rígidas; nunca é corpo jogável. Crédito em `client-godot/assets/characters/rigid_pieces/CREDITS.md`;
  - Alstra (Urban Man, City Folks) descartada; a jaqueta urbana feita por script ficou arquivada fora do repo (`/mnt/Storage/masmorra-tools/urban-outfit-attempt/`).
- **Trajes** (`PlayerBody.PLANAR_OUTFITS`): Camponês, Patrulheiro, Viajante (túnica + braçadeiras), Batedor (capuz) e Sentinela (ombreiras de aço presas na clavícula). Também na Criação de Personagem e no guarda-roupa.
- **Correções do jogo nesta rodada:**
  - o capuz esconde o cabelo e o couro cabeludo que cobre (antes os dois furavam o topo do capuz na corrida): `PlayerBody._hide_under_hood`;
  - a pele que sai da gola e do punho fica 14 mm por baixo do pano (era 7 mm): `CoveredSkin.TUCK_DEPTH`.
- **Ferramentas novas** em `ferramentas-arte/outfit-check/` (README lá): `validate_outfits.py` roda tudo de uma vez — peças, testes do Godot, pele em cor chapada (320 fotos), folhas de comparação e FPS — e imprime um resumo. Guia de como criar um traje e lições: `docs/GUIA_TRAJES_PLANARES.md`.
- **Resultado da verificação de pele** (sobram pontinhos pequenos, todos reais): Camponês 1 (12 px, braço sob a manga com o braço erguido), Patrulheiro e Sentinela 4 (8–17 px, pescoço logo abaixo da gola do colete, de frente), Viajante 1 (52 px, peito através da túnica com o braço erguido), Batedor 1 (51 px, garganta sob a gola com os braços erguidos). Com a cobertura desligada o Camponês dá 584 manchas: a verificação reprova de verdade.
- **FPS (GTX 1060, templo, luz Planar, cada traje sozinho, sem vsync):** cena vazia 126 na câmera do jogo e 118 de perto; Camponês 121/112, Patrulheiro 118/109, Viajante 114/112, Batedor 118/110, Sentinela 112/112.
- **Comparativo:** `/mnt/Storage/masmorra-tools/comparacao-bases/trajes-planares-5/` (visão geral, corpo inteiro, rosto e tronco, pernas e botas, isométrica, corrida, braços erguidos, nuca).
- **Falta:** corpo feminino planar; cor do cabelo planar fixa; os pontinhos de pele acima; `wearables_planar/` pesa ~124 MB (cada peça leva a própria cópia das texturas, como em `wearables_quaternius/`; o git guarda as cópias idênticas uma vez só).
- Nenhuma build Windows foi gerada nesta rodada.

