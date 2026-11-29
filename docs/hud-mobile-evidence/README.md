# HUD do mapa em mobile

E2E local reproduzível: `python3 tools/e2e_hud_mobile.py`.

Resultado na branch `bia/hud-sem-sobreposicao` baseada na `lab` `c4059fd`:

| Viewport | Log aberto | Log recolhido | Capturas |
|---|---|---|---|
| 1280×720 | Sem sobreposição/overflow | Sem sobreposição/overflow | [aberto](1280x720-hud-expanded.png) · [recolhido](1280x720-hud-collapsed.png) |
| 844×390 | Sem sobreposição/overflow | Sem sobreposição/overflow | [aberto](844x390-hud-expanded.png) · [recolhido](844x390-hud-collapsed.png) |
| 740×360 | Sem sobreposição/overflow | Sem sobreposição/overflow | [aberto](740x360-hud-expanded.png) · [recolhido](740x360-hud-collapsed.png) |
| 390×844 | Sem sobreposição/overflow | Sem sobreposição/overflow | [aberto](390x844-hud-expanded.png) · [recolhido](390x844-hud-collapsed.png) |

O teste compara os retângulos da HUD superior, faixa de missão, buffs, atalhos, minilog e controles. Também verifica `scrollWidth` do documento. Em retrato, aplica `body.ignorar-giro` para inspecionar o mapa; o fluxo de rotação/tela cheia não faz parte deste teste.

`npm test` após o rebase: 475 testes JavaScript e 75 Python passaram. E2E executado após o rebase em `c4059fd` nos quatro viewports da tabela.
