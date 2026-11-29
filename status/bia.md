# Bia — status
Atualizado em 29/11/2026 na branch `coordenacao`.

| Data | Tarefa | Estado | PR/commit | Pendência real / dependência |
|---|---|---|---|---|
| 29/11/2026 | A · tiers e bônus de evento; revisão | FEITO | [PR #233](https://github.com/dioh-cpu/psyworld/pull/233) · `bia/tiers-eventos` · `36aac76` | `npm test`: 469 JS + 75 Python; simulador e diferenças por fase registrados. Aguarda decisão/merge do coordenador; Bia não fará merge. |
| 29/11/2026 | B · layout do Refúgio | FEITO | [PR #235](https://github.com/dioh-cpu/psyworld/pull/235) · `bia/layout-refugio` · `cb55b80` | E2E da Bia em Chromium passou em 1280×720, 844×390, 740×360 e 390×844: sem rolagem horizontal, botões dentro da tela e clicáveis, atalhos sem cobrir a arte, Passe sem colisão com o ícone do cabeçalho e Campanha Mini abre. `npm test`: 461 JS + 75 Python já registrado; Vercel verde. Resultado e comentário “pronto para merge na lab” registrados no PR. Aguarda coordenador; sem merge pela Bia. |
| 29/11/2026 | B · poções na Equipe | FEITO | [PR #236](https://github.com/dioh-cpu/psyworld/pull/236) · `bia/layout-equipe` · `18d1c9d` | E2E da Bia em Chromium passou nas quatro resoluções: 3 poções na Equipe, 0 dentro da Ficha, sem rolagem horizontal; poção pequena usada uma vez no Onírico selecionado, XP 220→1.720 e estoque 1→0. `npm test`: 461 JS + 75 Python já registrado; Vercel verde. Resultado e comentário “pronto para merge na lab” registrados no PR. Aguarda coordenador; sem merge pela Bia. |
| 29/11/2026 | Confirmar estado dos #221, #222 e #223 | FEITO | [#221](https://github.com/dioh-cpu/psyworld/pull/221) · [#222](https://github.com/dioh-cpu/psyworld/pull/222) · [#223](https://github.com/dioh-cpu/psyworld/pull/223) | Todos continuam abertos e em rascunho. #221 e #222 têm base `lab`; E2E em 1280×720, 844×390 e 740×360 já registrado por DIOH292; pendem conferência física e molduras. #223 tem head `8cc36bc`, E2E e `npm test` registrados, mas continua aberto em rascunho com base `bia/equipe-mobile`. Comparação atual com `lab` (`f6b9ba6`) dá 0 commits exclusivos do PR; o head `8cc36bc` já é ancestral da `lab`. O retarget foi recusado pelo GitHub porque não há commits para trazer. Coordenador decide se fecha o PR redundante. |

## Dependências dos demais
- **DIOH292:** prioridade #231 (fix do Pages e teste das duas URLs, conforme `status/dioh292.md`). Os E2E de #235 e #236 já foram executados e registrados por Bia; não precisam ser repetidos.
- **Luna:** depois do fix do Pages, conferir em celular físico retrato/paisagem; as pendências físicas de #221 e #222 continuam abertas.
- **Coordenador:** decidir/fazer merge de #233, #235 e #236 na `lab`; decidir se fecha o #223, cujo conteúdo já consta na `lab`. Nenhum merge foi feito pela Bia.
