# Issue Tracker: Local Markdown

Specs e tickets detalhados de features vivem em `.scratch/<feature-slug>/`
(ou `docs/fases/<fase>/` quando forem parte permanente do histórico da fase).

## Convenções

- Uma feature por pasta: `.scratch/<feature-slug>/`
- Spec principal: `.scratch/<feature-slug>/spec.md`
- Tickets de implementação: um arquivo por ticket em `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numerados a partir de `01`
- Estado de triagem na linha `Status:` no topo do ticket (ver `triage-labels.md`)
- Histórico e comentários adicionados ao final sob `## Comments`

## Sincronização com Fases

Ao concluir um conjunto de tickets de uma feature:
1. Marque os itens concluídos em [docs/FASES.md](../FASES.md).
2. Atualize `## Estado das Fases` em [CLAUDE.md](../../CLAUDE.md).
