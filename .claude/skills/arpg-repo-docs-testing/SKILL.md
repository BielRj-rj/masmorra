---
name: arpg-repo-docs-testing
description: >-
  Use when structuring the TypeScript game repository, maintaining phase synchronization
  between partners and AI agents (CLAUDE.md, AGENTS.md, docs/FASES.md, CONTEXT.md, ADRs),
  or writing headless deterministic simulation and server tests in Vitest.
---

# ARPG Repo Organization, Phase Sync & Testing

Padrão de organização do repositório `masmorra` para manter sócios e agentes de IA **100% sincronizados** na fase atual, nas decisões tomadas e na qualidade de engenharia.

## Princípios Obrigatórios

1. **Separação Clara de Camadas:**
   - `src/shared/` — Tipos, protocolo, matemática, física e regras puras (**zero** dependência de DOM, Canvas ou HTTP/FS).
   - `src/client/` — Renderização, mapas, áudio, entrada, HUD e estilos (compila via Vite para `jogo/`).
   - `src/server/` — HTTP, auth, persistência, WebSocket e auto-updater (compila via esbuild para `server.js` sem dependências em runtime, mantendo `iniciar.bat` funcional).
   - `tests/` — Testes unitários/integração headless em Vitest (`tests/shared/`, `tests/server/`).
2. **Protocolo Obrigatório de Sincronização de Fases (Anti-Desalinhamento):**
   - Antes de começar qualquer tarefa nova, ler: `CLAUDE.md` (seção `## Estado`), `docs/FASES.md` e `CONTEXT.md`.
   - Ao concluir um marco, ticket ou fase, atualizar no **mesmo commit**:
     1. A linha da fase em `CLAUDE.md` (e manter `AGENTS.md` espelhado/apontando para `CLAUDE.md`).
     2. O checklist em `docs/FASES.md` (e o ticket em `docs/fases/` ou `.scratch/` se houver).
     3. Um novo ADR em `docs/adr/NNNN-titulo.md` sempre que uma decisão arquitetural cara de reverter for tomada.
3. **Skills Compartilhadas para Toda a Equipe:**
   - Toda skill vive canonicamente em `.agents/skills/<nome>/SKILL.md`.
   - Após criar ou editar qualquer skill, rodar `npm run sync:skills` para espelhar `.agents/skills/` → `.claude/skills/` (arquivos reais, funcionando em Windows e Linux para Claude Code, Antigravity, Cursor e Codex).
4. **Portão de Qualidade Antes de Commit/Push:**
   - `npm run typecheck` (`tsc --noEmit` com 0 erros)
   - `npm test` (Vitest passando 100%)
   - `npm run build` (client em `jogo/` + server em `server.js` sem erros)
   - Nunca quebrar `node server.js` nem `iniciar.bat`.
5. **Testes Determinísticos & In-Memory Adapters:**
   - Todo serviço de servidor recebe a porta `GameStore` (`InMemoryGameStore` em testes — sem tocar em `dados/banco.json`).
   - Toda regra de física/colisão/combate em `src/shared/` nasce com teste headless determinístico (usando `createSeededRng` quando houver aleatoriedade).

## Anti-Patterns Críticos

| Anti-Pattern | Correção Obrigatória |
|---|---|
| Editar `server.js` ou `jogo/index.html` compilados à mão | Editar sempre em `src/server/` ou `src/client/` e rodar `npm run build`. |
| Importar `document`/`window` dentro de `src/shared/` | Manter `src/shared/` 100% agnóstico de runtime. |
| Avançar de fase sem atualizar `CLAUDE.md` e `docs/FASES.md` | Atualizar estado da fase no mesmo commit da entrega. |
| Adicionar skill só na máquina local (`~/.agents/skills`) | Adicionar em `.agents/skills/` do repo e rodar `npm run sync:skills`. |

## Checklist de Verificação (DoD)

- [ ] `npm run typecheck && npm test && npm run build` passando sem erros.
- [ ] `CLAUDE.md` e `docs/FASES.md` refletem exatamente a fase e os itens concluídos.
- [ ] Skills sincronizadas (`npm run sync:skills`).
