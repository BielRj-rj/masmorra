---
name: arpg-web-hud-controls
description: >-
  Use when building HTML/CSS HUD overlays over a game canvas, syncing game state without
  layout reflow or GC spikes, designing responsive desktop+mobile layouts, implementing
  virtual touch joysticks/action buttons, or ensuring UI accessibility.
---

# ARPG Web HUD & Controls (Desktop + Mobile)

Como construir interfaces ricas (HUD, inventário, chat, clã, diálogos, botões estilo Wild Rift) em HTML/CSS sobre o `<canvas>` sem derrubar o FPS.

## Princípios Obrigatórios

1. **Camada HUD sobre Canvas sem Reflow:**
   - Raiz em viewport segura: `100dvw × 100dvh`, `overflow: hidden`, `touch-action: none`, `overscroll-behavior: none`, respeitando `env(safe-area-inset-*)` (notch/barras mobile).
   - Container da HUD com `pointer-events: none`; apenas botões, joystick e painéis abertos usam `pointer-events: auto`.
2. **Fronteira Canvas ↔ DOM (Zero Thrashing a 60 FPS):**
   - **Nunca** atualizar DOM/React a 60 Hz com posição `(x, y)` ou ângulo do joystick.
   - Atualizar HUD apenas quando o valor realmente mudar (dirty check) ou em taxa reduzida (`10 Hz` para timers de cooldown).
   - No virtual joystick mobile, atualizar o knob diretamente via `el.style.transform = \`translate3d(${x}px, ${y}px, 0)\`` — nunca via `left`/`top`.
3. **Animações Somente em Propriedades GPU (`transform` e `opacity`):**
   - Barras de HP/MP/XP/Boss devem preferir `transform: scaleX(ratio)` com `transform-origin: left center` em vez de animar `width` (que dispara *Layout Reflow*).
4. **Controles Unificados (Teclado+Mouse, Touch Mobile e Gamepad):**
   - Desktop: WASD/Setas + mira no cursor + clique/espaço + Q/E/R + atalhos de menu.
   - Mobile: joystick virtual rastreando `pointerId`/`touch.identifier` independente dos botões de ataque/skill (`>= 48×48 px`), disparando no `pointerdown` (não `click`, que tem atraso).
   - Evitar hover preso no mobile usando `@media (hover: hover)` para efeitos de hover.
   - Desabilitar seleção acidental: `user-select: none`, `-webkit-touch-callout: none`, `-webkit-tap-highlight-color: transparent`.
5. **Acessibilidade:**
   - Não depender apenas de cor (vermelho/verde) em telegraphs e raridades (usar ícone/forma/texto).
   - Suportar `prefers-reduced-motion` (e toggle interno) para suavizar screen shake e flashes.

## Anti-Patterns Críticos

| Anti-Pattern | Correção Obrigatória |
|---|---|
| `el.style.width = hp + '%'` ou `innerHTML` todo frame (60 Hz) | Dirty-check + `transform: scaleX(...)` + `textContent` apenas quando mudar. |
| Usar `100vh` cortando botões no iOS/Android | Usar `100dvh` + `env(safe-area-inset-*)`. |
| Botões de ataque reagindo a `click` no mobile | Reagir a `pointerdown` com `touch-action: none` e `pointerId`. |
| Abrir menu travando ou quebrando a conexão multiplayer | Menus sobrepostos sem congelar o relógio de rede (padrão já adotado no Masmorra). |

## Checklist de Verificação (DoD)

- [ ] Arrastar joystick + spammar skills no mobile não dispara scroll, zoom nem seleção de texto.
- [ ] HUD atualiza sem picos de *Layout / Recalculate Style* no DevTools Performance.
- [ ] Funciona em desktop (16:9 / ultrawide) e mobile landscape/portrait com safe-areas.
