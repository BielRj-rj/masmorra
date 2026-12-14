# Arquitetura do Masmorra

## Visão Geral (Fase 1 — Estado Atual)

O repositório adota uma arquitetura modular em **TypeScript** com três áreas
claras (`shared`, `server`, `client`) e dois artefatos de produção gerados
automaticamente para manter compatibilidade total com `iniciar.bat` e o
auto-updater do GitHub:

```text
                ┌─────────────────────────────────────┐
                │            src/shared/              │
                │  types.ts · protocol.ts · math.ts   │
                │  (0 deps de DOM, Canvas ou Node)    │
                └──────────┬───────────────┬──────────┘
                           │               │
             Vite build    ▼               ▼    esbuild bundle
        ┌─────────────────────┐         ┌─────────────────────┐
        │     src/client/     │  HTTP   │     src/server/     │
        │  index.html + CSS   │◄───────►│  http · routes · ws │
        │  main.ts + game/    │   WS    │  db · crypto · upd  │
        └──────────┬──────────┘         └──────────┬──────────┘
                   │                               │
                   ▼                               ▼
            jogo/index.html                    server.js
          + jogo/assets/*                 (bundle CJS zero-deps)
          + jogo/lpc/ (estático)                   │
                                                   ▼
                                            dados/banco.json
```

---

## Camadas e Responsabilidades

### 1. `src/shared/` — Núcleo Puro Compartilhado
Contratos e regras independentes de ambiente:
- [src/shared/types.ts](../src/shared/types.ts): tipos de domínio (`HeroClassId`, `MapCollider`, `ClanRecord`, `OnlinePlayerSnapshot`).
- [src/shared/protocol.ts](../src/shared/protocol.ts): contratos REST (`/api/*`) e mensagens WebSocket (`ClientWsMessage` / `ServerWsMessage`).
- [src/shared/math.ts](../src/shared/math.ts): PRNG determinístico (`createSeededRng`), matemática vetorial e resolução de colisão 360° (`resolveCircleVsAABB`, `resolveCircleVsCircle`, `resolveCircleMovement`).

### 2. `src/server/` — Arquitetura Hexagonal Leve
Separado por responsabilidades com porta `GameStore` testável *in-memory*:
- `config.ts`: carrega portas, caminhos e flags de ambiente.
- `crypto.ts`: `scrypt`, comparação constant-time (`timingSafeHexEqual`), dummy hash anti-enumeração, digests SHA-256 de tokens e `WsTicketStore` (tickets efêmeros de uso único).
- `rate-limit.ts`: rate limiter por janela deslizante com relógio injetável.
- `db.ts`: interface `GameStore` + `InMemoryGameStore` (testes) + `FileGameStore` (gravação atômica `.tmp` + backup `.bak` em `dados/banco.json`).
- `routes.ts`: handlers REST (`/api/ping`, `/api/register`, `/api/login`, `/api/me`, `/api/ws-ticket`, `/api/save`, `/api/logout`, `/api/clan/*`).
- `ws.ts`: `RealtimeHub` com codec RFC 6455, chat (`all`, `clan`, `party`, `sys`), grupos (até 4 jogadores) e broadcast de presença.
- `updater.ts`: verificação automática de atualizações no GitHub + watcher de túnel Cloudflare.
- `http.ts` e `index.ts`: servidor HTTP + arquivos estáticos de `jogo/` + composição de dependências.

### 3. `src/client/` — Cliente Web (Vite + TypeScript)
- `src/client/index.html`: shell HTML limpo.
- `src/client/styles/`: CSS modularizado por responsabilidade (`base.css`, `hud.css`, `menus.css`, `town.css`, `dialogue.css`).
- `src/client/net/api.ts`: cliente REST tipado pronto para uso na migração do runtime.
- `src/client/game/runtime.ts`: runtime legado isolado para migração incremental na **Fase 2** (padrão *Strangler Fig*), sem interromper quem já joga.

---

## Pipeline de Build & Compatibilidade com `iniciar.bat`

- **Desenvolvimento (`npm run dev`):** `tsx watch src/server/index.ts` sobe na porta `8080` e o Vite sobe na `5173` com HMR instantâneo, fazendo proxy de `/api` e `/ws` para a `8080` e servindo `/lpc` diretamente de `jogo/lpc/`.
- **Produção (`npm run build`):**
  1. `scripts/clean-assets.mjs` limpa apenas `jogo/assets/` (preservando `jogo/lpc/`).
  2. `vite build` gera `jogo/index.html` e bundles com hash em `jogo/assets/`. Como o hash do `jogo/index.html` muda a cada build, o auto-reload de versão dos jogadores conectados funciona automaticamente.
  3. `scripts/build-server.mjs` usa `esbuild` para gerar um único `server.js` (CJS, Node 18+, zero `node_modules` em runtime), mantendo `iniciar.bat` funcionando com dois cliques no Windows.
