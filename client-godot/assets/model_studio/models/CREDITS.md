# Créditos dos modelos do Model Studio

| Modelo | Origem | Autor | Licença |
|---|---|---|---|
| `esqueleto_lacaio`, `esqueleto_guerreiro`, `esqueleto_mago`, `esqueleto_ladino` | KayKit Character Pack: Skeletons 1.1 + animações Rig_Medium (General, MovementBasic) | Kay Lousberg (www.kaylousberg.com) | CC0 |

## Fora do git (licença não permite redistribuir os arquivos)

Podem ir no jogo pronto, inclusive comercial. Como o repositório é público, as pastas estão no `.gitignore`;
quem clonar precisa baixar o pacote e importar pelo Model Studio (`POST /api/models`).

| Modelo | Origem | Licença | Importação |
|---|---|---|---|
| `orc`, `orc_guerreira`, `elfo`, `elfa` | Quaternius — Characters: Fantasy Races (Standard) | Quaternius Asset License 1.0 | `autorig=0` (já vem no esqueleto UAL) |
| `diabrete` (Imp), `puglin` | Quaternius — Bestiary: Dungeon Monsters Kit (Standard) | Quaternius Asset License 1.0 | `autorig=0` |
| `brutamontes` (Dwarf), `cavaleiro_negro` (knight), `golem_de_pedra` (stone), `homem_leao` (lion) | CGTrader — Ultimate Medieval Fantasy Character Pack | CGTrader Royalty Free | `blender/fbx_to_glb.py` (cor e relevo, o FBX vem sem textura) e depois `autorig=1` (usa os pesos originais) |
