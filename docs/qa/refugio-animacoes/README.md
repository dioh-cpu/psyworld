# Animações no Refúgio

O Refúgio toca o loop idle dos Oníricos com WebM VP9 e troca para caminhada enquanto o jogador passa o mouse, dá foco ou pressiona o Onírico. Ao sair, volta ao idle. Espécies sem animação cadastrada permanecem com a arte estática, sem requisitar arquivos ausentes.

## Verificação

```sh
python tools/e2e_refugio_animacoes.py
```

Chromium passou em `1280×720`, `844×390` e `740×360`. O roteiro confirma idle, caminhada, retorno ao idle, fallback estático de Fanalino, Xistolim e Cerifogo, ausência de erros de console/rede e limites dos Oníricos dentro da viewport. Resultados, imagens e detalhes estão em `e2e.json` e nos PNGs desta pasta.

## Cobertura do Banner Permanente

O catálogo de `poolBanner()` tem 26 espécies. Esta entrega acrescenta animação para 19 formas permanentes confirmadas:

`ambarasa-f2`, `bronzelo-f2`, `calquelon-f2`, `cobrabufalo-f2`, `colmeiro-f2`, `falesario-f2`, `florivel-f3`, `ignaraz-f3`, `ignavor-f2`, `latonhorn-f2`, `lavandria-f2`, `melifalcao-f2`, `tatuveludo-f2`, `trovoresta-f2`, `vaelirion-f3`, `ventassol-f2`, `vesprata-f2`, `voltabelha-f2` e `zunifaisca-f2`.

Também há vídeos para os três iniciais atuais: `brasinha-f1`, `gotalume-f1` e `sementil-f1`. Cervomusgo F1–F3 já tinha animações cadastradas antes deste lote. A cobertura do Banner Permanente ainda não é total: `Fanalino`, `Xistolim` e `Cerifogo` pertencem ao `poolBanner()` e continuam usando arte estática porque não têm vídeos.
