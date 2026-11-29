# Bia — status
Atualizado em 29/11/2026 na branch `coordenacao`.

| Data | Tarefa | Estado | PR/commit | Pendência real / dependência |
|---|---|---|---|---|
| 29/11/2026 | A · tiers e bônus de evento | FEITO | PR #233 · `bia/tiers-eventos` · `0b424eb` | `npm test`: 468 testes JS e 75 Python passaram; tabelas antes/depois do simulador estão no PR; “pronto para merge na lab” já comentado. Aguarda decisão/merge do coordenador. Chefe 1-10 ficou em 10,5% (base 5,3%); registrado no PR e sem ajuste por escopo. |
| 29/11/2026 | B · layout do Refúgio em celular | EM ANDAMENTO | PR rascunho #235 · `bia/layout-refugio` · `cb55b80` | Prints antes/depois 390×844 no PR. `npm test`: 461 JS + 75 Python passaram. Checagem de layout em Chromium passou em 1280×720, 844×390, 740×360 e 390×844, sem colisões nem rolagem horizontal. Para tirar de rascunho, falta DIOH292 repetir/registrar E2E nas 3 resoluções e CI verde. Local estático retornou 404 em `/api/confusion-config`, endpoint fora do layout/escopo. |
| 29/11/2026 | B · botão de poção da Equipe | EM ANDAMENTO | Branch/PR a criar após o Refúgio | Mover o botão de poção de dentro da Ficha para a área Equipe; print antes/depois e E2E nas 3 resoluções. |

## Dependências dos demais
- **DIOH292:** repetir e registrar E2E em 1280×720, 844×390 e 740×360 no #235 quando aberto; fazer o mesmo quando o PR da Equipe estiver aberto. Bia não comenta “pronto para merge na lab” antes desses registros e dos checks verdes.
- **Luna:** depois do fix de Pages, validar as telas da lab em celular físico, retrato e paisagem; enviar somente falhas com print.
- **Coordenador:** fazer o merge do #233 na lab; Bia não fará merge.
