# 07: Engine de Áudio Web Audio (SFX Procedurais + Controles no Menu de Pausa)

**What to build:** Entregar uma engine de áudio profissional sobre a Web Audio API com síntese procedural leve (zero arquivos pesados no bundle inicial) e registro opcional para futuros `.ogg`/`.mp3` por `sfxId`. Cobrir os principais eventos do jogo (ataque, crítico, dash, skills `Q/E/R`, dano recebido, abate de elite/chefe, moeda, level-up, abertura de baú e alerta de chefe) com destravamento seguro no primeiro gesto, variação aleatória de pitch (`±80–150 cents`), teto de 16 vozes simultâneas, cooldown de 40 ms por `sfxId` contra *machine-gun effect*, pausa automática em `visibilitychange`, e controles de volume e silenciar no menu de pausa.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] A engine destrava o contexto de áudio no primeiro gesto do usuário (`pointerdown`/`keydown`) sem gerar erros nem avisos de autoplay no console
- [ ] Acertos em área simultâneos (ex.: explosão em 10+ inimigos) respeitam o limite de vozes (16) e o cooldown por `sfxId` (40 ms) com variação de pitch, sem distorção ou *machine-gun effect*
- [ ] Trocar de aba suspende o áudio automaticamente (`visibilitychange`) e retoma ao voltar se não estiver silenciado
- [ ] O menu de pausa oferece controles persistidos de volume e mute que funcionam imediatamente no desktop e no mobile
- [ ] Qualquer `sfxId` pode receber uma URL `.ogg`/`.mp3` no futuro sem alterar os chamadores no código do jogo
- [ ] O seam de áudio é coberto por testes headless em Vitest (usando driver injetável) validando voice limit, throttling por `sfxId`, mute/volume e suspend/resume
- [ ] `npm run typecheck && npm test && npm run build` verdes
