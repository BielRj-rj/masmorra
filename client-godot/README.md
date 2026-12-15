# Masmorra — Cliente Godot 4.8 (`v3-godot`)

Cliente nativo 2.5D Híbrido (cenário 3D + personagens/árvores em pixel art 2D) construído em **Godot 4.8 Standard (GDScript + Forward+)**, conectado ao servidor Node.js existente (`src/server/`).

## Como abrir e jogar
1. Instale **Godot 4.8 Standard** (sem `.NET`).
2. Abra `client-godot/project.godot` na Godot 4.8 e aperte **F5** (ou rode `godot --path client-godot`).
3. Para jogar online localmente, suba o servidor na raiz do repo (`npm start` ou `iniciar.bat`) e entre em `http://localhost:8085` (ou clique em **Entrar Offline** para testar direto).

## Controles
- **WASD / Setas / Botão Direito:** mover 360°
- **Botão Esquerdo (no Mundo 0):** atacar na direção do cursor
- **Espaço:** Dash com rastro
- **1–5:** trocar classe (Guerreiro, Mago, Arqueiro, Assassino, Curandeiro)
- **E:** entrar/sair do Portal (Lobby ↔ Mundo 0)
- **Enter:** abrir/enviar chat (suporta `/help` e `/limbo`)
- **C:** alternar câmera (**26° HD-2D** / **34°** / **Ortho**) · **Roda do mouse:** zoom
- **N:** alternar iluminação (**Dia / Tarde / Noite**) no Lobby
- **F2:** mostrar/ocultar contador de FPS e travadas

## Validação headless
```bash
godot --headless --path client-godot --import --quit
godot --headless --path client-godot res://tests/verify_net.tscn
```
