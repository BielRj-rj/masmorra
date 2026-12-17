# Guia dos trajes planares do herói

Como o herói jogável se veste no estilo "Estilizado Planar (PBR leve)", como criar um traje novo e o que aprendemos
montando os cinco primeiros. Regras gerais de arte continuam na [Bíblia](BIBLIA_ESTILO_3D.md).

## Decisões que valem para tudo

- **Um corpo jogável só:** o corpo Quaternius em versão planar (`assets/model_studio/models/heroi_masculino_planar`).
  Ainda não há corpo feminino planar: a heroína usa a base antiga.
- O **Modular Warrior** (CH0SAN, CC BY 4.0) nunca vira corpo jogável: serve para inimigos e guardas, e dele só tiramos
  peças rígidas (as ombreiras de aço). Os packs da Alstra (Urban Man, City Folks) foram descartados: a licença proíbe
  subir os arquivos para um repositório, e o nosso é público.
- Os trajes ficam em `PlayerBody.PLANAR_OUTFITS` (`client-godot/scripts/actors/player_body.gd`). No Mundo 0 a tecla **O**
  (ou a linha "Traje planar" do HUD) passa por eles; a Criação de Personagem e o guarda-roupa oferecem os mesmos.

| Traje | Peças |
|---|---|
| Camponês (`peasant`) | túnica, calça e botas do Camponês, faixa vermelha |
| Patrulheiro (`ranger`) | colete, cintos com ombreira de couro, braçadeiras, calça e botas do Patrulheiro, luvas |
| Viajante (`wayfarer`) | túnica do Camponês com braçadeiras, calça e botas do Patrulheiro |
| Batedor (`scout`) | capuz e colete do Patrulheiro, calça do Camponês, cabelo raspado debaixo do capuz |
| Sentinela (`sentinel`) | roupa do Patrulheiro com cintos simples e ombreiras de aço do Modular Warrior presas na clavícula |

## Criar um traje novo, passo a passo

Os comandos rodam na raiz do repositório. `BLENDER` é o Blender 4.5 (aqui:
`/mnt/Storage/masmorra-tools/blender-4.5.18-linux-x64/blender`).

1. **Escolha as peças.** Primeiro veja se dá para misturar as que já existem em `client-godot/assets/characters/wearables_planar/<Slot>/`.
   O pack grátis da Quaternius só tem Camponês e Patrulheiro (ver lições abaixo), então visual novo nasce de misturar
   peças e paletas.
2. **Peça nova de um pack Quaternius:** baixe o pack (CC0) em quaternius.com e importe pelo Model Studio, que guarda o
   arquivo em `client-godot/assets/characters/wearables/.sources/packs/` (fora do git). Acrescente a peça na lista `parts`
   de `ferramentas-arte/model-studio/planar_loose_parts.sh` (`slot|slug|nome|malhas do pack|slots da base que ela esconde`)
   e as opções dela em `options_for`, e rode:
   ```bash
   BLENDER=<blender> ferramentas-arte/model-studio/planar_loose_parts.sh <slug>
   ```
   Ela é encaixada no corpo com todos os triângulos e reesculpida no visual planar (`blender/planar_sculpt.py`).
3. **Peça rígida** (placa de metal que não dobra): baixe o pack para `ferramentas-arte/assets-teste/` (ver o README de lá),
   copie o exemplo de `ferramentas-arte/style-lineup/rigid_pieces.sh` e rode-o. A peça sai em
   `client-godot/assets/characters/rigid_pieces/`. Se a licença pedir crédito, escreva no `CREDITS.md` dessa pasta.
4. **Monte o traje** em `PLANAR_OUTFITS`: `name` (o que o jogador lê), `clothes` (slot → slug), `colors` (slot → cor),
   e quando couber `leather`, `metal`, `gloves` (pinta as mãos do corpo como luva), `sash`/`trim` (faixa e acabamentos
   de túnica), `hair` (troca o corte enquanto o traje está vestido) e `rigid` (`model`, `bone`, `joint`, `size`, `tilt`).
   As cores na tela saem mais claras que no código por causa do sol: escolha mais escuro e confira nas fotos.
5. **Pele que deve aparecer:** se o traje deixa à mostra algo além de rosto, pescoço e mãos (braços, decote), acrescente em
   `ferramentas-arte/outfit-check/expected_skin.json`.
6. **Valide de uma vez** (feche o jogo antes, por causa do FPS):
   ```bash
   ferramentas-arte/outfit-check/venv/bin/python ferramentas-arte/outfit-check/validate_outfits.py <traje>
   ```
   Confere as peças, roda os testes do Godot (`verify_hero_outfits` já percorre todos os trajes), procura pele furando a
   roupa em 320 fotos, monta as folhas de comparação e mede o FPS. Detalhes em
   [ferramentas-arte/outfit-check/README.md](../ferramentas-arte/outfit-check/README.md).
7. **Olhe as folhas** em `ferramentas-arte/outfit-check/output/comparison/`: frente, costas, nuca, braços erguidos e
   corrida. Uma ferramenta não julga se ficou bonito.

## Lições aprendidas

- **O pack grátis tem pouco.** O *[Standard] Modular Character Outfits – Fantasy* grátis só traz o Camponês e o
  Patrulheiro (masculino e feminino). Cavaleiro, nobre, mago e capa estão só na versão paga (*Source*), e nada foi
  comprado. Visual novo vem de misturar peças soltas e paletas.
- **O encaixe do Model Studio reduz a peça antes da escultura.** O `fit_wearable.py` corta a peça ao orçamento do slot
  antes do `planar_sculpt.py`, então tirar o Decimate da escultura não bastava: o tronco do Patrulheiro aprovado tinha caído
  de 14.434 para 7.000 triângulos e as botas de 7.056 para 3.000. O `planar_loose_parts.sh` encaixa com
  `--max-triangles 1000000`. O Patrulheiro agora usa essas peças inteiras (`ranger_vest`, `ranger_harness`,
  `ranger_bracers`, `ranger_boots`), e os antigos `patrulheiro_torso`/`patrulheiro_feet` planares foram apagados. O arquivo
  das braçadeiras traz cada triângulo duas vezes, então 6.616 → 3.292 no jogo não perde nada.
- **Confira de costas e em movimento.** As fotos só de frente esconderam pele aparecendo nas omoplatas e na nuca.
- **Foto com a pele em cor chapada acha o que a foto normal esconde.** É o `check_skin.py`. A versão antiga, com luz e
  cenário, dava falso alarme: a borda azul da mão misturada com o laranja do cenário gerava pixels "magenta" e "amarelos".
  Fundo preto, sem luz e sem antisserrilhado, resolveu.
- **`CoveredSkin` (pele debaixo da roupa):**
  - os pedaços pequenos de pele que sobram são removidos **antes** de acrescentar os triângulos da borda (a borda
    inflava a contagem e segurava sobras no antebraço);
  - o limite é 16 triângulos (`MIN_VISIBLE_PATCH`), porque o peito no decote do Camponês tem 16 e as sobras do antebraço
    têm no máximo 14. A margem é estreita: confira de novo com outro corpo ou outra roupa;
  - a pele é recolhida (`tuck`) para baixo das peças de Torso **e** de Hands, porque a manga curta encontra a braçadeira;
    agora ela fica 14 mm debaixo do pano (`TUCK_DEPTH`): com 7 mm a verificação achava 12 manchas no Patrulheiro e 5 no Camponês; com 14 mm, 4 e 1;
  - cortar o pescoço deixava a borda serrilhada; recolher não deixa.
- **Capuz:** precisa do cabelo raspado debaixo, senão o cabelo fura o capuz ou o herói parece careca. Ao sair do traje
  volta o cabelo que o herói escolheu. Mesmo assim, em movimento o couro cabeludo e o cabelo furavam o topo do capuz: agora
  o que o capuz cobre some, como debaixo de um elmo (`PlayerBody._hide_under_hood`), e só fica o rosto na abertura.
- **Couro é lido do mapa ORM** (canal verde: o couro é menos áspero que o tecido). A calça e a túnica do Camponês são
  lisas como couro nesse mapa e saíam pintadas de couro, por isso estão em `PIECES_WITHOUT_LEATHER`.
- **Peça rígida vai na clavícula.** Presa no braço, a ombreira girava para as costas quando o braço subia.
- **Calcular a pele coberta uma vez por traje** (não uma vez por peça) levou a troca de roupa de ~1,2 s para 0,3–0,45 s.
- **Luva:** a mão sem dedos do pack é cortada no punho (`--bare-hands`) e as mãos do nosso corpo são pintadas de couro
  (`"gloves"`), porque têm dedos de verdade.

## O que ainda falta

- Corpo feminino planar.
- A cor do cabelo planar é fixa (`PLANAR_HAIR_COLOR`); a escolha de cor do criador ainda não vale para ele.
- `wearables_planar/` pesa ~124 MB porque cada peça leva a própria cópia das texturas do pack, como já acontece em
  `wearables_quaternius/`. Antes de muitos trajes novos, vale fazer as peças dividirem as texturas.
