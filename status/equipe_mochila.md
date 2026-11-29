# Equipe e Mochila — Codex

- 2026-11-29 · Validar filtros da branch `bia/equipe-filtros-fusao` (tier, elemento, classe, estrelas), 4 vagas e Ficha · FEITO · branch validada em `54e64b3d`; `npm test` 469 JS + 75 Python; E2E strict 21/21 em 1280×720, 844×390 e 740×360 · A integração permanece na branch da Bia.
- 2026-11-29 · Separar visualmente poções XP Domador/Onírico na Mochila sem duplicar estoque dos saves antigos · EM ANDAMENTO · PR #243, branch `codex/equipe-mochila-prioridade`, commit `6e4f58a8`; `npm test` 471 JS + 75 Python, teste dedicado 2/2; E2E strict 1280×720 21/21 e 844×390 21/21 · 740×360 interrompido durante o passo 06 por handoff/limite; PR não está pronto para merge.
- 2026-11-29 · Investigar timeout de abertura da Mochila no E2E · FEITO · PR #243 · Causa: referência a `esc()` não definida no módulo; substituída por escape local. Os E2Es completos em 1280×720 e 844×390 passaram e abriram a Mochila.
- 2026-11-29 · Fusão de estrelas e evolução sazonal com doces · BLOQUEADO / HANDOFF · Branch preparada `codex/fusao-estrelas-halloween`, limpa na base `origin/lab` · Não implementada nesta rodada conforme orientação de priorizar itens perto de concluir. Regras confirmadas no checkpoint do agente raiz; próximo agente deve usar as regras confirmadas e não inventar custos ausentes.

Pendências para handoff: completar E2E 740×360 e validar visualmente os cards com ícones distintos no PR #243; depois fechar Fusão sazonal/estrelas em branch/PR separado. Não houve merge nem deploy.
