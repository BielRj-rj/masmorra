# Verificação de trajes (outfit-check)

Ferramentas que validam os trajes do herói planar (`PlayerBody.PLANAR_OUTFITS`) sem ninguém precisar olhar centenas de fotos.
Todas leem a lista de trajes do próprio jogo, então um traje novo entra sozinho. Guia completo de como criar um traje:
[docs/GUIA_TRAJES_PLANARES.md](../../docs/GUIA_TRAJES_PLANARES.md).

## Preparar (uma vez)

- Godot 4.8 no `PATH` (ou `GODOT=/caminho/do/godot`). Num clone novo a primeira execução importa os assets sozinha (alguns minutos).
- Uma tela: as fotos e o FPS precisam da placa de vídeo (`DISPLAY=:1` se rodar por terminal remoto). Só `check_pieces.py` dispensa.
- Python 3.10+ com numpy, Pillow e SciPy:

```bash
python3 -m venv ferramentas-arte/outfit-check/venv
ferramentas-arte/outfit-check/venv/bin/pip install -r ferramentas-arte/outfit-check/requirements.txt
```

Use `ferramentas-arte/outfit-check/venv/bin/python` para rodar as ferramentas (abaixo, `PY`). As fotos saem em
`ferramentas-arte/outfit-check/output/` (fora do git); `--output <pasta>` escolhe outra. As configurações salvas do jogo
não são tocadas: cada execução do Godot usa uma pasta de usuário temporária.

## Um comando para tudo

```bash
PY ferramentas-arte/outfit-check/validate_outfits.py            # todos os trajes, todos os testes (~15 min)
PY ferramentas-arte/outfit-check/validate_outfits.py batedor... # ids de PLANAR_OUTFITS; --quick roda só o teste dos trajes
```

Roda, nesta ordem, as peças, os testes do Godot, a pele, o comparativo e o FPS, e termina com um resumo por traje.
Sai com 0 quando tudo passou, 1 quando algo falhou e 2 quando não conseguiu rodar (a mensagem diz o que falta).
**Feche o jogo antes**: outro Godot aberto divide a placa de vídeo e derruba o FPS medido.

## Cada parte

| Comando | O que faz | Passa quando |
|---|---|---|
| `check_pieces.py [traje...]` | abre os `.glb` de cada peça sem o Godot | `.glb` e `.json` existem e combinam, todo vértice segue os 65 ossos do herói, tem a sombra de contato (`COLOR_0`), textura dentro do limite do slot, peça rígida sem esqueleto |
| `run_godot_tests.py [teste...]` | roda `client-godot/tests/verify_*.tscn` um por um | nenhum falha; `verify_net` e `verify_save_net` só rodam com o servidor em `localhost:8085` (senão "NÃO RODOU") |
| `check_skin.py [traje...]` | 5 momentos de corrida/braços + parado, 8 lados cada, em cores chapadas sobre fundo preto | nenhuma mancha de pele ou cabelo atravessando a roupa (detalhes abaixo) |
| `compare_outfits.py [traje...]` | fotografa cada traje sozinho na luz do templo e monta folhas lado a lado com o nome | sempre; olhe as folhas antes de aprovar |
| `measure_fps.py [traje...]` | 900 quadros sem vsync, cena vazia e cada traje sozinho, na câmera do jogo e de perto | só mede |

`--reuse` (pele e comparativo) refaz a análise com as fotos que já estão na pasta, sem abrir o Godot.

### Como a verificação de pele decide

O Godot (`client-godot/tools/style_lab/skin_map.gd`) pinta cada zona da pele com uma cor pura: cabeça e pescoço verde,
tronco magenta, braços ciano, mãos azul, pernas e pés amarelo. Onde a roupa cobre a pele na pose de repouso, a mesma cor
sai pela metade do brilho. A roupa é vermelha, o cabelo branco (cinza onde ele fica para fora de um capuz) e o fundo preto.
Sem luz, sem antisserrilhado e sem cenário, cada pixel tem exatamente uma dessas cores, então não há falso alarme de
borda de mão misturada com o cenário laranja (o problema das fotos antigas).

Um traje falha quando:
- aparece uma zona que não está em `expected_skin.json` para ele (perna através da calça, peito através do colete);
- pele que a roupa cobre em repouso aparece em movimento como mancha quase toda cercada de pano (≥ 75% da borda).
  A pele que só escorrega para fora da gola ou do punho continua ligada à pele de fora e passa (até 12 px);
- cabelo fura o capuz.

Pele esperada (`expected_skin.json`): rosto, pescoço e mãos sempre; os braços no Camponês; o peito do decote no
Camponês e no Viajante. Mancha menor que 4 px (uns 5 mm no herói) é ignorada.
