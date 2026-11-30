# QA — Passe FREE prateado e missões sem borda

Validação local da integração do PR #269 sobre `lab` `e4dea72a` em 30/11/2026.

- `npm test`: 489 testes JavaScript + 75 Python, todos passaram.
- Chromium nos viewports landscape 1280×720, 844×390 e 740×360.
- Em cada resolução: 25 cards FREE com borda `2px solid rgb(196, 204, 214)` e `border-image: none`; 25 cards Premium preservaram a moldura `painel-9slice.png`; 4 linhas de missões diárias com `border: none` e `border-image: none`.
- Sem overflow horizontal, erros de página, respostas HTTP de erro ou imagens faltando na tela do Passe.
- O indicador sutil `⌄ Role para ver mais` aparece quando o Passe tem conteúdo abaixo e some ao chegar ao final. Confirmado via DOM/CSS nas três resoluções.

Capturas `passe-*.png` mostram a trilha e as missões; `missoes-*.png` mostram a lista diária após rolar o painel.
