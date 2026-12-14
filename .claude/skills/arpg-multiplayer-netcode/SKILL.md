---
name: arpg-multiplayer-netcode
description: >-
  Use when designing or coding multiplayer WebSocket/Colyseus networking, authoritative
  servers, client-side prediction, server reconciliation, entity interpolation, lag
  compensation, interest management (AoI), binary delta compression, or anti-cheat validation.
---

# ARPG Multiplayer Netcode (Web / Node.js)

Engenharia de rede para ARPG/MMO em tempo real no navegador, evoluindo de broadcast simples para servidor autoritativo fluido com latência real (60–200 ms).

## Princípios Obrigatórios

1. **Shared Simulation (`src/shared/`):**
   - A mesma função pura de movimento e colisão roda no cliente (predição) e no servidor (autoridade).
2. **Modelo de Intenção (Nunca Posição Confiada em Combate Real):**
   - O cliente envia **intenção** numerada: `{ seq, moveX, moveY, aimAngle, actions }`.
   - O servidor simula em *fixed timestep* (`20–30 Hz`) e decide posição final, cooldowns, mana, dano e loot.
3. **Client-Side Prediction + Server Reconciliation:**
   - Jogador local aplica o input imediatamente e guarda em ring buffer (`pendingInputs`).
   - Ao receber snapshot autoritativo com `lastProcessedSeq`, descarta inputs `<= lastProcessedSeq`, aplica o estado oficial e re-simula os pendentes.
   - Erros pequenos (`< 2 px`) são ignorados; erros moderados usam **visual smoothing** (decay exponencial do offset visual); erros grandes fazem snap.
4. **Entity Interpolation (Outros Players e Monstros):**
   - Renderizar entidades remotas ~`2 server ticks` (80–120 ms) no passado, interpolando entre snapshots.
   - Em *lag spikes*, limitar extrapolação e congelar graciosamente em vez de jogar o personagem dentro da parede.
5. **Lag Compensation (Server-Side Rewind) com Cap:**
   - Guardar histórico curto (250–300 ms) de hurtboxes para validar skillshots no tempo percebido pelo atacante, com teto rígido contra abuso de lag-switch.
6. **Banda, Protocolo Binário e Area of Interest (AoI):**
   - Trocar `JSON.stringify` a 20–30 Hz por **delta compression binário** (`@colyseus/schema` / `DataView` com quantização `int16`).
   - Dividir o mapa no servidor em **Spatial Hash Grid** e sincronizar por cliente apenas entidades no raio da câmera + margem de histerese.
7. **Segurança e Sessões (Alinhado às Invariantes `gvi_auth`):**
   - Nunca armazenar tokens de sessão em texto puro no banco — apenas **digest SHA-256**.
   - Preferir **ticket efêmero de uso único** (`POST /api/ws-ticket`, TTL 30s) no handshake WebSocket em vez de passar o bearer token na URL (`?token=...`), evitando vazamento em logs de proxy/ngrok/Cloudflare.
   - Validar velocidade máxima, rate limits, limites de tamanho de frame e allowlist de payloads.

## Anti-Patterns Críticos

| Anti-Pattern | Correção Obrigatória |
|---|---|
| Cliente mandar `{ x, y, damage }` e servidor confiar cegamente | Cliente envia intenção/input; servidor calcula física, colisão e dano. |
| Broadcast de todos os players do mundo inteiro para cada cliente | AoI via Spatial Grid por zona/instância. |
| JSON bruto a 30 Hz com dezenas de entidades | Protocolo binário + delta compression. |
| Testar multiplayer apenas em `localhost` (0 ms RTT) | Testar com latência artificial (120–200 ms + 25 ms jitter + 2% perda). |
| Token de longa duração na querystring `/ws?token=` | Usar ticket efêmero de uso único (`/api/ws-ticket`) ou cookie `HttpOnly`. |

## Checklist de Verificação (DoD)

- [ ] Testado com simulador de 150 ms RTT + jitter: jogador local responde em 0 ms e remotos deslizam sem teleporte.
- [ ] Speed-hack, spam de skill e payload malformado rejeitados com testes automatizados no server.
- [ ] Reconexão limpa sem sessões/avatares duplicados e sem vazamento de listeners.
