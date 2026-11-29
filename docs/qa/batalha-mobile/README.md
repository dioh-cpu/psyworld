# Arena de batalha adaptada para mobile

Playwright/Chromium abriu uma batalha da Torre da Maré com quatro aliados e três inimigos. O teste mediu as caixas do campo, das unidades, da dica e dos controles e salvou uma captura por viewport. A captura esconde apenas os efeitos visuais transitórios para facilitar a conferência do enquadramento.

| Viewport | Orientação | Resultado | Captura |
| --- | --- | --- | --- |
| 1280×720 | Paisagem/desktop | 7 unidades dentro do campo; dica sem cobrir unidade | [arena](batalha-1280x720-arena.png) |
| 844×390 | Paisagem | 7 unidades e 5 ações dentro da tela; dica sem cobrir unidade | [arena](batalha-844x390-arena.png) |
| 740×360 | Paisagem | 7 unidades e 5 ações dentro da tela; dica sem cobrir unidade | [arena](batalha-740x360-arena.png) |
| 390×844 | Retrato | 7 unidades e 5 ações dentro da tela; dica sem cobrir unidade | [arena](batalha-390x844-arena.png) |

Os quatro relatórios JSON registram medidas e erros. O teste encontrou zero erros de página e zero respostas HTTP de erro.

`npm test`: 475 testes JavaScript e 75 testes Python passaram.
