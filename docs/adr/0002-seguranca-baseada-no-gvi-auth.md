# ADR-0002: Adoção Progressiva das Invariantes de Segurança do `gvi_auth`

## Status
Accepted

## Date
2026-12-14

## Context
O repositório `gvi_auth` estabelece um padrão elevado de segurança (NestJS + Fastify + Prisma/PostgreSQL + Argon2id + cookies `HttpOnly` + CSRF + rotação de refresh token + 2FA). Precisamos decidir se colocamos NestJS + Postgres agora dentro do `masmorra` ou se adotamos uma estratégia em duas etapas.

## Decision
Adotar uma **estratégia em duas etapas**:
1. **Agora (Fases 1–4, servidor leve/local):** portar imediatamente as invariantes portáveis do `gvi_auth` para `src/server/` mantendo zero dependências externas em runtime:
   - Armazenar apenas **digest SHA-256** dos tokens de sessão em `dados/banco.json` (com migração automática de tokens antigos).
   - Comparação constant-time (`crypto.timingSafeEqual`) + hash descartável no login para evitar enumeração por timing.
   - Endpoint `POST /api/ws-ticket` emitindo ticket efêmero de uso único (30s) para handshake WebSocket.
   - Headers HTTP de segurança (`nosniff`, `SAMEORIGIN`, `no-referrer`) e validação estrita de payload/frame.
   - Porta `GameStore` (Hexagonal) desacoplando regras de negócio da persistência em arquivo.
2. **Produção pública em VPS (Fase 5):** separar o **Auth/Account Service** (reaproveitando o template `gvi_auth` com PostgreSQL + Argon2id + cookies `HttpOnly` + RBAC) do **Game Server** (WebSocket stateful dedicado ao combate em tempo real).

## Alternatives Considered
- **Subir NestJS + PostgreSQL + Redis já na Fase 1:** rejeitado porque trava o desenvolvimento de gameplay/mapas e quebra a simplicidade do `iniciar.bat` no PC local.
- **Ignorar segurança até o lançamento:** rejeitado porque guardar tokens em texto puro e misturar persistência com rotas cria dívida cara de remover depois.

## Consequences
- Ganhamos proteção real hoje sem adicionar infraestrutura pesada nem quebrar saves existentes.
- Quando o jogo for para produção pública, o Game Server já nasce desacoplado para aceitar sessões/tickets emitidos pelo `gvi_auth`.
