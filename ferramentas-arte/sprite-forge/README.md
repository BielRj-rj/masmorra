# Masmorra Sprite Forge

Gera sprites fluidos a partir de um personagem 3D animado: 8 direções, 16 a 18 quadros por ação, capa com
física, rastro de espada, sombreado de desenho e contorno. Roda local, sem IA e sem custo.

A Forja mora dentro do projeto do jogo, para que ela e o herói 3D ao vivo usem os mesmos modelos e o mesmo código:

| O quê | Onde |
|---|---|
| Cena da Forja | `client-godot/tools/sprite_forge/forge.tscn` |
| Montagem, capa, espada, linha do tempo | `client-godot/scripts/forge/` |
| Shaders (desenho, contorno, rastro) | `client-godot/shaders/forge/` |
| Modelos e animações (Quaternius, CC0) | `client-godot/assets/forge3d/models/` |
| Receitas | `client-godot/assets/forge3d/recipes/` |
| Herói 3D ao vivo no jogo (estilo "3D") | `client-godot/scripts/actors/live_hero_model.gd` |

```bash
godot --path client-godot res://tools/sprite_forge/forge.tscn                       # sai em tools/sprite_forge/output/
godot --path client-godot res://tools/sprite_forge/forge.tscn -- --only=run,idle    # só algumas ações
godot --path client-godot res://tools/sprite_forge/forge.tscn -- --out=$PWD/client-godot/assets/forge/valdoria_warrior
python3 ferramentas-arte/sprite-forge/style_guide.py [variante ...]                 # sprites do guia de estilos
godot --path client-godot res://tools/sprite_forge/export_raw.tscn                 # 3D cru: .glb + prévia em output/raw/, e peças separadas (base animada, armor_*.glb, weapon_sword.glb) em output/raw/<receita>_parts/
```

Com `--only`, o `manifest.json` sai apenas com essas ações: para exportar para o jogo, gere todas.

- Cada segmento de receita é `[clipe, início, fim, quadros]`; menos quadros no mesmo trecho deixam o movimento
  mais rápido. `impact` é o quadro em que o dano entra. Sprite e 3D seguem os mesmos tempos.
- Receitas aceitam `style` (sombra, borda de luz, contorno), `bone_scales`, `hard_alpha` e `color_levels` (pixel art).
- O Godot remove o sufixo `_Loop` do nome dos clipes ao importar (`Jog_Fwd_Loop` vira `Jog_Fwd`).
- Se o log mostrar quadros `clipped`, aumente o `span` da ação.
