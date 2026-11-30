# Animações de Oníricos no renderizador de batalha

## Escopo e origem

Integra 19 formas do Banner Permanente com identidade confirmada no `codex/banner-permanente-animacoes` e os três iniciais atuais: Brasinha F1, Gotalume F1 e Sementil F1. Os fontes dos iniciais foram confirmados no README de `codex/reparo-frames-lote2`. Os 11 clips de identidade incerta não foram usados.

Slugs permanentes incluídos: `ambarasa-f2`, `bronzelo-f2`, `calquelon-f2`, `cobrabufalo-f2`, `colmeiro-f2`, `falesario-f2`, `florivel-f3`, `ignaraz-f3`, `ignavor-f2`, `latonhorn-f2`, `lavandria-f2`, `melifalcao-f2`, `tatuveludo-f2`, `trovoresta-f2`, `vaelirion-f3`, `ventassol-f2`, `vesprata-f2`, `voltabelha-f2` e `zunifaisca-f2`.

O pool permanente do catálogo contém 26 espécies; `Fanalino`, `Xistolim` e `Cerifogo` continuam sem animação cadastrada e usam arte estática. Cervomusgo F1–F3 já estava animado antes deste lote; no Refúgio ele também é testado.

## Conversão e escala

Os vídeos foram convertidos para WebM VP9 com alfa, 256×256, 12 fps, em loop. A origem tem dois layouts: `lateral-topo` (9 formas) e `lado-a-lado` (13 formas); `meta.json` registra o layout, chroma, escala por ação e altura de saída para cada forma. Todas as formas usam a linha dos pés alinhada com margem inferior de 15 px.

Cada fonte fornece frente, direita e costas. Por decisão do usuário, a vista esquerda reutiliza a vista direita espelhada em CSS no runtime; não há arquivos duplicados de esquerda. O teste verifica os dois lados em playback.

Falesário F2 e Vesprata F2 têm silhuetas de alturas diferentes entre idle e caminhada, mas a escala de saída e a linha dos pés permanecem alinhadas; o relatório registra esses dois avisos de pose.

## Evidência

- `conversao.json`: resultado de validação, metadados de escala e tamanho dos assets para as 22 formas.
- `e2e.json`: playback de idle e caminhada em ambos os lados, composição alfa no Chromium, transformação espelhada, troca de forma no overlay e erros de console/requisição.
- `1280x720.png`, `844x390.png` e `740x360.png`: capturas do campo de batalha no Chromium.
