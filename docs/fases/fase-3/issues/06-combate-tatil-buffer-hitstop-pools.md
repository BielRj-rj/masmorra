# 06: Combate Tátil — Input Buffer (120 ms), Dodge-Cancel, Hitstop Seletivo, Trauma² Shake & Pools Zero-GC

**What to build:** Elevar o *game feel* do combate ao padrão *Drakantos* / *Hades*: adicionar *input buffering* de 120 ms para ataque, Dash e skills `Q/E/R` com janela de *dodge-cancel* no recovery; adicionar hitstop puramente visual/local (35–80 ms) disparado seletivamente em críticos, skills `Q/E/R`, golpes pesados e abate de elites/chefes sem jamais pausar o relógio de simulação/rede; substituir o tremor simples por screen shake `Trauma²` com opção "Reduzir tremor de tela" no menu de pausa e respeito a `prefers-reduced-motion`; e migrar projéteis, partículas e números de dano flutuantes para Object Pools zero-GC (eliminando a recriação de arrays por frame).

**Blocked by:** 02: Movimento 360° em Combate + Mira Dual (Cursor Desktop / Auto-Mira Mobile) + Dash Direcional

**Status:** ready-for-agent

- [ ] Pressionar Dash ou skill `Q/E/R` até 120 ms antes do término de uma ação ou cooldown executa automaticamente no primeiro tick válido, e o Dash cancela a janela de recovery do ataque
- [ ] Críticos, skills `Q/E/R`, golpes pesados e abates de elites/chefes aplicam hitstop visual local (35–80 ms) sem congelar o relógio de rede ou timers globais
- [ ] Screen shake usa modelo `Trauma²` suave com clamping; ativar "Reduzir tremor de tela" no menu de pausa (ou ter `prefers-reduced-motion: reduce` no sistema) atenua/desliga o shake e persiste a preferência
- [ ] Projéteis, partículas e números de dano flutuantes reutilizam Object Pools zero-GC com laços imperativos no tick principal, sem `.filter()` recriando arrays a 60 Hz
- [ ] Testes headless cobrem expiração/consumo do input buffer, *dodge-cancel*, decaimento `Trauma²` e reutilização dos pools
- [ ] `npm run typecheck && npm test && npm run build` verdes e verificação jogada em combate intenso sem erros no console
