# 04: Reino de Valdoria Editável no LDtk (Tiles + Entidades Animadas)

**What to build:** Migrar o Reino de Valdoria (`town`) para um projeto `.ldtk` compilado: terreno, estradas, lago, praça, cercas e vegetação ficam editáveis em camadas de tiles usando os tilesets do projeto, enquanto os marcos animados (Castelo, Fonte, Forja, Navio, Moinho, Portais), NPCs, portas de interiores e fontes de luz passam a ser posicionados como Entidades LDtk (preservando todas as animações atuais e derivando colisores automaticamente). A partir deste ticket, o sócio já pode abrir o Reino no editor LDtk e editar o mapa visualmente em paralelo.

**Blocked by:** 03: Tracer Bullet LDtk — Compilador + Interiores Editáveis (Taverna e Casa)

**Status:** ready-for-agent

- [ ] O Reino de Valdoria carrega terreno, colisores, NPCs, portais dos 10 mundos, portas da Taverna/Casa, marcos animados e luzes a partir do mapa `.ldtk` compilado
- [ ] Mover um NPC, luz ou portal no projeto `.ldtk` e recompilar atualiza automaticamente posição visual, colisão, interação, rastreador de recompensa e menu contextual do botão direito
- [ ] Todas as animações de marcos do Reino (água da fonte, fogo da forja, portais, navio, vida ambiente) e o multiplayer de presença no Reino continuam funcionando sem regressão visual
- [ ] O mapa compilado do Reino passa na validação automática de integridade do compilador e no fluxo completo `npm run typecheck && npm test && npm run build`
- [ ] Verificação visual comparativa no navegador (praça dos portais, centro, lago, porto e noite) sem erros no console
