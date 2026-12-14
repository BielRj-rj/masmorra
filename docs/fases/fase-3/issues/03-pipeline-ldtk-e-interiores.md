# 03: Tracer Bullet LDtk — Compilador + Interiores Editáveis (Taverna e Casa)

**What to build:** Entregar o primeiro fluxo completo ponta a ponta do editor **LDtk** até a tela do jogador: definir o contrato compartilhado `CompiledMap` (chunks visuais, colisores geométricos `MapCollider`, grade de navegação e entidades tipadas), criar o compilador CLI em build-time com validação de integridade de tilesets/sprites/entidades, criar o renderizador genérico de chunks com cache LRU e frustum culling, e migrar os Interiores (*Taverna* e *Casa*) para rodarem a partir de projetos `.ldtk` compilados preservando todos os residentes, móveis, porta de saída, cama e troféus.

**Blocked by:** 01: Movimento Livre 360° com Corner Sliding no Reino, Interiores e Zonas

**Status:** ready-for-agent

- [ ] O compilador transforma projetos `.ldtk` em mapas compilados enxutos compartilháveis entre cliente e servidor, falhando com mensagem clara se qualquer tileset, sprite ou entidade referenciada não existir
- [ ] O navegador nunca carrega arquivos `.ldtk` brutos em runtime, apenas o mapa compilado
- [ ] Taverna e Casa renderizam a partir dos respectivos mapas `.ldtk` compilados com colisões geométricas geradas pelo mapa (sem coordenadas de parede hardcoded)
- [ ] Entrar e sair da Taverna e da Casa, falar com Rosa, Seu Tonho e Lírio, usar a cama, ver troféus e exibir móveis comprados com a Zara funcionam identicamente ao comportamento atual
- [ ] O seam do compilador LDtk é coberto por testes headless em Vitest validando chunks, colisores, entidades e erro controlado em referência inválida
- [ ] `npm run typecheck && npm test && npm run build` verdes e compatibilidade mantida tanto em `npm run dev` quanto em `node server.js`
