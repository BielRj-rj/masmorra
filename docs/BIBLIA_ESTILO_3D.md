# Bíblia de Estilo e Especificações 3D — MMORPG / ARPG Isométrico (Godot 4)

> Fonte canônica de direção de arte, pipeline 2D → 3D, orçamentos técnicos e QA do projeto **Masmorra / Reino Infinito**.
> Todo agente, ferramenta (`ferramentas-arte/model-studio/`) e asset 3D deve respeitar estas regras.

---

## 1. Visão Geral e Direção de Arte

- **Gênero e Câmera:** MMORPG / ARPG isométrico (*Path of Exile*, *Diablo*, *Marvel Heroes*), com câmera elevada entre **45° e 60°** (teste padrão de QA a **50°**).
- **Tema e Universo:** Aventura moderna/fantasia com sistema de poder inspirado em **Nen** (*Hunter x Hunter* adaptado — Hexágono de 6 Auras). Roupas funcionais contemporâneas, táticas e de aventura convivendo com elementos místicos e bestas anômalas.
- **Estilo Visual:** **Semi-realismo claro, limpo e vibrante (*bright modern-fantasy*)**, inspirado na nitidez de *Marvel Heroes* e *Lost Ark*, mantendo anatomia natural e proporções humanas críveis (~7,5 cabeças). **Sem filtros escuros, sujeira excessiva ou clima sombrio/gótico.**
- **Regra de Ouro (MMORPG + Nen):** **O personagem é a tela limpa; a Aura (Nen) é o espetáculo.** Os modelos 3D devem ter leitura rápida e superfícies organizadas para que dezenas de jogadores, monstros e habilidades na tela não gerem poluição visual.

---

## 2. Leitura Isométrica (Câmera de Cima)

1. **Foco Superior (*Top-Down Readability*):** 95% da leitura acontece no **topo da cabeça, ombros, parte superior das costas e mãos/armas**. Golas, jaquetas, ombreiras, cabelos bem definidos e acessórios marcantes ficam nessa região.
2. **Gradiente de Valor:** Da cintura para baixo, roupas e botas usam tons mais sóbrios e simples; do tronco aos ombros e cabeça, as cores ficam mais claras e com maior contraste, ancorando o personagem no chão.
3. **Formas Amplas em vez de Ruído:** Priorizar blocos de cor (*color blocking*), dobras largas e silhuetas limpas em vez de estampas miúdas, fivelas minúsculas ou correntes finas (melhora leitura de longe e reconstrução Image-to-3D).

---

## 3. Hierarquia Visual: Proporções, Silhuetas e Paleta

| Categoria | Proporção e Silhueta | Paleta e Contraste | Função no Design |
| :--- | :--- | :--- | :--- |
| **Personagem Jogável** | Anatomia semi-realista (~7,5 cabeças), atlética e modular; ombros e tronco bem marcados. | Cores limpas e vibrantes na medida certa (1 cor dominante + 1 cor de destaque); pernas/botas mais neutras. | Corpo base limpo preparado para customização de roupas, cabelos e equipamentos separados. Evitar capas longas que quebrem o auto-rigging. |
| **NPCs** | Mesma base anatômica do jogador, silhueta mais fechada e sem ombreiras exageradas. | Tons claros, pastéis e neutros (bege, cinza-claro, jeans lavado, branco-gelo), menos saturação que o jogador. | Civis, mercadores e membros de associações; visual agradável sem competir com jogadores nas cidades. |
| **Monstros Comuns (Trash Mobs)** | Menores ou do tamanho do jogador; formas simples, diretas e repetíveis em hordas. | Paletas orgânicas variadas (pelagens, carapaças, pedra clara) com contraste menor que o jogador. | Geometria muito leve para suportar 30 a 50+ unidades simultâneas na tela. |
| **Elites / Raros** | ~20% maiores que monstros comuns, silhueta mais agressiva (chifres, espinhos, placas). | Cor base limpa com 1 ponto focal de destaque (olhos, núcleo ou marcas) + espaço limpo para auras na engine. | Leitura instantânea de ameaça no meio de hordas; recebem auras/buffs de Nen via shader. |
| **Bosses** | 2x a 4x o tamanho do jogador; silhueta imponente vista de cima. | Alto contraste e áreas anatômicas bem distintas. | Membros, garras ou armas bem afastados do tronco para telegrafar ataques (*telegraphs*) claramente à distância. |

---

## 4. Linguagem Visual do Sistema de Nen (Cenários Claros)

- **Destaque por Saturação e Forma:** Em cenários claros, efeitos que dependem só de brilho branco somem. Usar **cores saturadas com núcleo definido** (azul royal, dourado, esmeralda, roxo, carmesim) e formas legíveis (raios, contornos nítidos, anéis geométricos, distorção).
- **Identidade por Tipo de Nen (na Engine):** O mesmo corpo base 3D expressa estilos diferentes apenas via shader e partículas, e **o tipo se lê pela forma e pelo ritmo, nunca pela cor**: Fortificação = chamas densas coladas ao corpo, Emissão = pulsos que se expandem, Transmutação = faíscas elétricas, Manipulação = fios em órbita, Conjuração = anéis de invocação que sobem, Especialização = explosões irregulares (`scripts/vfx/nen_aura_vfx.gd`). **A cor da aura é escolha de cada jogador** (`avatar_config.aura_color`, paleta + cor livre na Criação de Personagem). Em modo calmo a aura é discreta (Ten) e o corpo fica limpo; com a arma na mão ela cresce (Ren) e ganha um contorno sutil no corpo.
- **Regra Crítica 2D → 3D:** **Nunca inclua aura, fogo, brilho emissivo ou partículas nas imagens 2D.** A IA 3D interpreta luz como geometria deformada ou manchas. Toda manifestação de Nen entra exclusivamente na Godot (`Material Overlay` / `Next Pass` com Fresnel + `NoiseTexture2D` em scroll vertical + `GPUParticles3D`).

---

## 5. Linguagem de Materiais (Otimizada para Image-to-3D)

- **Acabamento PBR Limpo:** Separação clara entre tecido fosco (algodão, sarja), couro liso/tratado, metal acetinado e pele natural. Evitar sujeira exagerada ou metais cromados espelhados.
- **Cabelos em Blocos Sólidos:** Modelar/gerar cabelos como mechas ou volumes sólidos esculpidos, sem fios soltos finos, evitando artefatos na malha 3D e facilitando troca modular de penteados.

---

## 6. Especificações Técnicas para Godot 4 (Asset Specs)

### Orçamento de Performance por Categoria

| Categoria | Polígonos (LOD0) | Texturas (PBR) | Rig / Esqueleto | Observações na Godot |
| :--- | :--- | :--- | :--- | :--- |
| **Personagem Jogável** | **12.000 – 22.000 tris** | 1×–2× `2048×2048` (ou `1024×1024` por peça) | `SkeletonProfileHumanoid` (50–65 ossos) | Malhas modulares anexadas ao mesmo `Skeleton3D`. |
| **NPCs** | **6.000 – 12.000 tris** | `1024×1024` (preferir atlas compartilhado) | `SkeletonProfileHumanoid` | Compartilham `AnimationLibrary` do jogador. |
| **Monstros Comuns** | **2.500 – 5.000 tris** | `512×512` ou `1024×1024` | 15–30 ossos (simplificado) | Priorizar instanciamento leve e LODs agressivos. |
| **Elites / Raros** | **5.000 – 9.000 tris** | `1024×1024` | 25–40 ossos | Material preparado com `material_overlay` / `next_pass` para shader de aura. |
| **Bosses** | **15.000 – 30.000 tris** | `2048×2048` | 40–70 ossos | Articulação limpa para animações amplas e hitboxes precisas. |

**Aplicado automaticamente pelo Model Studio:** ao processar um modelo, `process_model.py` reduz qualquer textura acima do teto da categoria (Jogável e Boss `2048`, NPC, Elite e Monstro `1024`; campo `maxTextureSize` em `qa.mjs`). Geradores que entregam mais (ex.: textura Ultra 8K da Tripo) voltam ao orçamento antes do corte em slots, que estoura a memória com 8K.

### Geração paga (Tripo) por categoria

O Model Studio oferece uma faixa da Tripo para cada categoria, com o preço oficial em `ferramentas-arte/model-studio/tripo_pricing.mjs` (sempre com confirmação de custo antes de gerar). As faixas P1/P2 já pedem à Tripo o orçamento de triângulos da tabela acima, com topologia limpa; o Blender só ajusta escala, gira o modelo para frente (a Tripo entrega virado para +X) e liga ao esqueleto UAL.

| Faixa | Modelo Tripo | Preço | Categoria da Bíblia |
| :--- | :--- | :--- | :--- |
| Herói jogável | P2 · 4 vistas · textura Ultra 8K (reduzida a 2K) · geometria HD | US$ 1,30 | Jogável masc./fem. |
| Boss / NPC principal | P2 · 4 vistas · textura HD | US$ 1,20 | Boss |
| NPC / Elite | P1 low-poly · 4 vistas · textura HD | US$ 0,60 | NPC, Elite |
| Monstro comum | P1 low-poly · 4 vistas | US$ 0,50 | Monstro comum |
| Peça de armadura / roupa | P1 low-poly · textura HD · PBR | US$ 0,60 | Peças e roupas completas |

### Padrões de Exportação (Blender → Godot 4)

- **Formato Padrão:** `.glb` (glTF 2.0 binário).
- **Escala e Orientação:** Escala real em metros (`1 unidade = 1 metro`, humano médio entre `1.66m` e `1.80m`). Pivô exatamente em `(0, 0, 0)` no chão, entre os pés. Frente apontando para `-Z` (ou padrão UAL `+Z` convertido consistentemente no rigor do Model Studio); `+Y` para cima.
- **Mapas PBR:** `StandardMaterial3D` com Normal Map OpenGL (`+Y`), empacotamento ORM (AO=R, Roughness=G, Metallic=B) e `VRAM Compressed` na importação.
- **Retargeting:** Humanoides compatíveis com `SkeletonProfileHumanoid` / esqueleto padrão UAL 65 ossos para compartilhar `AnimationLibrary` entre masculino, feminino e NPCs.
- **Rotação relativa ao descanso:** cada osso gira a partir do descanso do próprio corpo, nunca copia o ângulo absoluto do manequim da biblioteca (`RotationOnlyRetarget`). O peito dos corpos Quaternius descansa a 11° do manequim e o pescoço a 6°; copiar o ângulo curvava as costas e jogava o pescoço para a frente (parecia esticado).
- **Sombra suave nos corpos:** todo corpo e roupa usa difusa Lambert Wrap, e a pele deixa passar um pouco de luz quente. Sem isso, sol de um lado e céu frio do outro dividem o rosto em duas cores.

### Convenção Oficial de Pastas e Nomenclatura

- `res://assets/characters/player/` → `chr_player_base_m.glb`, `chr_player_base_f.glb`
- `res://assets/characters/npcs/` → `npc_guild_clerk_01.glb`
- `res://assets/monsters/common/` → `mob_beast_hound_01.glb`
- `res://assets/monsters/bosses/` → `boss_chimera_warden_01.glb`
- `res://assets/vfx/nen/` → shaders e cenas de aura por categoria de Nen

---

## 7. Melhores Técnicas 2D → 3D, Style Anchor e Prompts Oficiais

### Regras de Ouro 2D → 3D (Padrão de Mercado AAA para Customização)
1. **Personagens Jogáveis nascem 100% CARECAS (Blank Modular Base):** o corpo base (`chr_player_base_{m,f}.glb`) deve ser gerado **sem cabelo no crânio** (cabeça lisa anatômica, orelhas 100% livres e sobrancelhas limpas). Todos os penteados (`Slot_Hair`) entram como peças modulares independentes no osso `Head` — elimina costuras serrilhadas na testa, evita clipping com capacetes e permite trocar cor do cabelo sem manchar a pele.
2. **Mãos abertas com 5 dedos separados (Palmas para Frente):** em A-Pose (~40°) com palmas voltadas para frente e os 5 dedos abertos e separados nas vistas de frente e costas, garantindo rig limpo de dedos e silhueta definida.
3. **4 vistas ortográficas exatamente na mesma escala:** `front.png`, `left.png`, `right.png`, `back.png` alinhadas na mesma linha de cabeça e pés, com margem uniforme (~8%) e fundo limpo recortado (anti-halo).
4. **Iluminação 100% chapada (*Even Studio Lighting*):** fundo neutro cinza claro (`#D9DEE7`), sem sombras duras no rosto/pescoço/axilas, sem *rim light* e **sem aura/glow**.
5. **Contexto de geração 3D em Alta Definição (R$ 0):** no Colab (`Hunyuan3D-2mv`), gerar com **`octree_resolution = 384`**, **`steps = 45–50`**, textura multi-view (`max_num_view = 6–8`) e **NÃO rodar `FaceReducer` prematuro (40k)** antes de exportar. No Blender (`ferramentas-arte/model-studio/blender/process_model.py`), aplicar **redução com proteção de geometria de Rosto/Mãos/Tórax** + **bake de Normal Map 2K (alta → baixa)** para preservar rosto, dedos e músculos em 18k tris.
6. **Pose A dos braços colados no quadril:** quando as mãos ficam perto do quadril na pose A, o auto-rig remove sozinho o peso dos braços que vaza para o short/coxa (`remove_arm_weight_leaks` em `process_model.py`); sem isso, ao subir os braços para a pose T surgem "abas" na roupa.
   **Esqueleto encaixado nas juntas reais (`blender/limb_fit.py`):** antes dos pesos, o auto-rig acha na malha a ponta dos dedos (superfície do braço separada do tronco e da coxa), o centro do cotovelo e do punho, o joelho e o tornozelo, gira cada osso para o membro de verdade e põe as juntas lá; depois dos pesos, endireita tudo na pose T padrão com o comprimento de cada segmento do próprio corpo (pernas mantêm o comprimento total, pés no chão). As animações continuam valendo (guardam rotações). Sem isso a mão ficava 10 cm fora dos ossos da mão: dedos quebrados e braço torto.
   **Base com as proporções do Quaternius = rig do próprio Quaternius (`blender/template_bind.py`, opção `rigTemplate=quaternius_male|quaternius_female`):** quando o corpo é gerado a partir das vistas ortográficas do corpo Quaternius original (pose A 45°, antebraço girado −90° para as palmas ficarem para frente → Gemini fotorrealista com a mesma silhueta → Tripo P2 multiview, com a vista "left" sendo o lado direito do personagem), ele **não passa pelo auto-rig**. O corpo Quaternius é posto na mesma pose dos renders, e seus pesos feitos à mão (dedos inclusos) são projetados na pele gerada ao longo da normal (o ponto mais próximo erra embaixo do braço de um corpo mais musculoso). Depois, os pesos são suavizados, as duas cópias de cada vértice de emenda de UV recebem o mesmo peso (senão a pele racha) e o cotovelo e o punho vão para a seção mais fina do braço gerado (a Tripo dobrava 2 a 3 cm mais abaixo). Cada dedo também é ajustado ao comprimento do dedo gerado. **O giro da palma é desfeito como num antebraço de verdade (zero no cotovelo, total no punho):** desfazer como giro rígido do antebraço deixava o cotovelo virado 90°, e as animações dobravam o braço de lado (calombo atrás do cotovelo e aba de pele embaixo do braço). O modelo guarda o template no `meta.json` e o reprocessamento o mantém; `rigTemplate=none` volta ao auto-rig. Os corpos de referência ficam em `ferramentas-arte/model-studio/rig_templates/` (Quaternius, CC0).
   **Roupa de pack segue a diferença entre os corpos (`blender/body_difference.py`, opção `sourceBody=quaternius_male|quaternius_female` com `fitMode=rig`):** a roupa feita sobre outro corpo UAL não é empurrada para fora da nossa pele (isso inflava a camisa e levava a gola até a boca). O corpo original do pack é posto nas juntas da base, mede-se a distância da pele dele até a nossa e cada ponto do pano anda essa distância, mantendo a folga e as camadas originais. A pele que atravessa o pano em até 3 cm some no Godot (`CoveredSkin`); antebraço, decote e outras áreas grandes de pele continuam visíveis. Traje que já traz mangas e luvas inteiras (Patrulheiro) declara `hidesBase=Torso,Hands`. O arquivo do pack fica em `wearables/.sources/packs/`, e todo reajuste parte dele.
   **Pescoço e queda do braço medidos por área (`surface_samples` em `process_model.py`):** malhas geradas têm poucos vértices em áreas lisas, então medir fatias por vértice confundia o peito com o pescoço e encolhia o esqueleto inteiro.
7. **Roupa completa = gerada vestida no corpo base:** kimono, armadura inteira ou traje de várias peças são gerados **vestidos na base careca** (mesmas 4 vistas, mesma pose A, cabeça e mãos inalteradas — Prompt 1C). O Model Studio liga ao esqueleto na altura da base, corta em `Torso`, `Legs` e `Feet` com as mesmas regras do corpo e veste cada peça na base (`extract_outfit_slots.py` + `fit_wearable.py`, modo `keep`); cabeça e mãos continuam as da base. **Peça avulsa** (elmo, bota, luva, capa, cabelo) continua sozinha, sem manequim (Prompt 1B).
8. **Toda peça é conformada ao corpo, e a pele coberta some na engine:** o `fit_wearable.py` empurra para fora da pele (folga de 6 mm, suavizado) todo vértice da peça que ficou dentro do corpo, exporta o tecido **dupla face** (manga aberta e barra vistas por dentro não somem) e a roupa de corpo nunca segue o osso `Head` (o peso vai para `neck_01`; senão a gola sobe com o queixo e parece barba). Em movimento o corpo dobra um pouco diferente do pano, então no Godot o `CoveredSkin` remove os triângulos da base cobertos pela roupa (raio da pele ao longo da normal, ou pano envolvendo o ponto por quase todos os lados) e esconde inteira a parte da base coberta em 80% ou mais; pescoço e pulso à mostra ficam. No corte de roupa completa (`extract_outfit_slots.py`): sai a pele do corpo gerado só onde forma **mancha de pele** (30+ faces); manchinhas de tom de pele dentro do pano são repintadas com a cor do tecido vizinho (antes viravam furos); as **mãos geradas** saem pelo peso nos ossos da mão, qualquer que seja a cor; o pescoço gerado (rente ao osso do pescoço) e a coluna da garganta na frente do pescoço saem; o tecido que caiu em `Head`/`Hands` vai para `Torso`. Pernas e pés da roupa trazem as pernas e os pés gerados inteiros, então escondem `Slot_Legs`/`Slot_Feet` da base.
9. **Cabelo e elmo encaixam no crânio:** peça avulsa de `Hair`/`Head` é escalada pela largura do crânio da base (cabelo ×1,10, elmo ×1,22), com o topo logo acima da coroa e centrada pela faixa de cima (rabo de cavalo e coque não puxam o encaixe). **Elmo com oco encaixa pelo lado de dentro:** o Model Studio acha a cavidade onde a cabeça entra e ajusta a largura interna ao crânio (×1,04), com o teto interno sobre a coroa; chifres e cristas mantêm o tamanho. Elmo esconde o cabelo vestido (`hidesWornSlots`) e o cabelo volta ao tirar o elmo. Peças de textura recortada por transparência (renda, ossos vazados) não entram. Cabelos são gerados ou importados **em tom claro/neutro**: a cor é escolhida no jogo (`shaders/hair_tint.gdshader` mantém o sombreado das mechas e troca o tom pela paleta de cores de cabelo do criador).
   **Cabelo e barba de pack (`fitMode=rig`, `sourceBody`, `isHair=1`) não passam pelo encaixe de crânio:** seguem a diferença entre os corpos e são levantados 2,5 mm pela normal da pele (`lift_hair`), com o peso no osso `Head`; a pele da testa continua visível. Barba é `Accessory` e pega a cor do cabelo.
   **Personagem que já vem rigado usa os pesos do autor (`blender/original_rig.py`):** esqueleto Character Creator (`CC_Base_*`) é renomeado para o UAL em vez de passar pelo auto-rig, que cola mão na coxa, capa e rabo no corpo.
   **Arma avulsa é posta na pose padrão (`blender/fit_weapon.py`):** punho na origem, +Y ao longo da arma, corda atrás do punho.
10. **Teto de textura por peça:** Tronco e Pernas 2048, as demais peças 1024 (aplicado automaticamente pelo `fit_wearable.py`).
11. **Estrutura do Prompt:** `Sujeito (Modular Base Careca / Monstro / Peça isolada) → Detalhes estruturais e materiais → Estilo visual (Style Anchor)`.

### Style Anchor Oficial (Bloco Fixo)

```text
Style: bright semi-realistic modern-adventure isometric ARPG game asset (inspired by Lost Ark and Marvel Heroes clarity), grounded realistic 7.5-head human proportions with crisp sculpted facial features (clear eyes, brows, nose bridge, lips), cleanly separated five fingers on open hands, and defined athletic muscle anatomy (deltoids, pectorals, forearms, calves). Crisp bold garment shapes without tiny noisy details, clean vibrant color palette with clear color blocking. Clean PBR materials with distinct matte fabric, smooth leather, satin metal, and natural skin, minimal dirt or grime. No glowing effects, no energy auras, no particles. Flat, even bright studio lighting, no harsh shadows, no dramatic rim light, solid uniform light-gray background (#D9DEE7), sharp focus, 4K.
```

### Prompt 1 — Base Jogável Modular (100% Careca · 4 Vistas A-Pose · Palmas Abertas)

```text
3D playable RPG character BASE BODY turnaround sheet designed specifically for modular character customization (hair swapping, clothing layering, and body/face blendshapes) of a single [GÊNERO, ex: athletic male base hero (1.78m) in plain matte dark-gray boxer briefs / athletic female base hero (1.66m) in plain matte dark-gray sports bra and briefs], showing 4 strictly aligned orthographic views side by side with generous empty margin between each view (no text, no labels, no grid lines): front view, left side profile view, right side profile view, and back view.

CRITICAL MODULAR BASE REQUIREMENTS:
- 100% BALD HEAD (completely smooth shaved scalp with ZERO hair on the head, clean sculpted cranium and 100% fully visible ears) so interchangeable modular hairstyles (Slot_Hair) and helmets snap cleanly with zero seams.
- Symmetrical A-pose (arms angled 40 degrees down, clearly separated from torso; PALMS FACING FORWARD with ALL 5 FINGERS clearly open, splayed and separated so every finger rigs cleanly; legs slightly apart, feet flat on the same horizontal ground line across all 4 views).
- Crisp sculpted semi-realistic facial features (clear eyes, clean eyebrows, defined nose bridge, natural lips, sharp jawline) and well-defined athletic musculature (deltoids, pectorals/clavicles, toned abs, forearms, quads, calves).
- Plain minimal matte dark slate-gray athletic underwear ONLY. No hair, no accessories, no weapons, no logos.

Style: bright semi-realistic modern-adventure isometric ARPG game asset (inspired by Lost Ark and Marvel Heroes clarity), grounded realistic 7.5-head human proportions with crisp sculpted facial features (clear eyes, brows, nose bridge, lips), cleanly separated five fingers on open hands, and defined athletic muscle anatomy (deltoids, pectorals, forearms, calves). Clean PBR materials with distinct matte fabric, smooth leather, satin metal, and natural skin. No glowing effects, no energy auras, no particles. Flat, even bright studio lighting, no harsh shadows, solid uniform light-gray background (#D9DEE7), sharp focus, 4K.
```

### Prompt 1B — Peça Modular Isolada (Cabelo / Jaqueta / Calça / Bota · 3 Vistas)

```text
3D modular game equipment or hairstyle asset turnaround sheet of a single isolated [TIPO DE PEÇA, ex: sleek short dark-brown hairpiece sculpted in clean solid blocks / royal-blue tactical fantasy jacket / rugged leather combat boots], floating cleanly WITHOUT any mannequin or human body inside, showing 3 strictly aligned orthographic views side by side: front view, side view, and back view.

Symmetrical A-pose alignment matching a standard humanoid head/torso/limbs, clean thick silhouette edges for isometric readability, solid uniform light-gray background (#D9DEE7), flat even studio lighting, no aura or glow, sharp focus, 4K.
```

### Prompt 1C — Roupa Completa Vestida no Corpo Base (4 Vistas · anexar a folha da base)

```text
Use the attached 4-view turnaround of this exact bald [male/female] game base body. Dress this SAME body in an ORIGINAL [DESCRIÇÃO DA ROUPA], keeping the identical relaxed A-pose, arm angle, open palms, body proportions, camera framing, scale and 4-panel layout (1 front, 2 left side facing right, 3 back, 4 right side facing left). Do not change the head, face or bald scalp. Keep the hands and wrists bare.

Original design, not from any existing anime or franchise, no numbers, no text, no logos. Clean bold garment shapes with clear color blocking and readable silhouette for an isometric ARPG, matte fabric with subtle cloth folds, no glowing effects, no aura, no particles, no weapons, no extra props. Flat even bright studio lighting, solid uniform light-gray background (#D9DEE7), the 4 views evenly spaced and not overlapping, sharp focus, 4K.
```

### Prompt 2 — Monstros e Criaturas (3 Vistas)

```text
3D creature turnaround sheet of a single [TIPO DE MONSTRO, ex: quadruped crystalline-horned beast / chimeric insectoid predator], showing 3 aligned orthographic views side by side: front view, side profile view, and back view.

Full body visible from head to paws/feet, standing in a neutral symmetrical pose with limbs and [ASAS/CAUDA, se houver] clearly separated from the main body for 3D rigging.

Details: [ANATOMIA E CORES, ex: clean emerald-green chitin plates, ivory bone horns, athletic feline-like legs, amber eyes]. Bold readable silhouette from a top-down camera angle, distinct anatomical proportions and clean surface textures.

Style: bright semi-realistic modern-adventure isometric ARPG game asset (inspired by Lost Ark and Marvel Heroes clarity), strong clean silhouette for top-down camera readability. Crisp bold anatomical forms without tiny noisy details, clean vibrant organic color palette with clear color blocking. Clean PBR materials with distinct chitin, fur, bone, and natural skin, minimal dirt or grime. No glowing effects, no energy auras, no particles. Flat, even bright studio lighting, no harsh shadows, no dramatic rim light, solid neutral light-gray background, sharp focus, 4K.
```

---

### Trajes do herói planar (regras gerais)

> Passo a passo e lições completas em [GUIA_TRAJES_PLANARES.md](GUIA_TRAJES_PLANARES.md).

- **Peça de pack solta é encaixada com todos os triângulos** (`planar_loose_parts.sh`, `--max-triangles 1000000`): o encaixe do Model Studio corta a peça ao orçamento do slot antes da escultura planar.
- **Toda roupa é conferida de costas, na nuca e em movimento** (corrida e braços erguidos), não só de frente: é ali que a pele aparece.
- **A conferência de pele é feita em cor chapada** (`ferramentas-arte/outfit-check/check_skin.py`): cada zona da pele numa cor pura sobre fundo preto, sem luz, para não haver falso alarme de cor misturada com o cenário.
- **Peça rígida (placa que não dobra) vai presa na clavícula**, nunca no braço: no braço ela gira para as costas quando o braço sobe.
- **Capuz e elmo escondem o cabelo e o couro cabeludo que cobrem**; com capuz, o corte é o raspado, e o cabelo escolhido volta ao tirar o traje.

## 8. Checklist Rápido de QA (Antes de Entrar na Godot)

- [ ] **Pose Neutra e Efeitos:** Imagem 2D em A-Pose/pose neutra, sem braços colados e sem aura/brilho?
- [ ] **Orçamento de Triângulos:** Dentro da faixa oficial da categoria (Jogador 12k–22k, NPC 6k–12k, Monstro 2.5k–5k, Elite 5k–9k, Boss 15k–30k)?
- [ ] **Alinhamento e Escala:** Metros reais, pivô em `(0, 0, 0)` nos pés, frente alinhada, `0` vértices sem peso?
- [ ] **Materiais e Formato:** `.glb` com PBR limpo (Normal Map OpenGL) e sem materiais duplicados?
- [ ] **Leitura Isométrica (50°):** Legível de cima a 50° de inclinação sobre cenário claro?
- [ ] **Padrão Modular (Base Jogável):** Cabeça 100% careca (ou `Slot_Hair` limpo), 5 dedos separados, Normal Map 2K assado, 6 slots + 5 *Shape Keys* de customização?

> **Catálogo oficial R$ 0 de VFX, Projéteis e Animações 3D:** consulte [docs/CATALOGO_ASSETS_GRATIS_VFX_ANIMACOES.md](CATALOGO_ASSETS_GRATIS_VFX_ANIMACOES.md).
