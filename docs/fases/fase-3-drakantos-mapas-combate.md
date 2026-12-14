# Plano da Fase 3 — Estilo Drakantos: Movimento 360°, Mapas LDtk & Combate Tátil

**Status:** 📋 Planejada (pronta para iniciar na Onda 3.1)  
**Decisões alinhadas (2026-12-14):**
- **Movimentação oficial:** Livre 360° estilo *Drakantos* (diagonais normalizadas + *corner sliding* circular via `src/shared/math.ts`), substituindo o grid rígido de 32px.
- **Editor oficial de mapas:** **LDtk** (IntGrid + auto-tiling + entidades tipadas) compilado para JSON enxuto compartilhado entre cliente e servidor, aproveitando o pack *Tiny Tileset* em `jogo/lpc/`.
- **Escopo da Fase 3:** Dois grandes pilares — **Mapas/Física/Render 2D** (Ondas 3.1–3.3) e **Combate/IA/Áudio Game Feel** (Ondas 3.4–3.5), fechando com auditoria de performance e gate da Fase 4 (Onda 3.6).

**Skills que governam esta fase:**
`arpg-physics-movement` · `arpg-asset-level-pipeline` · `arpg-pixel-rendering` · `arpg-combat-game-feel` · `arpg-enemy-ai-encounters` · `arpg-js-architecture-perf` · `arpg-repo-docs-testing`

---

## Arquitetura Alvo da Fase 3

```mermaid
flowchart LR
  LDtk["maps/*.ldtk (Editor visual)"] -->|npm run compile:maps| MapJSON["src/shared/maps/*.json\n(chunks + MapCollider[] + entities)"]
  MapJSON --> ClientRender["Render em 6 Camadas\n(ground → decals → ySort → overhead → lightmap → emissive)"]
  MapJSON --> SharedPhys["src/shared/\nresolveCircleMovement + SpatialHashGrid"]
  SharedPhys --> ClientSim["Simulação Cliente (60Hz fixo)\nInputBuffer → AI/Director → Física → Combate → Áudio"]
  SharedPhys -.->|Fase 4| ServerSim["Simulação Servidor (20–30Hz)\nAutoridade & Reconciliação"]
```

---

## Onda 3.1 — Física Livre 360°, Corner Sliding & Spatial Hash Zero-Allocation
**Skills:** `arpg-physics-movement`, `arpg-js-architecture-perf`

**Objetivo:** Remover a rigidez do movimento em blocos de 32px (`grid-movement.ts`), entregar controle livre 360° responsivo no Reino, Zonas, Interiores e Combate, e corrigir de vez o travamento na fileira de árvores do Mundo Aberto e no arco da Praça dos Portais.

### Entregas
1. **`src/shared/spatial-hash.ts`**
   - Broad-phase em grade espacial (`cellSize = 128`) com chave inteira `((cx & 0xffff) << 16) | (cy & 0xffff)` (zero strings no hot loop) e scratch buffer reutilizável.
2. **`src/client/world/town-colliders.ts` e adaptador de colisores das runs**
   - Extrair obstáculos estáticos do Reino (prédios, arco, árvores, lago, bordas) e obstáculos/paredes das runs para `MapCollider[]` (`AABB` + `Circle`) indexados pelo `SpatialHashGrid`.
3. **`src/client/world/free-movement.ts`** (substituindo `grid-movement.ts`)
   - Input 360° normalizado (WASD/Setas, joystick virtual e clique-para-andar) onde velocidade diagonal == velocidade cardinal.
   - Resolução via `resolveCircleMovement` (`src/shared/math.ts`, 2–4 iterações) com *corner sliding* natural nos pés (`CircleBody`).
   - Debug overlay opcional (`F3`) desenhando colliders (verde), hurtboxes (azul) e hitboxes (vermelho).
4. **Testes (`tests/shared/physics-and-hash.test.ts`)**
   - Velocidade diagonal == cardinal; deslize em quina AABB e tronco Circle sem travar nem vibrar; corredor em L; consultas zero-allocation do `SpatialHashGrid`.

### Critério de Aceite (DoD)
- Andar na diagonal contra o pilar do arco da Praça dos Portais e a fileira sul de árvores do Mundo Aberto desliza suavemente sem travar.
- `npm run typecheck && npm test && npm run build` verdes, sem regressão no toque mobile nem no clique-para-andar.

---

## Onda 3.2 — Pipeline de Mapas LDtk + Mapas Compilados
**Skills:** `arpg-asset-level-pipeline`, `arpg-pixel-rendering`

**Objetivo:** Permitir que você e seu sócio editem mapas visualmente no **LDtk** usando o pack *Tiny Tileset* (`jogo/lpc/`), gerando um único artefato compilado de tiles + colisões + entidades consumido por cliente e servidor.

### Entregas
1. **`src/shared/map-schema.ts`**
   - Contrato `CompiledMap`: metadados, tamanho de tile, chunks visuais (`16×16` tiles / `512×512 px`), `MapCollider[]`, grid de navegação (para A\* amortizado) e entidades tipadas (`npc`, `portal`, `door`, `spawn`, `light`, `prop`).
2. **`scripts/compile-maps.ts` + script `npm run compile:maps`**
   - Compila arquivos `maps/*.ldtk` para `src/shared/maps/*.json` enxutos em build-time (nunca carrega `.ldtk` cru no navegador).
   - Valida integridade de referências (todo tileset, sprite e ID de NPC/portal precisa existir).
3. **`src/client/render/tilemap-chunks.ts`**
   - Renderizador genérico de chunks offscreen com cache LRU e frustum culling (desenha somente os chunks dentro da câmera).
4. **Migração progressiva dos mapas**
   - Piloto: interiores (`maps/taverna.ldtk` e `maps/casa.ldtk`).
   - Reino principal: `maps/valdoria.ldtk` (preservando todos os NPCs, portais, portas, missões e menu contextual).
5. **Testes (`tests/shared/map-compiler.test.ts`)**
   - Valida compilação de fixture `.ldtk` → `CompiledMap` (colisores, entidades e integridade de bounds).

### Critério de Aceite (DoD)
- Alterar um tile ou mover uma entidade no LDtk e rodar `npm run compile:maps && npm run build` reflete automaticamente no visual e na colisão do jogo.
- Compatibilidade total com `npm run dev` (Vite) e `node server.js` (`iniciar.bat`).

---

## Onda 3.3 — Renderização em 6 Camadas, Câmera Nítida & Lightmap 2D
**Skills:** `arpg-pixel-rendering`, `arpg-js-architecture-perf`

**Objetivo:** Acabamento visual pixel-art nítido estilo *Drakantos* sem *pixel swimming* nem gargalos de render.

### Entregas
1. **`src/client/render/scene-layers.ts`** — Pilha explícita em 6 camadas:
   1. `groundLayer` (chunks cacheados com frustum culling)
   2. `decalsLayer` (sombras elípticas de contato, indicador de movimento, telegraphs AoE)
   3. `ySortLayer` (somente entidades visíveis ordenadas pela âncora dos pés `baseY + elevation * TILE_H`)
   4. `overheadLayer` (telhados, arcos e copas de árvores)
   5. `lightLayer` (lightmap offscreen do ciclo dia/noite + luzes radiais em `lighter` compostas por `multiply`)
   6. `vfxEmissiveLayer` (projéteis, olhos brilhantes, partículas de magia acima do lightmap)
2. **Sub-pixel camera sem *pixel swimming*:** acumulação em `float64`, snap inteiro no transform de desenho (`-Math.round(camX), -Math.round(camY)`), `imageSmoothingEnabled = false`.
3. **Higiene de GPU/Canvas:** remover qualquer `shadowBlur` do hot path; consolidar sombras de contato e validar draw calls.

### Critério de Aceite (DoD)
- Movimento diagonal e zoom sem tremulação de pixels nem costuras entre chunks.
- Herói passa corretamente atrás de telhados/copas e na frente de bases/troncos.
- Ciclo dia/noite com luzes de tochas e habilidades brilhando acima do lightmap a 60 FPS estáveis.

---

## Onda 3.4 — Combate Tátil (Game Feel Drakantos/Hades) & Engine Web Audio
**Skills:** `arpg-combat-game-feel`, `arpg-js-architecture-perf`

**Objetivo:** Elevar a sensação tátil de combate — cada ataque, dash, crítico e skill precisa responder instantaneamente e "pesar" na tela e no som.

### Entregas
1. **`src/client/combat/input-buffer.ts`**
   - Fila/buffer de **120 ms** para ataque, dash e skills Q/E/R + janela explícita de *dodge-cancel* no recovery.
2. **`src/client/combat/hit-feedback.ts`**
   - **Hitstop visual/local** (30–50 ms golpe leve, 60–90 ms crítico/abate de elite) congelando somente sprite/animação/câmera — **nunca** pausando o relógio da simulação/rede.
   - **Screen Shake `Trauma²`** (`trauma = clamp(trauma + add, 0, 1)`, decaimento linear, `maxOffset * trauma² * noise(t)`) com opção de reduzir/desligar nas configurações e respeito a `prefers-reduced-motion`.
   - Hit-flash branco de 1–3 frames + knockback com atrito.
3. **`src/client/game/pools.ts`** (Object Pools Zero-GC)
   - Pools pré-alocados para projéteis, partículas direcionais e números de dano flutuantes (cores/escalas distintas para Normal, Crítico, Elemental e Cura).
4. **`src/client/audio/sound-engine.ts`** (Web Audio API)
   - Destravamento automático no primeiro `pointerdown`/`keydown`; síntese/buffers leves para ataque, crítico, dash, skill, dano recebido, level-up, moeda e baú.
   - Variação aleatória de pitch (`detune ±80–150 cents`), *voice limiting* (máx. 16 vozes simultâneas + cooldown 40 ms por `sfxId`) e `suspend()` automático em `visibilitychange`.
   - Controle de volume/mute no menu de pausa.
5. **Testes (`tests/client/combat-feel.test.ts`)**
   - Expiração/consumo do `InputBuffer`, decaimento `Trauma²`, reutilização dos Object Pools e throttling do `SoundEngine`.

### Critério de Aceite (DoD)
- Apertar Dash no final de um ataque dispara no primeiro tick legal (sem "botão engolido").
- 10 segundos de combate em horda sem estouro de áudio nem travadas de Garbage Collector.

---

## Onda 3.5 — IA Tática, Combat Director & Telegraphs de Chefes
**Skills:** `arpg-enemy-ai-encounters`, `arpg-combat-game-feel`

**Objetivo:** Dar leitura tática aos 80 inimigos e 10 chefes: cerco coordenado sem empilhamento, leashing limpo no Mundo Aberto e golpes de chefe justos de esquivar.

### Entregas
1. **`src/client/ai/combat-director.ts`**
   - Sistema de **Tokens/Slots** limitando atacantes simultâneos contra o mesmo jogador (ex.: máx. 2–3 melee + 2 ranged). Inimigos sem token fazem `CIRCLE_STRAFE` / flanco.
2. **Separation Steering via `SpatialHashGrid`**
   - Força suave de separação entre vizinhos para formar anel em volta do jogador sem empilhar 15 sprites no mesmo pixel.
3. **FSM modular + Leashing (`src/client/ai/enemy-fsm.ts`)**
   - Estados explícitos (`IDLE`, `ALERT`, `CHASE`, `CIRCLE_STRAFE`, `WINDUP`, `ATTACK`, `RECOVERY`, `STAGGER`, `LEASH_RETURN`, `DEAD`).
   - No Mundo Aberto, mobs que ultrapassam o raio de `leash` retornam ao `spawnOrigin` limpando aggro e regenerando HP.
4. **`src/client/render/telegraphs.ts` + HFSM de Chefes**
   - Todo ataque AoE de elite/chefe exibe: postura de wind-up + som de carga + decal no chão com contorno fixo da área máxima e preenchimento progressivo `0% → 100%` (com forma/ícone acessível, não só cor).
   - Transição de fases dos chefes acontece somente ao fim do recovery, limpando hitboxes/AoEs pendentes no `onExit`.
5. **Testes (`tests/client/ai-director.test.ts`)**
   - Respeito ao limite de tokens, separação anti-stacking, retorno de leash e transição limpa de fase de boss.

### Critério de Aceite (DoD)
- 12+ inimigos cercam o jogador formando anel sem *instant-kill* injusto.
- Luta contra o Golem/chefes tem telegraphs claros e janelas justas de esquiva com Dash.

---

## Onda 3.6 — Auditoria de Performance, Mobile Touch Polish & Gate da Fase 4
**Skills:** `arpg-js-architecture-perf`, `arpg-web-hud-controls`, `mobile-native`, `arpg-repo-docs-testing`

**Objetivo:** Confirmar orçamento de frame (`<= 8 ms` JS por tick) antes de subir simulação ao servidor na Fase 4, e deixar mobile/tablet tão polido quanto desktop.

### Entregas
1. **Benchmark headless + perfil no navegador:** medir `stepCombatSimulation()` com 200 inimigos e 250 projéteis/partículas (`<= 4 ms` de update, `<= 8 ms` total).
2. **ADR-0004 (Canvas 2D vs PixiJS v8):** decisão baseada em números reais de FPS em desktop e celular.
3. **Polimento mobile/tablet:**
   - Suporte a **toque longo (450 ms sem arrastar)** no Reino para abrir o menu contextual em celular/tablet.
   - Checar `100dvh`, `env(safe-area-inset-*)` e barras da HUD em `transform: scaleX(...)` (zero reflow).
4. **Atualização final da documentação:** marcar Fase 3 como concluída em `docs/FASES.md`, atualizar `docs/ARQUITETURA.md` e `CLAUDE.md`.

---

## Como Executar com a Dupla (Você + Sócio + Agentes)
- Cada onda (3.1 → 3.6) entra em commits focados com validação obrigatória: `npm run typecheck && npm test && npm run build` + verificação visual no navegador.
- Enquanto você avança nas ondas de código (ex.: 3.1/3.4), seu sócio já pode começar a montar os primeiros mapas no **LDtk** usando o pack `jogo/lpc/` assim que o schema da Onda 3.2 estiver no ar!
