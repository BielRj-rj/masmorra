# Masmorra Model Studio

Ferramenta web local, irmã do Sprite Studio, para fazer modelos 3D sem saber modelar nem animar.
Roda no seu PC e salva tudo direto no projeto Godot.

```bash
npm run model-studio      # abre em http://localhost:8087 (só aceita acesso do próprio PC)
```

## O fluxo recomendado (padrão de mercado)

1. **Uma imagem de frente** do personagem, inteiro, fundo limpo.
2. **Aba 1, Ângulos:** redesenhar em **pose T** e gerar costas e lados na mesma pose.
   - Pose T, com braços abertos na altura dos ombros, pernas retas e mãos vazias, porque o esqueleto de animação descansa nessa pose. Um braço erguido ou uma arma na mão deforma tudo ao animar.
   - Grátis: InstantMesh, 6 vistas em volta, mas mantém a pose da imagem. Ou o botão **"Copiar prompt para o app do Gemini"**: você cola no app do Gemini, que é grátis, e traz as imagens de volta.
   - Pago: Gemini direto, com chave do Google AI Studio, ~US$ 0,04 por imagem. Ele também muda a pose.
   - Marque as imagens boas e clique **"Usar na geração 3D"**.
3. **Aba 2, Gerar 3D**, com todos os ângulos.
   - O **TRELLIS** (grátis, Hugging Face) e o **Rodin** usam até 4 imagens. Quanto mais ângulos, menos o gerador inventa a parte de trás.
   - Com "É humanoide", o Blender liga ao esqueleto padrão.
   - Em personagens cabeçudos (chibi), ele mede onde fica o pescoço e ajusta o esqueleto à proporção do corpo.
4. **Aba 5, Animações:** escolher os clipes de cada ação e salvar.
5. **No jogo:** o modelo aparece no Bestiário do Mundo 0. Os tipos de monstro listados em `Enemy.STUDIO_MODELS` usam o modelo 3D no lugar do sprite. Hoje é só o `"skeleton"`, que usa o modelo `"esqueleto"`.

## As 6 abas

| Aba | O que faz |
|---|---|
| **1. Ângulos da referência** | Gera, a partir da imagem de frente, os outros ângulos (e a pose T) para alimentar o 3D. Você escolhe as imagens boas antes de gastar com o 3D. |
| **2. Gerar 3D** | Imagem (ou imagens) → modelo 3D. Grátis: TripoSR no seu PC, TRELLIS e TRELLIS.2 no Hugging Face. Pagos, com a sua chave e confirmação de custo a cada geração: Meshy, Tripo, Hunyuan3D, Rodin e Tripo P1 (os três últimos pela fal.ai). |
| **3. Importar e esqueleto** | Recebe qualquer `.glb`. O Blender arruma escala, chão e triângulos e, se pedido, liga ao esqueleto padrão com pesos automáticos. |
| **4. Armaria do herói** | Liga e desliga peças do herói e escolhe a cor de cada uma. Os conjuntos salvos aparecem no guarda-roupa do Mundo 0. |
| **5. Animações** | Os 84 clipes da biblioteca tocam em qualquer modelo com esqueleto padrão. Cada clipe vai para uma ação: parado, andar, correr, atacar, dano, morte ou especial. |
| **6. Estilos** | Prévia em Realista, Toon, MMO clássico, Flat e Pixel. |

## Como a animação serve em qualquer corpo

- A biblioteca grava posição, rotação e escala de todos os ossos, na proporção de um humano.
- O Studio e o jogo usam só as **rotações**, mais o deslocamento do quadril em escala (`RotationOnlyRetarget` no Godot e `retargetForSubject` no Studio). Cada osso fica com o comprimento do próprio modelo.
- Assim, a mesma caminhada serve para o herói, para um esqueleto cabeçudo de 0,9 m e para um ogro.
- O ajuste do esqueleto (`fit_to_proportions` em `blender/process_model.py`) move as juntas, mas mantém a direção de cada osso. Por isso as rotações da biblioteca continuam certas.

## Onde fica cada coisa

- **Modelos:** `client-godot/assets/model_studio/models/<nome>/`
  - `source.glb`: o arquivo original.
  - `model.glb`: o modelo pronto para o jogo.
  - `report.json`: o que o Blender fez (triângulos, escala, esqueleto, vértices sem peso).
  - `meta.json`: nome, altura, ações e estilo.
- **Corpos base do jogador:** os botões "Base Masculina" e "Base Feminina" copiam o modelo para
  `client-godot/assets/characters/player/chr_player_base_{m,f}.glb` e para `heroi_masculino` / `heroi_feminino`.
  - Antes de copiar, `blender/split_body_slots.py` corta o corpo nos seis slots do
    `docs/ARQUITETURA_PERSONAGEM_MODULAR.md` (`Slot_Head`, `Slot_Hair`, `Slot_Torso`, `Slot_Hands`, `Slot_Legs`,
    `Slot_Feet`) e cria o couro cabeludo debaixo do cabelo. O corte fica registrado em `slots.json`.
  - Ações padrão: parado, andar, correr, disparar (`Sprint_Loop`), dano, esquiva (`Roll`) e morte. Andar, correr e
    disparar recebem `groundSpeed` (velocidade em que o pé não desliza, proporcional à altura), usado pelo jogo para
    ajustar o ritmo da animação à velocidade real. Toda base também recebe as ações do modo
    ataque do jogo: guarda (`combat_idle`), sacar e guardar a arma (`draw`/`sheathe`) e o combo
    (`attack`, `attack_2`, `attack_3`, com o instante do golpe em `impactAt`).
  - Teste: `client-godot/tests/verify_player_base.tscn`.
- **Conjuntos do herói:** `client-godot/assets/model_studio/outfits/<nome>.json`, com as peças vestidas e as cores.
- **No jogo:**
  - O **Bestiário** do Mundo 0 (à direita do portal de volta) mostra até 6 modelos em pedestais. Cada um toca a ação "parado" e, quando o herói chega perto, mostra "atacar" (ou "especial"). O código fica em `StudioCreature` e `StudioBestiary`; o teste é `client-godot/tests/verify_bestiary.tscn`.
  - O **guarda-roupa** lista os conjuntos salvos em "Conjuntos do Model Studio".
  - Os modelos são lidos quando o Mundo 0 abre, então não precisa abrir o editor do Godot.

## Instalação (uma vez por PC)

Tudo isso é grátis.

1. **Node 18+** e `npm install` na raiz do projeto. O Studio usa o three.js que já está no `node_modules`.
2. **Blender 4.5 LTS**, para arrumar modelos e ligar o esqueleto. O Studio procura nesta ordem:
   1. a variável `BLENDER_PATH`;
   2. `~/.local/opt/blender/blender`;
   3. `C:\Program Files\Blender Foundation\Blender 4.5\blender.exe`;
   4. o comando `blender`.
3. **Gerador local (opcional):** precisa de uma placa NVIDIA com 6 GB ou mais e de uns 8 GB de disco.
   - Os arquivos ficam em `MASMORRA_TOOLS_DIR`, que por padrão é `/mnt/Storage/masmorra-tools`.
   - Dentro dela ficam a pasta `TripoSR/` (clone de `github.com/VAST-AI-Research/TripoSR`) e o ambiente Python `image-to-3d-env/`, com torch (CUDA), omegaconf, einops, `transformers<4.50`, trimesh, rembg, onnxruntime, huggingface-hub, scikit-image e pillow.
   - Na primeira geração, ele baixa os pesos do modelo (cerca de 1,7 GB) para `hf-cache/` dentro dessa pasta.
   - No Windows, aponte `MASMORRA_TOOLS_DIR` para a pasta onde ficaram o `TripoSR` e o ambiente Python.
   - Para rodar o script direto, sem o Studio: `image-to-3d-env/bin/python image_to_3d/generate_local.py --image ref.png --output modelo.glb --triposr <pasta>/TripoSR`.

## Custos

| Motor | Custo |
|---|---|
| **Local (TripoSR)** | Grátis. Roda na sua placa. A qualidade serve como rascunho. Usa só a imagem de frente. |
| **TRELLIS / TRELLIS.2 / InstantMesh (Hugging Face)** | Grátis. Usam a cota diária de GPU do Hugging Face. Sem login, ela acaba rápido; com um **token grátis do Hugging Face** (variável `HF_TOKEN` ou campo na tela) rende bem mais. A imagem é enviada ao Hugging Face. |
| **Gemini (ângulos)** | ~US$ 0,04 por imagem, com chave do Google AI Studio (`GEMINI_API_KEY`). No app do Gemini, feito à mão, é grátis. |
| **Tripo / Hunyuan3D / Rodin / Tripo P1** | Tripo: ~30 créditos (≈ ¥2,10). Pela fal.ai (`FAL_KEY`): US$ 1,40, US$ 0,40 e US$ 0,50 por modelo. Todos pedem chave e confirmação do custo a cada geração. |
| **Meshy** | Pago. Cada modelo com textura custa cerca de 30 créditos, e a chave de API só existe nos planos pagos. A chave é digitada na tela, não fica salva em lugar nenhum e só é usada se você marcar a caixa confirmando o custo. |

## Limites conhecidos

- **Ligar ao esqueleto** funciona bem em modelos de pé, de braços abertos (pose em T ou em A). Bichos de quatro patas ou sem forma de gente devem ser importados sem essa opção: nesse caso eles usam o esqueleto e as animações que já vierem no arquivo.
- **Cores dos conjuntos:** a cor multiplica a textura da peça, então em peças muito escuras a diferença aparece pouco.
- **Corte do cabelo:** o script separa o cabelo pela cor escura da textura. Cabelo claro (loiro, branco) precisa de ajuste
  em `HAIR_MAX_LUMINANCE`; costeletas e a franja rente à testa ficam pintadas na cabeça.
- **Jogo exportado:** o Bestiário lê os `.glb` direto da pasta. No jogo exportado, essa pasta precisa ir junto (filtro de exportação `assets/model_studio/*`).
