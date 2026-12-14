# Fase 3 — Estilo Drakantos: Movimento 360°, Mapas LDtk & Combate Tátil

**Status:** ready-for-agent

---

## Problem Statement

O jogador hoje enfrenta três atritos que impedem o **Masmorra** de entregar a sensação de ARPG de ação fluido estilo *Drakantos*:

1. **Movimentação rígida e travamentos:** o herói anda em blocos rígidos de 32px em apenas 4 direções (causando sensação de atraso ao desviar de projéteis e AoEs) e ainda fica preso em quinas de obstáculos como a fileira sul de árvores da Zona Aberta e o pilar do arco da Praça dos Portais no Reino.
2. **Mapas engessados em código e visual plano:** o Reino e os interiores (Taverna e Casa) são montados com coordenadas hardcoded em TypeScript, impedindo os criadores de editar terreno, construções, luzes ou NPCs visualmente; além disso, a câmera sofre *pixel swimming* em movimentos diagonais e a renderização mistura camadas de profundidade sem um pipeline formal de iluminação 2D.
3. **Combate sem peso tátil nem leitura tática de horda:** no desktop, o ataque básico e as skills ativas `Q/E/R` dependem de auto-mira em vez do cursor; inputs apertados perto do fim de uma animação são perdidos; não há feedback sonoro (Web Audio) nem hitstop/tremor físico calibrado; inimigos se empilham e atacam sem coordenação de cerco, enquanto a simulação recria mais de uma dúzia de arrays por frame a 60 Hz.

---

## Solution

Transformar a experiência central do **Masmorra** em um ARPG 2D pixel-art responsivo, editável e tátil:

- **Movimento livre 360° com *corner sliding*:** substituir completamente o grid rígido de 32px por um motor circular compartilhado entre cliente e servidor, apoiado por um *Spatial Hash Grid* zero-allocation, fazendo o herói deslizar suavemente em quinas e árvores no Reino, Interiores, Zona Aberta e Masmorras.
- **Mapas editáveis no LDtk:** permitir que os sócios editem visualmente os Interiores (Taverna e Casa) e o Reino no editor **LDtk** (usando o pack *Tiny Tileset* existente), compilando automaticamente em *build-time* para mapas enxutos com chunks visuais, colisores geométricos (`MapCollider`) e entidades posicionáveis (prédios animados, NPCs, portais, portas e luzes).
- **Renderização pixel-art em 6 camadas + Lightmap 2D:** renderizar terreno, decals, entidades ordenadas por pé (`ySort`), sobreposições aéreas, lightmap offscreen (dia/noite + luzes aditivas) e VFX emissivos com câmera de snap inteiro, mantendo Canvas 2D otimizado na Fase 3 e validando em benchmark real se PixiJS v8 será necessário.
- **Combate tátil estilo *Drakantos* / *Hades* + Áudio Web Audio:** mira no cursor do mouse no desktop (auto-mira inteligente preservada no mobile/touch), cartas passivas no auto-alvo, Dash na direção do movimento (ou cursor se parado), *input buffer* de 120 ms com *dodge-cancel*, hitstop visual seletivo, tremor de tela `Trauma²`, pools zero-GC para projéteis/partículas/números de dano e síntese procedural em Web Audio com controles de volume/mute e reduzir tremor no menu de pausa.
- **IA tática com Combat Director e telegraphs justos:** limitar atacantes simultâneos com tokens/slots, separar inimigos em anel via *Spatial Hash*, manter *leashing* limpo na Zona Aberta e exibir telegraphs progressivos de AoE (0% → 100%) com trocas seguras de fase nos chefes.

---

## User Stories

### Movimento Livre 360° & Colisão
1. Como jogador no Reino, Interiores, Zona Aberta ou Masmorra, quero mover meu herói livremente em 360° (incluindo diagonais na mesma velocidade das direções cardinais), para ter controle preciso e responsivo de ação.
2. Como jogador andando na diagonal contra quinas de paredes, arcos ou troncos de árvore, quero que o herói deslize suavemente ao redor do obstáculo (*corner sliding*), para nunca mais travar na Praça dos Portais ou na borda sul da Zona Aberta.
3. Como jogador no Reino usando mouse, quero continuar clicando no chão para andar até um ponto ou interagir com NPCs/portais/portas, para navegar sem esforço com uma mão.
4. Como jogador no celular ou tablet, quero que o joystick virtual guie o herói suavemente em 360° proporcionais à inclinação do polegar, para jogar com a mesma fluidez do desktop.
5. Como desenvolvedor testando mapas e colisões, quero ativar uma sobreposição de debug com uma tecla dedicada (`F3`) exibindo colisores de mapa, hurtboxes e hitboxes, para diagnosticar travamentos e alcances visualmente.

### Mapas Editáveis no LDtk & Renderização em 6 Camadas
6. Como co-criador do jogo, quero editar os interiores (Taverna e Casa) e o Reino de Valdoria visualmente no editor LDtk, para evoluir o cenário sem editar coordenadas hardcoded em TypeScript.
7. Como co-criador do jogo, quero arrastar prédios animados (Castelo, Fonte, Forja, Navio), NPCs, portais, portas e fontes de luz como entidades dentro do LDtk, para manter todas as animações existentes enquanto reorganizo o Reino livremente.
8. Como desenvolvedor rodando o build, quero que o compilador de mapas valide todas as referências de tilesets, sprites e entidades e gere mapas compilados enxutos compartilháveis com o servidor, para detectar erros antes de publicar e já preparar a Fase 4.
9. Como jogador explorando o Reino e os Mundos, quero que o terreno seja renderizado em chunks cacheados com frustum culling e câmera sem *pixel swimming*, para que os pixels fiquem sempre nítidos em movimentos diagonais e diferentes zooms.
10. Como jogador andando atrás de telhados, arcos e copas de árvores, quero ver profundidade coerente pela âncora dos pés (`ySort`) e camada aérea (`overhead`), para sentir tridimensionalidade top-down 3/4.
11. Como jogador durante o ciclo dia/noite ou em áreas crepusculares, quero ver um lightmap 2D suave com tochas, janelas e magias iluminando o ambiente e efeitos emissivos brilhando acima da escuridão, para reforçar a atmosfera sem derrubar o FPS.

### Combate Tátil, Mira 360° & Web Audio
12. Como jogador no desktop em combate, quero que meu ataque básico e minhas skills ativas `Q/E/R` mirem na direção do cursor do mouse, para escolher exatamente quais alvos atingir ou atravessar.
13. Como jogador no celular ou tablet em combate, quero que meus ataques e skills continuem usando auto-mira inteligente no inimigo visível mais próximo, para jogar confortavelmente em telas sensíveis ao toque.
14. Como jogador acumulando cartas de upgrade passivas durante uma run, quero que habilidades automáticas continuem mirando sozinhas no alvo ideal, para preservar o ritmo *Survivors* enquanto me concentro em posicionar e mirar manualmente.
15. Como jogador pressionando Dash em combate, quero avançar na direção do movimento atual (WASD/joystick) ou, se estiver parado, na direção do cursor no desktop, para esquivar exatamente para onde pretendo.
16. Como jogador em combate intenso, quero que comandos de ataque, Dash ou skills `Q/E/R` pressionados até 120 ms antes do fim de uma ação fiquem em buffer e executem no primeiro tick válido (com *dodge-cancel* no recovery), para nunca sentir "botão engolido".
17. Como jogador acertando críticos, skills `Q/E/R`, golpes pesados ou derrotando elites e chefes, quero sentir um breve hitstop visual local (35–80 ms), hit-flash e tremor de tela calibrado (`Trauma²`) sem pausar o relógio de rede, para que golpes fortes tenham impacto físico real.
18. Como jogador sensível a movimento na tela, quero poder reduzir ou desligar o tremor de tela no menu de pausa (e ter respeito automático a `prefers-reduced-motion`), para jogar com conforto.
19. Como jogador em combate ou abrindo baús/subindo de nível, quero ouvir efeitos sonoros responsivos gerados via Web Audio com leve variação de tom e limite de vozes simultâneas, para ter feedback auditivo agradável sem ruído estourado em acertos em área.
20. Como jogador, quero controlar volume e silenciar o áudio diretamente no menu de pausa e que o som pause automaticamente ao trocar de aba, para não incomodar fora da janela do jogo.

### IA Tática, Combat Director & Chefes
21. Como jogador cercado por uma horda na Masmorra ou Zona Aberta, quero que os inimigos formem um anel tático ao meu redor sem se empilhar no mesmo pixel, para conseguir ler a arena e planejar rotas de fuga.
22. Como jogador enfrentando muitos inimigos ao mesmo tempo, quero que um diretor de combate limite quantos inimigos iniciam ataques simultâneos (com os excedentes circulando/flanqueando), para manter pressão constante sem mortes instantâneas injustas.
23. Como jogador correndo pela Zona Aberta, quero que monstros puxados para longe demais do seu acampamento retornem à origem limpando aggro e recuperando vida (*leashing*), para manter encontros organizados por região.
24. Como jogador enfrentando elites e chefes, quero ver telegraphs de AoE com contorno fixo da área máxima, preenchimento progressivo de 0% a 100% e aviso sonoro/visual acessível (não dependente apenas de cor), para ter clareza exata do momento de usar o Dash.
25. Como jogador lutando contra chefes multi-fase, quero que trocas de fase aconteçam ao fim de um golpe/recovery limpando ataques pendentes, para evitar hitboxes invisíveis ou sobrepostas.

### Performance & Mobile/Tablet
26. Como jogador em celular ou tablet durante ondas grandes (150–200 inimigos), quero que projéteis, partículas, números de dano e consultas espaciais operem com pools/buffers reutilizáveis sem engasgos de Garbage Collector, mantendo a taxa de quadros fluida.
27. Como jogador no celular ou tablet no Reino, quero poder segurar o dedo (toque longo) sobre o chão, NPCs, portais ou jogadores para abrir o menu contextual, trazendo paridade com o botão direito do desktop.
28. Como jogador em celulares com *notch* ou barras dinâmicas, quero que a HUD respeite `100dvh`, `safe-area-inset-*` e atualize barras sem causar *layout reflow*, mantendo botões sempre acessíveis.

---

## Implementation Decisions

### 1. Física 360° & Spatial Hash Compartilhados
- **Substituição integral do grid 32px:** o movimento em blocos de 4 direções é removido; Reino, Interiores, Zona Aberta e Masmorras passam a usar um único módulo profundo de movimentação livre 360° apoiado pela resolução circular (`Circle vs AABB` e `Circle vs Circle`, 2–4 iterações) já residente na camada compartilhada agnóstica de runtime.
- **Spatial Hash Grid zero-allocation:** um módulo compartilhado de broad-phase espacial com chave inteira de 32 bits (sem strings) e buffer scratch reutilizável atende tanto a consultas de colisores estáticos (`MapCollider`) quanto à separação e busca de vizinhos entre inimigos.
- **Debug Overlay (`F3`):** alternável apenas em runtime no cliente, desenha colisores de mapa, hurtboxes e hitboxes acima da cena sem custo quando desligado.

### 2. Pipeline de Mapas LDtk
- **Contrato `CompiledMap` compartilhado:** define metadados do mapa, dimensões em tiles, camadas de tiles fatiadas em chunks (`16×16` tiles), lista de `MapCollider`, grade de navegação booleana e lista de entidades tipadas (`npc`, `portal`, `door`, `landmark`, `spawn`, `light`, `prop`).
- **Compilação em build-time:** um compilador CLI transforma projetos `.ldtk` versionados no repositório em arquivos compilados enxutos consumidos por cliente e servidor; o navegador nunca carrega `.ldtk` bruto.
- **Validação de integridade:** o compilador falha em build-time se qualquer tileset, sprite ou identificador de entidade referenciado não existir.
- **Escopo de migração na Fase 3:** Interiores (Taverna e Casa) entram como piloto imediato, seguidos pelo Reino de Valdoria com terreno/muros/lago em tiles LDtk e prédios animados/NPCs/portais/luzes como entidades posicionáveis. Zona Aberta e Masmorras permanecem procedurais, mas passam a emitir o mesmo conjunto de `MapCollider` para o motor unificado.

### 3. Renderização em 6 Camadas & Câmera Nítida
- **Renderizador Canvas 2D otimizado em 6 camadas explícitas:** `groundLayer` (chunks com cache LRU e frustum culling) → `decalsLayer` (sombras de contato, destino de clique, telegraphs AoE) → `ySortLayer` (somente entidades visíveis ordenadas pela âncora dos pés `baseY + elevation * tileH`) → `overheadLayer` (telhados, arcos e copas) → `lightLayer` (lightmap offscreen de ciclo dia/noite + luzes aditivas composto em `multiply`) → `vfxEmissiveLayer` (projéteis e partículas brilhantes acima do lightmap).
- **Câmera sem *pixel swimming*:** acumulação em ponto flutuante (`float64`) com snap inteiro na matriz de desenho e `imageSmoothingEnabled = false`.
- **Higiene de render:** zero `shadowBlur` no hot path; sombras elípticas simples ou pré-cacheadas.
- **Decisão PixiJS v8:** condicionada a benchmark objetivo no encerramento da Fase 3 e registrada em ADR caso o orçamento de frame (`<= 8 ms` JS) não se sustente em mobile.

### 4. Combate Tátil, Mira Dual & Web Audio
- **Mira dual Desktop/Mobile:** o sistema de entrada rastreia o último ponteiro ativo; no desktop, ataque básico e skills `Q/E/R` recebem o ângulo do cursor no espaço do mundo; no touch/mobile, mantêm auto-alvo no inimigo visível mais próximo. Cartas passivas/automáticas permanecem com auto-alvo em ambas as plataformas. Dash segue o vetor de movimento ativo ou, se parado, o ângulo de mira/cursor.
- **Input Buffer & Dodge-Cancel:** módulo dedicado armazena intenções de ataque, Dash e skills `Q/E/R` por 120 ms e libera o consumo no primeiro tick legal, permitindo cancelar a fase de recovery com Dash.
- **Feedback de impacto:** hitstop puramente visual/local (35–80 ms) disparado somente em críticos, skills `Q/E/R`, golpes pesados e abate de elites/chefes — jamais pausando o clock de simulação/rede. Screen shake usa modelo `Trauma²` com decaimento linear, ruído suave, toggle no menu de pausa e respeito a `prefers-reduced-motion`.
- **Object Pools zero-GC:** projéteis, partículas e números de dano flutuantes passam a usar pools pré-alocados com iteração imperativa no tick principal, eliminando recriação de arrays por frame.
- **Motor Web Audio:** encapsulado atrás de interface pequena (`play(sfxId, opts)`, `setVolume`, `setMuted`, `suspend`, `resume`) com driver de `AudioContext` injetável; entrega síntese procedural leve na Fase 3 (ataque, crítico, dash, skill, dano, level-up, moeda, baú, alerta de chefe) com variação de pitch (`±80–150 cents`), teto de 16 vozes simultâneas, cooldown de 40 ms por `sfxId`, `suspend()` em `visibilitychange` e registro opcional de URLs `.ogg`/`.mp3` por `sfxId`.

### 5. IA Tática, Combat Director & Chefes
- **Combat Director por tokens/slots:** controla cota máxima de atacantes simultâneos por jogador (2–3 melee + 2 ranged); inimigos sem token executam `CIRCLE_STRAFE`/flanco em volta do alvo.
- **Separação via Spatial Hash:** substitui a separação `O(N²)` atual por consulta local de vizinhos no `SpatialHashGrid`.
- **FSM modular & Leashing:** formaliza os estados (`IDLE`, `ALERT`, `CHASE`, `CIRCLE_STRAFE`, `WINDUP`, `ATTACK`, `RECOVERY`, `STAGGER`, `LEASH_RETURN`, `DEAD`) e garante retorno limpo ao ponto de origem na Zona Aberta.
- **Telegraphs & HFSM de Chefes:** decals progressivos (contorno fixo + preenchimento 0%→100% + ícone/forma de alerta) sincronizados com som de carga; chefes trocam de fase somente ao fim do recovery, limpando hitboxes/telegraphs pendentes no `onExit`.

### 6. Paridade Mobile/Tablet
- **Menu contextual por toque longo:** pressionar e manter por ~450 ms sem arrastar no canvas do Reino/Zonas/Interiores abre o menu contextual já existente, sem interferir no joystick virtual de arraste.
- **HUD livre de reflow:** viewport em `100dvh`, margens com `env(safe-area-inset-*)` e barras de vida/XP/chefe animadas via `transform: scaleX(...)`.

---

## Testing Decisions

### O que constitui um bom teste nesta fase
- Testar **comportamento externo através da interface do módulo**, nunca detalhes privados internos (estado intermediário de laços, nomes de variáveis privadas ou ordem interna de chamadas).
- Todos os testes automatizados rodam 100% headless em Vitest (Node.js), sem tocar `dados/banco.json` e mantendo `src/shared/` livre de dependências de DOM ou Node.
- Cada fatia vertical entregue também passa por verificação visual/jogada no navegador sem erros no console e pelo gate obrigatório (`npm run typecheck && npm test && npm run build`).

### Os 4 Seams de Teste Aprovados
1. **Seam de Física & Espaço (camada compartilhada):** valida normalização 360° (velocidade diagonal == cardinal), *corner sliding* em AABB e Circle sem travar ou vibrar, corredores em L e consultas/atualizações zero-allocation do `SpatialHashGrid`.
2. **Seam do Compilador LDtk:** alimenta fixtures `.ldtk` sintéticos e valida o `CompiledMap` resultante (chunks, `MapCollider[]`, entidades tipadas e falha controlada quando um asset/entidade é inválido).
3. **Seam de Combate & Diretor de IA:** exercita `InputBuffer` (expiração de 120 ms e *dodge-cancel*), `CombatDirector` (teto de atacantes simultâneos e liberação de token ao morrer/cancelar), separação anti-stacking, *leashing* e transição limpa de fase de chefe.
4. **Seam de Áudio (`SoundEngine` com driver injetável):** valida destravamento seguro, teto de vozes simultâneas, cooldown por `sfxId` (anti *machine-gun*), controle de mute/volume e pausa em `visibilitychange` sem precisar de navegador real.

### Prior Art no Repositório
- Testes puros de física e matemática já seguem o padrão headless de Vitest na suíte compartilhada (`resolveCircleVsAABB`, `resolveCircleMovement`, `createSeededRng`).
- Testes de servidor usam injeção de relógio (`now: () => number`) e adaptador *in-memory* (`InMemoryGameStore`) — o mesmo padrão de relógio/driver injetável será aplicado aos seams de `InputBuffer`, `CombatDirector` e `SoundEngine`.
- Testes de cliente já validam helpers puros sem DOM acoplado (`clampMenuPosition`, `resolveLabelY`, loop de passo fixo).

---

## Out of Scope

- **Multiplayer autoritativo de combate, predição/reconciliação, interpolação de entidades remotas e AoI no servidor** — pertencem à **Fase 4**.
- **Migração de autenticação para `gvi_auth` (NestJS/PostgreSQL/Argon2id/2FA)** — pertence à **Fase 5**.
- **Desenhar os 10 Mundos Abertos ou todas as Masmorras manualmente no LDtk** — continuam procedurais nesta fase (sobre os novos colisores `MapCollider`).
- **Migração obrigatória do renderizador para PixiJS v8** — só será avaliada em ADR com base no benchmark final da Fase 3.
- **Trilha sonora musical completa ou dublagem** — a Fase 3 entrega a engine Web Audio + SFX de combate/UI com slot pronto para futuros `.ogg`/`.mp3`.
- **Novas classes jogáveis, pets no Canil, sistema de pesca ou viagens de navio** — escopo de conteúdo pós-fundação.

---

## Further Notes

- **Compatibilidade preservada (ADR-0001 / ADR-0002):** `server.js` continua bundle CJS zero-deps compatível com `iniciar.bat`, `jogo/lpc/` nunca é apagado pelo build e todas as invariantes de segurança seguem intactas.
- **Fluxo colaborativo com o sócio:** assim que o compilador LDtk e o piloto dos interiores aterrizarem, o sócio já pode abrir os `.ldtk` no editor gratuito LDtk e evoluir o visual do Reino em paralelo às fatias de combate e IA.
