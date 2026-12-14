# Masmorra (Masmorra Survivors)

ARPG/MMO 2D Web em TypeScript com pixel art (LPC), combate de ação livre,
servidor Node.js em tempo real (contas, saves, clãs, grupos e chat) e
arquitetura preparada para evoluir no estilo *Drakantos* diretamente no navegador.

---

## Como Rodar (Desenvolvimento)

Requisitos: **Node.js 18+** (recomendado 20/22 LTS).

```bash
npm install
npm run dev
```

- Cliente (Vite com HMR): `http://localhost:5173`
- Servidor API + WebSocket (tsx watch): `http://localhost:8080`
- O Vite já faz proxy automático de `/api`, `/ws` e serve os sprites de `jogo/lpc/`.

## Como Compilar e Rodar (Modo Servidor / `iniciar.bat`)

```bash
npm run build
npm start
```

O `npm run build` gera:
- `jogo/index.html` + `jogo/assets/*` (mantendo `jogo/lpc/` intacto)
- `server.js` (bundle Node.js autocontido, sem dependências externas)

No Windows, o `iniciar.bat` continua funcionando normalmente com dois cliques
(ver [LEIA-ME.txt](LEIA-ME.txt)).

---

## Comandos Principais

| Comando | O que faz |
|---|---|
| `npm run dev` | Sobe cliente (Vite 5173) e servidor (8080) em watch |
| `npm run typecheck` | Verifica tipos TypeScript (`tsc --noEmit`) |
| `npm test` | Roda testes unitários e de integração (Vitest) |
| `npm run build` | Compila cliente em `jogo/` e servidor em `server.js` |
| `npm run sync:skills` | Sincroniza `.agents/skills/` → `.claude/skills/` |
| `npm start` | Executa `node server.js` |

---

## Estrutura do Repositório

```text
masmorra/
├── src/
│   ├── shared/           # Tipos, protocolo WS/REST e física pura (client + server)
│   ├── server/           # Backend modular em TypeScript (HTTP, Auth, DB, WS, Updater)
│   └── client/           # Frontend em TypeScript + CSS modular (Vite -> jogo/)
├── tests/                # Testes headless em Vitest (shared + server)
├── jogo/                 # Output compilado do cliente + sprites estáticos em jogo/lpc/
├── scripts/              # Scripts de build, dev e sincronização de skills
├── docs/
│   ├── FASES.md          # Roadmap vivo e checklists por fase (fonte de sincronização)
│   ├── ARQUITETURA.md    # Arquitetura atual, alvo e fluxo de dados
│   ├── SEGURANCA.md      # Modelo de ameaças e invariantes (baseadas no gvi_auth)
│   ├── adr/              # Architecture Decision Records
│   └── agents/           # Convenções de tracker, triagem e domain docs
├── .agents/skills/       # 68 skills canônicas (ARPG Web + Matt Pocock + Emil Kowalski + Web/Eng)
├── .claude/skills/       # Espelho automático para Claude Code / Windows
├── CLAUDE.md             # Guia vivo de estado e regras para agentes/sócios
├── AGENTS.md             # Ponto de entrada para Antigravity / Codex / Cursor
├── CONTEXT.md            # Glossário de domínio do jogo
├── server.js             # Bundle gerado de produção (não editar à mão)
└── iniciar.bat           # Launcher Windows com Cloudflare Tunnel / ngrok
```

---

## Documentação e Sincronização do Time

- **Onde estamos agora?** Veja [docs/FASES.md](docs/FASES.md) e a seção `Estado das Fases` em [CLAUDE.md](CLAUDE.md).
- **Por que escolhemos X?** Veja os ADRs em [docs/adr/](docs/adr/).
- **Como funciona por dentro?** Veja [docs/ARQUITETURA.md](docs/ARQUITETURA.md) e [docs/SEGURANCA.md](docs/SEGURANCA.md).
- **Skills para seu agente de IA:** já estão versionadas em `.agents/skills/` e `.claude/skills/` — basta dar `git pull` para ter exatamente as mesmas skills que seu sócio.
