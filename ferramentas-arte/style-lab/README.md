# Style Lab

Grava o mesmo momento de jogo (o herói entra correndo, dá três golpes e respira) em vários estilos de arte e mundos,
para comparar caminhos do jogo em 3D. O resultado alimenta a página `docs/visao/guia-3d/index.html`.

| O quê | Onde |
|---|---|
| Cena do laboratório | `client-godot/tools/style_lab/style_lab.tscn` (`style_lab.gd`) |
| Filtro de tela (pintado, noir, paleta do pixel) | `client-godot/tools/style_lab/style_post.gdshader` |
| Cenários e roupas atuais (CC0) | `client-godot/assets/style_lab/{city,village,people}/` |
| Script que grava tudo | `ferramentas-arte/style-lab/build_guide.py` |

```bash
python3 ferramentas-arte/style-lab/build_guide.py                          # 9 estilos × 3 mundos + elencos (~10 min)
python3 ferramentas-arte/style-lab/build_guide.py cel noir                 # só estes estilos
python3 ferramentas-arte/style-lab/build_guide.py city_night --no-lineup   # só um mundo, sem elenco
# um vídeo à mão (os quadros saem em <pasta>):
godot --path client-godot --write-movie <pasta>/f.png --fixed-fps 30 --resolution 1280x720 \
  res://tools/style_lab/style_lab.tscn -- --style=cel --theme=city_day [--shot=lineup]
```

Estilos: `realistic`, `cel`, `anime`, `cartoon`, `flat`, `pixel`, `painted`, `noir`, `classic_mmo` (tabela `STYLES` em `style_lab.gd`).
Mundos: `village`, `city_day`, `city_night`. Precisa de `godot` 4.8 e `ffmpeg` no PATH. Custo zero.

Os estilos desenhados usam o mesmo material toon da Sprite Forge; o realista usa materiais físicos (PBR), e a troca de cor
da roupa do herói é assada numa textura. Os vídeos são protótipos de direção, não arte final.
