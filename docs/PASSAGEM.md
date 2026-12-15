# Registro de passagem (handoff)

> Pedido do Gabriel: ao terminar cada trabalho, atualizar este arquivo com o que foi feito e onde parou,
> pra qualquer outra conta/sessão do Claude continuar sem começar do zero.
> Leia também: CLAUDE.md, AGENTS.md, CONTEXT.md, docs/FASES.md e as Issues abertas.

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

## Últimos trabalhos (14/12/2026)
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
  Próximo passo combinado: assim que ele baixar **Stylized Nature MegaKit** e **Fantasy Props MegaKit** (versões grátis)
  na pasta do servidor, montar um exemplo **para PC (.exe Windows, renderer Forward+)** com as animações reais
  da Universal Animation Library, vila cheia e luz caprichada, e mandar o zip pra ele testar.
