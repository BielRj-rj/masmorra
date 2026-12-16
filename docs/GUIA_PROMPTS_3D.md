# Guia e Prompts para Criação de Personagens e Monstros 3D

> Documento de referência da equipe (original em PDF, transcrito para o repositório).
> Complementa a [Bíblia de Estilo 3D](BIBLIA_ESTILO_3D.md), que tem a versão do prompt com o *Style Anchor*
> do projeto, e a [Arquitetura Modular de Personagem](ARQUITETURA_PERSONAGEM_MODULAR.md).

Para gerar modelos 3D com qualidade de produção a partir de imagens (Image-to-3D), a regra de ouro é tratar a imagem
2D não como "arte bonita", mas como uma planta baixa limpa para a IA de 3D reconstruir a geometria sem precisar
adivinhar detalhes.

## Melhores técnicas de geração (2D para 3D)

- **Um único sujeito por imagem (ou multi-view separado):** evite colocar dois personagens (como homem e mulher) na
  mesma imagem. Ferramentas como Tripo e Meshy funcionam melhor com uma imagem de frente bem limpa ou com o recurso
  de multi-view (frente, lado e costas como imagens separadas ou recortadas de um *turnaround* alinhado).
- **Pose rigorosa para rigging (pose A ou pose T):** sempre exija pose A (braços abertos a ~45°) ou pose T, com os
  braços afastados do corpo e as pernas levemente separadas. Se os braços encostarem no tronco ou houver capas ou
  armas cruzando o corpo, a IA funde a malha e quebra o auto-rigging.
- **Iluminação chapada (*even lighting*):** proíba sombras duras, luz dramática (*rim lighting*) ou reflexos fortes.
  A IA de 3D interpreta sombras escuras na imagem como tinta preta na textura ou como buracos na malha.
- **Fundo sólido e neutro:** use fundo cinza médio ou branco liso, sem cenário, chão ou objetos extras, com uma
  pequena margem em volta do corpo inteiro (da cabeça aos pés).
- **Materiais e camadas legíveis:** descreva as roupas em camadas distintas, separe claramente os materiais (metal,
  couro, tecido) e peça cabelos em blocos sólidos em vez de fios soltos, porque fios finos geram ruído e geometria
  quebrada no 3D.
- **Estrutura do prompt:** a ordem mais eficiente para a IA entender o modelo é
  sujeito → detalhes estruturais e materiais → estilo visual.

## Prompt 1: personagem jogável / NPC (turnaround para 3D)

Em inglês, porque os geradores de imagem obedecem muito melhor a termos técnicos de 3D nesse idioma. Troque o que
está entre `[colchetes]`.

```text
3D character turnaround sheet of a single [GÊNERO E ARQUÉTIPO, ex: male medieval warrior / female sci-fi explorer],
showing 4 aligned orthographic views side by side: front view, left side view, right side view, and back view.

Full body visible from head to toe with small margin, standing in a symmetrical A-pose with arms clearly separated
from the torso and legs slightly apart, ready for 3D rigging.

Details: [DESCRIÇÃO DAS ROUPAS E MATERIAIS EM CAMADAS, ex: wearing fitted dark leather armor, matte iron shoulder
pads, worn linen tunic, heavy leather boots]. Hair sculpted in clean, solid blocks with no stray strands. No weapons
or props crossing the body.

Style: [ESTILO DO JOGO, ex: semi-realistic AAA game asset / stylized PBR game character], clear material distinction
between fabric, leather, and metal. Flat, even studio lighting, no harsh shadows, no dramatic rim light, solid
neutral gray background, high detail, 4K.
```

## Prompt 2: monstros e criaturas (base para 3D)

Para monstros (quadrúpedes, alados ou bípedes deformados), o foco é manter as articulações visíveis e evitar que asas
ou caudas escondam o corpo.

```text
3D creature turnaround sheet of a single [TIPO DE MONSTRO, ex: quadruped forest beast / winged stone gargoyle],
showing 3 aligned orthographic views side by side: front view, side profile view, and back view.

Full body visible from head to paws/feet, standing in a neutral symmetrical pose with limbs and [ASAS/CAUDA, se
houver] clearly separated from the main body for 3D rigging.

Details: [ANATOMIA E MATERIAIS, ex: rocky obsidian scales, exposed bone spikes, leathery wings, glowing amber eyes].
Distinct anatomical proportions and readable surface textures.
Style: [ESTILO DO JOGO, ex: dark fantasy game asset / stylized 3D monster], PBR ready. Flat, even diffused studio
lighting, no harsh shadows, no ground surface or scenery, solid neutral gray background, sharp focus, 4K.
```

## Dica rápida de pipeline (do 2D ao jogo)

1. Gere a folha 2D com um dos prompts acima e recorte cada vista (frente, lado, costas) em imagens individuais.
2. **Converta para 3D:** use o modo multi-view do Tripo AI (rápido, topologia em quads no modelo P2.0 e auto-rigging)
   ou do Meshy (forte em texturas PBR e já oferece auto-rigging com esqueleto Mixamo, UE5 Mannequin e até
   quadrúpedes).
3. **Limpeza no Blender:** importe o `.glb`, ajuste a escala e o pivô, faça a retopologia se a malha vier muito densa e
   exporte para a engine.

---

## Notas do projeto (como isto se liga ao Masmorra)

- **Pose:** no Masmorra a **pose T é o padrão**, porque o esqueleto das animações (UAL) descansa nela; a **pose A é
  opcional** e o auto-rig a aceita. Nos prompts acima, troque `A-pose` por `T-pose` quando quiser o padrão.
- **Estilo:** os exemplos `dark fantasy` são só exemplos. O estilo do projeto é o *bright modern-fantasy* da
  [Bíblia](BIBLIA_ESTILO_3D.md): sem filtros escuros nem clima gótico.
- **No Model Studio** (`npm run model-studio`):
  - a aba **1. Ângulos** já gera as vistas na pose escolhida (grátis com InstantMesh ou o botão de copiar prompt para
    o app do Gemini; pago com o Gemini direto);
  - a aba **2. Gerar 3D** faz o multi-view grátis (TRELLIS no Hugging Face) ou pago (Meshy, Tripo, Hunyuan3D, Rodin);
  - o auto-rig e a limpeza do passo 3 são feitos pelo Blender sozinho.
- **Custo:** Tripo, Meshy e outros geradores pagos só rodam com a chave digitada na tela e o custo confirmado.
