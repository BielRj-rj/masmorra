# ADR 0005 — Visual 2.5D híbrido (Three.js + sprites 2D)

- **Status:** aceito (branch `v2-hibrido`, Issue #23)
- **Data:** 15/12/2026

## Contexto
O Gabriel aprovou trocar o visual do jogo para 2.5D híbrido (mundo 3D com relevo, luz e sombra; personagens,
monstros, árvores e objetos em pixel art 2D em pé), estilo Ragnarok Online / Octopath Traveler.
Reescrever os ~4 mil linhas de desenho Canvas 2D de uma vez travaria o jogo por semanas.

## Decisão
- **Three.js** renderiza a cena; a **simulação continua a mesma** (town-scene, simulation-step).
- **Reino** (`render3d/town3d.ts`): cena montada a partir dos dados do layout (chão em tiles do Tiny Tileset assados
  em pedaços de 1024px, casas do Medieval Village MegaKit, sprites `jogo/lpc/v2/o_*`), atores como billboards.
- **Mundos/masmorras/Limbo** (`render3d/combat3d.ts`): reaproveita **todas** as rotinas 2D:
  - a camada de mundo (chão, efeitos, projéteis, números) é desenhada no canvas "decal" que vira textura no chão 3D;
  - cada entidade da lista ordenada por Y é desenhada pela própria rotina num canvas pequeno → billboard;
  - o HUD de tela continua no `#cv`, agora transparente, por cima da cena 3D.
- Clique/mira passam por um *pick* no chão 3D (`ViewportCanvas._pick` no Reino, `view.pick` no combate).
- `localStorage.masmorra_visual = '2d'` volta ao visual antigo.

## Consequências
- Tudo que já existe aparece em 2.5D sem reescrever combate/efeitos; efeitos ficam "no chão" (decal).
- Custo: upload de textura por quadro (decal 1280² + entidades). Otimizar depois (atlas, cache por frame de animação).
- Próximos passos: paredes de masmorra extrudadas em 3D, interiores, e o sistema novo de Aura/Pactos/PvP.
