# Briefing: corpos base do jogador no site da Tripo

Roteiro para criar os 2 corpos base profissionais (masculino e feminino) seguindo a
[Bíblia de Estilo 3D](BIBLIA_ESTILO_3D.md), a [Arquitetura Modular](ARQUITETURA_PERSONAGEM_MODULAR.md) e o
[Guia de Prompts 3D](GUIA_PROMPTS_3D.md). Substitui os corpos `chr_player_base_{m,f}.glb` atuais.

O que se pede em cada corpo:

- adulto, porte atlético, proporção realista de ~7,5 cabeças;
- roupa íntima lisa cinza-ardósia escura, descalço, sem acessórios;
- cabelo curto (masculino) ou coque baixo (feminino), em blocos sólidos;
- pose T com braços retos, palmas para baixo e dedos juntos.

A roupa íntima e o cabelo simples são de propósito: as roupas de verdade vêm depois, como peças separadas.

## Passo 1: imagem de frente (app do Gemini, grátis)

Abra gemini.google.com, peça a imagem com o prompt abaixo e gere algumas vezes até gostar.

### Masculino

```text
Full body front view of a single adult male 3D game character base mesh for a modular character system, athletic fit
build, short neat dark hair sculpted in clean solid blocks, neutral calm face, wearing only plain dark slate gray fitted
boxer briefs, barefoot. Standing symmetrically in a neutral T-pose: both arms straight out horizontally to the sides at
shoulder height, palms facing down, fingers together, clear gap between arms and torso, legs straight and slightly
apart, feet flat, looking straight ahead. Full body visible from head to toe with small margin, centered,
orthographic-looking camera at chest height, nothing else in the image.
Style: bright semi-realistic modern-adventure isometric ARPG game asset (inspired by Lost Ark and Marvel Heroes
clarity), grounded realistic human proportions, about 7.5 heads tall. Clean PBR materials, natural skin, minimal dirt.
No glowing effects, no auras, no particles. Flat, even bright studio lighting, no harsh shadows, no dramatic rim light,
solid neutral light-gray background, sharp focus, 4K.
```

### Feminino

```text
Full body front view of a single adult female 3D game character base mesh for a modular character system, athletic
fit build, hair tied in a neat low bun sculpted in clean solid blocks, neutral calm face, wearing only a plain dark
slate gray sports bra and matching fitted briefs, barefoot. Standing symmetrically in a neutral T-pose: both arms
straight out horizontally to the sides at shoulder height, palms facing down, fingers together, clear gap between arms
and torso, legs straight and slightly apart, feet flat, looking straight ahead. Full body visible from head to toe with
small margin, centered, orthographic-looking camera at chest height, nothing else in the image.
Style: bright semi-realistic modern-adventure isometric ARPG game asset (inspired by Lost Ark and Marvel Heroes
clarity), grounded realistic human proportions, about 7.5 heads tall. Clean PBR materials, natural skin, minimal dirt.
No glowing effects, no auras, no particles. Flat, even bright studio lighting, no harsh shadows, no dramatic rim light,
solid neutral light-gray background, sharp focus, 4K.
```

**Antes de seguir, confira na imagem:**

- [ ] Uma pessoa só, inteira, da cabeça aos pés.
- [ ] Braços retos na horizontal, com espaço entre os braços e o tronco.
- [ ] Pernas levemente abertas.
- [ ] Mãos vazias e dedos juntos.
- [ ] Sem sombra forte, sem brilho e sem cenário.
- [ ] Proporção realista, sem cabeça grande.

## Passo 2: lado e costas (mesmo chat do Gemini)

No mesmo chat, com a imagem de frente aprovada, peça uma vista de cada vez.

**Costas:**

```text
Draw this exact same character from directly behind (back view), in exactly the same T-pose, same proportions, same
colors, same underwear and same hair. Full body visible from head to toe with small margin. Orthographic-looking camera
at chest height, flat even bright studio lighting, no harsh shadows, solid neutral light-gray background, centered,
nothing else in the image.
```

**Lado esquerdo:**

```text
Draw this exact same character from its left side (side profile view), in exactly the same T-pose, same proportions,
same colors, same underwear and same hair. Full body visible from head to toe with small margin. Orthographic-looking
camera at chest height, flat even bright studio lighting, no harsh shadows, solid neutral light-gray background,
centered, nothing else in the image.
```

**Lado direito:** o mesmo pedido, trocando `left side` por `right side`.

Confira se as 4 imagens são da mesma pessoa, na mesma pose e com as mesmas cores. Se alguma sair diferente, gere de novo só aquela.

## Passo 3: modelo 3D no site da Tripo (gasta créditos)

1. Em tripo3d.ai, escolha **imagem para 3D** no modo **multi-view** (várias imagens) e envie frente, esquerda, costas e direita, cada uma no seu campo.
2. Configurações:
   - **Textura:** ligada.
   - **PBR:** ligado, se tiver a opção.
   - **Limite de faces:** cerca de 20.000. A Bíblia pede entre 12 e 22 mil triângulos para o jogador.
   - **Rig / auto-rigging:** **desligado**. Não gaste créditos nisso: o Model Studio liga o corpo ao esqueleto padrão do jogo (o mesmo das animações), e um esqueleto da Tripo seria trocado de qualquer forma.
   - **Pose:** se o site oferecer, mantenha **pose T**.
3. Gere e confira o modelo girando-o no próprio site:
   - mãos com dedos separados de verdade;
   - nenhum braço grudado no tronco;
   - rosto limpo;
   - sola dos pés plana.
4. Exporte em **GLB**.

O custo aparece no site antes de gerar. Na API, cada modelo com textura custa por volta de 30 créditos, mas o preço do site pode ser diferente.

## Passo 4: entregar para o projeto

Salve os arquivos em `~/Downloads` com estes nomes:

- `corpo_base_m.glb` e `corpo_base_f.glb`;
- as imagens: `corpo_base_m_frente.png`, `corpo_base_m_costas.png`, `corpo_base_m_esquerda.png`, `corpo_base_m_direita.png`, e o mesmo para `_f`.

A partir daí, a parte de projeto fica com o agente:

- esqueleto padrão de 65 ossos, ajustado ao corpo;
- corte nos 6 slots: cabeça, cabelo, torso, mãos, pernas e pés;
- exportação como `res://assets/characters/player/chr_player_base_{m,f}.glb`;
- ficha técnica (`build-rigged-game-assets`) e testes no Godot, com as animações e a troca de peças.
