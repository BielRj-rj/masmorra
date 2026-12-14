# AGENTS.md

Este repositório segue as instruções canônicas de [CLAUDE.md](CLAUDE.md).

Antes de planejar ou editar qualquer código, leia obrigatoriamente:
1. [CLAUDE.md](CLAUDE.md) — estado atual das fases, invariantes, comandos e regras.
2. [CONTEXT.md](CONTEXT.md) — vocabulário de domínio do jogo.
3. [docs/FASES.md](docs/FASES.md) — checklist detalhado da fase em andamento.
4. As skills relevantes em `.agents/skills/` (espelhadas em `.claude/skills/`).

## Regra de Ouro de Sincronização

Sempre que concluir um item de fase ou mudar uma decisão técnica:
- Atualize [CLAUDE.md](CLAUDE.md) (`## Estado das Fases`) e [docs/FASES.md](docs/FASES.md) no mesmo commit.
- Se adicionou ou editou alguma skill em `.agents/skills/`, rode `npm run sync:skills`.
- Valide `npm run typecheck && npm test && npm run build` antes de finalizar.
