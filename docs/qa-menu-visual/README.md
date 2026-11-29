# QA visual dos menus e integração de artes

Capturas feitas no navegador Chromium local após as alterações, cobrindo Calabouços, Relíquias, Equipe, Oníricos, Mochila e Halloween:

| Resolução | Evidências |
|---|---|
| 1280×720 | `1280x720-*.webp` |
| 844×390 | `844x390-*.webp` |
| 740×360 | `740x360-*.webp` |

Resultados medidos:

- As 18 imagens de elementos novas carregaram sem falhas nas telas de Calabouços e Relíquias.
- Os painéis de Calabouços, Relíquias, Mochila e Halloween receberam as molduras específicas; as abas e os botões mantêm o estilo próprio.
- As telas verificadas abriram nas três resoluções sem overflow horizontal do documento nem erros JavaScript.
- `tools/qa_ui_dioh293.py --min 4.5`, adaptado apenas para usar o Chromium disponível no ambiente: **24 painéis avaliados, 0 falhas de contraste**.
- `npm test`: **475 testes JavaScript e 75 testes Python passaram**.
