# Batalha responsiva — revisão de orientação

## Implementação

O campo usa proporção fixa 20:9, igual ao vídeo de referência (1280×576), e escala como uma única composição entre resoluções. Os Oníricos mantêm os mesmos anchors percentuais na rotação; retrato escolhe as artes frontais e paisagem escolhe as artes laterais. O HUD mantém suas áreas atuais. Margens laterais evitam que os sprites das bordas saiam do viewport estreito.

O PR #250 depende do #245 para as 19 artes frontais listadas em `docs/evidencias-banner-permanente/RESULTADO.md`. As laterais existentes no `lab` foram preservadas byte a byte em `assets/confusion/interface/batalha/poses/<slug>/horizontal.png`; o PR #250 não duplica as novas frentes do #245. Gotalume usa a frente `assets/confusion/interface/premium-v3/oniricos/vaelith/01-gotalume-em-pe.png` (PR #192) e a lateral atualizada do #245 preservada em `poses/gotalume/horizontal.png`.

As seis espécies sem frente confirmada no material revisado continuam sem par frontal: Brasinha, Sementil, Fanalino, Cervomusgo, Xistolim e Cerifogo. Outras espécies que não constam no mapa de 19 pares também mantêm sua arte atual.

## Validação combinada #245 + #250

Teste local em sessão nova de convidado, Playwright com Chromium `/usr/bin/chromium` 156. Para reproduzir o estado combinado, as 19 imagens frontais do `origin/pr245` foram sobrepostas temporariamente às rotas esperadas; as imagens de `lab` foram restauradas após as capturas. Os arquivos de retrato e horizontais usados pelo teste carregaram 20/20.

| Viewport | Resultado |
|---|---|
| 390×844 | Campo 350×157.5 px; composição inteira e margem lateral; 8 unidades e 5 ações visíveis |
| 844×390 | Campo 624.9×281.2 px; título, ordem de turnos, unidades e ações visíveis |
| 1280×720 | Campo 1240×558 px; composição inteira |
| 740×360 | Campo 564.4×254 px; composição inteira |
| 1280×576 | Campo 1004.2×451.9 px; corresponde à proporção do vídeo |

Nos cinco viewports: 8 sprites, 5 ações, proporção 20:9, sem overflow, erros de console ou falhas HTTP. No teste de rotação 390×844 → 844×390, os anchors permaneceram estáveis (diferença abaixo de 0,1 ponto percentual) e `currentSrc` trocou das frentes para as laterais. A verificação combinada passou. `npm test`: 473 testes JavaScript aprovados e 75 testes Python aprovados; zero falhas.

## Evidências

- Referência fornecida: [frame do vídeo em 1280×576](referencia/video-1280x576-frame-08s.png)
- Capturas revisadas: [390×844](revisao-depois/390x844.png), [844×390](revisao-depois/844x390.png), [1280×720](revisao-depois/1280x720.png), [740×360](revisao-depois/740x360.png), [1280×576](revisao-depois/1280x576.png)
- Métricas detalhadas: [JSON](revisao-depois/metricas.json)
- A primeira rodada das capturas antes/depois do CSS está em `antes/` e `depois/`.

## Dependência e estado

As frentes no caminho usado pela batalha só existem quando #245 chegar à `lab`. Portanto, #250 continua **não pronto para merge** até #245 entrar na `lab`, o rebase ocorrer e os cinco viewports passarem novamente na base integrada.
