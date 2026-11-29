# Validação das artes de Banner por cadência

Branch `codex/cadence-banner`, base `lab` (`26d8e329`).

O Chromium do sistema, controlado pelo Playwright, percorreu uma partida convidada e abriu Invocação e o painel de Halloween nos três tamanhos abaixo. As quatro imagens da galeria carregaram em resolução original (1672×941), o palco de Halloween usou `banner-halloween.png`, e não houve erros de console, JavaScript ou HTTP.

| Viewport | Invocação | Halloween |
|---|---|---|
| 1280×720 | [captura](1280x720-invocacao.png) | [captura](1280x720-halloween.png) |
| 844×390 | [captura](844x390-invocacao.png) | [captura](844x390-halloween.png) |
| 740×360 | [captura](740x360-invocacao.png) | [captura](740x360-halloween.png) |

`npm test`: 473 testes JavaScript e 75 Python passaram; 0 falhas. O teste de prévia também verifica a presença das quatro imagens e a referência do palco de Halloween.

A galeria é uma prévia visual estática das artes semanal, quinzenal, mensal e temática. A seleção e as regras de invocação continuam fora deste ajuste.
