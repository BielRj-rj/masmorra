# CLAUDE.md

**Masmorra** (no cliente, *Masmorra Survivors*) — ARPG/MMO 2D Web em TypeScript
com pixel art (LPC), combate de ação livre 360° (inspiração *Drakantos*),
servidor Node.js em tempo real (HTTP + WebSocket) e compatibilidade total com
execução local via `iniciar.bat` (sem dependências em runtime).

Documentação humana em [docs/](docs/) — fases, arquitetura, segurança e ADRs.
Glossário de domínio em [CONTEXT.md](CONTEXT.md).

> **Passagem entre sessões:** leia [docs/PASSAGEM.md](docs/PASSAGEM.md) antes de
> começar (onde o trabalho parou) e atualize-o ao terminar cada tarefa.
>
> **Bíblia de Estilo & Especificações 3D (Godot 4):** siga obrigatoriamente
> [docs/BIBLIA_ESTILO_3D.md](docs/BIBLIA_ESTILO_3D.md) (estilo *bright modern-fantasy*
> semi-realista, regra "personagem limpo / Aura Nen só na engine", orçamentos de
> polígonos/texturas, convenção `res://assets/characters/player/chr_player_base_{m,f}.glb`,
> Style Anchor 2D→3D e checklist QA isométrico 50°).
>
> **Personagens, monstros, VFX e animações 3D (Padrão de Mercado R$ 0):** antes de modelar, gerar ou montar personagens, leia também
> [docs/ARQUITETURA_PERSONAGEM_MODULAR.md](docs/ARQUITETURA_PERSONAGEM_MODULAR.md) (slots modulares sobre um único esqueleto UAL 65 ossos, **bases jogáveis sempre 100% carecas com palmas abertas / 5 dedos separados**, 5 *Shape Keys* de customização e `fit_wearable.py` para roupas/cabelos),
> [docs/GUIA_PROMPTS_3D.md](docs/GUIA_PROMPTS_3D.md) (regras 2D→3D + Colab `Octree 384³` + Blender proteção de rosto/mãos + Normal Map 2K) e
> [docs/CATALOGO_ASSETS_GRATIS_VFX_ANIMACOES.md](docs/CATALOGO_ASSETS_GRATIS_VFX_ANIMACOES.md) (catálogo curado R$ 0 comercialmente seguro de VFX, partículas, projéteis e animações 3D para Godot 4.8).
> **Trajes do herói planar:** para criar ou mudar um traje, siga [docs/GUIA_TRAJES_PLANARES.md](docs/GUIA_TRAJES_PLANARES.md) e valide com `ferramentas-arte/outfit-check/validate_outfits.py`.
> Pose de repouso do rig: **T é o padrão** (esqueleto UAL das animações); **A com palmas abertas** é o padrão das imagens 2D (o auto-rig converte A→T preservando o esqueleto UAL).

## Estado das Fases

> **Regra de sincronização:** sempre atualizar esta seção e
> [docs/FASES.md](docs/FASES.md) no mesmo commit em que um marco avançar ou for
> concluído, para que ambos os sócios e todos os agentes de IA estejam sempre na
> mesma página.

- **Fase 0 (Base original jogável) — entregue:** jogo completo em Canvas 2D
  (6 classes, Reino, Mundo Aberto, Masmorras, equipamentos, talentos, missões,
  chefes) + servidor Node.js com contas, clãs, grupo, chat e auto-update via
  GitHub.
- **Fase 1 (Organização do repo, Skills, Docs & Fundação TypeScript) — entregue:**
  pipeline TypeScript (`tsconfig.json`, Vite para `src/client/` → `jogo/`,
  esbuild para `src/server/` → `server.js`, Vitest), `src/shared/` tipado com
  física `Circle vs AABB/Circle`, servidor 100% modularizado em `src/server/`
  com invariantes portáveis de segurança do `gvi_auth` (digests SHA-256 de
  tokens, `timingSafeEqual`, ticket efêmero de WebSocket), 30 skills em
  `.agents/skills/` (espelhadas em `.claude/skills/`), testes headless e
  documentação viva de fases/ADRs.
- **Fase 2 (Desmembramento completo do cliente em módulos TS + CI/CD) — entregue:**
  CI/CD preparado (`.github/workflows/ci.yml`, `.github/workflows/release.yml`,
  `Dockerfile`), primeiros módulos estritos extraídos (`data/assets.ts`,
  `data/classes.ts`, `data/items.ts`, `render/glow.ts`, `game/loop.ts` com
  Fixed Timestep Accumulator 60Hz) e WebSocket do cliente atualizado para
  `/api/ws-ticket`. Onda 1 de extração entregue: tabelas de dados, layout do
  Reino/Mundo Aberto e helpers de DOM em módulos tipados com nomes em inglês
  descritivo (`ABILITY_CARDS`, `ENEMY_STATS`, `TOWN_WIDTH`, `getElement`…).
  Onda 2 entregue: estado compartilhado em objetos tipados por responsabilidade
  (`view`, `clock`, `session`, `currentRun`, `hubLocation`). Onda 3a entregue:
  desenho, estado e colisão da cidade em `world/town-*.ts` e `render/*`.
  Onda 3b entregue: Mundo Aberto, masmorras, mapas de zona e interiores em
  `world/*`, mais `combat/enemy-spawning.ts` e helpers de save, itens e missões
  em `game/*`. Onda 3c entregue: combate (`combat/*`), IA (`ai/enemy-ai.ts`)
  e efeitos de impacto. O combate avisa a derrota do herói por evento
  (`onHeroDefeated`) em vez de chamar a tela de fim de jogo. Onda 3d entregue:
  itens, missões, progressão, talentos e reputação em `game/*`, com o save por
  classe modelado (`ClassSave`) e `QuestStep`/`QuestReward` unificados.
  Onda 3e-1 entregue: rede (`net/*`), chat, social, painéis e desenhos
  procedurais em `ui/*` e `render/*`, com `netSession` tipado e
  `requireElement` para elementos obrigatórios do `index.html`. Onda 3e-2
  entregue: nenhuma variável `let` solta no runtime; estado de menus, diálogo,
  cidade e loop em objetos tipados (`menuState`, `dialogueState`, `townScene`…).
  Onda 3f entregue: camada de baixo do runtime (38 blocos, 22 módulos de
  `world/*`, `ui/*`, `render/*` e `net/*`); a extração agora segue camadas de
  dependência. Onda 3g entregue: cenas da cidade/interiores/zonas, diálogos,
  menus, mapa, seleção de personagem, tutorial, auth e fluxo de run (60 blocos,
  17 módulos). Onda 3h entregue: núcleo de simulação, renderização de combate,
  retratos e loop principal (`simulation-step.ts`, `combat-scene.ts`,
  `enemy-render.ts`, `open-world-floor.ts`, `portraits.ts`, `frame-loop.ts`).
  Onda 3i entregue: listeners e boot extraídos em `game/bootstrap.ts`,
  `combat/subclass-abilities.ts`, `world/town-bootstrap.ts`, `ui/boot-screen.ts`
  e módulos `wire-*`; **`src/client/game/runtime.ts` removido** e **zero
  `@ts-nocheck`** em todo `src/` (100% TypeScript estrito). Exports legados da
  Fase 1 (`classes.ts`, `items.ts`, `assets.ts`) renomeados para inglês
  descritivo, segunda rodada do pente fino concluída e novidades da
  `origin/main` (pack Tiny Tileset, 80 inimigos + chefes por mundo, iluminação
  e névoa suave, jogadores online nos mundos, ataque/dash no mouse, movimento
  em blocos de 32px e card de recompensa) integradas nos módulos TypeScript.
  Também entregue menu contextual do botão direito no Reino/Zonas/Interiores +
  sussurro privado (`/w`) no servidor e cliente (`111fae7`). Pronto para iniciar
  a **Fase 3**.
- **Fase 3 (Estilo Drakantos: Movimento 360°, Mapas LDtk & Combate Tátil) — em andamento:**
  spec pai no GitHub [#1](https://github.com/BielRj-rj/masmorra/issues/1) ([docs/fases/fase-3/spec.md](docs/fases/fase-3/spec.md)) e 9 sub-issues (`#2`–`#10`).
  Entregues: [#2](https://github.com/BielRj-rj/masmorra/issues/2) (movimento livre 360° + `SpatialHashGrid` zero-allocation + overlay `F3`), [#8](https://github.com/BielRj-rj/masmorra/issues/8) (engine Web Audio procedural + controles na pausa) e [#3](https://github.com/BielRj-rj/masmorra/issues/3) (movimento 360° nas masmorras e no Mundo Aberto, mira no cursor no desktop / auto-mira no touch, dash direcional; grade de 32px removida).
  Trilha de mecânicas inspiradas em PoE/Diablo ([#15](https://github.com/BielRj-rj/masmorra/issues/15)): entregue [#16](https://github.com/BielRj-rj/masmorra/issues/16) (destaque do alvo, magnetismo e mira antecipada); [#17](https://github.com/BielRj-rj/masmorra/issues/17) e [#18](https://github.com/BielRj-rj/masmorra/issues/18) desbloqueadas.
  Contas e ferramentas dev: entregues [#20](https://github.com/BielRj-rj/masmorra/issues/20) (cargos `player`/`mod`/`admin` via porta `AccountAuthority`, moderação no chat e auditoria; primeiro admin com `npm run set-role -- <nome> admin`, servidor desligado) e [#21](https://github.com/BielRj-rj/masmorra/issues/21) (Mundo 0: Limbo dos Portais — arena sandbox isolada do save para `debug.tools` via `/limbo` e Portal 0 em 2D/2.5D, com bonecos de DPS, pista de movimento, invocador de monstros, herói sob medida, câmera lenta, SFX e painel HTML em `src/client/limbo/`).
  Próxima *frontier* desbloqueada: [#4](https://github.com/BielRj-rj/masmorra/issues/4) (pipeline LDtk + interiores) e [#7](https://github.com/BielRj-rj/masmorra/issues/7) (combate tátil: input buffer, dodge-cancel, hitstop).
- **Fase Godot (Cliente 2.5D Híbrido em Godot 4.8 — branch `v3-godot`) — em andamento:**
  decisão arquitetural em [ADR-0006](docs/adr/0006-migracao-cliente-godot-4.md), spec em [docs/fases/fase-godot/spec.md](docs/fases/fase-godot/spec.md), issue pai [#25](https://github.com/BielRj-rj/masmorra/issues/25) e sub-issues `#26`–`#30`.
  Estratégia enxuta: começar **apenas por Lobby (Reino 2.5D) + Mundo 0 (Limbo)** em `client-godot/` (Godot 4.8 Standard / GDScript + Forward+, câmera padrão **26° HD-2D** com troca `26°/34°/Ortho`), mantendo `src/server/` intacto e `src/client/` (Web) congelado como referência.
  Entregue: [#26](https://github.com/BielRj-rj/masmorra/issues/26) (fundação `client-godot/`, login real `/api/login` + `/api/register` + `/api/ws-ticket`, WebSocket cross-play Web↔Godot com jogadores online e chat, Lobby 2.5D com Dia/Tarde/Noite e FPS `F2`, Mundo 0 com 2 bonecos de DPS 5s e invocador de monstros; validado com import/smoke headless e teste de integração real contra `localhost:8085`).
  Direção de arte & pipeline entregues na `v3-godot`: iluminação HD-2D calibrada (AgX, contraste quente/frio, glow HDR-only, sombras de contato em `scripts/world/lighting_presets.gd`), comparador de 4 estilos (`V`), **Criação de Personagem Modular estilo Hades + Hexágono de Aura** (`scenes/character_creator.tscn`, `modular_avatar.gd`, `aura_hexagon.gd`, `hexagon_picker.gd` — avanço parcial da [#29](https://github.com/BielRj-rj/masmorra/issues/29)) e **Masmorra Sprite Studio** (`npm run studio` em `ferramentas-arte/sprite-studio/`, porta `8086`, englobando Sprite Animator + Paper-Doll 17 camadas + Scene-to-Game + 2D→3D PBR Relight WebGL com exportação direta para `client-godot/assets/studio/`). Primeiro personagem feito por ele: **Herói de Valdoria** (`hero_valdoria_walk` + `hero_valdoria_attack`, 4 direções × 4 quadros), estilo padrão do cliente Godot; teste visual em `client-godot/tests/verify_studio_hero.tscn`. Prova da **Sprite Forge** (cena `client-godot/tools/sprite_forge/forge.tscn`, guia em `ferramentas-arte/sprite-forge/README.md`: personagem 3D CC0 → folhas em 8 direções com capa simulada e rastro de espada) jogável em dois estilos que dividem o combo (`HeroActionState`): `valdoria_forged` (botão "Forja", sprites via `forged_animator.gd`) e `valdoria_3d` (botão "3D", modelo ao vivo via `live_hero_model.gd`); teste em `client-godot/tests/verify_forged_hero.tscn` (`HERO_STYLE=valdoria_3d` para o 3D). Estilo `valdoria_pieces` ("Peças"): herói montado dos `.glb` exportados (`assets/hero3d/`), com **guarda-roupa no Mundo 0** para trocar roupa e armadura peça por peça sobre o corpo inteiro (`HeroWardrobe`, `wardrobe_panel.gd`; teste `tests/verify_wardrobe.tscn`). **Masmorra Model Studio** (`npm run model-studio` em `ferramentas-arte/model-studio/`, porta `8087`): imagem → modelo 3D (TripoSR local ou Meshy pago), esqueleto UAL automático via Blender, ações de animação, conjuntos do herói e estilos; salva em `client-godot/assets/model_studio/`, lido em runtime pelo Bestiário do Mundo 0 (`StudioCreature`, teste `tests/verify_bestiary.tscn`). Corpos base jogáveis `assets/characters/player/chr_player_base_{m,f}.glb` cortados nos 6 slots modulares (`Slot_Head/Hair/Torso/Hands/Legs/Feet`, `blender/split_body_slots.py`; teste `tests/verify_player_base.tscn`), herói padrão (estilo `base_3d`) com locomoção sincronizada à velocidade real (`verify_locomotion.tscn`), modo calmo/ataque na tecla R (`PlayerBody`; teste `tests/verify_combat_stance.tscn`) e **Arsenal de 4 armas 3D no Mundo 0** (`WeaponRack`, `WeaponModel`, `WeaponKits`: Espada Rúnica, Cajado de Cristal, Arco Composto e Adagas Gêmeas; teste `tests/verify_armory.tscn`). Roupas e cabelos da base jogável: `BodyWardrobe` lê as peças do Model Studio em `assets/characters/wearables/<Slot>/` (conformadas à pele, cabelo e elmo encaixados no crânio, cabelo com cor trocável via `shaders/hair_tint.gdshader`); o herói começa com a roupa do **Camponês** (o Kimono do Guardião foi retirado), o herói jogável é um corpo só, o Quaternius no estilo **Estilizado Planar (PBR leve)**, com 5 trajes trocados na tecla **O** (Camponês, Patrulheiro, Viajante, Batedor e Sentinela; `PlayerBody.PLANAR_OUTFITS`, teste `tests/verify_hero_outfits.tscn`, verificação de trajes em `ferramentas-arte/outfit-check/` e guia em [docs/GUIA_TRAJES_PLANARES.md](docs/GUIA_TRAJES_PLANARES.md); a tecla B de troca de corpo foi retirada), a roda dá zoom até o rosto (`CloseUpView`), o guarda-roupa tem 25 arcos (`WeaponSkins`) e barba, e o guarda-roupa do Mundo 0 e a Criação de Personagem vestem a própria base (teste `tests/verify_wardrobe.tscn`); elmos encaixam pelo oco e escondem o cabelo. A base também rola/investe no dash, recua com o golpe de monstro e faz gestos de pegar e interagir (teste `tests/verify_body_actions.tscn`), e o Bestiário mostra em fileiras todos os monstros e NPCs com categoria (esqueletos KayKit CC0 com rig e clipes próprios, via `animationPack` do Model Studio). O auto-rig encaixa o esqueleto nas juntas reais do corpo (`blender/limb_fit.py`) e a pele coberta pela roupa some no Godot (`CoveredSkin`). Guia para escolher estilo e tema em `docs/visao/guia-de-estilos/`; para o 3D, Style Lab (`client-godot/tools/style_lab/`, 9 estilos × 3 mundos, incluindo o "MMO clássico" chibi) e página `docs/visao/guia-3d/`.
  Entregue [#28](https://github.com/BielRj-rj/masmorra/issues/28): save da conta compartilhado com o Web (`AccountSave` + `ItemCatalog`, `GET /api/me`/`PUT /api/save`, posição no Lobby em `save.godot.pos`, modo offline em `user://offline_save.json`), 6 NPCs da praça com balão de diálogo (`TownNpc`, `DialoguePanel`) e Mochila `I` (`InventoryPanel`, também no Mundo 0); testes `verify_account_save`, `verify_save_net` (servidor em 8085) e `verify_lobby`.
  Próxima *frontier* desbloqueada: [#27](https://github.com/BielRj-rj/masmorra/issues/27) (painel dev completo do Mundo 0) e [#30](https://github.com/BielRj-rj/masmorra/issues/30) (export PC + touch + CI Godot).
- **Fase 4 (Multiplayer Autoritativo + Combate Sincronizado) — planejada:**
  evoluir o WebSocket para simulação compartilhada (`src/shared/`), predição no
  cliente, reconciliação no servidor, interpolação de entidades remotas e AoI.
- **Fase 5 (Produção Online / Identidade & Escala) — planejada:**
  separar Auth/Contas em serviço dedicado (reaproveitando o template `gvi_auth`
  com PostgreSQL + Argon2id + cookies `HttpOnly`) e Game Server stateful em VPS.

## Invariantes de Engenharia & Segurança

Quebrar qualquer uma destas regras introduz regressão ou vulnerabilidade:

- **Nunca editar `server.js` ou `jogo/index.html` diretamente.** Eles são
  artefatos gerados por `npm run build` a partir de `src/server/` e `src/client/`.
- **Manter `iniciar.bat` e `node server.js` sem dependências externas em runtime.**
  O `server.js` gerado pelo `esbuild` deve continuar sendo um bundle Node.js puro
  para o servidor rodar no PC do host sem precisar de `npm install`.
- **Nunca apagar `jogo/lpc/` no build.** O `vite.config.ts` usa
  `emptyOutDir: false` e `scripts/clean-assets.mjs` limpa apenas `jogo/assets/`.
- **Tokens nunca em texto puro no banco.** `dados/banco.json` guarda apenas
  `sha256:<hex>` (tokens legados são migrados automaticamente no load).
- **Comparação constant-time em credenciais.** Senhas (`scrypt`) e tokens
  passam sempre por `timingSafeHexEqual`; login de usuário inexistente executa
  hash descartável para evitar enumeração por tempo de resposta.
- **Preferir ticket efêmero no WebSocket (`/api/ws-ticket`).** Evita expor
  bearer tokens de longa duração em URLs e logs de proxy/ngrok/Cloudflare.
- **`src/shared/` é 100% agnóstico de runtime.** Proibido importar `window`,
  `document`, `node:fs` ou `node:http` dentro de `src/shared/`.
- **Testes de servidor usam `InMemoryGameStore`.** Nunca tocar em `dados/banco.json`
  durante `npm test`.

## Arquivos que Exigem Cuidado

- [src/server/crypto.ts](src/server/crypto.ts) e [src/server/db.ts](src/server/db.ts) — hashing, digests de token, persistência atômica `.tmp`/`.bak`
- [src/server/routes.ts](src/server/routes.ts) — validação de payloads, rate limit e rotas `/api/*`
- [src/server/ws.ts](src/server/ws.ts) — codec RFC 6455, handshake autenticado, chat e party
- [src/server/updater.ts](src/server/updater.ts) — auto-update via GitHub (mantém compatibilidade com `jogo/` e `server.js`)
- [vite.config.ts](vite.config.ts) e [scripts/build-server.mjs](scripts/build-server.mjs) — pipeline de build que alimenta `jogo/` e `server.js`

## Comandos

```bash
npm install            # instala toolchain TS/Vite/esbuild/Vitest (só em dev)
npm run dev            # sobe servidor TS (8080) + Vite HMR (5173) juntos
npm run typecheck      # tsc --noEmit (obrigatório sair com 0 erros)
npm test               # Vitest (testes de shared + server sem tocar disco)
npm run build          # gera jogo/ (client) + server.js (bundle zero-deps)
npm run sync:skills    # espelha .agents/skills -> .claude/skills (Windows/Linux)
npm start              # roda node server.js (modo produção/local)
```

## Protocolo Obrigatório de Uso de Skills (Memória Permanente)

> **Regra obrigatória para todo agente de IA neste repositório:** NUNCA planejar,
> arquitetar, implementar UI/motion, alterar combate/física/rede ou depurar bugs
> "no improviso" quando houver uma skill aplicável em `.agents/skills/` (espelhadas
> em `.claude/skills/`).
>
> 1. **Antes de agir:** identifique a categoria abaixo e **leia o `SKILL.md` real**
>    da(s) skill(s) aplicável(is) em `.agents/skills/<skill>/SKILL.md`.
> 2. **Siga o processo exato da skill** (não apenas cite o nome).
> 3. **Transparência obrigatória:** informe brevemente ao usuário quais skills
>    foram carregadas e aplicadas na tarefa.

| Momento / Tipo de Tarefa | Skills Obrigatórias (`.agents/skills/`) |
|---|---|
| **Planejar nova fase, feature grande ou decisão aberta** | `grilling` (`grill-me`) → `codebase-design` + `domain-modeling` → `to-spec` → `to-tickets` (entrevista por *design tree*, definição de *seams*, spec formal e tickets *tracer-bullet* publicados nas **GitHub Issues** de `BielRj-rj/masmorra`) |
| **Implementar ticket / feature com qualidade** | `tdd` (red-green-refactor), `implement` / `implement-spec`, `codebase-design` (*deep modules*) |
| **Investigar bug ou regressão** | `diagnosing-bugs` (antes de sair chutando correção) |
| **Revisão de código / PR / arquitetura** | `code-review`, `improve-codebase-architecture`, `security-review` |
| **Movimento 360°, colisão, spatial hash, hitbox** | `arpg-physics-movement`, `arpg-js-architecture-perf` |
| **Mapas LDtk/Tiled, spritesheets, dados data-driven** | `arpg-asset-level-pipeline`, `arpg-pixel-rendering` |
| **Combate, game feel, hitstop, shake, AoE, áudio** | `arpg-combat-game-feel`, `arpg-enemy-ai-encounters` |
| **Multiplayer, WebSocket, predição, anti-cheat** | `arpg-multiplayer-netcode`, `security-review` |
| **HUD, menus, popovers, animações, gestos, mobile/tablet** | `emil-design-eng`, `animate`, `animation-performance`, `mobile-native`, `arpg-web-hud-controls`, `break-ui` |
| **Modelos 3D, rig, animação de personagens/monstros (Model Studio, Godot)** | `build-rigged-game-assets` (ficha técnica + testes do asset), `image-to-3d-character`, `godot-animation` |
| **Documentação, ADRs e glossário** | `domain-modeling`, `documentation-and-adrs`, `arpg-repo-docs-testing` |

## Skills do Projeto (Compartilhadas com Todo o Time — 71 skills)

Todas as skills vivem canonicamente em `.agents/skills/` e são espelhadas em
`.claude/skills/` via `npm run sync:skills` (arquivos reais, sem symlinks, para
funcionar igualmente no Windows e no Linux).

- **Game Dev ARPG Web (9 skills proprietárias):**
  `arpg-pixel-rendering`, `arpg-physics-movement`, `arpg-combat-game-feel`,
  `arpg-enemy-ai-encounters`, `arpg-multiplayer-netcode`,
  `arpg-js-architecture-perf`, `arpg-asset-level-pipeline`,
  `arpg-web-hud-controls`, `arpg-repo-docs-testing`.
- **Matt Pocock (`mattpocock/skills` — 27 skills atualizadas):**
  `ask-matt`, `code-review`, `codebase-design`, `diagnosing-bugs`,
  `domain-modeling`, `grill-me`, `grill-with-docs`, `grilling`, `handoff`,
  `implement`, `implement-spec`, `improve-codebase-architecture`, `pr`,
  `prototype`, `research`, `retro`, `setup-matt-pocock-skills`, `tdd`, `teach`,
  `to-questionnaire`, `to-spec`, `to-tickets`, `triage`, `wait-what`,
  `wayfinder`, `wizard`, `writing-for-agents`.
- **Emil Kowalski (`emilkowalski/skills` — 19 skills web/UI/motion atualizadas):**
  `animate`, `animation-performance`, `animation-vocabulary`, `apple-design`,
  `ask-emil`, `break-ui`, `choreograph`, `emil-design-eng`, `emil-prototype`,
  `find-animation-opportunities`, `fix-layout-shift`, `gestures`,
  `improve-animations`, `interrupt-ui`, `learn-taste`, `mobile-native`,
  `pick-ui-library`, `remove-animations`, `review-animations`.
- **Engenharia, Arquitetura & Web Dev (13 skills curadas):**
  `architecture-patterns`, `brainstorming`, `writing-plans`, `executing-plans`,
  `subagent-driven-development`, `documentation-and-adrs`,
  `documentation-writer`, `performance-tuning`, `security-review`,
  `frontend-design`, `interface-design`, `web-design-guidelines`,
  `vercel-react-best-practices`.
- **Modelos 3D & Animação (3 skills da comunidade):**
  `build-rigged-game-assets` e `image-to-3d-character` (`mengto/skills`) e
  `godot-animation` (`gamedev-skills/awesome-gamedev-agent-skills`). Os passos
  pagos da `image-to-3d-character` (Tripo, geração de imagem) só rodam com
  aprovação explícita de custo; prefira o Model Studio grátis (TRELLIS/InstantMesh).

## Agent skills

### Issue tracker

**GitHub Issues (`BielRj-rj/masmorra`)** é a centralização oficial de **quem faz o quê** entre os sócios e os agentes de IA (via `gh` CLI). Antes de começar qualquer tarefa, sempre checar issues abertas, fazer *claim* (`gh issue edit <n> --add-assignee @me --add-label in-progress`) para evitar trabalho duplicado, respeitar `Blocked by` e comentar/fechar ao concluir. See `docs/agents/issue-tracker.md`.

### Triage labels

Labels oficiais no GitHub: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix` e `in-progress`. See `docs/agents/triage-labels.md`.

### Domain docs

Layout single-context (`CONTEXT.md` + `docs/adr/`). See `docs/agents/domain.md`.

## Convenções

- Código e comentários técnicos curtos em **inglês** (explicando o *porquê*, não
  o *o quê*). Nomes descritivos (Clean Code): `ENEMY_STATS`, não `ED`; renomear
  símbolos com o TypeScript Language Service (respeita escopo), nunca com
  busca-e-troca de texto. Documentação humana, textos do jogo e fases em
  **português**.
- Todo avanço de fase ou decisão arquitetural relevante exige atualização de
  [docs/FASES.md](docs/FASES.md) e, quando couber, um ADR em [docs/adr/](docs/adr/).
- Antes de abrir PR ou dar push na `main`, validar:
  `npm run typecheck && npm test && npm run build`.
