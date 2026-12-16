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
   - **Tripo (pago, pede confirmação):** faixas de qualidade por categoria da Bíblia, com preço oficial em [`tripo_pricing.mjs`](./tripo_pricing.mjs) e tabela na Aba 2. Ao trocar a categoria com uma faixa Tripo escolhida, o Studio passa para a faixa indicada.

     | Faixa | Gera | Preço | Indicada para |
     |---|---|---|---|
     | Herói jogável | P2 · 4 vistas · textura Ultra 8K · geometria HD (grátis no P2) · PBR | US$ 1,30 | Jogável masc./fem. |
     | Boss / NPC principal | P2 · 4 vistas · textura HD · PBR | US$ 1,20 | Boss |
     | NPC / Elite | P1 low-poly · 4 vistas · textura HD · PBR | US$ 0,60 | NPC, Elite |
     | Monstro comum | P1 low-poly · 4 vistas · textura padrão | US$ 0,50 | Monstro comum |
     | Peça de armadura / roupa | P1 low-poly · vistas da peça · textura HD · PBR | US$ 0,60 | categoria "Peça de armadura" |
     | Rascunho rápido | H3.1 · 1 imagem · textura padrão · 20k tris | US$ 0,30 | testes |

     As faixas P1/P2 já pedem à Tripo o orçamento de triângulos da categoria (campo "Triângulos máx."), com topologia limpa feita para jogo. Assim o Blender não precisa reduzir a malha (a redução é o que abria rachaduras nas costuras da textura) e só ajusta a escala e liga ao esqueleto UAL. Só o rascunho H3.1 chega denso, porque a série H piora abaixo de 20k faces. O auto-rig da Tripo (US$ 0,25) e o quad (só FBX) não são usados.
   - **Armaduras e roupas direto da geração:** escolha a categoria **"Peça de armadura / roupa"**, o slot (Torso, Legs, Feet, Hands, Head, Hair, Accessory) e o corpo (masc./fem.). Funciona com qualquer gerador (Tripo, Colab via túnel, Hugging Face ou TripoSR local): o modelo gerado vai direto para o [`blender/fit_wearable.py`](./blender/fit_wearable.py), que encaixa no slot da base, reduz ao orçamento do slot e liga aos 65 ossos UAL. A peça aparece na Aba 4; as imagens e o `.glb` original ficam em `wearables/<Slot>/.sources/<peça>/`. Para a referência, use o botão do prompt "Peça de Roupa" (peça sozinha, sem manequim, 3 vistas).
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
