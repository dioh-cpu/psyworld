# Campanha Mini: botão Auto

Base testada: `origin/lab` em `26d8e329f058a89c891cd280ddbdc8b8b4c07de5`.

## Repro e causa

Reproduzido localmente na batalha Campanha Mini 1-1: o primeiro toque desligava Auto; durante a atualização do combate, o toque seguinte falhava porque o botão havia sido removido do DOM (`element was detached from the DOM`).

`desenharTopo()` em `regiao1-batalha-tela.js` reescrevia todo o `innerHTML` de `.tb-btns` a cada atualização. Isso substituía o botão Auto enquanto a batalha avançava. O problema estava no renderizador compartilhado da batalha; não depende de regras externas.

## Correção

Os botões de velocidade e Auto agora permanecem no DOM entre renderizações. O renderizador atualiza texto, classe e controles adicionais em seus próprios nós, recriando o conjunto somente se a estrutura estiver ausente.

## Validação

- `npm test`: **473 testes JavaScript aprovados, 0 falhas; 75 testes Python aprovados**.
- `PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw-browsers python3 tools/e2e_campanha_mini_auto.py`: **3/3 viewports aprovados**. Em cada tamanho, o teste inicia Campanha Mini 1-1, pausa Auto, confirma a identidade do botão após atualizações de turno, reativa Auto e confirma avanço da batalha, sem erros de console ou de página.
- Viewports: `1280×720`, `844×390`, `740×360`.

## Capturas

| Viewport | Auto ligado | Auto reativado |
| --- | --- | --- |
| 1280×720 | ![Auto ligado, 1280×720](1280x720-auto-ativo.png) | ![Auto reativado, 1280×720](1280x720-auto-reativado.png) |
| 844×390 | ![Auto ligado, 844×390](844x390-auto-ativo.png) | ![Auto reativado, 844×390](844x390-auto-reativado.png) |
| 740×360 | ![Auto ligado, 740×360](740x360-auto-ativo.png) | ![Auto reativado, 740×360](740x360-auto-reativado.png) |
