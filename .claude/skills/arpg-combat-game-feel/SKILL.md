---
name: arpg-combat-game-feel
description: >-
  Use when tuning ARPG combat feel, juice, hitstop/hitfreeze, trauma-based screen shake,
  knockback, AoE telegraphing, input buffering, animation cancel windows, floating damage
  numbers, Web Audio SFX feedback, or ARPG stat/damage modifier pipelines.
---

# ARPG Combat & Game Feel

Regras concretas para transformar combate 2D em combate tátil, justo e viciante (estilo *Drakantos* / *Hades* / *Wild Rift*).

## Princípios Obrigatórios

1. **Anatomia de Golpe em 4 Fases (em ticks determinísticos):**
   - `Startup` (antecipação legível) → `Active` (hitbox ligada, 1–4 ticks, slash arc) → `Recovery` (peso do golpe) → `Cancel Windows` (janela explícita onde dodge/dash ou próximo golpe do combo cancela o recovery).
2. **Input Buffering (100–150 ms):**
   - Guardar o último input de ataque/skill/dodge por `100–150 ms`. Se o jogador apertar Dodge um pouco antes do recovery acabar, dispara no primeiro tick legal. Elimina sensação de "botão engolido".
3. **Empilhamento de Impacto (Hit Reaction Stack):**
   - **Hitstop (Hitfreeze):** 30–50 ms (golpe leve), 60–90 ms (crítico/pesado). **Regra multiplayer:** o hitstop é **puramente visual/local** (congela sprite/animação/câmera por alguns frames), nunca pausa o relógio da simulação de rede!
   - **Screen Shake (`Trauma²`):** `trauma = clamp(trauma + add, 0, 1)`, decaimento linear por segundo; deslocamento `maxOffset * trauma * trauma * noise(t)`. Sempre oferecer opção de reduzir/desligar shake.
   - **Hit-Flash (1–3 frames branco)** + **Knockback com atrito** + **Partículas direcionais** + **Floating Damage Numbers** (poolados, cor/escala distinta para Normal / Crit / Elemental / Heal).
4. **Telegraphing Justo de AoE:**
   - Todo golpe forte de inimigo/boss combina: (a) postura de wind-up, (b) som de carga, (c) decal no chão com contorno fixo da área máxima + preenchimento interno progressivo (0% → 100%) marcando o instante exato do impacto.
5. **Web Audio API Profissional:**
   - Destravar `AudioContext` no primeiro `pointerdown`/`keydown`.
   - Pré-decodificar `AudioBuffer`; aplicar variação aleatória de pitch (`detune ±80–150 cents`) para evitar *machine-gun effect*.
   - **Voice Limiting** (ex.: máx. 16 vozes simultâneas + cooldown de 30–50 ms por `sfxId` igual) e `suspend()` automático em `visibilitychange`.
6. **Pipeline de Stats & PRNG Determinístico:**
   - Fórmula canônica com cache *lazy* (`dirty` flag invalidada só ao adicionar/remover buff ou item):
     `Final = clamp((Base + ΣFlat) * (1 + ΣAdditive%) * ΠMultiplicative, min, max)`
   - Políticas explícitas de buff: `REFRESH_DURATION`, `STACK_INTENSITY` (com cap), `INDEPENDENT`, `HIGHEST_WINS`.
   - Usar PRNG seedável (`createSeededRng` em `src/shared/math.ts`) no lugar de `Math.random()` em fórmulas testáveis.

## Anti-Patterns Críticos

| Anti-Pattern | Correção Obrigatória |
|---|---|
| Pausar o loop global do server em hitstop | Hitstop puramente local/visual no cliente. |
| `Math.random() * 12` como screen shake | Modelo `trauma²` com ruído suave + clamping + toggle de acessibilidade. |
| Tocar o mesmo som 20× no mesmo frame em AoE | Throttling por `sfxId` (40 ms) + voice limit + pitch variation. |
| Recalcular todos os equipamentos/buffs a 60Hz | Cache `dirty` no objeto de stats. |
| AoE instantâneo sem aviso visual | Contorno fixo + preenchimento de progresso + wind-up antes da ativação. |

## Checklist de Verificação (DoD)

- [ ] Input buffer (`>= 100 ms`) ativo para combos e dodge-cancel.
- [ ] Impactos disparam hit-flash, knockback, partículas, damage number poolado e SFX com variação de pitch.
- [ ] Todo AoE inimigo mostra área + tempo de detonação claramente.
- [ ] Pipeline de stats coberto por testes unitários (flat + aditivo + multiplicativo + expiração).
