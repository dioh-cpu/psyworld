# Validação visual do Passe (#221)

| Viewport | Resultado | Cartões | Rolagem horizontal da página | Toque nas ações | Fundo |
|---|---|---:|---:|---:|---|
| 1280×720 | PASS | 50 | sem overflow | 44 px | `telas-v2/passe.webp` |
| 844×390 | PASS | 50 | sem overflow | 44 px | `telas-v2/mobile/passe.webp` |
| 740×360 | PASS | 50 | sem overflow | 44 px | `telas-v2/mobile/passe.webp` |

Fluxo verificado em Chromium: conta convidada → inicial Brasinha → Refúgio → Passe. Em cada tamanho, percorri as quatro faixas da trilha e confirmei o carregamento dos retratos de Tiranox, Tricerax, Veloxar e Pteronox e do ovo T5 sazonal. Não houve erro de console, falha de requisição ou resposta HTTP 4xx/5xx.

Suíte: `npm test` — 461 testes JavaScript e 75 testes Python, todos passando.

O pacote também inclui quatro molduras (`Coroa Primeva`, `Crista de Obsidiana`, `Asas de Âmbar` e `Samambaia Real`), mas os nomes e IDs delas ainda não correspondem às quatro molduras do catálogo atual do Passe (`Âmbar Fóssil`, `Ossada Antiga`, `Pegadas no Barro` e `Vulcão Adormecido`). Mantive essas artes sem associação nas cartas para não exibir um desenho como se fosse outra recompensa; a integração dessas molduras aguarda o mapeamento no catálogo.

## Capturas

- [1280×720](1280x720.png)
- [844×390](844x390.png)
- [740×360](740x360.png)

Os dados brutos do percurso estão em [resultados.json](resultados.json).
