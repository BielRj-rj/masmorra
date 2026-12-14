# ADR-0001: Modularização em TypeScript com Build Compatível com `iniciar.bat`

## Status
Accepted

## Date
2026-12-14

## Context
O jogo nasceu como um único arquivo `jogo/index.html` (~3.100 linhas / 557 KB) e um `server.js` de 280 linhas sem dependências externas. O time agora trabalha em dupla com auxílio de agentes de IA e precisa:
- Tipagem estrita (TypeScript) e compartilhamento de tipos/física entre cliente e servidor (`src/shared/`).
- Modularização limpa para evoluir mapas, combate e multiplayer sem conflitos de merge.
- Manter o servidor local via `iniciar.bat` (Windows, dois cliques, sem `npm install`) e o auto-update pelo GitHub funcionando sem quebrar quem já joga.

## Decision
1. Organizar o código-fonte em `src/shared/`, `src/server/` e `src/client/` em TypeScript.
2. Usar **Vite** para compilar `src/client/` diretamente para `jogo/` (`emptyOutDir: false` para preservar `jogo/lpc/`).
3. Usar **esbuild** (`scripts/build-server.mjs`) para compilar `src/server/index.ts` em um único `server.js` (CJS, Node 18+, zero dependências externas em runtime).
4. Adotar **Vitest** para testes determinísticos de `src/shared/` e `src/server/`.
5. Migrar o monólito do cliente via padrão *Strangler Fig*: na Fase 1 extrair HTML, CSS modular e isolar o runtime legado em `src/client/game/runtime.ts`; na Fase 2 quebrar por domínio até eliminar `// @ts-nocheck`.

## Alternatives Considered
- **Reescrever o jogo inteiro do zero em Godot/Unity:** descartado porque perde o foco web-first (carregamento instantâneo no browser) e descarta todo o conteúdo já jogável.
- **Rodar `tsx` em produção no `iniciar.bat`:** descartado porque exigiria `npm install` no PC do host Windows e quebraria o auto-updater simples baseado em blobs do GitHub.

## Consequences
- Desenvolvimento local ganha HMR rápido (`npm run dev`), `tsc --noEmit` e testes unitários em < 1s.
- `server.js` e `jogo/index.html` passam a ser artefatos gerados — nunca devem ser editados manualmente.
- A Fase 2 fica desbloqueada para quebrar cada subsistema do cliente com segurança incremental.
