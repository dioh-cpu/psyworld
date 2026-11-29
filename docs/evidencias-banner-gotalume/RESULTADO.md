# Retrato do Gotalume no Banner

Base da validação: `lab` `f6b9ba6c` · arte reaproveitada de `bia/retratos-oniricos` (`fb240b1`).

O Banner já usa `ARTE_DA_ESPECIE` para as cartas de resultado; esse catálogo aponta para `assets/confusion/interface/estrategia/reinos/existentes/vaelith/01-gotalume.png`. Este PR atualiza apenas esse PNG existente, que agora mostra o Gotalume na pose de quatro patas. O mesmo caminho atende a carta revelada e o card do elenco.

## E2E visual

Chromium local, sessão nova de convidado com Gotalume, um ticket e resultado épico determinístico. Em cada viewport, confirmei o nome `Gotalume`, carregamento do PNG (1536×864), e ausência de erro de console, erro de página ou resposta HTTP com falha.

| Viewport | Banner | Revelação | Resultado |
|---|---|---|---|
| 1280×720 | [print](1280x720-banner.webp) | [print](1280x720-revelacao.webp) | PASS |
| 844×390 | [print](844x390-banner.webp) | [print](844x390-revelacao.webp) | PASS |
| 740×360 | [print](740x360-banner.webp) | [print](740x360-revelacao.webp) | PASS |

`npm test`: 469 testes JavaScript + 75 Python PASS; 0 falhas.
