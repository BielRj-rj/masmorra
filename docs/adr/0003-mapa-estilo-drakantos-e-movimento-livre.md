# ADR-0003: Direção de Mapa Estilo Drakantos (Tilemap 2D em Chunks + Movimento Livre 360°)

## Status
Accepted

## Date
2026-12-14

## Context
Hoje os mapas do jogo (Reino e Zona Aberta) são construídos com chunks `512×512` desenhados proceduralmente em código (`fillRect`, `ellipse`, arrays fixos de estradas e obstáculos). Queremos evoluir para um visual mais rico e editável, com sensação de combate fluido estilo *Drakantos* (movimento livre 360° + mira no mouse + colisões precisas).

## Decision
1. **Renderização:** manter estética 2D pixel art top-down/3/4 com mapas editáveis em **LDtk ou Tiled** compilados para chunks visuais, Y-sorting por âncora dos pés e lightmap 2D offscreen (dia/noite + luzes aditivas).
2. **Movimento e Colisão:** desvincular totalmente colisão do grid visual — entidades móveis usam **footprint circular** com resolução `Circle vs AABB` e `Circle vs Circle` (*corner sliding* natural) compartilhada em `src/shared/math.ts`.
3. **Evolução de Render:** continuar em Canvas 2D durante a Fase 2 (para modularizar rápido sem reescrever arte), com caminho aberto para plugar **PixiJS v8** (WebGPU/WebGL2) na Fase 3 atrás de uma camada `src/client/render/` desacoplada.

## Alternatives Considered
- **Malha 3D de terreno estilo Ragnarok Online (`.GND`):** excelente para câmera rotacionável 360°, mas exige pipeline 3D (Three.js/Crocotile) e retrabalho de todos os assets 2D LPC atuais. Pode ser reavaliado em projeto futuro ou bioma especial.
- **Grid rígido 32×32 estilo Tibia:** descartado para combate de ação rápido por gerar sensação de *input lag* e rigidez (exatamente o motivo pelo qual o próprio *Drakantos* abandonou o grid rígido após o Closed Beta).

## Consequences
- O mesmo arquivo de mapa compilado alimenta renderização no cliente e validação de colisão no servidor.
- Todo mapa novo passa a ser editado visualmente sem precisar hardcodar coordenadas de `fillRect` em TypeScript.
