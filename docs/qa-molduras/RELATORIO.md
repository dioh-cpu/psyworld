# Molduras de Invocação e Torres — E2E visual

Executado localmente com Playwright + Chromium 156, carregando `confusion/web/teste-quarteirao/regiao1.html` no servidor estático do repositório. O percurso abriu Invocação, mudou para Torres, selecionou o filtro Água e abriu a aba sazonal Quinzenal.

| Resolução | Invocação | Torres: filtro Água | Torres: Quinzenal | Console/JS | HTTP ≥400 | Cabeçalho sobreposto | Overflow horizontal |
|---|---|---|---|---:|---:|---|---|
| 1280×720 | PASS | PASS | PASS | 0 erros | 0 | Não | Não |
| 844×390 | PASS | PASS | PASS | 0 erros | 0 | Não | Não |
| 740×360 | PASS | PASS | PASS | 0 erros | 0 | Não | Não |

Nos três tamanhos, a moldura `moldura-invocacao.png` apareceu no palco e no elenco; `moldura-torres.png` apareceu nos painéis, no filtro elemental e nas subabas. Os botões de invocar ×1/×10 e o filtro Água foram encontrados; os recursos de moldura retornaram HTTP 200. O E2E também confirmou que o botão de retorno interno redundante fica oculto e não se sobrepõe ao grupo de moedas/“Ver Capa”.

`npm test`: 469 testes JavaScript e 75 testes Python passaram.

## Capturas

### 1280×720

- [Invocação](1280x720-invocacao.webp)
- [Torres Elementais — filtro Água](1280x720-torres-elementais.webp)
- [Torres — aba Quinzenal](1280x720-torres-quinzenal.webp)

### 844×390

- [Invocação](844x390-invocacao.webp)
- [Torres Elementais — filtro Água](844x390-torres-elementais.webp)
- [Torres — aba Quinzenal](844x390-torres-quinzenal.webp)

### 740×360

- [Invocação](740x360-invocacao.webp)
- [Torres Elementais — filtro Água](740x360-torres-elementais.webp)
- [Torres — aba Quinzenal](740x360-torres-quinzenal.webp)

Resultado estruturado: [RESULTADOS.json](RESULTADOS.json).
