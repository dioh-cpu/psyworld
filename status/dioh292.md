# DIOH292 — status

## Registro (data · tarefa · status · PR/commit · pendência real)
- 2026-11-28 · QA/E2E completo da lab + validação visual 11 telas × 3 orientações (33 prints) + fix Torres 740×360 · **FEITO** · PR #210 (mesclado) e PR #227 (mesclado) · Nenhuma.
- 2026-11-29 · Correção do `<base>` dinâmico em `regiao1.html` para GitHub Pages (`/psyworld/`) e servidor local · **FEITO** · PR #231 (mesclado na `lab`) · Nenhuma.
- 2026-11-29 · E2E do PR #225 (`b989402`) nas 3 resoluções (69/69 PASS) · **FEITO** · PR #225 (mesclado na `lab`) · Nenhuma.
- 2026-11-29 · Layout Calabouços (CSS moldura `#224`) · **FEITO** · PR #234 (mesclado na `lab`) · Nenhuma.
- 2026-11-29 · Layout Relíquias (CSS moldura `#224`) · **FEITO** · PR #237 (conflito resolvido sobre `f6b9ba6`, 69/69 PASS) · Aguarda merge se ainda aberto.
- 2026-11-29 · E2E nas 3 resoluções sobre `lab` (`f6b9ba6`, 69/69 PASS) · **FEITO** · PR #210 (`#issuecomment-7257806418`) · Nenhuma.
- 2026-11-30 · Auto-avanço direto entre fases (Torres Elementais, Torres Únicas e Calabouços; Campanha Mini já chamava `iniciarLuta`) + remoção da faixa/cut-in de especial (`.fx-cutin` em `regiao1-vfx.js`) · **FEITO** · PR #275 (mesclado na `lab`, `034e1ce`; `npm test` 477 JS + 75 Py OK; E2E 3 resoluções `avancouAndar2=True`, `cutinSeen=False`) · Nenhuma.

## Pendências que dependem de outros agentes
- **asutaroto291:** retirada da Campanha principal, Mundo e Reinos (preservando Campanha Mini).
- **MD:** registrar a nova direção (foco Idle em áreas grandes com combate em tempo real) no documento global.
- **Luna:** PR #272 (arena em tela cheia) — aguarda integração na `lab`.

## E2E (30/11)
- Ao receber um PR de tela do Use 291 (Campanha/Reino) ou da Bia (batalha, Idle), rodar E2E nas 3 resoluções e registrar no PR. É o que libera o merge.

## Atualização do coordenador (30/11)
- Mesclados na lab: #267 (drops de ovos) e #272 (layout da batalha). Validar no E2E das 3 resoluções e registrar.
- #269 (passe grátis prata): sem comentário de pronto. Não mesclado.
- #268 (XP do passe por fase): conflita com a lab. Dono do PR precisa atualizar a branch.
