---
name: arpg-asset-level-pipeline
description: >-
  Use when integrating LDtk or Tiled maps, configuring spritesheet/atlas pipelines (LPC,
  Aseprite), authoring data-driven TypeScript/JSON game configs (classes, skills, enemies,
  items, loot tables), or building asset manifests and preloaders.
---

# ARPG Asset & Level Pipeline

Pipeline limpa para sair de mapas hardcoded em código para mapas editáveis (LDtk / Tiled), dados de balanceamento desacoplados e assets empacotados sem quebra de referência.

## Princípios Obrigatórios

1. **100% Data-Driven:**
   - Definições de classes, subclasses, habilidades (startup/active/recovery/alcance/dano), inimigos, chefes, itens e loot tables vivem em módulos tipados em `src/client/data/` ou `src/shared/data/` — nunca misturados à lógica de renderização ou loop de jogo.
2. **Pipeline LDtk / Tiled → Mapa Compilado:**
   - Usar **LDtk** (preferido para 2D pixel art com `IntGrid` + `Entities` tipadas) ou **Tiled** (`.tmj`).
   - Compilar o arquivo do editor para um formato enxuto de runtime contendo:
     - Camadas de tiles em chunks (`16×16` ou `32×32`) para o cliente.
     - Colisores geométricos (`AABB` / `Circle`) + grid de navegação + pontos de spawn/portais consumidos **tanto pelo cliente quanto pelo servidor**.
3. **Spritesheets & Atlases Limpos:**
   - Manter `jogo/lpc/` organizado e empacotar novos tilesets com **1–2 px de extrusão de borda** (*extrude/padding*) para eliminar *texture bleeding* no WebGL/Canvas com zoom.
   - Limitar atlases a `<= 2048×2048` para compatibilidade universal em celulares.
   - Tratar falhas de rede em imagens com retry controlado e fallback seguro (nunca travar o render se um sprite demorar a carregar).
4. **Carregamento por Zona & Integridade:**
   - Separar assets críticos de boot (`ui`, `hero`, `town`) dos assets de zonas/biomas para carregamento rápido na web.
   - Validar em script/teste que todo `spriteId`, `fxId` e `mapId` referenciado em dados realmente existe em disco.

## Anti-Patterns Críticos

| Anti-Pattern | Correção Obrigatória |
|---|---|
| Desenhar casas, estradas e colisões com `fillRect` hardcoded no código do loop | Migrar mapas para dados estruturados (LDtk/Tiled ou JSON versionado) + renderizador de chunks. |
| Carregar `.ldtk` cru de vários MBs diretamente no navegador | Compilar em build-time para payload enxuto por zona. |
| Tilesets sem extrusão gerando linhas pretas/transparentes ao mover câmera | Extrudar 1–2 px nas bordas dos tiles no packer. |
| Referências mágicas de string para sprites/SFX sem validação | Centralizar manifestos tipados (`as const`) e validar no build/test. |

## Checklist de Verificação (DoD)

- [ ] Nenhum magic number de mapa/balanceamento misturado com código de renderização.
- [ ] Mapas exportam geometria de colisão reutilizável no servidor.
- [ ] Assets carregam corretamente tanto em `npm run dev` (Vite) quanto em `npm run build` (`server.js`).
