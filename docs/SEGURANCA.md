# Segurança — Modelo de Ameaças e Evolução

Este documento adapta as invariantes do template **`gvi_auth`** para a
realidade de um ARPG/MMO web que hoje roda localmente (`dados/banco.json` +
`iniciar.bat`) e evoluirá para produção online em VPS.

---

## 1. O que já foi endurecido (Fase 1)

| Ameaça | Defesa atual em `src/server/` |
|---|---|
| Vazamento de sessões se `dados/banco.json` vazar | Tokens são armazenados **apenas como digest SHA-256** (`sha256:<hex>`). Tokens antigos em texto puro são migrados automaticamente no load. |
| Enumeração de usuários por tempo de resposta no login | `verifyPassword()` executa um `scrypt` descartável + `timingSafeEqual` quando o usuário não existe. |
| Ataques de timing na comparação de senha/token | Toda comparação de hash usa `crypto.timingSafeEqual` (`timingSafeHexEqual`). |
| Força bruta em login/registro | Rate limiter por janela deslizante por IP (20 req/min). |
| Vazamento de bearer token de longa duração na URL do WebSocket | Novo endpoint `POST /api/ws-ticket` emite ticket efêmero de uso único (TTL 30s) para handshake `/ws?ticket=...`. *(Fallback `?token=` mantido temporariamente até o client migrar na Fase 2).* |
| Path traversal no servidor de arquivos estáticos | Normalização + checagem estrita `fullPath.startsWith(config.gameDir)`. |
| Sniffing de MIME / Clickjacking | Headers `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: no-referrer`. |
| Frames WebSocket gigantes (DoS de memória) | Teto rígido de 64 KB por frame (`MAX_FRAME_BYTES`) e 3 MB no `/api/save`. |
| Entrar no grupo de qualquer jogador sem convite (`pacc` forjado) | O servidor registra cada convite (`pinv`) e só aceita `pacc` com convite pendente, de uso único e TTL de 30s. |
| Flood de chat/convites (spam e DoS de broadcast) | Token bucket por conexão: rajada de 5 ações, recarga de 1 a cada 2s, com aviso único ao jogador. |
| Nomes falsos ou texto escondido (controle, zero-width, bidi override) | `cleanPlayerText()` remove esses caracteres de nomes e mensagens; nome vazio volta para o nome da conta. |
| Membro desconectado preso no grupo para sempre | Vaga liberada após 60s offline (tolera recarregar a página). |
| Memória do rate limiter crescendo com cada IP visto | Limpeza periódica de IPs ociosos. |
| Jogador abusando do chat ou trapaceando sem punição possível | Cargos `player`/`mod`/`admin` validados no servidor via `AccountAuthority` + permissões ([ADR-0004](adr/0004-cargos-moderacao-e-porta-account-authority.md)): `/mute`, `/kick`, `/ban` (bloqueia login e ticket do WebSocket e revoga os tokens), hierarquia (ninguém age sobre cargo igual ou maior) e registro de auditoria. |
| Alguém se promovendo a admin | Não existe rota HTTP de promoção; o primeiro admin nasce só pelo console (`npm run set-role`), com o servidor desligado. |

---

## 2. Riscos conhecidos (endereçados nas Fases 2–5)

Ausências conscientes do estágio atual (não esquecimentos):

1. **Save ainda é enviado pelo cliente (`PUT /api/save`):** hoje um jogador técnico pode alterar moedas/XP/itens localmente antes de salvar. **Mitigação:** na **Fase 4** (servidor autoritativo), progressão, combate, drops e compras passam a ser calculados e gravados no servidor.
2. **Posição WebSocket ainda é reportada pelo cliente (`t: 'pos'`):** na **Fase 4**, o cliente passa a enviar apenas inputs/intenção e o servidor valida colisão e velocidade máxima.
3. **Token no `localStorage` do cliente legado:** vulnerável caso algum XSS seja introduzido no cliente. **Mitigação:** evitar `innerHTML` com texto de usuário (chat/nomes de clã) e migrar para cookies `HttpOnly` + CSRF na **Fase 5**.
4. **Source maps publicados (`jogo/assets/*.js.map`):** expõem o código-fonte do cliente. Decidir na Fase 5 se o build de produção deixa de servir os `.map`.
5. **Sem `Content-Security-Policy`:** o HTML ainda carrega fontes do Google e scripts inline do Vite. Definir a CSP junto com a migração de cookies da Fase 5.
6. **Senha com `scrypt` em vez de `Argon2id`:** escolhido na Fase 1 porque `node:crypto` é nativo (mantém `server.js` zero-deps sem binários nativos para `iniciar.bat`). Na **Fase 5** (VPS), migra para `Argon2id` via `gvi_auth`.

---

## 3. Como o `gvi_auth` entra na Fase 5 (Produção)

Em MMOs reais (Ragnarok, Drakantos, WoW), **Serviço de Identidade/Contas** e
**Servidor de Mundo/Combate** são processos separados:

- **Auth Service (`gvi_auth` — NestJS + Fastify + PostgreSQL):** cuida de
  cadastro, login, `Argon2id`, cookies `HttpOnly`, rotação de refresh token,
  verificação de email, reset de senha, 2FA/TOTP e RBAC (`PLAYER` / `GM` / `ADMIN`).
- **Game Server (`src/server/` — WebSocket stateful em memória):** recebe um
  ticket/JWT curto emitido pelo `gvi_auth`, valida a assinatura e mantém o loop
  de combate em tempo real a `20–30 Hz` sem carregar peso de framework HTTP.

Ver [ADR-0002](adr/0002-seguranca-baseada-no-gvi-auth.md).
