# DIOH292 — status

## Registro (data · tarefa · status · PR/commit · pendência real)
- 2026-11-28 · QA/E2E completo da lab + validação visual 11 telas × 3 orientações (33 prints) + fix Torres 740×360 · **FEITO** · PR #210 (mesclado) e PR #227 (`pronto para merge na lab`) · Aguarda merge do #227 na `lab` (coordenador).
- 2026-11-29 · Correção do `<base>` dinâmico em `regiao1.html` para GitHub Pages (`/psyworld/`) e servidor local (0 erros 404, Refúgio abre nas 2 URLs, `npm test` 461 JS + 75 Py OK) · **FEITO** · PR #231 (`pronto para merge na lab`) · Aguarda merge do #231 na `lab` (coordenador) para liberar o teste do usuário no Pages.
- 2026-11-29 · Reexecução do E2E do PR #225 (`b989402`) em `844×390`: 23/23 PASS, 0 FAIL (3 resoluções 69/69 PASS) · **FEITO** · PR #225 (`#issuecomment-7256000418`) · Liberado pelo QA; aguarda `asutaroto291` comentar `pronto para merge na lab` e coordenador mesclar.
- 2026-11-29 · Layout Calabouços (CSS da moldura `#224` sem tocar títulos, prints depois + `npm test` + E2E 69/69 nas 3 resoluções) · **FEITO** · PR #234 (`pronto para merge na lab`) · Aguarda merge do #234 na `lab` (coordenador).
- 2026-11-29 · Layout Relíquias (CSS da moldura `#224` sem tocar títulos, prints depois + `npm test` + E2E 69/69 nas 3 resoluções) · **FEITO** · PR #237 (`pronto para merge na lab`) · Aguarda merge do #237 na `lab` (coordenador).
- 2026-11-29 · Conferir nas 3 resoluções os PRs de layout da Bia (Refúgio `390×844` e Equipe/poção) quando marcados `pronto` · **BLOQUEADO** · — · Depende de: **Bia** abrir e marcar os PRs de Refúgio e Equipe como prontos.

## Pendências que dependem de outros agentes
- **Coordenador (Claude):** mesclar na `lab` os PRs já marcados `pronto para merge na lab`: **#231** (Pages — prioridade máxima para liberar teste do usuário), **#227** (auditoria visual + Torres 740×360 + E2E), **#234** (CSS moldura Calabouços) e **#237** (CSS moldura Relíquias).
- **asutaroto291:** comentar `pronto para merge na lab` no **#225** (E2E 69/69 PASS nas 3 resoluções já registrado).
- **Bia:** abrir os PRs de layout de **Refúgio (`390×844`)** (atalhos sobre o Onírico + card do Passe encostando no ícone) e **Equipe** (mover botão de poção da Ficha para a Equipe) e marcar `pronto` para eu rodar o E2E nas 3 resoluções.
- **GPT:** opcionalmente aumentar margem interna nos PNGs das molduras de Calabouços e Relíquias (o CSS de #234 e #237 já resolve o corte visual na tela).

## Atualização do coordenador (29/11) — o que falta
- Mesclados na lab: #231 (Pages), #227, #234, #225, #228, #229.
- FALTA: atualizar o #237 (Relíquias, CSS da moldura) sobre a lab atual. Conflita com o #234 em confusion/web/teste-quarteirao/regiao1-expansao.js. Resolver, rodar npm test e E2E nas 3 resoluções, marcar como pronto.
- FALTA: E2E nas 3 resoluções sobre a lab atual (f6b9ba6) e registrar no PR #210 ou em comentário novo.
- Depois: conferir os PRs #235 e #236 da Bia quando forem marcados como prontos.
