# Créditos dos modelos do Model Studio

| Modelo | Origem | Autor | Licença |
|---|---|---|---|
| `esqueleto_lacaio`, `esqueleto_guerreiro`, `esqueleto_mago`, `esqueleto_ladino` | KayKit Character Pack: Skeletons 1.1 + animações Rig_Medium (General, MovementBasic) | Kay Lousberg (www.kaylousberg.com) | CC0 |

## Candidatos a corpo base (17/12, todos podem ir no git)
- `heroi_masculino_kaykit_*` (Cavaleiro, Mago, Bárbaro, Ladino, Patrulheiro): **KayKit Adventurers 2.0 FREE**, Kay Lousberg, CC0 (kaylousberg.itch.io/kaykit-adventurers).
- `base_makehuman_masculina`, `heroi_masculino_makehuman`: montado com **MPFB 2 / MakeHuman** e os pacotes de sistema CC0 (`ferramentas-arte/model-studio/blender/makehuman_base.py`).
- `heroi_{masculino,feminino}_vroid`: **VRoid Studio** HairSample_Male / HairSample_Female, CC0 segundo a licença gravada no próprio `.vrm` (opengameart.org/content/vroid-studio-cc0-models). Os AvatarSample D–G do mesmo link têm licença própria da pixiv e ficaram de fora.
- `heroi_{masculino,feminino}_g6`: **Modular RPG Characters**, System G6 (Qoma), CC0 (opengameart.org/content/modular-rpg-characters), vestidos com `ferramentas-arte/base-candidates/g6_dress.py`.

## Fora do git (licença não permite redistribuir os arquivos)

Podem ir no jogo pronto, inclusive comercial. Como o repositório é público, as pastas estão no `.gitignore`;
quem clonar precisa baixar o pacote e importar pelo Model Studio (`POST /api/models`).

| Modelo | Origem | Licença | Importação |
|---|---|---|---|
| `orc`, `orc_guerreira`, `elfo`, `elfa` | Quaternius — Characters: Fantasy Races (Standard) | Quaternius Asset License 1.0 | `autorig=0` (já vem no esqueleto UAL) |
| `diabrete` (Imp), `puglin` | Quaternius — Bestiary: Dungeon Monsters Kit (Standard) | Quaternius Asset License 1.0 | `autorig=0` |
| `brutamontes` (Dwarf), `cavaleiro_negro` (knight), `golem_de_pedra` (stone), `homem_leao` (lion) | CGTrader — Ultimate Medieval Fantasy Character Pack | CGTrader Royalty Free | `blender/fbx_to_glb.py` (cor e relevo, o FBX vem sem textura) e depois `autorig=1` (usa os pesos originais) |
