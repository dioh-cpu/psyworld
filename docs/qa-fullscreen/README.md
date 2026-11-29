# Validação do botão global de tela cheia

Executado com Chromium via Playwright no build local desta branch. Em cada viewport, o clique entrou em tela cheia, atualizou `aria-pressed` para `true`; o segundo clique saiu, atualizou para `false`, e as dimensões mantiveram a orientação original.

| Viewport | Entrada/saída | Orientação preservada |
| --- | --- | --- |
| 1280×720 | passou | sim |
| 844×390 | passou | sim |
| 740×360 | passou | sim |
| 390×844 | passou | sim |

Capturas de tela após entrar em tela cheia:

- [1280×720](1280x720-fullscreen.webp)
- [844×390](844x390-fullscreen.webp)
- [740×360](740x360-fullscreen.webp)

`npm test`: 475 testes JavaScript e 75 testes Python passaram.
