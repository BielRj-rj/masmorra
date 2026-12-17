# Créditos das peças da base jogável

Peças em `assets/characters/wearables/<Slot>/`, encaixadas e rigadas pelo Model Studio
(`/api/wearables`, `blender/fit_wearable.py`). Só entram licenças CC0, CC-BY (com crédito) ou
uso comercial liberado.

| Peça | Origem | Autor | Licença |
|---|---|---|---|
| `Hair/cabelo_*` (masculinos e femininos), `Accessory/barba` | Quaternius — Universal Base Characters (cabelos) | Quaternius | CC0 |
| `Torso\|Legs\|Feet/campones_*`, `camponesa_*`, `patrulheiro_*`, `patrulheira_*`, `Head/capuz_do_patrulheiro`, `capuz_da_patrulheira` | Quaternius — Modular Character Outfits Fantasy (Standard) | Quaternius | CC0 |
| `Head/elmo_do_guerreiro` | MakeHuman community assets — `warrior_helmet` | culturalibre | CC0 |
| `Head/elmo_de_batalha` | MakeHuman community assets — `warrior_helmet_02` | culturalibre | CC-BY — crédito obrigatório: "warrior_helmet_02 por culturalibre (MakeHuman community), CC-BY" |

A licença de cada peça MakeHuman é a do cabeçalho do `.mhclo` (`# license`). O `# license AGPL3` com
`author Unknown` no `.obj` é o cabeçalho padrão que a ferramenta MakeClothes grava em todo arquivo, não a
licença do autor. Peças MakeHuman marcadas AGPL3 no `.mhclo` ficam de fora.

## Corpo e roupas do herói planar (`wearables_quaternius/`, `wearables_planar/`)

| O quê | Origem | Autor | Licença |
|---|---|---|---|
| Corpo `model_studio/models/heroi_masculino_quaternius` e `heroi_masculino_planar` | Universal Base Characters | Quaternius | CC0 |
| `wearables_quaternius/` e `wearables_planar/`: `campones_*`, `patrulheiro_*`, `ranger_*` (colete, cintos, ombreira de couro, braçadeiras, botas, capuz) | Modular Character Outfits – Fantasy (Standard, grátis: só Camponês e Patrulheiro) | Quaternius | CC0 |
| Cabelos `cabelo_*` | Universal Base Characters (cabelos) | Quaternius | CC0 |

CC0 não exige crédito; fica registrado. As versões planares foram reajustadas ao corpo (`fit_wearable.py`) e
reesculpidas (`planar_sculpt.py`): `ferramentas-arte/model-studio/planar_variant.sh` e `planar_loose_parts.sh`.
As ombreiras de aço (CC BY 4.0) têm crédito próprio em `../rigid_pieces/CREDITS.md`.
