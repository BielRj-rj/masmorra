---
name: arpg-js-architecture-perf
description: >-
  Use when designing game engine architecture in TypeScript (ECS vs modular systems),
  optimizing 60/120 FPS hot loops, eliminating garbage collection pauses (zero-GC),
  implementing object pools, avoiding V8 deoptimizations, or profiling browser frame budgets.
---

# ARPG TypeScript Architecture & Zero-GC Performance

Boas práticas de engenharia TypeScript/V8 para manter o jogo a 60–144 FPS estáveis no navegador (inclusive celular) sem engasgos de Garbage Collector.

## Princípios Obrigatórios

1. **Arquitetura Modular com Pipeline Explícito:**
   - Ordem fixa e previsível de sistemas no tick:
     `InputSystem → AISystem → MovementPhysicsSystem → CombatSystem → StatusSystem → SyncSystem → RenderSystem`.
   - Preferir composição (componentes/interfaces pequenas) a cadeias profundas de herança OOP.
   - Manter a lógica pura de simulação desacoplada de DOM, Canvas e rede (`src/shared/`).
2. **Zero-GC no Hot Loop (`update` e `render` a 60–144 Hz):**
   - Evitar alocações dentro do loop principal: sem `new`, `{ ...obj }`, `[...arr]`, `.map()`, `.filter()`, `.slice()`, closures inline em `.forEach()` ou concatenação de strings.
   - Usar **Object Pools** (free-list ou TypedArrays SoA) para projéteis, partículas, números de dano e vetores scratch.
3. **Higiene V8 (Hidden Classes & Monomorfismo):**
   - Inicializar todas as propriedades de objetos/entidades na **mesma ordem e tipo** no construtor (ex.: `targetId = -1`, nunca adicionar campo depois).
   - Nunca usar `delete obj.prop` em objetos quentes (derruba o objeto para modo dicionário).
   - Manter funções quentes monomórficas (recebem sempre o mesmo shape de objeto).
4. **Orçamento Estrito de Frame (Frame Budget):**
   - Para 60 FPS (`16.6 ms`), mirar **`<= 8 ms`** de JS total (simulação + preparação de render) para deixar folga à GPU, browser compositing e celulares.
   - Preferir `dx * dx + dy * dy <= r * r` (`distSq`) em vez de `Math.hypot`/`Math.sqrt` dentro de loops internos.

## Anti-Patterns Críticos

| Anti-Pattern | Correção Obrigatória |
|---|---|
| `enemies.filter(e => e.hp > 0).map(...)` dentro do `update` | Loop `for (let i = 0; i < list.length; i++)` imperativo reutilizando buffers. |
| `delete entity.target` ou campos opcionais adicionados em runtime | Inicializar com sentinela (`null` ou `-1`) no construtor. |
| Acoplar regras de dano/movimento ao `CanvasRenderingContext2D` | Simulação pura em TS; renderizador apenas lê o estado. |
| Criar objetos temporários `{ x, y }` em cada cálculo de distância | Operações escalares `(dx, dy)` ou scratch vec pré-alocado. |

## Checklist de Verificação (DoD)

- [ ] 10 segundos de combate intenso no Chrome Memory Allocation Timeline sem padrão dente-de-serra agressivo de GC.
- [ ] `src/shared/` roda 100% headless no Vitest (Node.js) sem importar `window`/`document`.
- [ ] `update()` abaixo de 4 ms com 200 inimigos e 250 partículas/projéteis ativos.
