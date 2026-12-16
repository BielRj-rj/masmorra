# Masmorra Model Studio PRO — Fábrica 3D R$ 0 para o Godot

Ferramenta local (`http://127.0.0.1:8087`) que transforma imagens 2D (ou arquivos `.glb`) em personagens modulares, roupas, monstros e chefes prontos para o **Godot 4.8**, priorizando custo **R$ 0** e fidelidade à [Bíblia de Estilo 3D](../../docs/BIBLIA_ESTILO_3D.md).

## Como abrir

```bash
npm run model-studio
```

Abre em `http://127.0.0.1:8087`.

---

## Fluxo Oficial R$ 0 (Máxima Qualidade — Rosto, Mãos & Músculos Nítidos)

1. **Aba 1 (`1. Turnaround 2D → Vistas (R$ 0)`):**
   - Clique em **Prompt Herói**, **Prompt Monstro** ou **Prompt Roupa** (já calibrados com a Bíblia 3D, sem aura/glow, pedindo rosto esculpido, 5 dedos separados e musculatura definida).
   - Cole de graça no app do **Gemini / Nano Banana** e gere a folha de 3 ou 4 vistas.
   - Arraste a folha no **Recortador Automático**: ele remove o fundo com **BFS anti-halo**, detecta cada vista, centraliza em `1024×1024` e permite:
     - **Enviar para Gerar 3D** direto na Aba 2 (usando `Hunyuan3D-2mv` ou `TRELLIS` grátis no Hugging Face), **ou**
     - **Baixar .ZIP pro Colab** (`front.png`, `left.png`, `right.png`, `back.png`).
2. **Aba 2 (`2. Gerar 3D`) — Modo R$ 0 Pro (Google Colab):**
   - Baixe o notebook pronto [`colab/masmorra_hunyuan3d_2mv.ipynb`](./colab/masmorra_hunyuan3d_2mv.ipynb) (botão no topo ou na Aba 2).
   - No Google Colab (GPU T4 grátis), rode as 4 células: gera em **Octree 384³ + 45 passos + textura multi-view** (em subprocessos separados para não estourar RAM) e entrega o `.glb` texturizado.
   - Alternativa rápida sem sair do Studio: **`Hunyuan3D-2mv (Hugging Face · Multi-View · R$ 0)`**, `TRELLIS`, `TRELLIS.2` ou `TripoSR local`.
3. **Aba 3 (`3. Importar, Rig & Biblioteca`):**
   - Arraste o `.glb`, escolha a categoria da Bíblia 3D e clique em **Processar no Blender**.
   - O [`blender/process_model.py`](./blender/process_model.py):
     - Normaliza escala real e pivô nos pés `(0, 0, 0)`.
     - **Protege geometria de Rosto, Mãos/Dedos e Tórax** durante a redução de triângulos (não esmaga rosto nem dedos!).
     - **Assa Normal Map (alta → baixa)** via Cycles 1-sample direto no `.glb` para manter traços faciais, dedos e músculos nítidos mesmo em 18k triângulos.
     - Liga ao esqueleto padrão **UAL (65 ossos · 84 animações)** em Pose T ou A com **0 vértices soltos**.
   - **Semáforo QA da Bíblia 3D**: verifica triângulos, esqueleto, skinning, escala, ações, slots e publicação.
   - **Publicar QA (Card + Manifest)**: renderiza `card.png` transparente via [`blender/render_card.py`](./blender/render_card.py) e grava `asset-manifest.json` validado.
   - **Renomear / Excluir** direto na interface + **Base Masc. / Fem. (Godot)**.
4. **Aba 4 (`4. Modular, Customização & Roupas`):**
   - **6 Slots Modulares** (`Slot_Head`, `Slot_Hair`, `Slot_Torso`, `Slot_Hands`, `Slot_Legs`, `Slot_Feet` + couro cabeludo sob o cabelo) com liga/desliga e teste de tinta ao vivo.
   - **5 Shape Keys (Blendshapes) de Personalização** gravados no `.glb` pelo [`blender/split_body_slots.py`](./blender/split_body_slots.py): `Muscular`, `Slim`, `BroadShoulders`, `JawStrong`, `Cheekbones` — prontos para a tela de Criação de Personagem na Godot.
   - **Importador de Roupas / Cabelos / Armaduras** ([`blender/fit_wearable.py`](./blender/fit_wearable.py)): importa qualquer `.glb` de peça modular (Colab ou CC0), alinha ao slot da base `chr_player_base_{m,f}.glb`, transfere os pesos dos 65 ossos UAL (`DATA_TRANSFER`) e veste no herói animado na hora!
5. **Aba 5 (`5. Animações`) & Dock Fluido do Viewport:**
   - **Auto-preencher (Preset Herói / Preset Monstro)** em 1 clique.
   - Transições suaves (`crossFadeTo`), barra de tempo (scrubber), Play/Pause (`Espaço`), controle de velocidade (`0.25x–2x`), botões rápidos (`Parado / Andar / Correr / Atacar / Dano / Morte / Pose T`), câmeras instantâneas (`Frente / Rosto / Lado / Costas / Iso 50° / 3/4`), **Malha (wireframe)** e **Ossos (SkeletonHelper)**.

## Requisitos locais

- Node.js 20+ (já usado no projeto)
- Blender 4.5 LTS em `~/.local/opt/blender/blender` (ou `BLENDER_PATH`)
- Opcional: TripoSR local em `/mnt/Storage/masmorra-tools/TripoSR` + venv Python
- Opcional: `HF_TOKEN` grátis (aumenta cota ZeroGPU no Hugging Face; nunca commite chaves no Git)
