# Batalha responsiva — evidência visual

Base: `origin/lab` (`26d8e329`). Teste local com Playwright e Chromium `/usr/bin/chromium` 156; abriu a batalha como convidado com quatro aliados e três inimigos.

## Alteração

- O topo agora reserva colunas independentes para título, fila de turnos e controles. Em retrato, a fila desce para uma segunda linha.
- No retrato estreito, as ações usam três colunas em duas linhas, com 121 px por botão em 390×844 (antes: 50–70 px). O Onírico ativo fica numa linha compacta acima delas.
- Apenas CSS; sem mudança em lógica, imagens ou PNGs.

## Validação

| Viewport | Antes | Depois |
| --- | --- | --- |
| 390×844 | Título e fila de turnos sobrepostos; ações comprimidas em 50–70 px | Topo em duas linhas; cinco ações em 3×2, 121×54 px |
| 844×390 | Elementos do topo ocupavam a mesma faixa | Título, fila e controles em colunas distintas; ações permanecem legíveis |
| 1280×720 | Fila de turnos sobrepunha a área do título | Topo separado; tamanhos das ações preservados |
| 740×360 | Elementos do topo ocupavam a mesma faixa | Topo separado; formação inteira visível |

Nos quatro viewports: sete sprites, cinco ações visíveis, sem overflow, erros de console ou respostas HTTP com falha. Conferência visual dos prints: aliados e inimigos permanecem dentro da arena; no 740×360 a menor margem horizontal observada de uma imagem foi 3 px, sem corte. O layout de campo e os tamanhos das ações em paisagem foram mantidos.

`npm test`: 473 testes JavaScript aprovados; 75 testes Python aprovados; zero falhas.

## Prints

- Antes: [`390×844`](antes/390x844.png), [`844×390`](antes/844x390.png), [`1280×720`](antes/1280x720.png), [`740×360`](antes/740x360.png)
- Depois: [`390×844`](depois/390x844.png), [`844×390`](depois/844x390.png), [`1280×720`](depois/1280x720.png), [`740×360`](depois/740x360.png)
- Métricas estruturadas: [`antes/metricas.json`](antes/metricas.json), [`depois/metricas.json`](depois/metricas.json)
