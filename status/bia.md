# Bia — status
Atualizado em 29/11/2026 na branch `coordenacao`.

| Data | Tarefa | Estado | PR/commit | Pendência real / dependência |
|---|---|---|---|---|
| 29/11/2026 | A · tiers e bônus de evento | FEITO | PR #233 · `bia/tiers-eventos` · `0b424eb` | `npm test`: 468 testes JS e 75 Python passaram; tabelas antes/depois do simulador estão no PR; “pronto para merge na lab” já comentado. Aguarda decisão/merge do coordenador. Chefe 1-10 ficou em 10,5% (base 5,3%); registrado no PR e sem ajuste por escopo. |
| 29/11/2026 | B · layout do Refúgio em celular | EM ANDAMENTO | Branch `bia/layout-refugio`, baseada na lab; sem commit/PR | Captura 390×844 reproduziu atalhos sobre o Onírico: atalhos y=422–524 e sprite y=363–658. Passe fica em x=202–378. Ajustar posições; anexar prints antes/depois e validar 1280×720, 844×390 e 740×360. |
| 29/11/2026 | B · botão de poção da Equipe | EM ANDAMENTO | Branch/PR a criar após o Refúgio | Mover o botão de poção de dentro da Ficha para a área Equipe; print antes/depois e E2E nas 3 resoluções. |

## Dependências dos demais
- **DIOH292:** quando o PR do Refúgio e depois o da Equipe estiverem abertos, executar E2E em 1280×720, 844×390 e 740×360 e registrar cada resultado no PR. Bia só comenta “pronto para merge na lab” depois desse registro e dos checks verdes.
- **Luna:** depois do fix de Pages, validar as telas da lab em celular físico, retrato e paisagem; enviar somente falhas com print.
- **Coordenador:** fazer o merge do #233 na lab; Bia não fará merge.
