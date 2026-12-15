# Spec — Fase Godot: Migração do Cliente 2.5D Híbrido para Godot 4.8 (`v3-godot`)

> Referência arquitetural: [ADR-0006](../../adr/0006-migracao-cliente-godot-4.md) · Glossário: [CONTEXT.md](../../../CONTEXT.md) · Protocolo de rede: [src/shared/protocol.ts](../../../src/shared/protocol.ts)

## Problem Statement

O cliente Web 2.5D em Three.js (`v2-hibrido`) exigia manutenção manual de renderizador, batching, iluminação, partículas e editor de mapas, além de sofrer quedas bruscas de FPS e encerramento de abas em GPUs limitadas. Os sócios testaram um protótipo 2.5D híbrido em Godot 4.8 e aprovaram migrar o cliente para Godot, mantendo o servidor Node.js/TypeScript já construído e avançando de forma enxuta sem reconstruir todos os mapas antigos de uma vez.

## Solution

Construir o novo cliente nativo **Godot 4.8 (GDScript + Forward+)** dentro de `client-godot/` na branch `v3-godot`, conectado diretamente ao servidor existente (`src/server/`) com segurança preservada (`/api/ws-ticket`), câmera padrão **Perspectiva 26° HD-2D** (com troca ao vivo para `34°` e `Ortho`), e escopo inicial focado em apenas **dois mapas**:
1. **Lobby (Reino de Valdoria 2.5D):** ponto social conectado em tempo real (jogadores online, chat, troca de classe, iluminação Dia/Tarde/Noite e portal para o Mundo 0).
2. **Mundo 0 (Limbo dos Portais 2.5D):** arena sandbox dedicada para validar combate 360°, bonecos de treino com DPS, invocação de monstros e futuras mecânicas (Aura/Pactos) antes de produzir os mundos definitivos.

## User Stories

1. Como jogador, quero abrir o cliente Godot no PC (Windows/Linux) e fazer login ou criar conta conectando ao nosso servidor Node.js, para manter meu progresso e identidade centralizados.
2. Como desenvolvedor/sócio, quero um botão "Entrar Offline (Teste)" na tela de login, para testar o Lobby e o Mundo 0 mesmo sem subir o servidor local.
3. Como jogador online no Lobby, quero ver outros jogadores andando em tempo real (inclusive quem entrou pelo navegador legado) com nome, classe e animação direcional, para validar o multiplayer desde o primeiro marco.
4. Como jogador no Lobby, quero enviar e receber mensagens no chat geral (e usar comandos como `/help` e `/limbo`), para me comunicar e acionar ferramentas do servidor.
5. Como jogador, quero que a câmera padrão seja Perspectiva 26° HD-2D, mas poder alternar ao vivo entre `26°`, `34°` e `Ortho` (e dar zoom com a roda do mouse), para escolher a leitura visual que prefiro.
6. Como jogador, quero alternar o horário (`Dia / Tarde / Noite`) no Lobby e ver postes, forja, torre e portal iluminarem dinamicamente o cenário, para avaliar a atmosfera 2.5D.
7. Como jogador/tester, quero ver um contador de FPS (`F2`) com frametime, pico, travadas (`>50ms`), draw calls e triângulos, para acompanhar performance objetivamente.
8. Como jogador, quero entrar no **Mundo 0 (Limbo dos Portais)** pelo Portal 0 no Lobby (ou pelo comando `/limbo`), sem precisar passar por mapas legados, para testar combate e mecânicas rapidamente.
9. Como jogador no Mundo 0, quero movimentação livre 360° (WASD/Setas ou botão direito), dash direcional com rastro (`Espaço`), troca instantânea entre as 5 classes (`1–5`) e ataque direcional no cursor (botão esquerdo), para validar o game feel na Godot.
10. Como jogador no Mundo 0, quero bater em bonecos de treino com HP infinito e leitura de DPS (5s) + último golpe, além de invocar/limpar Slimes, Esqueletos e Morcegos em 1 clique, para balancear dano e colisões.
11. Como jogador no Mundo 0, quero voltar para o Lobby em 1 clique mantendo minha conexão WebSocket e chat ativos, para alternar entre testes de combate e área social sem reconectar.
12. Como sócio não-técnico, quero poder abrir o projeto `client-godot/` na Godot 4.8 após um `git pull` e rodar com `F5` sem scripts manuais ou compilação `.NET`, para testar e editar mapas visualmente.

## Implementation Decisions

- **Monorepo na branch `v3-godot`:** `client-godot/` coexiste com `src/server/` (intacto) e `src/client/` (congelado como referência). `client-godot/.godot/` entra no `.gitignore`.
- **Autoloads com responsabilidade única:**
  - `GameState`: armazena URL do servidor, sessão autenticada (`token`, `username`, `role`, `save`), classe/nome ativos, preferências (`camera_mode` padrão `persp26`, `time_mode`, `fps_visible`) persistidas em `user://settings.cfg`.
  - `NetClient`: implementa o contrato exato de `src/shared/protocol.ts` via `HTTPRequest` (`GET /api/ping`, `POST /api/login`, `POST /api/register`, `GET /api/me`, `PUT /api/save`, `POST /api/ws-ticket`) e `WebSocketPeer` (`ws(s)://.../ws?ticket=...`, envio de `pos` a ~10 Hz, recebimento de `players`, envio/recebimento de `chat`, tratamento de `kicked` e `admin` `/limbo`).
- **Mapeamento de coordenadas Lobby (cross-play Web ↔ Godot):**
  - Centro da Praça/Fonte no Reino 2D é `(480, 660)` com escala `U = 0.05` (1 px = 0.05 m). Logo: `world2d_x = 480 + godot_x / 0.05` e `world2d_y = 660 + godot_z / 0.05` (e inverso ao posicionar jogadores remotos). Assim jogadores na Godot e no navegador aparecem no mesmo lugar da praça.
- **Cenas independentes por domínio:**
  - Cena de Login (`login`): ping automático do servidor, login/registro/offline e seleção de classe.
  - Cena do Lobby (`reino`): Praça de Valdoria 2.5D com prédios MegaKit `.glb`, fonte, postes, árvores, jogadores remotos interpolados, chat, HUD de câmera/luz/FPS e Portal 0.
  - Cena do Mundo 0 (`mundo0`): Arena "Vazio Arcano" 2.5D com piso medidor em metros, 2 bonecos de treino com cálculo de DPS em janela móvel de 5s, invocador de monstros (`Slime`, `Esqueleto`, `Morcego`, `Limpar`) e retorno ao Lobby.
- **Assets autocontidos:** os sprites LPC, árvores e `.glb` usados ficam em `client-godot/assets/` para que abrir a pasta na Godot 4.8 funcione de imediato em Windows e Linux.

## Testing Decisions

- **Validação headless obrigatória da Godot 4.8:**
  - Importação limpa (`godot --headless --path client-godot --import --quit`) sem erros de recurso.
  - Verificação estática (`--check-only`) em todos os scripts `.gd` (zero erros de compilação/tipagem).
  - Smoke test de execução (`--quit-after 3`) nas cenas `login`, `reino` e `mundo0` com zero erros de runtime e zero vazamentos de RID/ObjectDB.
- **Teste de integração real cliente Godot ↔ servidor Node (`src/server/`):**
  - Script de verificação headless conecta via `HTTPRequest` + `WebSocketPeer` em `http://localhost:8085` (login → `/api/ws-ticket` → `/ws?ticket=...` → `pos` + `chat`) provando o contrato fim-a-fim sem mocks.
- **Suíte existente do servidor (`npm run typecheck && npm test`):** deve continuar 100% verde (zero regressão no backend e no cliente Web congelado).

## Out of Scope

- Portar os 10 mundos, masmorras procedurais, modo história, fazenda, porto e todos os interiores legados nesta fase (entra apenas **Lobby + Mundo 0**).
- Refazer o servidor em outra linguagem ou migrar para `gvi_auth`/PostgreSQL agora (continua reservado para a Fase 5).
- Export Web/HTML5 da Godot (foco inicial é cliente nativo PC Windows/Linux, seguido de Mobile).
- Sistema completo de Aura/Pactos/PvP (será prototipado no Mundo 0 em ticket dedicado após a fundação).

## Further Notes

- As credenciais locais de teste em `dados/banco.json` (`vitor` / `admin123`) funcionam imediatamente no cliente Godot apontando para `http://localhost:8085`.
- A Issue `#23` (Web 2.5D na `v2-hibrido`) permanece preservada com as otimizações já entregues; o novo trabalho vive sob a Issue pai da **Fase Godot** e seus sub-tickets numerados.
