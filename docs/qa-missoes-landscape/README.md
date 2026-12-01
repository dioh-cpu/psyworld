# Missões em telas landscape

Validação local em Chromium com uma sessão convidada nova. Nas telas móveis, o painel selecionado fica acima da lista; no desktop, os dois painéis continuam lado a lado. O teste abriu Missões → Paralelas, selecionou uma missão e verificou que os dois painéis aparecem sem overflow horizontal e sem erros de página.

| Viewport | Detalhe | Lista | Overflow horizontal | Erros de página |
|---|---|---|---|---|
| 1280×720 | lado a lado, visível | lado a lado, visível | não | 0 |
| 844×390 | acima da lista | abaixo do detalhe | não | 0 |
| 740×360 | acima da lista | abaixo do detalhe | não | 0 |

`npm test`: 495 testes JavaScript e 75 Python passaram.

Capturas: `1280x720.webp`, `844x390.webp`, `740x360.webp`.
