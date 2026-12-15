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



