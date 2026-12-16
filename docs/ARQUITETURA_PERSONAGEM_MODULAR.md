# Arquitetura Modular de Personagem Jogável e Customização (Godot 4)

> Documento de referência da equipe (original em PDF, transcrito para o repositório).
> Complementa a [Bíblia de Estilo 3D](BIBLIA_ESTILO_3D.md) e o
> [Guia de Prompts 3D](GUIA_PROMPTS_3D.md).

Nos MMORPGs (como Lost Ark, World of Warcraft, FFXIV e Path of Exile), o personagem jogável não é um arquivo 3D
único: ele é um quebra-cabeça modular em que todas as peças compartilham o mesmo esqueleto (Master Rig).

Abaixo está o padrão usado na indústria e como aplicá-lo diretamente na Godot 4 junto ao fluxo de geração com IA
(Image-to-3D).

## 1. Os cortes padrão (slots modulares)

O corpo base (nu ou de roupa íntima) é cortado exatamente nas linhas onde as roupas naturalmente começam ou terminam,
para esconder as emendas.

| Slot | Onde fica o corte | Como funciona na prática |
| :--- | :--- | :--- |
| Cabeça (Head) | Base do pescoço | Fica fixa na maior parte do tempo; muda na criação do personagem (formato de rosto, cor de pele). |
| Cabelo (Hair) | Encaixado no crânio | Malha separada por cima da cabeça. Costuma ter 2 versões: normal e "achatada" (para quando o jogador usa capacete ou boné). |
| Torso (Torso) | Pescoço, pulsos e cintura | É a peça principal. Quando o jogador veste uma jaqueta, a malha do tronco nu é substituída pela malha da jaqueta. |
| Mãos (Hands) | Pulsos | Troca entre mãos nuas, luvas sem dedos, manoplas ou faixas. |
| Pernas (Legs) | Cintura e tornozelos | Troca entre calça cargo, calça tática, shorts etc. |
| Pés (Feet) | Tornozelos (ou meio da canela) | Troca entre botas, tênis ou coturnos. |
| Acessórios (Attachments) | Sem corte no corpo | Armas, mochilas, óculos, colares de contas ou chapéus. Não substituem pele: são apenas "grudados" em um osso. |

## 2. A regra de ouro: um único esqueleto (Master Rig)

Para que uma jaqueta, uma calça e uma bota se movam juntas sem descolar durante a animação, todas as peças são
exportadas usando exatamente o mesmo esqueleto: mesmos nomes de ossos, mesma hierarquia e mesma pose de repouso.

- **Hierarquia na Godot 4:** a cena do jogador tem um único nó `Skeleton3D` (configurado com
  `SkeletonProfileHumanoid`) e vários nós `MeshInstance3D` filhos dele:
  - `Skeleton3D`
    - `Slot_Head` (`MeshInstance3D`)
    - `Slot_Hair` (`MeshInstance3D`)
    - `Slot_Torso` (`MeshInstance3D`)
    - `Slot_Hands` (`MeshInstance3D`)
    - `Slot_Legs` (`MeshInstance3D`)
    - `Slot_Feet` (`MeshInstance3D`)
- **Troca de equipamento em código:** quando o jogador equipa uma jaqueta nova, não se troca o personagem inteiro;
  troca-se apenas o `.mesh` do nó `Slot_Torso`. Como a jaqueta já foi pintada (*weight painted*) para os mesmos
  ossos, ela acompanha todas as animações automaticamente.
- **Armas e acessórios rígidos:** use o nó `BoneAttachment3D` da Godot preso ao osso da mão (`RightHand`), das
  costas (`Spine2`) ou da cabeça (`Head`).

## 3. Como evitar que a pele atravesse a roupa (clipping)

Os MMORPGs usam duas técnicas juntas:

1. **Substituição de malha (*mesh swapping*), a principal:** se o jogador veste uma jaqueta de manga comprida, a
   jaqueta não vai por cima do tronco nu. A própria malha da jaqueta já contém o pescoço e o peito visíveis (se
   houver) e substitui o `Slot_Torso` inteiro. Isso economiza polígonos (não renderiza pele invisível por baixo) e
   elimina 90% dos bugs de clipping.
2. **Máscara de transparência (*opacity mask*):** usada quando uma peça cobre só parte de um slot (por exemplo, uma
   bota de cano alto que sobe pela calça). Uma textura de máscara preta e branca no shader deixa invisíveis apenas os
   polígonos da calça que ficam dentro da bota.

## 4. Customização de aparência (sem multiplicar arquivos)

Para dar variedade sem modelar 100 cabeças ou 50 cores da mesma jaqueta:

- **Cores (pele, cabelo, olhos e tintura de roupas):** em vez de 10 texturas para a mesma jaqueta, use 1 textura base
  em escala de cinza (ou neutra) e 1 máscara RGB no shader da Godot. Assim o jogador, ou o sistema de loot, muda a cor
  da jaqueta, do detalhe da gola e do cabelo em tempo real por parâmetro de cor.
- **Rosto e corpo (*blendshapes* / *shape keys*):** no Blender, crie *shape keys* na malha da cabeça (mandíbula larga,
  nariz fino, olhos maiores). A Godot importa isso como *blendshapes*, controlados por sliders de 0.0 a 1.0 na tela de
  criação de personagem. Em jogos isométricos, vale investir bem mais em cortes de cabelo, cores e roupas do que em
  dezenas de sliders faciais que somem na câmera de cima.

## 5. Como encaixar isso no fluxo com IA (Image-to-3D)

As IAs de 3D (Tripo, Meshy) geram o personagem como uma malha sólida única (corpo e roupa fundidos), e gerar cada
peça separada direto na IA costuma dar problema de encaixe. O fluxo mais profissional é:

1. **Trave 2 corpos base definitivos:** 1 masculino e 1 feminino, bem limpos, com esqueleto e cortados nos 6 slots
   acima. Isso é feito uma vez só.
2. **Gere os equipamentos:** ao gerar na IA 3D um personagem com uma roupa nova, importe-o no Blender por cima do
   corpo base, recorte apenas a peça que interessa (a jaqueta ou a calça), ajuste as bordas nos pontos de corte
   (pescoço, cintura, pulsos) e use o modificador *Data Transfer* do Blender para copiar automaticamente os pesos do
   esqueleto (*weight paint*) do corpo base para a roupa nova.
3. **Exporte só a peça:** exporte a jaqueta com o esqueleto em `.glb` para a Godot. Ela já veste qualquer personagem
   daquele gênero.

---

## Notas do projeto (como isto se liga ao Masmorra)

- **Master Rig:** o projeto usa o esqueleto UAL da Quaternius (65 ossos: `root`, `pelvis`, `spine_01..03`,
  `neck_01`, `Head`, `hand_r`…), o mesmo das bibliotecas de animação `UAL1`/`UAL2`. Os nomes do documento
  (`RightHand`, `Spine2`) equivalem a `hand_r` e `spine_03`.
- **Pose de repouso:** o esqueleto UAL descansa em **pose T**, que é o padrão do Model Studio. A **pose A** é
  opcional: o auto-rig (`blender/process_model.py`) baixa os braços do esqueleto para encaixar numa malha em A.
- **Já existe no código:** herói montado por peças sobre um esqueleto (`CharacterRig`, `HeroWardrobe`,
  `wardrobe_panel.gd`) e tintas por peça (`LiveHeroModel.tint`, `GameState.piece_tints`).
- **Corpos base jogáveis (16/12/2026):** `res://assets/characters/player/chr_player_base_{m,f}.glb` (1,78 m e 1,66 m,
  cerca de 19 mil triângulos, textura 2048) já vêm cortados nos seis slots deste documento: `Skeleton3D` com os filhos
  `Slot_Head`, `Slot_Hair`, `Slot_Torso`, `Slot_Hands`, `Slot_Legs` e `Slot_Feet`, cada um com a pele no esqueleto UAL.
  - Quem corta é `ferramentas-arte/model-studio/blender/split_body_slots.py`, chamado pelo botão "Base Masculina/Feminina"
    do Model Studio (`POST /api/player-base`). Cada triângulo vai para o slot do osso que mais o move; o cabelo é a parte
    escura da textura em cima do crânio. O resultado de cada corte fica em `slots.json`.
  - **Padrão de mercado adotado (16/12/2026):** novas bases jogáveis nascem **100% carecas** (crânio liso e orelhas livres, palmas abertas com 5 dedos separados). `split_body_slots.py` detecta automaticamente `bald_base` (mantendo `Slot_Head` sem costura) e gera **5 *Shape Keys* (*blendshapes*) nativos no `.glb`** (`Muscular`, `Slim`, `BroadShoulders`, `JawStrong`, `Cheekbones`) para sliders em tempo real no Model Studio e na Godot.
  - **Importador de roupas e cabelos (`blender/fit_wearable.py`):** qualquer peça `.glb` (cabelo em bloco sólido, jaqueta, calça, bota, luva) é alinhada ao slot na Aba 4 do Model Studio PRO e recebe automaticamente os pesos dos 65 ossos UAL via `DATA_TRANSFER` (`0` vértices soltos), salva em `res://assets/characters/wearables/<Slot>/<slug>.glb`.
  - Ficha técnica: `assets/model_studio/models/heroi_{masculino,feminino}/asset-manifest.json`;
    teste `client-godot/tests/verify_player_base.tscn`.
  - Armas em `BoneAttachment3D`: a espada fica em `spine_03` no modo calmo e vai para `hand_r` no modo ataque
    (`PlayerBody`, tecla R).
  - As tintas por máscara RGB e o cabelo "achatado" de capacete seguem como próximo passo.
