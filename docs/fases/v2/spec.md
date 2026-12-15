# Masmorra v2 — 2.5D híbrido + Aura/Sandbox (spec)

> Decidido pelo Gabriel em 14/12/2026 (Issue #23). Base: `docs/fases/v2/proposta-socio-sandbox-aura.md`
> e o protótipo `prototipos/hibrido-2.5d/`.

## Decisões
1. **Visual:** 2.5D híbrido — mundo 3D (Three.js: relevo, casas, luz e sombra) com personagens, monstros,
   árvores e objetos em sprites 2D do Tiny Tileset (billboards). Câmera perspectiva inclinada olhando ao norte,
   distância ajustada à tela; celular jogado deitado.
2. **Sem classes fixas, 100% livre desde o começo:** o personagem é a arma que usa + a Aura.
   As 6 classes atuais deixam de existir como classe (viram só aparência/arma inicial).
3. **Aura em hexágono de 6 estilos:** Fortalecimento, Transformação, Projeção, Invocação, Controle, Único.
   Estilo principal **escolhido livremente** na criação. Eficiência: principal 100%, vizinhos 80%, distantes 60%, oposto 40%.
4. **Habilidades montáveis:** cada botão = Formato (arco, tiro, área, armadilha, invocação…) + Efeito
   (queima, congela, rouba vida, ricochete, explode…).
5. **Pactos de Risco:** desvantagem voluntária que multiplica o poder (Desespero, Sangue, Caçador Marcado,
   Sem Escudo, Paciência…).
6. **Mundo aberto sandbox** (sem fila obrigatória de fases), viagem rápida/portais, recursos vindos do combate,
   risco × recompensa escolhido, base de clã útil.
7. **PvP já agora:** zonas de PvP aberto além do PvE cooperativo e duelos combinados.
8. **Ordem:** tudo junto, na branch `v2-hibrido`. A `main` (que o servidor do Gabriel baixa sozinho) só recebe
   o merge quando a v2 estiver jogável, pra ninguém ficar sem jogo.

## Etapas
1. Base Three.js no cliente (`src/client/render3d/`): cena, câmera, luz, sombra, chão por tiles, billboards.
2. Reino de Valdoria em 2.5D usando o layout/colisões atuais.
3. Personagens (herói, NPCs, jogadores online) como billboards.
4. Criação de personagem nova: arma + estilo de Aura (hexágono).
5. Combate novo: habilidades montáveis + pactos; eficiência por hexágono.
6. Zonas abertas/masmorras em 2.5D, monstros, projéteis, efeitos.
7. Zonas de PvP (servidor valida dano entre jogadores; regras anti-abuso).
8. Migração de saves antigos (classe vira arma inicial + estilo sugerido), testes, merge na main.

## Pontos a definir depois
- Lista inicial de formatos/efeitos/pactos e números de balanceamento.
- Regras de PvP (nível mínimo, penalidade ao morrer, proteção de iniciantes).
