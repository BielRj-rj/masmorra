# 09: Paridade Mobile/Tablet, Benchmark (200 Mobs) & ADR Canvas 2D vs PixiJS v8

**What to build:** Fechar a Fase 3 garantindo experiência nativa no celular e tablet e validando objetivamente o orçamento de performance antes da Fase 4: adicionar abertura do menu contextual por toque longo (~450 ms sem arrastar) no Reino, Interiores e Zonas sem conflitar com o joystick virtual; ajustar a HUD para `100dvh`, `env(safe-area-inset-*)` e barras animadas via `transform: scaleX(...)` sem reflow; rodar benchmark reproduzível de simulação com 200 inimigos e 250 projéteis/partículas (`update <= 4 ms`); registrar o ADR-0004 decidindo manter Canvas 2D otimizado ou adotar PixiJS v8 com base nos números reais; e atualizar a documentação viva encerrando a Fase 3.

**Blocked by:** 04: Reino de Valdoria Editável no LDtk (Tiles + Entidades Animadas); 05: Renderização em 6 Camadas, Câmera Sem Pixel Swimming & Lightmap 2D; 06: Combate Tátil — Input Buffer (120 ms), Dodge-Cancel, Hitstop Seletivo, Trauma² Shake & Pools Zero-GC; 07: Engine de Áudio Web Audio (SFX Procedurais + Controles no Menu de Pausa); 08: IA Tática — Combat Director (Tokens), Separação via Spatial Hash, Leashing & Telegraphs de Chefes

**Status:** ready-for-agent

- [ ] Segurar o dedo por ~450 ms (sem arrastar) sobre o chão, NPC, portal, porta ou jogador online no Reino abre o menu contextual normalmente, enquanto arrastar aciona o joystick virtual sem conflito
- [ ] A HUD usa `100dvh`, respeita `safe-area-inset-*` (notch/barras móveis), não gera hover travado em touch e anima barras de vida/XP/chefe via `transform: scaleX(...)` sem disparar layout reflow
- [ ] Benchmark automatizado comprova simulação com 200 inimigos + 250 projéteis/partículas dentro do orçamento (`update <= 4 ms`) sem picos agressivos de GC
- [ ] ADR-0004 registrado documentando a decisão baseada em métricas reais entre permanecer em Canvas 2D otimizado ou planejar adaptador PixiJS v8
- [ ] Documentação viva (`docs/FASES.md`, `docs/ARQUITETURA.md` e `CLAUDE.md`) atualizada marcando a Fase 3 como entregue e abrindo o caminho limpo para a Fase 4
- [ ] `npm run typecheck && npm test && npm run build` verdes e verificação em viewport desktop e mobile/tablet sem erros no console
