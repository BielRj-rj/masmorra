# Créditos das peças rígidas

Peças presas a um osso do herói sem pesos de pele (`PlayerBody.PLANAR_OUTFITS`, campo `"rigid"`).

| Arquivo | Origem | Autor | Licença |
|---|---|---|---|
| `steel_pauldron_l.glb`, `steel_pauldron_r.glb` | "Low Poly Modular Warrior" (`ModularWarior1.glb`, malha `Shoulder.I.001`), https://ch0san.itch.io/modular-warrior | CH0SAN | CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ |

**Crédito obrigatório (CC BY 4.0):** "Low Poly Modular Warrior" por CH0SAN (https://ch0san.itch.io/modular-warrior), licença
CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Este crédito precisa ir também para a tela de créditos do jogo.

**Modificações nossas** (`ferramentas-arte/style-lineup/rigid_pieces.sh` + `rigid_piece.py`):
- a ombreira foi separada do resto do personagem e cortada em duas peças, esquerda e direita, com a origem na junta do ombro do herói;
- escalada ×0,898, para o personagem do pack ficar com a altura do nosso herói (1,80 m até o topo da cabeça);
- a paleta de cores do pack foi trocada por materiais lisos (ferro, aro, couro, forro) e as peças ganharam o sombreamento
  planar do jogo (`planar_sculpt.py --crease 50` e `PlanarMatte`).

O personagem completo é usado só como referência de inimigos e guardas, nunca como corpo jogável.
