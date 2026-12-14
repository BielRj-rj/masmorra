---
name: arpg-enemy-ai-encounters
description: >-
  Use when building ARPG enemy AI, finite state machines (FSM/HFSM), combat director
  token/slot systems, flocking/separation steering, aggro/leashing, pathfinding budgets,
  or multi-phase boss encounters.
---

# ARPG Enemy AI & Boss Encounters

Arquitetura de IA tática para inimigos em horda, cerco inteligente, leashing limpo e chefões multi-fase sem virar uma função `if/else` de 500 linhas.

## Princípios Obrigatórios

1. **FSM / HFSM Limpa e Data-Driven:**
   - Estados explícitos com `onEnter / onUpdate / onExit`: `IDLE`, `PATROL`, `ALERT`, `CHASE`, `CIRCLE_STRAFE`, `WINDUP`, `ATTACK`, `RECOVERY`, `STAGGER`, `LEASH_RETURN`, `DEAD`.
   - Para chefões, **HFSM** onde cada fase (ex.: 100%→70%, 70%→35%, <35%) troca a tabela de padrões, cadência e cooldowns em pontos seguros (fim do recovery), limpando hitboxes/AoEs pendentes no `onExit`.
2. **Combat Director (Sistema de Tokens / Slots):**
   - Limitar quantos inimigos podem iniciar ataque simultaneamente contra o mesmo jogador (ex.: máx. 2–3 tokens melee + 2 ranged).
   - Inimigos sem token entram em `CIRCLE_STRAFE` / flanco mantendo pressão visual sem causar *instant-kill* injusto.
3. **Steering + Separation (Anti-Stacking):**
   - Aplicar força de separação suave entre inimigos vizinhos (via Spatial Hash) para formarem anel/cerco em volta do jogador em vez de se fundirem no mesmo pixel.
4. **Pathfinding Amortizado (Budget por Tick):**
   - Nunca rodar A\* para 50 inimigos em todo frame de 60Hz.
   - Se houver linha de visão direta no grid de navegação, andar direto (pula A\*).
   - Quando precisar de A\*, usar fila com orçamento fixo por tick (ex.: máx. 5–10 queries/tick) e recalcular apenas quando o alvo muda de célula ou o timer expira (~250 ms).
5. **Aggro & Leashing Limpo:**
   - Cada inimigo guarda `spawnOrigin` e raio de `leash`. Ao ultrapassar o limite, entra em `LEASH_RETURN` (limpa debuffs/aggro e regenera HP) para evitar kiting infinito até áreas seguras.

## Anti-Patterns Críticos

| Anti-Pattern | Correção Obrigatória |
|---|---|
| 15 inimigos empilhados no mesmo `(x, y)` batendo no mesmo frame | Separation steering + Combat Director com tokens limitados. |
| A\* completo em 60Hz para todos os mobs | LOS shortcut + re-path por timer + budget por tick. |
| Boss trocar de fase no meio de um golpe deixando hitbox presa | Agendar troca de fase ao fim do recovery + cleanup no `onExit`. |
| IA escrita em um `if/else` monolítico gigante | FSM modular + tabela de golpes/pesos data-driven. |

## Checklist de Verificação (DoD)

- [ ] 8+ inimigos cercam o jogador sem empilhar no mesmo pixel e respeitam o limite de atacantes simultâneos.
- [ ] Inimigos fora do raio de leash voltam ao spawn sem travar em paredes.
- [ ] Boss alterna fases com telegraphs claros e janelas de punição justas.
