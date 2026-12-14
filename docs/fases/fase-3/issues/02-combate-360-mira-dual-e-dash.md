# 02: Movimento 360° em Combate + Mira Dual (Cursor Desktop / Auto-Mira Mobile) + Dash Direcional

**What to build:** Levar o motor de movimento livre 360° com *corner sliding* para todas as runs de combate (Masmorra/Exploração e Zona Aberta), eliminando o travamento na fileira sul de árvores da Zona Aberta e removendo definitivamente o movimento em blocos de 32px. Introduzir mira dual: no desktop, ataque básico e skills ativas `Q/E/R` miram na direção do cursor do mouse; no celular/tablet (touch), mantêm auto-mira inteligente no inimigo visível mais próximo. Cartas de upgrade passivas continuam com auto-alvo inteligente em ambas as plataformas, e o Dash avança na direção do movimento ativo (ou na direção do cursor no desktop quando parado).

**Blocked by:** 01: Movimento Livre 360° com Corner Sliding no Reino, Interiores e Zonas

**Status:** ready-for-agent

- [ ] Nas Masmorras e na Zona Aberta, o herói anda livremente em 360° e desliza sem travar contra paredes, pilares e a fileira sul de árvores da Zona Aberta
- [ ] No desktop, segurar ataque básico ou acionar skills ativas `Q/E/R` dispara/golpeia na direção do cursor do mouse no espaço do mundo
- [ ] No mobile/touch, ataque básico e skills ativas `Q/E/R` continuam mirando automaticamente no inimigo visível mais próximo sem exigir mira manual
- [ ] Cartas passivas/automáticas continuam escolhendo alvos automaticamente tanto no desktop quanto no mobile
- [ ] O Dash (botão direito do mouse, Espaço, Shift ou botão mobile) avança na direção do movimento quando o jogador está andando e na direção do cursor (desktop) ou facing (mobile) quando parado
- [ ] O movimento rígido em grade de 32px é removido do jogo sem deixar código morto
- [ ] `npm run typecheck && npm test && npm run build` verdes e verificação jogada em Masmorra e Zona Aberta sem erros no console
