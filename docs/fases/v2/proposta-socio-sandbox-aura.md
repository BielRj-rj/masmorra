# Proposta de Evolução — Masmorra Aberto, Livre e "Sandbox"

> **Status:** Rascunho de ideia para alinhamento entre os sócios *(ainda é conversa de visão — nada foi mudado no jogo ainda)*.

---

## A ideia em 30 segundos

Hoje o **Masmorra** funciona como um RPG tradicional: você escolhe uma das 6 classes fixas (Mago, Guerreiro, Arqueiro…) e avança numa fila de mundos/fases. Isso funciona bem, mas existem centenas de jogos exatamente assim.

A proposta aqui é transformar o jogo em uma experiência **muito mais livre, autoral e viciante**, juntando duas ideias que quase nenhum jogo web 2D faz bem hoje:

1. **Liberdade total para criar seu próprio estilo de luta** *(sem ficar preso numa classe engessada — você mistura arma, estilo de energia, habilidades montáveis e "pactos de risco")*.
2. **Um mundo aberto estilo "Sandbox" sem parte chata** *(em vez de seguir uma fila única de fases, você escolhe o que fazer no mundo — caçar, explorar, negociar, montar base de clã, enfrentar chefes — mas cortando tudo que normalmente deixa esses jogos lentos ou cansativos)*.

---

## 1. O que é um jogo "Sandbox" (e como evitar a parte maçante)

Em jogos, **Sandbox** ("caixa de areia") significa que o jogo não te obriga a seguir um único trilho. Ele te entrega um mundo cheio de possibilidades e ferramentas, e **você decide como quer jogar** — hoje quero caçar chefes com amigos, amanhã quero testar uma combinação maluca de poderes, depois quero farmar itens raros para vender ou fortalecer a base do meu clã.

O grande problema de muitos jogos sandbox é que eles ficam **maçantes**: obrigam o jogador a ficar 1 hora cortando árvore, andando em mapa vazio ou decorando 500 botões. A nossa regra de ouro seria pegar **só o que vicia** e **cortar o que cansa**:

| O que a gente TRAZ (o que prende o jogador) | O que a gente CORTA (o que dá sono) |
|---|---|
| **Exploração livre de biomas** com segredos, eventos surpresa e chefes de mundo | Andar 5 minutos num mapa vazio sem nada acontecer *(teremos viagem rápida e portais)* |
| **Liberdade absurda de combinações de poder** para cada jogador ter uma identidade única | Árvores gigantes de 1.000 pontinhos confusos que ninguém entende |
| **Economia viva, grupos e clãs** no Reino (trocar, negociar, fazer dungeon junto) | Obrigar o jogador a ficar horas coletando madeira/pedra por obrigação *(recursos vêm da própria aventura e combate)* |
| **Casa / Base do Clã com utilidade real** (baú, altar de habilidades, troféus de chefes) | Virar simulador lento de construir parede tijolo por tijolo |
| **Risco × Recompensa escolhido** (masmorras modificadas e zonas perigosas com prêmios muito melhores) | Perder horas de progresso sem querer ou sem aceitar o risco |
| **Fácil de jogar no PC, tablet e celular** | Controles complicados com 20 atalhos impossíveis no toque |

---

## 2. O Sistema de Poder Livre: a Roda dos 6 Estilos de Aura

Em vez de escolher *"sou Mago e só posso usar magia de fogo"*, todo personagem nasce livre para usar **qualquer arma** e desenvolve sua **Aura** (a energia vital do personagem).

Essa energia se divide em **6 estilos**, organizados em um hexágono:

```mermaid
graph TD
    F["1. Fortalecimento\n(Força, resistência, cura)"] --- T["2. Transformação\n(Elementos e propriedades)"]
    F --- P["3. Projeção\n(Ataques à distância e teleporte)"]
    T --- I["4. Invocação\n(Criar armas, torres, criaturas)"]
    P --- C["5. Controle\n(Dominar inimigos e o campo)"]
    I --- U["6. Único\n(Regras especiais fora da curva)"]
    C --- U
```

### Como cada estilo funciona na prática

1. **Fortalecimento:** turbina o corpo e a arma — mais dano bruto, defesa pesada, regeneração de vida, golpes devastadores de perto.
2. **Transformação:** muda a "natureza" da sua energia — transforma sua aura em fogo, gelo, raio, veneno, energia elástica que puxa inimigos, lâmina cortante etc.
3. **Projeção:** joga sua energia longe do corpo — tiros, ondas de choque, ataques teleguiados, explosões à distância e teleporte.
4. **Invocação:** cria coisas reais no campo — armas mágicas especiais, escudos sólidos, armadilhas, torres ou aliados que lutam ao seu lado.
5. **Controle:** manipula o combate — marca inimigos, empurra, prende, enfraquece, ou comanda lacaios/objetos no mapa.
6. **Único *(raro)*:** poderes que fogem do padrão — copiar uma habilidade, desacelerar o tempo numa área, roubar força do inimigo.

### A sacada genial do Hexágono: liberdade *com* identidade

Se todo mundo pudesse fazer tudo com 100% de força, todos os personagens acabariam iguais. O hexágono resolve isso de um jeito super elegante:

- Você tem **1 estilo principal** onde sua eficiência é **100%**.
- Nos **2 estilos vizinhos** no desenho, você consegue usar poderes com **80%** de eficiência.
- Nos **2 estilos mais distantes**, com **60%**.
- No **estilo oposto**, apenas **40%**.

**Exemplo prático — três jogadores usando exatamente a mesma Espada:**
- **Jogador A (Fortalecimento):** vira um tanque imparável, aguenta pancada de chefe e devolve golpes pesados.
- **Jogador B (Transformação + Fortalecimento):** envolve a espada em eletricidade e fogo, atacando super rápido e explodindo grupos de monstros.
- **Jogador C (Projeção + Controle):** arremessa cortes de energia de longe, marca os alvos e se teleporta direto nas costas do chefe.

Mesma arma, **três experiências completamente diferentes** — sem ninguém preso numa caixinha de classe.

> *Curiosidade de referência: essa ideia do hexágono com eficiência por proximidade + os "pactos de risco" logo abaixo foi inspirada no sistema de poderes de uma obra de aventura japonesa muito famosa por ter o sistema de combate mais bem bolado do gênero (Hunter x Hunter). Mas no nosso jogo tudo usaria linguagem própria de fantasia/RPG — quem nunca viu a obra entende na hora.*

---

## 3. O Grande Diferencial: Poderes Montáveis + Pactos de Risco

Aqui está o que pode fazer o **Masmorra** virar assunto entre jogadores e se destacar de verdade.

### A) Montar suas próprias habilidades
Em vez de receber só 3 habilidades prontas e iguais para todo mundo, o jogador monta cada botão de habilidade combinando peças simples:
- **Formato:** golpe em arco, tiro, chuva numa área, armadilha no chão, aliado invocado…
- **Efeito:** queima, congela, rouba vida, ricocheteia entre inimigos, explode ao morrer…

### B) Pactos de Risco *(a "cereja do bolo")*
O jogador pode **escolher uma desvantagem voluntária** em troca de multiplicar drasticamente o poder de uma habilidade ou do personagem. Quanto mais dura a regra que você aceita, **mais forte fica o poder**.

Exemplos fáceis de imaginar jogando:
- **Pacto do Desespero:** *"Essa habilidade causa o **dobro de dano**, mas só pode ser usada quando minha vida estiver abaixo de 50%."*
- **Pacto de Sangue:** *"A habilidade ganha **+80% de dano e área**, mas consome 15% da minha própria vida toda vez que eu aperto o botão."*
- **Pacto do Caçador Marcado:** *"Causa **2,5× de dano**, mas só acerta inimigos que eu marquei antes com outro ataque."*
- **Pacto Sem Escudo:** *"Ganho **+60% de chance de crítico**, mas fico proibido de usar armadura ou escudo."*
- **Pacto da Paciência:** *"O tempo de recarga dobra, mas o impacto atordoa e explode tudo em volta."*

**Por que isso vicia tanto?**
Porque o jogador sente que **inventou algo dele**. Dá vontade de testar combinações, mostrar pros amigos no Reino, discutir no chat qual pacto é mais forte contra tal chefe e criar estilos que nem a gente como criadores tinha imaginado.

### C) Posturas de Aura no Combate *(ideia extra para avaliarmos)*
Opcionalmente, o jogador pode ter uma gestão simples de Aura durante a luta (ex.: gastar aura para ficar mais resistente, explodir dano por alguns segundos, ou ficar "invisível/rápido" recuperando energia — mas vulnerável se levar um golpe). Vale decidirmos juntos se isso deixa a luta mais legal ou se complica demais no celular.

---

## 4. O que acontece com tudo que já construímos?

**Nada vai pro lixo.** Muito pelo contrário — essa evolução se apoia direto no que já está funcionando:

- **Reino de Valdoria:** vira o grande ponto de encontro social (comércio, clãs, grupos, arena/treino, altar para testar e trocar poderes).
- **Movimento livre 360° e mira:** já estão prontos e combinam perfeitamente com combate de ação ágil.
- **Armas, equipamentos e visuais dos personagens:** continuam sendo usados, só que agora liberados para qualquer jogador combinar livremente.
- **Masmorras e Zona Aberta:** deixam de ser só uma "escadinha obrigatória" e viram áreas de exploração, eventos, chefes de mundo e desafios com modificadores de risco × recompensa.
- **Mundo 0 (Limbo dos Portais):** serve como laboratório perfeito para a gente testar essas ideias novas juntos antes de espalhar pelo jogo todo.

---

## 5. Pontos para a gente decidir juntos

Nada aqui está fechado em pedra — é uma proposta pra gente debater e moldar do nosso jeito. O que você acha destes 4 pontos?

1. **Fim das classes fixas:** você prefere que o personagem seja **100% livre desde o começo** (você é a sua arma + sua Aura) ou começar com uma **"origem" inicial** (tipo Guerreiro/Mago/Arqueiro só para facilitar os primeiros minutos, mas podendo mudar tudo depois)?
2. **Descoberta do Estilo Principal:** você acha mais divertido o jogador **escolher livremente** seu estilo no hexágono, ou passar por um **Ritual do Cálice** divertido na criação (um teste rápido que revela sua afinidade natural, com opção de trocar/refazer depois no jogo)?
3. **Nível de PvP / Risco no mundo aberto:** começamos focados em **PvE cooperativo** (jogadores contra monstros/chefes + duelos combinados) e deixamos zonas de PvP aberto só como opção futura, ou já quer zonas de risco entre jogadores na visão?
4. **O que mais te animou aqui e o que te deu receio?** *(Ex.: algo parece complexo demais? Alguma ideia que você já queria colocar no sandbox e não apareceu aqui?)*
