# 05: Renderização em 6 Camadas, Câmera Sem Pixel Swimming & Lightmap 2D

**What to build:** Consolidar o pipeline de renderização Canvas 2D em 6 camadas explícitas (`groundLayer → decalsLayer → ySortLayer → overheadLayer → lightLayer → vfxEmissiveLayer`) no Reino, Interiores, Zonas e Combate, com câmera acumulada em `float64` e snap inteiro na renderização para eliminar *pixel swimming* em movimentos diagonais e zoom, eliminando `shadowBlur` no hot path e entregando iluminação 2D offscreen (ciclo dia/noite + luzes aditivas de tochas/janelas/magias + VFX emissivos brilhando acima da escuridão).

**Blocked by:** 03: Tracer Bullet LDtk — Compilador + Interiores Editáveis (Taverna e Casa)

**Status:** ready-for-agent

- [ ] A cena segue a ordem formal de 6 camadas e ordena apenas entidades visíveis no `ySortLayer` pela âncora dos pés, nunca misturando tiles estáticos no sort
- [ ] O personagem passa coerentemente atrás de copas de árvores, telhados e arcos (`overheadLayer`) e na frente de bases e troncos
- [ ] Movimento diagonal e variação de zoom não produzem *pixel swimming* nem costuras visíveis entre chunks
- [ ] O lightmap 2D offscreen compõe o ciclo dia/noite com luzes radiais aditivas (tochas, postes, janelas, magias) enquanto projéteis e partículas emissivas permanecem vibrantes acima do lightmap
- [ ] Nenhum `shadowBlur` permanece no hot path de renderização; objetos fora do viewport são descartados por frustum culling
- [ ] `npm run typecheck && npm test && npm run build` verdes e verificação visual dia/noite e combate sem erros no console
