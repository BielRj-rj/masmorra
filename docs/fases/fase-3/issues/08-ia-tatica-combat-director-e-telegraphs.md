# 08: IA Tática — Combat Director (Tokens), Separação via Spatial Hash, Leashing & Telegraphs de Chefes

**What to build:** Dar comportamento tático e justo aos 80 inimigos e 10 chefes: introduzir um Combat Director por tokens/slots (limitando atacantes simultâneos contra o mesmo jogador a 2–3 melee + 2 ranged, colocando o excedente em `CIRCLE_STRAFE`/flanco); trocar a separação `O(N²)` de inimigos por separação suave via `SpatialHashGrid` para que hordas formem anel sem se empilhar no mesmo pixel; formalizar a FSM de inimigos com `LEASH_RETURN` limpo na Zona Aberta; e renderizar telegraphs progressivos de AoE (contorno fixo + preenchimento 0% → 100% + forma/ícone acessível na camada `decalsLayer`) com troca de fase dos chefes (HFSM) apenas ao fim do recovery limpando hitboxes/telegraphs pendentes.

**Blocked by:** 01: Movimento Livre 360° com Corner Sliding no Reino, Interiores e Zonas; 05: Renderização em 6 Camadas, Câmera Sem Pixel Swimming & Lightmap 2D

**Status:** ready-for-agent

- [ ] Com 12+ inimigos ativos, o Combat Director impede que mais do que o teto de tokens inicie ataque ao mesmo tempo, e tokens são liberados imediatamente quando o atacante morre, é atordoado ou sai de alcance
- [ ] Inimigos vizinhos se separam via `SpatialHashGrid` (sem laço `O(N²)`) formando cerco legível em volta do herói sem empilhar no mesmo pixel
- [ ] Na Zona Aberta, monstros puxados além do raio de leash entram em `LEASH_RETURN`, retornam ao ponto de origem sem travar em obstáculos, limpam aggro e recuperam vida
- [ ] Todos os golpes AoE de elites e chefes exibem contorno fixo da área máxima, preenchimento progressivo de 0% a 100% e sinalização acessível (forma/ícone além de cor) sincronizada com aviso sonoro
- [ ] Chefes multi-fase só trocam de fase ao concluir o recovery do golpe atual, descartando hitboxes/telegraphs pendentes no `onExit`
- [ ] O seam de IA & Combat Director é coberto por testes headless em Vitest (teto de tokens, separação anti-stacking, leash e transição segura de fase de boss)
- [ ] `npm run typecheck && npm test && npm run build` verdes e verificação jogada contra horda e chefe sem erros no console
