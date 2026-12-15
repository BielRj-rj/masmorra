# ADR 0006 — Migração do Cliente 2.5D Híbrido para Godot 4.8 (Monorepo `client-godot/`)

- **Status:** aceito (branch `v3-godot`; sucede a direção de renderização 3D Web do ADR-0005)
- **Data:** 15/12/2026

## Contexto
Após os testes da branch `v2-hibrido` (ADR-0005) com Three.js no navegador, validamos um protótipo 2.5D híbrido em **Godot 4.8 (Standard / GDScript + Forward+)** usando os mesmos assets do Masmorra (sprites LPC das 5 classes, monstros, árvores do Tiny Tileset e peças `.glb` do Medieval Village MegaKit).

O protótipo demonstrou vantagens decisivas para a visão de MMORPG 2.5D dos sócios:
- Renderização nativa 60–144 FPS estável (iluminação dinâmica, sombras suaves, SSAO, Bloom/Glow, fog e partículas GPU nativas) sem o teto de memória/GPU de abas de navegador.
- Editor visual 3D acessível para ambos os sócios (inclusive ajustes de mapa, câmera, luz e posicionamento sem precisar programar).
- Física e colisão 3D reais (`CharacterBody3D` / `StaticBody3D`) sem reimplementar engine na mão.

Ao mesmo tempo, **todo o investimento no servidor e na segurança** (`src/server/`, `src/shared/protocol.ts`, tickets efêmeros de WebSocket `/api/ws-ticket`, cargos `player`/`mod`/`admin`, auditoria e futuro `gvi_auth`) continua 100% válido e reaproveitável.

## Decisão
1. **Engine e linguagem:** **Godot 4.8 Standard (GDScript)** com renderer **Forward+** (PC primeiro: Windows/Linux; Mobile Android/iOS na sequência).
   - GDScript foi escolhido sobre C#/.NET para eliminar dependência do `.NET SDK` nas máquinas dos sócios, manter ciclo instantâneo de edição/teste e preservar a opção de export multiplataforma.
2. **Estrutura de repositório (Monorepo na `v3-godot`):**
   - Novo cliente vive em **`client-godot/`** no mesmo repositório `BielRj-rj/masmorra`, na branch **`v3-godot`**.
   - **`src/server/` e `server.js` permanecem intactos** e servem tanto o cliente Godot quanto o cliente Web legado.
   - **`src/client/` (Web)** fica congelado como referência funcional e de balanceamento até o cliente Godot alcançar paridade.
3. **Câmera padrão e atmosfera:**
   - Padrão **Perspectiva 26° HD-2D**, com alternância ao vivo para **Perspectiva 34°** e **Ortográfica** (além de ciclo Dia / Tarde / Noite e contador de FPS `F2`).
4. **Estratégia enxuta de mapas (Tracer Bullet):**
   - Começar **apenas com 2 mapas**: **Lobby (Reino de Valdoria 2.5D)** e **Mundo 0 (Limbo dos Portais — arena sandbox de testes)**.
   - Validar rede, movimento, combate, UI, progressão e futuras mecânicas (Aura/Pactos) nesses dois ambientes antes de reconstruir os demais mundos/masmorras.
5. **Compatibilidade de protocolo:**
   - O cliente Godot implementa exatamente os contratos REST (`POST /api/login`, `POST /api/register`, `GET /api/me`, `PUT /api/save`, `POST /api/ws-ticket`) e WebSocket (`ws(s)://.../ws?ticket=...`, mensagens `pos`, `players`, `chat`, `party`, `kicked`, `admin`) definidos em `src/shared/protocol.ts`, permitindo inclusive **cross-play no Lobby** entre Godot e navegador.

## Alternativas Consideradas
- **Continuar em Three.js no navegador (`v2-hibrido`):** mantém acesso instantâneo por link, mas exige manter renderizador 3D, culling, iluminação, partículas e editor de mapas na mão; mais frágil em GPU integrada/mobile.
- **Godot 4 .NET (C#):** maior velocidade em loops numéricos puros no cliente, mas no MMORPG o peso de simulação vai para o servidor (`src/server/`); exige `.NET SDK` nos dois PCs e trava export Web.
- **Unity / Unreal:** licenciamento, peso de instalação e curva de entrada muito maiores para dupla + fluxo com agentes de IA.

## Consequências
- **Positivas:** salto imediato de qualidade visual, estabilidade e produtividade em 2.5D; zero retrabalho no backend; escopo inicial focado em **Lobby + Mundo 0** evita meses de port mecânico de mapas antigos.
- **Trade-offs:** jogadores precisarão baixar cliente nativo (PC/Android) em vez de abrir direto no navegador; `.godot/` fica no `.gitignore` e os assets usados pelo cliente ficam versionados em `client-godot/assets/` para abertura imediata na Godot sem build extra.
