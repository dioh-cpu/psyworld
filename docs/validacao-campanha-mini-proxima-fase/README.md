# Campanha Mini: avanço da próxima fase

## Reprodução e causa

Em Chromium local, concluí uma vitória real da fase 1-1 e cliquei em **Próxima fase**. No código da base, o resultado apenas definia `faseSelId` para 1-2 e chamava `renderMapa()`: o mapa aparecia com 1-2 selecionada, mas nenhuma batalha começava. O avanço automático de 3 segundos chamava o mesmo callback e tinha o mesmo resultado.

## Correção

O callback compartilhado agora atualiza o mapa para deixar 1-2 selecionada e inicia essa fase imediatamente. O botão e o timer de 3 segundos usam o mesmo caminho, então a fase seguinte abre uma única vez; o mapa permanece selecionado por baixo da batalha. O fluxo da Campanha Mini tem custo de energia zero na regra atual, e o E2E confere que o valor não muda no avanço.

## Validação

- `npm test`: **473 testes JavaScript aprovados, 0 falhas; 75 testes Python aprovados**.
- `PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw-browsers python3 tools/e2e_campanha_mini_proxima_fase.py`: **3/3 viewports aprovados**.
- Em cada viewport, o teste vence a fase 1-1 na batalha real, abre o resultado e confirma a batalha 1-2 ativa, 1-2 selecionada no mapa, resultado anterior fechado e nenhuma variação no saldo de energia.
- O botão foi testado em `1280×720` e `740×360`; o timer automático de 3 segundos, em `844×390`.
- Sem erros de console ou de página.

## Capturas

| Viewport | Resultado 1-1 | Batalha 1-2 iniciada |
| --- | --- | --- |
| 1280×720 | ![Resultado de 1-1 em 1280×720](1280x720-resultado-1-1.png) | ![Batalha 1-2 em 1280×720](1280x720-batalha-1-2.png) |
| 844×390 | ![Resultado de 1-1 em 844×390](844x390-resultado-1-1.png) | ![Batalha 1-2 em 844×390](844x390-batalha-1-2.png) |
| 740×360 | ![Resultado de 1-1 em 740×360](740x360-resultado-1-1.png) | ![Batalha 1-2 em 740×360](740x360-batalha-1-2.png) |
