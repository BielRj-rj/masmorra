# Atualizador do cliente Godot (PC do host)

Na pasta `Godot` dentro da pasta do servidor ficam:

- `Godot_v4.8-stable_win64.exe` (Godot 4.8 Standard),
- `atualizar-godot.mjs` (este atualizador),
- `Jogar Masmorra.bat` e `Editar Masmorra.bat`.

Ao abrir pelos `.bat`, o atualizador compara `client-godot/` do GitHub (ramo em `../ramo.txt`, padrão `v3-godot`,
token em `../token-github.txt`, os mesmos do servidor) com a pasta `Godot/client-godot` e baixa só o que mudou.
Se algo mudou, o `.bat` roda `--import` antes de abrir o jogo. Sem internet, abre a versão que já está no PC.

O atualizador também traz `ferramentas-arte/model-studio/` (mesma estrutura do repositório, então o Studio acha
`client-godot/` sozinho). `Abrir Model Studio.bat` atualiza, sobe o Studio em `http://127.0.0.1:8087` e abre o navegador.
O visualizador 3D usa `node_modules/three` (copiado uma vez para `Godot\node_modules\three`). O passo de processar e
ligar o esqueleto precisa do Blender 4.5 instalado (o Studio procura no caminho padrão do Windows ou em `BLENDER_PATH`).
