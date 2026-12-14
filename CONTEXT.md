# CONTEXT.md — Glossário de Domínio (Masmorra)

Vocabulário oficial do projeto. Use exatamente estes termos em código, docs,
issues e conversas entre sócios/agentes para evitar deriva de nomenclatura.

## Modos e Locais (`PlayerLocation`)

- **Reino (`town`)**: Hub social principal com castelo, praça dos portais,
  lago, fazenda, porto, guilda, canil, marcenaria, loja da Zara, interiores
  (taverna/casa) e NPCs de missão/diálogo.
- **Zona Aberta (`open`)**: Mapa amplo contínuo do mundo atual com covis
  (*lairs*), marcos (*marks*: tumbas, pedras rúnicas, carroça, estátua, poço),
  lagos, ruínas, acampamento base e entradas de minas/masmorras.
- **Masmorra / Exploração (`dungeon` / `explore`)**: Fases de combate com salas,
  corredores, névoa (*fog*), mini-chefe (fase 5) e chefão (fase 10).
- **Mundos (`world` 1..10)**: Progressão principal da história (ex.: *Mundo 1:
  Castelo do Rei Lich*).

## Classes & Progressão

- **Classes (`HeroClassId`)**: `mago`, `guerreiro`, `assassino`, `arqueiro`,
  `curandeiro`, `necromante`.
- **Subclasses**: Especializações desbloqueadas durante a progressão de cada
  classe.
- **Slots de Equipamento (`EquipSlot`)**: `arma`, `armadura`, `amuleto`.
- **Baús (`CHESTS`)**: Comum, Raro e Épico (abertos com chaves + moedas).
- **Talentos**: Árvore de pontos por classe.
- **Save (`masmorra.v1`)**: Estado persistido localmente no `localStorage` e
  sincronizado com o servidor em `PUT /api/save` (`dados/banco.json`).

## Social & Multiplayer

- **Conta (`UserRecord`)**: Identidade do jogador no servidor (`user`, `salt`,
  `hash`, `tokens` em digest SHA-256, `save`).
- **Cargo (`AccountRole`)**: `player`, `mod` ou `admin`. Decide o que a conta
  pode fazer por meio de **permissões** (`chat.mute`, `account.ban`…), sempre
  validadas no servidor pela porta `AccountAuthority`.
- **Sanção (`AccountSanction`)**: banimento ou silêncio guardado na conta, com
  prazo (`until`) ou permanente (`until: null`), motivo e quem aplicou.
- **Clã (`ClanRecord`)**: Guilda criada por jogadores com nome, sigla (`tag` de
  2–4 caracteres), dono e até 30 membros; possui canal de chat dedicado.
- **Grupo (`Party`)**: Equipe temporária em tempo real de até 4 jogadores
  online com líder, convites (`pinv`/`pacc`/`pleave`) e chat de grupo.
- **Broadcast de Presença**: Snapshot periódico enviado via WebSocket com
  posição, direção, classe, nível, local (`where`), mundo (`w`), clã e grupo.

## Terreno e Colisão

- **Chunk**: Bloco pré-renderizado de terreno (`512×512 px` atualmente; alvo
  `16×16` ou `32×32` tiles) com cache LRU e frustum culling.
- **Colisor de Mapa (`MapCollider`)**: Forma geométrica (`aabb` ou `circle`)
  compartilhada em `src/shared/` usada para resolver movimento 360° com
  *corner sliding*.
