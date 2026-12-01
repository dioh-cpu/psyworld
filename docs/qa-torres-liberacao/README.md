# Liberação visual das Torres

Validação local na branch `bia/trava-torres`, baseada na `lab` `1cfbeb90` (#283 e #285).

| Resolução | Checagens |
|---|---|
| 1280×720 | fase escondida não libera; capítulo 4 abre Elementais, Quinzenal e Mensal; Torre Única permanece bloqueada; capítulo 10 abre a Torre Única |
| 844×390 | mesmas checagens |
| 740×360 | mesmas checagens |

Em cada tamanho, foram capturados os estados de fase escondida sem capítulo, Elementais no capítulo 4, Torre Única bloqueada no capítulo 4, Quinzenal e Mensal liberados no capítulo 4 e Torre Única liberada no capítulo 10. `resultado.json` registra as asserções e erros de browser (zero).

A fase escondida foi marcada no save de teste sem preencher `capitulosConcluidos`; isso manteve as Torres bloqueadas. A liberação vem exclusivamente do mapa `capitulosConcluidos` usado por `liberacaoTorres()`.

As capturas estão em WebP de alta qualidade para manter os anexos leves. O aviso de bloqueio fica centralizado, com largura máxima de 460 px e sem moldura de menu. O teste de UI está em `confusion/web/teste-quarteirao/regiao1-torres-ui.test.mjs` e foi incluído em `npm test`.
