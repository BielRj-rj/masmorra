# Registro de passagem (handoff)

> Pedido do Gabriel: ao terminar cada trabalho, atualizar este arquivo com o que foi feito e onde parou,
> pra qualquer outra conta/sessão do Claude continuar sem começar do zero.
> Leia também: CLAUDE.md, AGENTS.md, CONTEXT.md, docs/FASES.md e as Issues abertas.
>
> **Regra:** este arquivo cobre o trabalho de TODOS (Claude e o sócio). Ao atualizar, rode
> `git pull` e `git log` e registre também o que o sócio subiu desde a última atualização,
> pra quem chegar depois não ficar com uma visão desatualizada.

## Como trabalhar com o Gabriel
- Português simples, sem termos técnicos. Ele usa muito voz. Respostas curtas e diretas.
- Seguir o "Protocolo Obrigatório de Uso de Skills" do CLAUDE.md.
- Antes de qualquer trabalho: `git pull`, checar/criar a Issue no GitHub, marcar `in-progress` e assignee.
  (`gh issue list` não funciona; usar `gh api repos/BielRj-rj/masmorra/issues`.)
- Explicar cada passo de forma simples antes de mudanças grandes.
- Nunca editar `jogo/index.html` nem `server.js` na mão (são gerados por `npm run build`). Nunca apagar `jogo/lpc/`.
- Antes de push: `npm run typecheck`, `npm test`, `npm run build`.
- Sócio: VitorKaeZ (commits como "Vetto"). Ele também sobe código; sempre puxar antes.

## Servidor no PC do Gabriel
- Pasta: `C:\Users\HOME\Downloads\MasmorraServidor\MasmorraServidor` (roda `iniciar.bat`, se atualiza do GitHub a cada ~3 min).
- Link: ngrok (fixo) se `ngrok.exe` existir/instalado via `winget install ngrok.ngrok`; senão cai pro Cloudflare (link muda).
- O Windows Defender bloqueava o download do ngrok.zip; por isso o .bat não baixa mais o ngrok.

## O que o sócio (Vetto) subiu recentemente (até 14/12/2026)
- #20 servidor: papéis de conta (roles), moderação do chat e log de auditoria.
- #16 combate: destaque do alvo, "ímã" do cursor e mira com antecipação.
- #3 Fase 3: movimento 360° em combate, mira dupla com alvo no hover, dash direcional.
- #2/#8: movimento 360° na cidade com spatial hash, overlay de debug (F3) e motor de sons (Web Audio).
- Issues configuradas como quadro central do time; spec da Fase 3 e tickets #1–#10 publicados.
- Fase 2: cliente 100% em TypeScript (sem @ts-nocheck), arte Tiny Tileset integrada, menu de clique direito com sussurro.
- Issues abertas novas: #21 (Mundo 0: Limbo dos Portais, mundo de teste) e #15 (backlog ARPG estilo PoE/Diablo).

## Últimos trabalhos do Claude (14/12/2026)
- Issues #11–#14 fechadas: sprites nítidos (escala inteira), sem bolinhas brancas (retry infinito), sem linha na cabeça,
  link do túnel correto, `.bat` em CRLF, ngrok com verificação e fallback.

## Em discussão: migrar para 3D (estilo Tales of Pirates)
- Gabriel quer o visual 2.5D (câmera inclinada fixa, modelos 3D) e decidiu: **jogo instalado no PC**, depois talvez celular.
- Recomendação dada: **Godot 4** (grátis, o Claude consegue fazer quase tudo). Unity só se o sócio for fazer a maior parte.
  Distribuição: itch.io pra testes, Steam no lançamento. O servidor Node atual continua; só o cliente seria refeito.
- Ainda falta: o sócio opinar sobre a migração (é mudança grande).
- Protótipos (não mexem no jogo):
  - `prototipos/exemplo-threejs.html` — versão navegador (Three.js), robô CC0.
  - `prototipos/godot-2.5d/` — versão Godot com modelos Quaternius (ver LEIA-ME lá).
- Gabriel achou o resultado "cru". Motivos: animação provisória, chão/árvores feitos por código, sem props.
  Atualização 14/12 22h: exemplo Godot refeito com animações reais (UAL), props (Fantasy Props) e chão/caminho melhores; publicado no mesmo link do artefato do Claude. Ainda falta o Stylized Nature MegaKit. Próximo passo combinado: assim que ele baixar **Stylized Nature MegaKit** e **Fantasy Props MegaKit** (versões grátis)
  na pasta do servidor, montar um exemplo **para PC (.exe Windows, renderer Forward+)** com as animações reais
  da Universal Animation Library, vila cheia e luz caprichada, e mandar o zip pra ele testar.

## 14/12 23h — virada: 3D completo pausado, testar 2.5D HÍBRIDO
- Gabriel não gostou do 3D com modelos (Quaternius/Godot) e pediu pra esquecer o 3D por enquanto.
- O sócio escreveu uma proposta de design: sem classes fixas, "Aura" em hexágono de 6 estilos (eficiência 100/80/60/40%),
  habilidades montáveis (formato + efeito), "Pactos de Risco" e mundo aberto sandbox sem partes chatas; testar no Mundo 0 (#21).
- Gabriel pediu o jogo em **2.5D híbrido**: feito um teste separado (`prototipos/hibrido-2.5d/`), publicado como artefato
  "Masmorra — teste 2.5D híbrido". Aguardando a opinião dele e do sócio antes de abrir Issue e mexer no jogo.

## 15/12 01h — Mundo 0 (Limbo dos Portais) entregue na branch `v2-hibrido` (Issue #21 — Vetto)
- Feito por VitorKaeZ (Vetto) em módulos isolados (`src/client/limbo/`), sem conflitar com o 2.5D da #23:
  - Comando `/limbo` protegido por `debug.tools` (`admin`) no servidor + Portal 0 (`M0 · Limbo (Dev)`) na Praça dos Portais (funciona em 2D e no 2.5D de `town3d.ts`).
  - Sandbox 100% isolado (não grava save, XP, moedas, itens nem missões).
  - Visual próprio "Vazio Arcano" (grade 64/256 px + 10 portais ao norte), pista de movimento (quina 90°, corredor estreito, parede e pilares redondos no `F3`), 2 bonecos de treino (`∞ HP`, DPS 5s e último golpe), invocador de monstros/elites/chefes dos Mundos 1–10, troca instantânea de classe/subclasse/nível/skills QER/cartas/cooldowns, câmera lenta (`0.25×`–`2×`), teste dos 12 SFX e painel HTML recolhível.
  - Validação: `tsc --noEmit` 0 erros, 107/107 testes passando (`+12` novos), `npm run build` OK. Issue #21 fechada.
