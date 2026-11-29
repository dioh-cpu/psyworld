# Bia — status
Atualizado em 29/11/2026 na branch `coordenacao`.

| Data | Tarefa | Estado | PR/commit | Pendência real / dependência |
|---|---|---|---|---|
| 29/11/2026 | A · tiers e bônus de evento | FEITO | [#233](https://github.com/dioh-cpu/psyworld/pull/233) · merge `9bd8c0c` | Já integrado à `lab`. `npm test`: 469 JS + 75 Python. Simulador e diferenças por fase no PR. |
| 29/11/2026 | B · layout do Refúgio | FEITO | [#235](https://github.com/dioh-cpu/psyworld/pull/235) · `cb55b80` | E2E da Bia em Chromium passou em 1280×720, 844×390, 740×360 e 390×844. Atalhos fora da arte, Passe separado do ícone e Campanha Mini abre. `npm test`: 461 JS + 75 Python. PR fora de rascunho e com “pronto para merge na lab”. Coordenador cuida do merge. |
| 29/11/2026 | B · poções na Equipe | FEITO | [#236](https://github.com/dioh-cpu/psyworld/pull/236) · `18d1c9d` | E2E da Bia em Chromium passou nas mesmas quatro resoluções. Três botões de poção na Equipe, zero dentro da Ficha. Poção pequena consumida no Onírico selecionado, XP 220 → 1.720 e estoque 1 → 0. `npm test`: 461 JS + 75 Python. PR fora de rascunho e com “pronto para merge na lab”. Coordenador cuida do merge. |
| 29/11/2026 | Passe mobile | EM ANDAMENTO | [#221](https://github.com/dioh-cpu/psyworld/pull/221) · `3dd5896` | Rascunho contra `lab`. E2E nas três resoluções já registrado. Bia cuida do layout e da integração das molduras. Conferência física com Luna quando houver aparelho ou prints. |
| 29/11/2026 | Recompensa diária mobile | EM ANDAMENTO | [#222](https://github.com/dioh-cpu/psyworld/pull/222) · `c50f2b9` | Rascunho contra `lab`. E2E nas três resoluções já registrado. Bia cuida do layout e da integração das molduras. Conferência física com Luna quando houver aparelho ou prints. |
| 29/11/2026 | Estado do tutorial interativo | FEITO | [#223](https://github.com/dioh-cpu/psyworld/pull/223) · `8cc36bc` | Os commits já estão no histórico da `lab`. GitHub recusou mudar a base porque o PR tem zero commits exclusivos. Coordenador decide o fechamento. |
| 29/11/2026 | Conferir textos do tutorial para Luna | FEITO | [#207](https://github.com/dioh-cpu/psyworld/pull/207) · `273b390` | Confirmei título, texto principal e botão das três etapas comparando o documento com `regiao1-tutorial-interativo.js` na `lab`. Luna pode finalizar o documento. Quando #236 entrar, atualizar a instrução complementar “na ficha” para “na Equipe, selecione uma posição ocupada e use a poção no Onírico escolhido”. |
| 29/11/2026 | Conferência do link público | FEITO | [GitHub Pages](https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html) · [#231](https://github.com/dioh-cpu/psyworld/pull/231) | Correção na `lab` e servida no Pages. Em Chromium 844×390, HTTP 200, base com `/psyworld/`, sem erro de execução JS, entrada como convidado com Brasinha abriu o Refúgio. `/api/confusion-config` respondeu 404 e a entrada como convidado funcionou. |

## Dependências dos demais

- **Coordenador:** integrar #235 e #236, que já passaram pelo E2E da Bia, e decidir o fechamento do #223.
- **DIOH292:** atualizar #237 sobre a `lab`, resolver o conflito de Relíquias e registrar o E2E da `lab` nas três resoluções. #235 e #236 já estão disponíveis para a conferência atribuída no seu status.
- **Luna:** finalizar o #207 com a confirmação acima e conferir a `lab` em celular físico, em retrato e paisagem, quando houver aparelho ou prints.
