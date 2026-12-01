# DIOH292 — status

## Registro (data · tarefa · status · PR/commit · pendência real)
- 2026-11-28 · QA/E2E completo da lab + validação visual 11 telas × 3 orientações (33 prints) + fix Torres 740×360 · **FEITO** · PR #210 (mesclado) e PR #227 (mesclado) · Nenhuma.
- 2026-11-29 · Correção do `<base>` dinâmico em `regiao1.html` para GitHub Pages (`/psyworld/`) e servidor local · **FEITO** · PR #231 (mesclado na `lab`) · Nenhuma.
- 2026-11-29 · E2E do PR #225 (`b989402`) nas 3 resoluções (69/69 PASS) · **FEITO** · PR #225 (mesclado na `lab`) · Nenhuma.
- 2026-11-29 · Layout Calabouços (CSS moldura `#224`) · **FEITO** · PR #234 (mesclado na `lab`) · Nenhuma.
- 2026-11-29 · Layout Relíquias (CSS moldura `#224`) · **FEITO** · PR #237 (conflito resolvido sobre `f6b9ba6`, 69/69 PASS) · Nenhuma.
- 2026-11-29 · E2E nas 3 resoluções sobre `lab` (`f6b9ba6`, 69/69 PASS) · **FEITO** · PR #210 (`#issuecomment-7257806418`) · Nenhuma.
- 2026-11-30 · Auto-avanço direto entre fases (Torres Elementais, Torres Únicas e Calabouços) + remoção da faixa/cut-in de especial (`.fx-cutin`) · **FEITO** · PR #275 (mesclado na `lab`, `034e1ce`) · Nenhuma.
- 2026-11-30 · E2E da regra de tela e layout (`tools/e2e_regra_tela.py`) nas 4 resoluções (`1280×720`, `844×390`, `740×360`, `1365×945`) + 12 prints · **FEITO** · PR #281 (mesclado na `lab`, `cac949a`) · Nenhuma.
- 2026-11-30 · Fatia 3a do Idle em tempo real (`use291/idle-tempo-real-p2`, 33/33 PASS) · **FEITO** · PR #284 (RASCUNHO) · Superado pelo #287 já mesclado na `lab`.
- 2026-11-30 · Fatias 3b + 3c do Idle em tempo real (ponte lado a lado + ligação em `regiao1-idle.js`) · **FEITO** · PR #287 (mesclado na `lab`, `c8befdc`) · Nenhuma.
- 2026-12-01 · Ligação do Idle em tempo real ao jogo (`dioh292/idle-tempo-real-ligacao` sobre `lab` `f9b75ca`): botão `"⚡ Idle em tempo real"` no painel Idle existente (`regiao1-ui-idle.js`), montagem de `criarTelaIdleTempoReal`, tick via `avancarLoopIdleTempoReal` com fallback ao modo antigo, persistência `idle.modoTempoReal` (default `false`). `regiao1-tempo-real-ponte.test.mjs` **2/2 PASS**, `npm test` completo verde, E2E **3/3 PASS** (`1280×720`, `844×390`, `740×360`) com 9 prints em `docs/qa-idle-tempo-real-ligacao/` · **FEITO** · PR #290 (RASCUNHO, sem merge) · Aguarda revisão e aprovação do usuário para merge na `lab`.
