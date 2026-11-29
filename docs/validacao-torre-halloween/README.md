# Correção da Torre de Halloween

## Causa reproduzida

- O avanço automático fechava a tela atual e aguardava 600 ms antes de abrir o andar seguinte em `regiao1-halloween.js`. Nesse intervalo, o mapa do Refúgio aparecia atrás da arena.
- O indicador de batalha minimizada ficava no mesmo nível do HUD (`z-index: 9`) e recriava seu botão a cada atualização do combate. Em telas estreitas, o HUD ou os avisos podiam cobrir o indicador, e a atualização contínua tornava o botão difícil de tocar.

## Correção

- A Torre abre o andar seguinte no mesmo callback da vitória, sem espera intermediária nem quadro renderizado no Refúgio.
- O indicador de batalha fica acima dos menus e avisos. Seu botão permanece no DOM entre atualizações e a restauração reabre a arena e mantém o andar atual.

## Verificação

Revalidado após rebase sobre `lab` (`26d8e329`).

- `npm test`: 474 testes JavaScript e 75 testes Python aprovados; 0 falhas.
- `node --test confusion/web/teste-quarteirao/regiao1-halloween.test.mjs`: 15/15 aprovados.
- `PLAYWRIGHT_BROWSERS_PATH=/workspace/work/pw-browsers python3 tools/e2e_torre_halloween.py`: seis verificações aprovadas, sem erros de console ou página:
  - minimizar e restaurar a batalha;
  - vencer o andar 1 e entrar diretamente no andar 2, sem quadros com a arena oculta;
  - viewports `1280×720`, `844×390` e `740×360`.

As capturas foram feitas em navegador Chromium local com save de convidado. O save foi preparado para desbloquear a Torre; o nível da equipe foi elevado somente no percurso de avanço automático, para chegar ao andar 2 mais rápido.

| Resolução | Indicador minimizado | Batalha restaurada | Andar seguinte |
|---|---|---|---|
| 1280×720 | [PNG](1280x720-minimizada.png) | [PNG](1280x720-restaurada.png) | [PNG](1280x720-andar-2.png) |
| 844×390 | [PNG](844x390-minimizada.png) | [PNG](844x390-restaurada.png) | [PNG](844x390-andar-2.png) |
| 740×360 | [PNG](740x360-minimizada.png) | [PNG](740x360-restaurada.png) | [PNG](740x360-andar-2.png) |
