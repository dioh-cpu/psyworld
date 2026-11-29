# Status — validacao_ui

2026-11-29 · Validação combinada de arena, HUD, tela cheia, Refúgio (#235) e Equipe (#236) — **FEITO, com defeito visual/acionável registrado** · PRs #235 e #236 seguem abertos; QA executado localmente na branch `codex/ui-validacao-prioridade` (`e9b8a4f2`), sem PR de QA ou alteração de código · Pendência real: em 390×844, o `#exp-nav` intercepta o centro do botão de recolher o minilog; a borda esquerda ainda responde. Próximo agente deve ajustar a sobreposição e validar o portrait.

## Evidência verificada

- Snapshot local: `origin/lab` `f6b9ba6c` com as branches `bia/batalha-retrato` (`2b9ceebe`), `bia/hud-sem-sobreposicao` (`761f149e`), `bia/tela-cheia-global` (`38482825`), `bia/layout-refugio` e `bia/layout-equipe` integradas só para QA.
- `tools/e2e_jogador_novo.py --strict-quality`: 1280×720 **23/23 PASS**; 844×390 **23/23 PASS**. A primeira execução concorrente de 740×360 teve 22/23 por boot de 2.528 ms; execução isolada posterior: **23/23 PASS**, boot 749 ms, Refúgio +478 ms.
- Em 390×844, QA direcionada encerrou com exit 0 e 0 erros de página. Refúgio e Equipe foram capturados; Equipe mostrou 3 ações de poção fora da Ficha, uso de poção XP pequena de XP 220→1720 e estoque 1→0.
- Na Torre da Maré (andar 1), havia 4 aliados, nenhuma unidade/HUD fora do viewport. Tela cheia ativou e desativou corretamente.
- Minilog portrait: aberto e recolhido confirmados. Hit-test no centro do toggle (`x≈197`) retorna `#exp-nav`; clicando 2 px a partir da borda esquerda alterna o estado. A sobreposição é reproduzível e precisa de correção.

## Arquivos de QA locais

- E2E isolado 740×360: `/tmp/ui-prioridade-740-isolado.log` e `/tmp/ui-prioridade-740-isolado.json`.
- E2E combinado inicial: `/tmp/ui-prioridade-combinada-e2e.log`.
- QA portrait: `/tmp/qa_ui_arena_hud_390_final.log`.
- Capturas: `/tmp/ui-arena-hud-shots/` (`390x844-refugio-quatro.png`, `390x844-equipe-pocao.png`, `390x844-minilog-aberto.png`, `390x844-minilog-recolhido.png`, `390x844-torre-mare-arena.png`; capturas landscape 1280×720, 844×390 e 740×360 na mesma pasta).

Não foi iniciada a escala do Banner Permanente; a tarefa foi retirada desta rodada pela orientação do usuário.
