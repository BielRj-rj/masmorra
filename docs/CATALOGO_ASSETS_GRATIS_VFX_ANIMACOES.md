# Catálogo Oficial de Assets Grátis (R$ 0): VFX, Projéteis & Animações 3D (Godot 4.8)

> Curadoria comercialmente segura (**CC0 1.0**, **MIT** e **Royalty-Free comercial verificado**) alinhada à [Bíblia de Estilo 3D](BIBLIA_ESTILO_3D.md) (*bright modern-fantasy ARPG isométrico*, leitura limpa estilo *Lost Ark* / *Marvel Heroes*).
>
> **Regra de licença (segurança jurídica):**
> - **CC0 / MIT** → pode versionar em repositório público ou privado e usar comercialmente sem restrição (`res://assets/.../cc0/`).
> - **Royalty-Free compilado (Mixamo, Kevin Iglesias FREE)** → 100% permitido no jogo compilado comercial (Steam/Itch/Mobile), mas **nunca redistribuir os arquivos brutos em repo público** (`res://assets/.../free_compiled_only/`).
> - **Proibidos (NUNCA usar):** *GDQuest Godot 4 VFX* (CC-BY-NC-SA), *Bandai Namco Motion Dataset* (CC-BY-NC), *Unreal Engine Game Animation Sample / Paragon* (restrito à Unreal), *Luos's Free Noise* (proíbe edição/redistribuição).

---

## Parte 1 — VFX, Partículas, Auras Nen & Projéteis (100% CC0 / MIT)

### 1.1 Partículas & Máscaras de Ruído (CC0)

| Pacote | Licença | Link | O que entrega & Uso no Masmorra |
| :--- | :--- | :--- | :--- |
| **Kenney — Particle Pack** | CC0 1.0 | https://kenney.nl/assets/particle-pack | 80 texturas 512×512 limpas (faíscas, halos, anéis, círculos mágicos, arcos) — base de partículas aditivas e telegrafia no chão. |
| **Kenney — Smoke Particles** | CC0 1.0 | https://kenney.nl/assets/smoke-particles | Poeira de passos/dash, impacto e fumaça estilizada sem poluir a arena. |
| **RPicster — Godot Particle & VFX Textures** | CC0 1.0 | https://github.com/RPicster/Godot-particle-and-vfx-textures | Texturas 64–1024px feitas para Godot (anéis de impacto, flares, feixes, ondas radiais) prontas para colorir por `modulate`. |
| **Screaming Brain Studios — Noise Texture Pack** | CC0 1.0 | https://screamingbrainstudios.itch.io/noise-texture-pack | Centenas de ruídos seamless (Perlin, Voronoi/Worley, fBm) para alimentar shaders de **Aura Nen**, dissolve e cortes energizados. |

### 1.2 Malhas 3D de Projéteis & Magias (CC0)

| Pacote | Licença | Link | Uso no Godot 4.8 |
| :--- | :--- | :--- | :--- |
| **KayKit — Fantasy Weapons Bits / Adventurers** | CC0 1.0 | https://kaylousberg.itch.io/kaykit-fantasy-weapons | Flechas, adagas arremessáveis e armas limpas `.glb`; combine com `material_overlay` emissivo para projéteis imbuídos de Nen. |
| ~~Poly Pizza — Crystal Pack (iPoly3D)~~ | — | ~~poly.pizza/bundle/kJqRAIGsw0~~ | **Link errado (16/12):** esse bundle é o *City Pack* de J-Toastie, não cristais. Achar outro pacote de cristais CC0 antes de usar. |
| **Quaternius — Fantasy Props & Fireball** | CC0 1.0 | https://quaternius.com/packs/fantasypropsmegakit.html · https://poly.pizza/m/215197 | Malha estilizada de *Fireball*, runas e cristais `.glb`. |
| **Primitivas Nativas Godot + Shader** | Próprio | `SphereMesh`, `CylinderMesh`, `TorusMesh` | Orbes de Emissão, feixes e ondas de choque 100% leves e recoloríveis para as 6 afinidades do Hexágono Nen. |

### 1.3 Trilhas, Shaders & Packs para Godot 4 (MIT / CC0)

| Ferramenta / Shader | Licença | Link | Função no Combate |
| :--- | :--- | :--- | :--- |
| **celyk / GPUTrail (`GPUTrail3D`)** | MIT | https://github.com/celyk/GPUTrail | Trilhas suaves na GPU para adagas gêmeas, flechas e projéteis de cajado. |
| **kai777123 / godot-4-free-vfx** | MIT | https://github.com/kai777123/godot-4-free-vfx | `EdgefluxWeaponTrail3D` (Catmull-Rom para arco de espada) + impactos, raios e fogo 100% GDScript + Shader. |
| **reeboolabs / reeboo-stylized-vfx-free** | MIT | https://github.com/reeboolabs/reeboo-stylized-vfx-free | Sword Slash, Hit Spark e Magic Sparkle estilizados em GPU particles. |
| **Calinou / godot-vfx-shield** | MIT | https://github.com/Calinou/godot-vfx-shield | Escudo/barreira Fresnel 3D para habilidades defensivas e fases de boss. |
| **haowg / GODOT-VFX-LIBRARY** | MIT | https://github.com/haowg/GODOT-VFX-LIBRARY | Hit-flash branco no dano, dissolve de morte e status elementais. |
| **GodotShaders.com (Spatial 3D)** | CC0 1.0 | [Pulse Aura 3D](https://godotshaders.com/shader/pulse-aura-for-3d-character/) · [Rage Aura 3D](https://godotshaders.com/shader/rage-aura-effect-for-3d-character/) · [Sword Slash Arc](https://godotshaders.com/shader/sword-slash-shader-arc-trail/) · [Energy Shield Ripple](https://godotshaders.com/shader/energy-shield-shader-with-hit-ripple/) | Auras Nen em `material_overlay` (nunca assadas na textura!), arcos de golpe e barreiras com onda de impacto. |

### 1.4 Mapeamento Inicial das 4 Armas + 6 Auras Nen + Monstros

| Frente | Combinação R$ 0 | Regra de Legibilidade |
| :--- | :--- | :--- |
| **Espada Rúnica** | `EdgefluxWeaponTrail3D` + *Sword Slash Arc* + sparks *RPicster/Kenney* | Arco largo de núcleo claro (`0.15s–0.22s`). |
| **Adagas Gêmeas** | Duas `GPUTrail3D` finas (1 por mão) + arcos curtos + sparks rápidos | Trilhas estreitas para não virar borrão em combos rápidos. |
| **Arco Composto** | Flecha 3D (*KayKit*) + `GPUTrail3D` afilado + anel radial no disparo/hit | Ponta brilhante + rastro limpo de direção. |
| **Cajado de Cristal** | Orbe (`SphereMesh` Fresnel) / Cristal (*iPoly3D*) + `GPUTrail3D` + círculo mágico (*Kenney*) | Núcleo branco + halo saturado limpo. |
| **6 Auras do Hexágono Nen** | 1 shader *Pulse/Rage Aura* (`material_overlay`) + ruídos *Screaming Brain* + partículas ascendentes (*Kenney*) | Diferenciar as 6 afinidades pela forma e pelo ritmo (nunca pela cor, que é escolha do jogador); discreta em idle (Ten), forte com a arma na mão (Ren). Implementado em `client-godot/scripts/vfx/nen_aura_vfx.gd` com texturas Kenney. |
| **Monstros & Telegrafia** | Anéis no chão (*Kenney/RPicster* vermelho/laranja) + *Fireball/Crystal* + hit-flash branco + *Kenney Smoke* | Reservar vermelho/laranja/roxo-escuro para ataques inimigos. |

---

## Parte 2 — Bibliotecas Gratuitas de Animações 3D (Godot 4.8)

Base atual do projeto: **Quaternius `UAL1_Standard.glb` + `UAL2_Standard.glb`** (84 clipes no esqueleto UAL de 65 ossos).

### 2.1 Bibliotecas Humanoides

| Biblioteca | Licença | Redistribuir fonte? | Link | Destaques para o Masmorra |
| :--- | :--- | :--- | :--- | :--- |
| **KayKit — Character Animations** | CC0 1.0 | **Sim** | https://kaylousberg.itch.io/kaykit-character-animations | 160+ clipes `.gltf`/`.fbx`: **Dual Wield (adagas gêmeas)**, melee 1H/2H, block, arco 2 mãos, magia/cajado, emotes, minerar e pescar. |
| **Mesh2Motion** | CC0 1.0 (anims) / MIT | **Sim** | https://mesh2motion.org | Centenas de clipes CC0 + auto-rigger web para humanoides e criaturas; exporta `.glb` consolidado. |
| **Quaternius UAL 1 & 2 (Standard grátis)** | CC0 1.0 | **Sim** | https://quaternius.itch.io/universal-animation-library | 43 + 43 clipes. O download grátis do itch é **idêntico** (mesmo md5) aos `UAL1/UAL2_Standard.glb` que já estão no repo; os clipes extras só vêm na versão *Source* paga. |
| **Adobe Mixamo** | Royalty-Free Comercial | **Não** (só no build compilado) | https://www.mixamo.com | ~2.500 clipes mocap: **Pro Longbow Pack** (39 clipes — arco 2 mãos + tiro carregado + strafe!), **Sword and Shield Pack** (~51), **`Draw Sword` / `Sheath Sword`**, **Pro Magic Pack**, danças, sentar, cair/levantar. |
| **Kevin Iglesias FREE (Itch.io)** | Single Entity Royalty-Free | **Não** (só no build compilado) | https://keviniglesias.itch.io/ | ~500 animações com pasta pronta para **Godot**: *Spellcasting* (90 — ciclo `Enter → Cast Loop → Exit` ideal para **Ten/Ren**), *Archer* (136), *Melee* (94 — mãos L/R separadas para adagas), *Crafting* (62 — pesca/mineração/coleta) e *Basic Motions* (118). |

### 2.2 Monstros & Criaturas Não-Humanoides (100% CC0)

- **Quaternius — Ultimate Monsters** (50 monstros animados — dragões, voadores, demônios, slimes, chefes): https://quaternius.com/packs/ultimatemonsters.html
- **Quaternius — Ultimate Animated Animal Pack** (12 quadrúpedes com 12+ animações — feras e montarias): https://quaternius.com/packs/ultimateanimatedanimal.html
- **Quaternius — Animated Dinosaurs** (6 chefes colossais): https://quaternius.com/packs/animateddinosaurs.html
- **Mesh2Motion Creature Library** (rigs e animações CC0 para quadrúpedes, dragões, aranhas, aves, cobras e kaiju): https://mesh2motion.org
- **KayKit — Skeletons** (esqueletos guerreiros/magos/arqueiros): https://kaylousberg.itch.io/kaykit-character-pack-skeletons

### 2.3 Fluxo Prático de Retargeting R$ 0 no Godot 4.8

1. **Mixamo:** baixar sempre em **FBX Binary**, **Without Skin**, **30 FPS**, **Keyframe Reduction: None** (marcar *In Place* para locomoção).
2. **Importador nativo `ufbx` (Godot 4.8):** importar como **`Animation Library`** (não `Scene`) usando `BoneMap` (`SkeletonProfileHumanoid`) salvo em `res://assets/rigs/`:
   - `Apply Node Transforms = true`
   - `Normalize Position Tracks = true` (evita o personagem afundar ou flutuar por diferença de altura de quadril)
   - `Fix Silhouette = true` (corrige diferença T-Pose ↔ A-Pose nos ombros)
3. **Batch Mixamo sem Blender:** [Godot-Mixamo-Animation-Retargeter](https://github.com/RaidTheory/Godot-Mixamo-Animation-Retargeter) é **GPL-3.0** (não MIT): usar só como ferramenta de editor, sem copiar código dele para o jogo. [Mixabridge](https://github.com/uzairdeveloper223/mixabridge) ainda não teve a licença conferida.
4. **Prioridade imediata de substituição:**
   1. Substituir `Pistol_Idle_Loop` / `Pistol_Shoot` do **Arco Composto** por **Mixamo Pro Longbow** (`draw_arrow`, `overdraw`, `recoil`).
   2. Substituir o `OverhandThrow` provisório de **Draw/Sheathe** por **`Draw Sword` / `Sheath Sword`** do Mixamo.
   3. Adicionar **KayKit Dual Wield** + **Kevin Iglesias Melee** para **Adagas Gêmeas** e **Spellcasting** para o ciclo **Nen (`Ten/Ren`)**.

---

## Parte 3 — Já baixados (16/12/2026)

Ficam fora do repo, em `/mnt/Storage/masmorra-tools/free-assets/` (cada pacote na sua pasta, com o zip original).
A licença de cada um foi conferida na página de origem ou na API do GitHub no dia do download.

| Pasta | Origem | Licença | Destaque |
| :--- | :--- | :--- | :--- |
| `github/Godot-particle-and-vfx-textures` | RPicster | CC0 | texturas de partícula prontas para Godot |
| `github/GPUTrail` | celyk | MIT | `GPUTrail3D` |
| `github/godot-4-free-vfx` | kai777123 | MIT | trilha de espada, impactos, raios, fogo |
| `github/reeboo-stylized-vfx-free` | reeboolabs | MIT | slash, hit spark, magic sparkle |
| `github/godot-vfx-shield` | Calinou | MIT | escudo Fresnel |
| `github/GODOT-VFX-LIBRARY` | haowg | MIT | hit-flash, dissolve, status |
| `kenney/kenney_particle-pack.zip`, `kenney/kenney_smoke-particles.zip` | Kenney | CC0 | partículas e fumaça |
| `screamingbrain-noise/*512x512.rar` | Screaming Brain Studios | CC0 | ruídos seamless 512 (precisa de `unrar` para abrir) |
| `kaykit-character-animations/` | Kay Lousberg | CC0 | 131 clipes (Rig_Medium, fora as T-Pose); tem **arco de verdade** (`Ranged_Bow_Draw/Release/Aiming_Idle`), **Dual Wield** e magia — esqueleto KayKit, precisa de retarget para o UAL |
| `kaykit-skeletons/`, `kaykit-adventurers/` | Kay Lousberg | CC0 | esqueletos guerreiros/magos e aventureiros com armas separadas |
| `quaternius-ual1/`, `quaternius-ual2/` | Quaternius | CC0 | iguais aos do repo; inclui `Mannequin_F` |

Ainda não baixados: **Quaternius Ultimate Monsters** (a pasta do Google Drive recusa download anônimo; baixar pelo navegador logado)
e os pacotes Mixamo / Kevin Iglesias (pedem conta e não podem ir para o repo).
