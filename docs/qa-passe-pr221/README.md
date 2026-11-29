# Validação visual do Passe (#221)

| Viewport | Resultado | Cartões | Rolagem horizontal da página | Toque nas ações | Fundo |
|---|---|---:|---:|---:|---|
| 1280×720 | PASS | 50 | sem overflow | 44 px | `telas-v2/passe.webp` |
| 844×390 | PASS | 50 | sem overflow | 44 px | `telas-v2/mobile/passe.webp` |
| 740×360 | PASS | 50 | sem overflow | 44 px | `telas-v2/mobile/passe.webp` |

Fluxo verificado em Chromium: conta convidada → inicial Brasinha → Refúgio → Passe. Em cada tamanho, percorri as quatro faixas da trilha e confirmei o carregamento dos retratos de Tiranox, Tricerax, Veloxar e Pteronox e do ovo T5 sazonal. Não houve erro de console, falha de requisição ou resposta HTTP 4xx/5xx.

Suíte: `npm test` — 461 testes JavaScript e 75 testes Python, todos passando.

As quatro molduras Premium aparecem nas cartas com esta correspondência visual: `Asas de Âmbar` → `Âmbar Fóssil` (âmbar); `Coroa Primeva` → `Ossada Antiga` (crânio fóssil); `Samambaia Real` → `Pegadas no Barro` (samambaia e solo); `Crista de Obsidiana` → `Vulcão Adormecido` (obsidiana e magma). IDs e níveis das recompensas permanecem os definidos nas regras do Passe.

Após integrar os quatro mapeamentos, repeti o E2E nos três viewports. Todas as artes esperadas carregaram na faixa correta, com 50 cartões, ações de 44 px, sem overflow, erros de console, falhas de requisição ou respostas HTTP 4xx/5xx. Detalhes em [molduras-e2e.json](molduras-e2e.json).

## Capturas

- [1280×720](1280x720.png)
- [844×390](844x390.png)
- [740×360](740x360.png)
- [1280×720 — molduras Premium](1280x720-molduras.png)
- [844×390 — molduras Premium](844x390-molduras.png)
- [740×360 — molduras Premium](740x360-molduras.png)

Os dados brutos do percurso estão em [resultados.json](resultados.json).
