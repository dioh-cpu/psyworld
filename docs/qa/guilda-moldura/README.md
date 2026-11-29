# Guilda: legibilidade dos contratos

Corrige o visual dos painéis retangulares de contratos na Guilda. Remove a moldura ornamental que encostava e competia com textos; aplica borda dourada simples ao contêiner, fundo escuro mais uniforme, títulos e corpo com contraste e espaçamento maiores. Durante a tela da Guilda, reposiciona o botão global de tela cheia na faixa superior para não cobrir texto dos cartões.

## Capturas

| Tela | Antes | Depois |
|---|---|---|
| Retrato, 390×844 | ![Antes retrato](before-390x844.png) | ![Depois retrato](after/after-390x844.png) |
| Paisagem, 844×390 | ![Antes paisagem](before-844x390.png) | ![Depois paisagem](after/after-844x390.png) |

## E2E

`python3 tools/e2e_guilda_moldura.py --viewport <resolução> --out docs/qa/guilda-moldura/after --result docs/qa/guilda-moldura/after/<resolução>.json --label after`

| Viewport | Resultado |
|---|---|
| 1280×720 | PASS |
| 844×390 | PASS |
| 740×360 | PASS |
| 390×844 | PASS |

Os relatórios JSON e screenshots de cada resolução estão em `after/`. Verificado: cartões dentro da largura visível, botão de tela cheia sem sobreposição com títulos/parágrafos e sem erros de página ou HTTP.

## Suíte

`npm test`: 475 testes JavaScript passaram; 75 testes Python passaram.
