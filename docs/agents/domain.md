# Domain Docs

Como agentes devem consumir a documentação de domínio deste repositório antes
de explorar ou alterar código.

## Leitura obrigatória antes de começar

1. [CLAUDE.md](../../CLAUDE.md) — estado atual das fases, invariantes e comandos.
2. [CONTEXT.md](../../CONTEXT.md) — glossário canônico do jogo.
3. [docs/FASES.md](../FASES.md) — checklist da fase ativa.
4. [docs/adr/](../adr/) — ADRs relacionados à área que será alterada.

## Regras de vocabulário e ADRs

- Use os termos exatos definidos em `CONTEXT.md` (ex.: *Reino*, *Zona Aberta*,
  *Masmorra*, *Clã*, *Grupo*) em nomes de arquivos, tickets e testes.
- Se uma proposta contradisser um ADR existente, sinalize explicitamente em vez
  de sobrescrever em silêncio:
  > *Contradiz ADR-000X (...), mas vale reabrir porque...*
