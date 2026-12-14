# 01: Movimento Livre 360° com Corner Sliding no Reino, Interiores e Zonas

**What to build:** Substituir o passo rígido em blocos de 32px pelo movimento livre em 360° no Reino, nos Interiores (Taverna e Casa) e nas Zonas, permitindo andar em qualquer direção (WASD/setas, joystick virtual e clique-para-andar) com velocidade diagonal igual à velocidade cardinal e deslize suave em quinas e troncos (*corner sliding*) apoiado por uma grade espacial zero-allocation, eliminando travamentos no arco da Praça dos Portais e demais obstáculos do hub. Inclui sobreposição de debug alternável (`F3`) exibindo colisores de mapa, hurtboxes e hitboxes.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] No Reino, Interiores e Zonas, andar na diagonal tem exatamente a mesma velocidade das direções cardinais (validado por teste headless no seam de física compartilhada)
- [ ] Pressionar diagonal contra o pilar do arco da Praça dos Portais, paredes, mesas, árvores e bordas do lago desliza suavemente ao redor do obstáculo sem travar nem vibrar
- [ ] Clique-para-andar, interação com NPCs/portais/portas, menu contextual do botão direito e joystick virtual mobile continuam funcionando sem regressão
- [ ] A grade espacial zero-allocation (chave inteira e buffer scratch reutilizável) resolve consultas de colisores e passa em testes headless cobrindo `Circle vs AABB`, `Circle vs Circle`, corredores em L e múltiplas entidades
- [ ] Pressionar `F3` alterna o debug overlay desenhando colisores de mapa, hurtboxes e hitboxes sem impactar a performance quando desligado
- [ ] `npm run typecheck && npm test && npm run build` verdes e verificação visual no navegador com 0 erros no console
