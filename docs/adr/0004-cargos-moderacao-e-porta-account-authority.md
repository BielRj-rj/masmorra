# ADR-0004: Cargos, Moderação e a Porta `AccountAuthority`

## Status
Accepted

## Date
2026-12-14

## Context
Até aqui todas as contas eram iguais: ninguém podia silenciar, expulsar ou banir quem abusasse, nem usar ferramentas de teste em produção ([#20](https://github.com/BielRj-rj/masmorra/issues/20)). Na Fase 5 a identidade sai do `dados/banco.json` e passa para o Auth Service do template `gvi_auth`, que traz RBAC próprio (`PLAYER` / `GM` / `ADMIN`, ver [ADR-0002](0002-seguranca-baseada-no-gvi-auth.md)). A moderação que fizermos agora não pode ser reescrita nessa troca.

## Decision
1. **Cargos `player` < `mod` < `admin`** (`ACCOUNT_ROLES` em `src/shared/types.ts`). Contas antigas sem cargo valem como `player`.
2. **Código pergunta por permissão, nunca por cargo.** `src/server/permissions.ts` é o único lugar com o mapa cargo → permissões (`chat.mute`, `player.kick`, `account.ban`, `account.role.set`, `server.announce`, `audit.read`, `debug.tools`). Fora dele não existe `role === 'admin'`.
3. **Porta `AccountAuthority`** (`src/server/account-authority.ts`): cargo, permissões, banimento, silêncio e registro de auditoria passam por ela. Hoje a implementação é `StoreAccountAuthority`, que lê o `GameStore`. Na Fase 5 entra outra implementação que lê as *claims* do token do `gvi_auth`; `chat-commands.ts`, `ws.ts` e `routes.ts` não mudam.
4. **Hierarquia:** só se age sobre quem tem cargo menor que o seu, e nunca sobre si mesmo. Mod não silencia admin; admin não rebaixa admin pelo chat.
5. **Banimento e silêncio pertencem à conta** (`UserRecord.ban` / `UserRecord.mute`, com `until: null` = permanente), ao lado do cargo, para migrarem juntos ao PostgreSQL. Banir também revoga todos os tokens da conta.
6. **Primeiro admin só pelo console:** `npm run set-role -- <nome> admin` grava no `banco.json` com o servidor desligado. Não existe rota HTTP de promoção.
7. **Ferramentas de teste (`/tp`, `/god`, `/give`)**: o servidor confere `debug.tools` e manda a ação só para o cliente do próprio admin.

## Mapeamento para o RBAC do `gvi_auth` (Fase 5)

| `gvi_auth` | Masmorra |
|---|---|
| `PLAYER` | `player` |
| `GM` | `mod` |
| `ADMIN` | `admin` |

Se o `gvi_auth` expuser permissões finas em vez de só cargos, os nomes acima (`chat.mute`…) viram as permissões dele e o mapa de `permissions.ts` deixa de existir.

## Alternatives Considered
- **Checar `role` direto nos comandos:** mais curto hoje, mas espalharia a regra por todo o servidor e obrigaria a reescrever cada comando na troca para o `gvi_auth`.
- **Promover o primeiro admin por variável de ambiente:** fácil de esquecer ligada em produção e dá cargo a quem controla o processo, não a quem a conta pertence.

## Consequences
- Moderação não impede trapaça: o save ainda vem do cliente até a Fase 4. Cargos servem para **punir** abuso.
- O registro de auditoria (`DatabaseSchema.audit`, últimas 2 000 ações) usa campos simples (`at`, `actor`, `action`, `target`, `detail`) que dá para importar no PostgreSQL.
