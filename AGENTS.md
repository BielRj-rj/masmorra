# AGENTS.md

Este repositório segue as instruções canônicas de [CLAUDE.md](CLAUDE.md).

Antes de planejar ou editar qualquer código, leia obrigatoriamente:
1. [CLAUDE.md](CLAUDE.md) — estado atual das fases, invariantes, comandos e regras.
2. [CONTEXT.md](CONTEXT.md) — vocabulário de domínio do jogo.
3. [docs/FASES.md](docs/FASES.md) — checklist detalhado da fase em andamento.
4. As skills relevantes em `.agents/skills/` (espelhadas em `.claude/skills/`), seguindo obrigatoriamente o **Protocolo Obrigatório de Uso de Skills** em [CLAUDE.md](CLAUDE.md) (ler o `SKILL.md` antes de agir, seguir o fluxo da skill — como `grilling` → `codebase-design` → `to-spec` → `to-tickets` para planejamento e `arpg-*` / `emil-*` / `tdd` para execução — e informar ao usuário quais skills foram aplicadas).

## Regra de Ouro de Sincronização & Centralização

- **GitHub Issues (`BielRj-rj/masmorra`)** centraliza **quem está fazendo o quê** entre os sócios e os agentes (ver [docs/agents/issue-tracker.md](docs/agents/issue-tracker.md)).
- Antes de iniciar qualquer tarefa: consulte `gh issue list --state open`, dê *claim* (`gh issue edit <n> --add-assignee @me --add-label in-progress`) e respeite dependências `Blocked by`.
- Ao concluir uma tarefa ou mudar uma decisão técnica:
  - Comente o resultado/commit e feche a issue correspondente no GitHub (`gh issue comment` + `gh issue close`).
  - Atualize [CLAUDE.md](CLAUDE.md) (`## Estado das Fases`) e [docs/FASES.md](docs/FASES.md) no mesmo commit.
  - Se adicionou ou editou alguma skill em `.agents/skills/`, rode `npm run sync:skills`.
  - Valide `npm run typecheck && npm test && npm run build` antes de finalizar.
