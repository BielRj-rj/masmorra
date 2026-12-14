# Issue tracker: GitHub (`BielRj-rj/masmorra`)

**Centralização do time:** As **GitHub Issues** de `BielRj-rj/masmorra` são a
fonte única de verdade de **quem está fazendo o quê** entre os sócios e os
agentes de IA. Use a CLI `gh` para todas as operações.

## Regra de Coordenação (Quem Faz o Quê)

1. **Antes de iniciar qualquer tarefa:** liste as issues abertas (`gh issue list --state open`) para ver o que já tem responsável (`assignee`) e quais tickets da *frontier* estão desbloqueados.
2. **Claim obrigatório antes de codar:** atribua a issue a quem vai executá-la (`gh issue edit <n> --add-assignee @me --add-label in-progress`) e comente brevemente se for necessário, evitando que os dois sócios ou dois agentes peguem o mesmo ticket em paralelo.
3. **Respeite bloqueios (`Blocked by`):** só puxe uma issue quando todas as issues bloqueadoras estiverem fechadas.
4. **Ao concluir:** poste o resumo do que foi entregue + hash do commit/PR com `gh issue comment <n> --body "..."`, remova `in-progress`, feche a issue com `gh issue close <n>`, e sincronize [docs/FASES.md](../FASES.md) e [CLAUDE.md](../../CLAUDE.md).

## Conventions (`gh` CLI)

- **Create an issue**: `gh issue create --title "..." --body "..."`. Use a heredoc for multi-line bodies.
- **Read an issue**: `gh issue view <number> --json number,title,body,assignees,labels,comments`.
- **List issues**: `gh issue list --state open --json number,title,assignees,labels,body --jq '[.[] | {number, title, assignees: [.assignees[].login], labels: [.labels[].name]}]'` with appropriate `--label` and `--state` filters.
- **Claim an issue**: `gh issue edit <number> --add-assignee @me --add-label in-progress`.
- **Make an issue a sub-issue of a parent**: `gh issue create --parent <parent> ...`, or `gh issue edit <parent> --add-sub-issue <child>` afterwards (`gh` 2.94+). Older `gh`: `gh api --method POST repos/BielRj-rj/masmorra/issues/<parent>/sub_issues -F sub_issue_id=<child-db-id>`. Without sub-issues, put `Part of #<parent>` at the top of the child body.
- **Blocking**: GitHub's **native issue dependencies**, the canonical, UI-visible representation. Add an edge with `gh issue create --blocked-by <n>,<n> ...` or `gh issue edit <child> --add-blocked-by <blocker>` (`gh` 2.94+). Older `gh`: `gh api --method POST repos/BielRj-rj/masmorra/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>`, where `<blocker-db-id>` is the blocker's numeric **database id** (`gh api repos/BielRj-rj/masmorra/issues/<n> --jq .id`, _not_ the `#number` or `node_id`). Where dependencies aren't available, fall back to a `Blocked by: #<n>, #<n>` line at the top of the child body. A ticket is unblocked when every blocker is closed.
- **Count open blockers**: `gh api repos/BielRj-rj/masmorra/issues/<n> --jq .issue_dependencies_summary.blocked_by` (open blockers only; 0 means startable).
- **Comment on an issue**: `gh issue comment <number> --body "..."`.
- **Apply / remove labels**: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`.
- **Close**: post the explanation with `gh issue comment <number> --body "..."`, then `gh issue edit <number> --remove-label in-progress` and `gh issue close <number>`.

Infer the repo from `git remote -v` (`BielRj-rj/masmorra`); verify with `gh repo view --json nameWithOwner` before the first `gh issue create` of a session. Never file issues into `mattpocock/skills`.

## Pull requests as a triage surface

**PRs as a request surface: no.** _(Set to `yes` if this repo treats external PRs as feature requests; `/triage` reads this flag.)_

## When a skill says "publish to the issue tracker"

Create a GitHub issue in `BielRj-rj/masmorra` (and keep `docs/FASES.md` linked to the issue numbers).

## When a skill says "fetch the relevant ticket"

Read it via `gh issue view <number> --json number,title,body,assignees,labels,comments`.

## Wayfinding operations

- **Map**: a single issue labelled `wayfinder:map`, holding Notes / Decisions-so-far / Fog.
- **Child ticket**: sub-issue linked to the map; once claimed, assigned to the driving dev (`--add-assignee @me`).
- **Claim**: `gh issue edit <n> --add-assignee @me --add-label in-progress`, the session's first write.
- **Resolve**: comment the summary/answer, remove `in-progress`, close the issue, and update the map's `## Decisions so far`.
