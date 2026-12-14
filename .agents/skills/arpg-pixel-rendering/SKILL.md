---
name: arpg-pixel-rendering
description: >-
  Use when implementing or optimizing 2D/2.5D pixel-art rendering, HTML5 Canvas or PixiJS v8
  WebGL2/WebGPU pipelines, integer scaling, sub-pixel camera smoothing, tilemap chunking,
  Y-sorting with elevation, 2D lightmaps/normal maps, or pixel-art shaders (hit-flash, outline,
  palette swap, cast shadows).
---

# ARPG Pixel Rendering (2D / 2.5D Web)

Engenharia de renderização pixel-art nítida e de alta performance no navegador (Canvas 2D, PixiJS v8 WebGL2/WebGPU ou Three.js 2.5D), alinhada à estética top-down/3/4 estilo *Drakantos* e terrenos em chunks estilo *Ragnarok*.

## Princípios Obrigatórios

1. **Resolução Virtual Fixa + Integer Scaling:**
   - Renderizar o mundo em resolução lógica baixa ou controlada com filtro `nearest-neighbor` (`imageSmoothingEnabled = false` no Canvas 2D; `TextureStyle.defaultOptions.scaleMode = 'nearest'` no PixiJS v8) e CSS `image-rendering: pixelated`.
   - Evitar escalas fracionárias que criem texels retangulares irregulares.
2. **Sub-Pixel Camera sem Pixel Swimming:**
   - A simulação e a câmera acumulam posição em `float64`.
   - Na renderização, aplicar snap inteiro (`-Math.round(cam.x), -Math.round(cam.y)`) no container do mundo, ou usar *RenderTarget* 2px maior aplicando o resto fracionário no blit final (técnica *Celeste*) para suavidade sem distorcer pixels.
3. **Tilemap Chunking + Frustum Culling:**
   - Quebrar mapas grandes em chunks de `16×16` ou `32×32` tiles (ex.: `512×512 px`).
   - Achatar camadas estáticas de chão em canvas offscreen cacheado (com LRU) ou `@pixi/tilemap` batching. Desenhar **apenas** chunks que intersectam o viewport da câmera.
   - Em WebGL/WebGPU, tilesets devem ter **1–2px de extrusão de borda** (ou `Texture2DArray`) para zerar *UV bleeding / seams*.
4. **Pilha de Camadas & Y-Sorting em O(N):**
   - `groundLayer` (chunks estáticos) → `decalsLayer` (poças, AoE, sombras de contato) → `ySortLayer` (entidades, árvores, paredes altas ordenadas pela âncora do **pé**: `baseY + elevation * TILE_H`) → `overheadLayer` (telhados/copas) → `lightLayer` → `vfxEmissiveLayer`.
   - Ordenar **apenas** entidades visíveis no `ySortLayer` — nunca misturar tiles estáticos no sort.
5. **Iluminação 2D e Ciclo Dia/Noite Baratos:**
   - Lightmap em `RenderTexture`/canvas offscreen preenchido com a cor ambiente da hora do dia, somando sprites de luz radial (tochas, magias, janelas) com blend `ADD` / `lighter` e compondo sobre a cena com blend `MULTIPLY`.
   - Elementos emissivos (projéteis, olhos brilhantes, partículas de fogo) renderizam **acima** do lightmap.
6. **Shaders e Batching (PixiJS v8):**
   - Consolidar sprites em Texture Atlases (`<= 2048×2048` para mobile).
   - Nunca aplicar `Filter` individual em dezenas de entidades (causa *FBO thrashing*). Use shader por camada/batch ou swap de sprite pré-gerado (`_wh` para hit-flash).
   - No PixiJS v8, fornecer `GlProgram` (GLSL 300 es) + `GpuProgram` (WGSL) para manter compatibilidade WebGPU + WebGL2.

## Anti-Patterns Críticos

| Anti-Pattern | Correção Obrigatória |
|---|---|
| `antialias: true` ou filtro `linear` em pixel art | `antialias: false`, `imageSmoothingEnabled = false`, `scaleMode = 'nearest'`. |
| Criar um `Sprite` individual por tile num mapa 200×200 | Chunking (`16×16`/`32×32`) + baking em chunk cacheado ou `@pixi/tilemap`. |
| `sort()` na árvore inteira incluindo chão estático | Separar camadas; ordenar somente `ySortLayer` com frustum culling. |
| Sombras com `ctx.shadowBlur` por entidade | Sombra elíptica de contato em atlas ou silhueta inclinada pré-batched. |
| Usar `url(lpc/...)` relativo em CSS compilado em `assets/` | Sempre usar caminhos absolutos `/lpc/...` ou imports gerenciados pelo bundler. |

## Checklist de Verificação (DoD)

- [ ] Zoom e movimento diagonal sem *pixel swimming* nem costuras entre chunks.
- [ ] Personagem passa atrás de copas/muros e na frente de bases/troncos de forma coerente.
- [ ] Draw calls estáveis e 0 `shadowBlur` ou FBO thrashing no hot path.
- [ ] Culling confirmado: objetos fora do viewport não entram em `draw` nem em `ySort`.
