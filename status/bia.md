# Bia — status
Atualizado em 29/11/2026 na branch `coordenacao`.

| Data | Tarefa | Estado | PR/commit | Pendência real / dependência |
|---|---|---|---|---|
| 29/11/2026 | A · tiers e bônus de evento; revisão | FEITO | PR #233 · `bia/tiers-eventos` · `36aac76` | Corrigi o bônus de Luz para multiplicar a cura total e propaguei `cadencia` salva até o combate; Halloween agora aparece como sazonal. `npm test`: 469 JS + 75 Python passaram. Simulador `--todos --lutas 80` atualizado no PR; chefe 1-10 ficou em 10,0% (base 5,3%), sem ajuste por escopo. PR atualizado e marcado “pronto para merge na lab”; aguarda decisão/merge do coordenador. |
| 29/11/2026 | B · layout do Refúgio em celular | EM ANDAMENTO | PR rascunho #235 · `bia/layout-refugio` · `cb55b80` | Prints antes/depois 390×844 no PR. `npm test`: 461 JS + 75 Python passaram. Checagem Chromium passou em 1280×720, 844×390, 740×360 e 390×844, sem colisões nem rolagem horizontal. Falta DIOH292 repetir/registrar E2E nas 3 resoluções e CI verde para tirar de rascunho. Servidor estático local retornou 404 em `/api/confusion-config`, fora do escopo de layout. |
| 29/11/2026 | B · botão de poção da Equipe | EM ANDAMENTO | PR rascunho #236 · `bia/layout-equipe` · `18d1c9d` | Prints antes/depois 390×844 no PR. `npm test`: 461 JS + 75 Python passaram. Playwright passou em 1280×720, 844×390, 740×360 e 390×844: 0 botões na Ficha, 3 na Equipe; poção consumida e XP 220→1.720. Falta DIOH292 repetir/registrar E2E nas 3 resoluções e CI verde para tirar de rascunho. |

## Dependências dos demais
- **DIOH292:** prioridade #231 (fix do Pages e teste das duas URLs, conforme `status/dioh292.md`). Depois, repetir e registrar E2E em 1280×720, 844×390 e 740×360 nos PRs #235 e #236. Bia não comenta “pronto para merge na lab” antes dos registros e checks verdes.
- **Luna:** após o fix do Pages, testar a lab em celular físico, retrato e paisagem; enviar somente falhas com print.
- **Coordenador:** avaliar e fazer o merge do #233 na lab; Bia não fará merge.

## Atualização do coordenador (29/11) — o que falta
- #233 mesclado na lab (f6b9ba6 e anteriores). Nada a fazer nele.
- Falta: marcar como pronto o #235 (Refúgio 390×844) e o #236 (poção da Equipe), após E2E nas 3 resoluções. Depois, o coordenador mescla.
- Abertos e sem dono definido: #221 (Passe mobile), #222 (recompensa diária mobile), #223 (tutorial interativo). Confirmar se estão para testar; se sim, E2E nas 3 resoluções e marcar como pronto.
- Não revisar as fachadas do GPT (#228, #229): já mescladas.
