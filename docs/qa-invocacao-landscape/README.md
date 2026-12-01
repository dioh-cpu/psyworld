# Invocação em telas landscape

Validação local em Chromium com uma sessão convidada. O E2E abriu o Banner Permanente, conferiu que a barra de ações vem antes do palco e que os botões ficam dentro da janela. Invocar ×10 foi acionado pela UI em cada viewport e adicionou 10 pulls.

| Viewport | Botão ×10 na janela | Ações antes do palco | Pulls após clique | Overflow horizontal | Erros de página |
|---|---|---|---|---|---|
| 1280×720 | sim | sim | +10 | não | 0 |
| 844×390 | sim | sim | +10 | não | 0 |
| 740×360 | sim | sim | +10 | não | 0 |

`npm test`: 495 testes JavaScript e 75 Python passaram.

Capturas: `1280x720.webp`, `844x390.webp`, `740x360.webp`.
