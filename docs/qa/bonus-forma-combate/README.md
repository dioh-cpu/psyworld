# Evidência E2E — bônus de forma em combate

A primeira batalha da Campanha passou nas três resoluções em duas rodadas completas do `tools/e2e_jogador_novo.py`:

| Viewport | Resultado de batalha | Screenshot |
|---|---|---|
| 1280×720 | Vitória nas duas rodadas | [arena](1280x720.webp) |
| 844×390 | Vitória nas duas rodadas | [arena](844x390.webp) |
| 740×360 | Vitória nas duas rodadas | [arena](740x360.webp) |

A Campanha Mini 1-1 passou nos três tamanhos na primeira rodada. Na repetição, a batalha foi perdida em 1280×720 e o teste seguinte falhou por falta do desbloqueio 1-2; 844×390 e 740×360 venceram. O fluxo não é determinístico e a derrota não reapareceu na primeira rodada.

A suíte completa teve medições variáveis de abertura fria: primeira rodada 68 PASS / 1 FAIL (740×360: 3904 ms, meta < 2000 ms); repetição 64 PASS / 5 FAIL (1280×720 teve a derrota da Campanha Mini e uma tentativa grátis já consumida no Banner; 844×390 abriu em 4993 ms; 740×360 abriu em 2890 ms). Não houve erros de console, erros de página ou respostas HTTP ≥400 nas três resoluções.

A execução isolada completa de 740×360 passou 23/23 passos; Refúgio abriu em 1318 ms. Os testes unitários focados verificam explicitamente os stats F1→F2→F3 e a criação direta de unidades; eles são a validação do bônus em si. Os E2Es são evidência da cena de batalha e suas capturas.
