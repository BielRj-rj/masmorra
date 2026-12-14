---
name: arpg-physics-movement
description: >-
  Use when implementing 360-degree top-down movement, collision detection/resolution
  (Circle vs AABB/Circle/Polygon), corner sliding, fixed timestep game loops,
  spatial hash grids, or combat hitbox/hurtbox systems.
---

# ARPG Physics & 360° Free Movement

Movimentação responsiva estilo *Drakantos* (livre em 360° com deslize natural em quinas), simulação determinística em *fixed timestep* e separação clara entre colisão física e combate.

## Princípios Obrigatórios

1. **Fixed Timestep Accumulator (Glenn Fiedler):**
   - Simulação em passo fixo `FIXED_DT = 1 / 60` (client) ou `1 / 20..30` (server).
   - Limitar `frameDt = Math.min(rawDt, 0.25)` contra *spiral of death* (ex.: troca de aba).
   - Renderizar interpolando `lerp(prevPos, currPos, accumulator / FIXED_DT)` para fluidez idêntica em 60Hz, 120Hz e 144Hz.
2. **Movimento 360° Normalizado:**
   - Normalizar vetor de entrada quando `Math.hypot(ix, iy) > 1` (evita andar 1.414× mais rápido na diagonal).
   - Aceleração e parada curtas (quase instantâneas) para responsividade máxima de esquiva.
3. **Footprint Circular + Corner Sliding Natural:**
   - Entidades móveis (player e monstros) usam **colisor circular nos pés** (`{ x, y, r }`), nunca a bounding box inteira do sprite 2.5D.
   - Paredes/casas usam `AABB` ou polígonos; troncos/pedras usam `Circle`.
   - Resolver `Circle vs AABB` pelo ponto mais próximo (*Minimum Translation Vector*): ao andar em diagonal contra uma quina, o empurrão radial desliza o personagem suavemente ao redor do obstáculo sem travar.
   - Rodar 2 iterações de resolução por tick para estabilizar cantos fechados (corredores em L).
   - Reutilizar as funções puras em `src/shared/math.ts` (`resolveCircleVsAABB`, `resolveCircleVsCircle`, `resolveCircleMovement`) tanto no client quanto no server.
4. **Spatial Hash Grid Zero-Allocation:**
   - Broad-phase em grade espacial (`cellSize = 128` ou `2× maior entidade`) usando chave inteira `((cx & 0xffff) << 16) | (cy & 0xffff)` — **nunca** `Map<string>` com `` `${cx},${cy}` `` no hot loop.
   - Reutilizar array scratch nas consultas para evitar alocações por frame.
5. **Separação Estrita: Physics Collider vs Hurtbox vs Hitbox:**
   - **Physics Collider:** círculo pequeno nos pés (permite passar rente a muros/árvores).
   - **Hurtbox:** círculo/cápsula alinhado ao tronco (recebe dano).
   - **Hitbox:** formas temporárias (arco/cone, círculo, OBB, segmento *swept* para projéteis rápidos onde `speed * dt > radius`), com `hitSet` por ataque para impedir multi-hit acidental no mesmo alvo.

## Anti-Patterns Críticos

| Anti-Pattern | Correção Obrigatória |
|---|---|
| Multiplicar posição direto pelo `dt` variável do `rAF` | Fixed timestep accumulator + interpolação visual. |
| Colisão O(N²) ou chaves `string` em Spatial Hash | Spatial Hash com chave inteira e scratch buffer reutilizado. |
| Bounding box do sprite inteiro como colisor de parede | Footprint circular pequeno na base dos pés. |
| Projéteis rápidos atravessando paredes em 1 frame | Teste contínuo (*swept segment* `prev → next`). |
| Lógica de colisão duplicada entre client e server | Fonte única pura em `src/shared/`. |

## Checklist de Verificação (DoD)

- [ ] Velocidade diagonal == velocidade cardinal (testado em unit test).
- [ ] Pressionar diagonal contra quina de parede desliza suavemente sem travar nem vibrar.
- [ ] Testes headless em `tests/shared/` cobrindo `Circle vs AABB`, `Circle vs Circle` e túneis/cantos.
- [ ] Debug overlay opcional capaz de desenhar colliders (verde), hurtboxes (azul) e hitboxes (vermelho).
