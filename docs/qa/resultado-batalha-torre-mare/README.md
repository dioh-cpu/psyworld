# Evidência do resultado da Torre da Maré

E2E Playwright local (`tools/e2e_resultado_torre_mare.py`): save de convidado, quatro Oníricos na formação (Brasinha, Gotalume, Sementil e Ignavor), vitória no andar 1 da Torre da Maré.

| Viewport | Resultado | Destaque de dano | Recompensas no topo | Rolagem do painel |
|---|---|---|---|---|
| 1280×720 | PASS; 4 Oníricos listados | Gotalume: 330 | +9 XP por Onírico; +360 ouro | Conteúdo visível sem rolagem |
| 844×390 | PASS; 4 Oníricos listados | Gotalume: 330 | +9 XP por Onírico; +360 ouro | Cartões acessíveis rolando o painel |
| 740×360 | PASS; 4 Oníricos listados | Gotalume: 330 | +9 XP por Onírico; +360 ouro | Cartões acessíveis rolando o painel |

Nas três resoluções, o resultado lista os quatro membros e mostra dano diferente por unidade, os ícones de XP/ouro no topo e as recompensas em cartões quadrados. Os ícones de diamante, doce e essência carregaram no teste. O campo de dano conta HP efetivamente perdido e escudo absorvido, com limite pela vida restante; golpes anulados não entram.

`npm test`: 470 testes JavaScript e 75 testes Python passaram. Cada E2E retornou `passou: true`, com zero erros de página e zero respostas HTTP com erro. JSON detalhado por resolução: [1280×720](e2e-1280x720.json), [844×390](e2e-844x390.json), [740×360](e2e-740x360.json).

O branch `coordenacao` não contém `status/resultado_batalha.md`; este relatório no PR registra a entrega e os testes.

## Capturas

### 1280×720

![Resultado de batalha da Torre da Maré em 1280×720](torre-mare-1280x720-top.webp)

### 844×390

![Resultado da Torre da Maré no topo em 844×390](torre-mare-844x390-top.webp)

![Resultado da Torre da Maré rolado até recompensas em 844×390](torre-mare-844x390-bottom.webp)

### 740×360

![Resultado da Torre da Maré no topo em 740×360](torre-mare-740x360-top.webp)

![Resultado da Torre da Maré rolado até recompensas em 740×360](torre-mare-740x360-bottom.webp)
