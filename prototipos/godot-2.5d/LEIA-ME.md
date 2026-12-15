# Protótipo Godot 2.5D (exemplo visual, NÃO é o jogo)

Exemplo pra decidir se o Masmorra vira jogo 3D instalado (PC, depois celular).
Mostra o Reino de Valdoria + portal + Mundo 1 com câmera isométrica fixa.

## Como abrir
1. Baixar o Godot 4.3 (grátis): https://godotengine.org
2. Criar a pasta `assets/` aqui dentro com os modelos do Quaternius (versão Standard, grátis, licença CC0/QAL).
   Os zips estão no PC do Gabriel, em `Downloads\MasmorraServidor\MasmorraServidor`:
   - `assets/vila/` ← Medieval Village MegaKit, pasta `glTF/` (só as peças usadas no main.gd + texturas)
   - `assets/heroi/` ← Modular Character Outfits - Fantasy, `Exports/glTF (Godot-Unreal)/Outfits/` (Male_Ranger, Female_Ranger + T_Ranger_*)
   - `assets/racas/` ← Characters - Fantasy Races Kit, `Exports/GLB/` (Orc_Male.glb, Elf_Female.glb)
   - `assets/monstros/` ← Bestiary - Dungeon Monsters Kit, `Exports/GLB/` (Imp.glb, Puglin.glb)
3. Abrir `project.godot` no Godot.

Texturas: nas importações foi usado compressão "lossy" e limite de 512 px (pra web ficar leve).

## Estado
- Os modelos vêm SEM animação. A animação atual é provisória, feita por código (classe `Poser` no main.gd).
- O pacote **Universal Animation Library** (Standard) já foi baixado e tem as animações reais
  (Idle_Loop, Walk_Loop, Jog_Fwd_Loop, Sword_Attack, Death01, Hit_Chest...). Mesmo esqueleto dos modelos
  (nomes estilo UE: pelvis, spine_01, upperarm_l...). Próximo passo: trocar o Poser por essas animações.
- Faltam baixar: Stylized Nature MegaKit e Fantasy Props MegaKit (natureza e objetos da cidade).
- Chão, árvores e portal ainda são formas simples feitas por código.
