# GPT — status

Atualizado em 29/11/2026 na branch `coordenacao`.

| Data | Tarefa | Estado | PR/commit | Pendência real / dependência |
|---|---|---|---|---|
| 29/11/2026 | Saldo de diamantes e novas revelações consecutivas do Banner Halloween | FEITO | PR #241; commit `a91fba4d`; `npm test`: 469 JS + 75 Python PASS; E2E regressivo em 1280×720, 844×390 e 740×360 | Atualiza o HUD após gastos em diamantes e reseta as cartas ao iniciar um lote novo. Integrado na `lab` em `a241b19d`. |
| 29/11/2026 | Margem interna das molduras PNG de Calabouços e Relíquias | FEITO | PR #232; merge `44113aa8` na `lab`; `npm test`: 461 JS + 75 Python PASS | **DIOH292:** #234 (Calabouços) já foi mesclado; #237 (Relíquias) continua aberto e precisa ser atualizado para a `lab` atual e resolver conflito. Conferir os prints finais; pedir novo PNG ao GPT só se ainda houver colisão visual. |
| 29/11/2026 | Fachadas das 9 Torres Elementais, 9 Calabouços e ovo T3 de Halloween | FEITO | PR #228; merge `250bec94` na `lab` | Entregue. Bia registrou que não precisa revisar as fachadas. |
| 29/11/2026 | Fachadas das Torres Únicas Ascensão, Abismo e Eclipse | FEITO | PR #229; merge `f6b9ba6c` na `lab` | Entregue. Bia registrou que não precisa revisar as fachadas. |
| 29/11/2026 | Ícones de loot por raridade, doces de Halloween, ovos T1–T5 de Halloween e banners por cadência | FEITO | Arquivos conferidos na `lab` `f6b9ba6c`; T3 no #228 | Presentes em `feedback-rodada/icones-loot/`, `doces-individuais/`, `ovos-individuais/halloween/` e `eventos/banner-{halloween,mensal,quinzenal,semanal}.png`. Não duplicar. Integração no jogo é da UI. |
| 29/11/2026 | Arte do Passe Dinossauros (capa, brasão, avatares, molduras e ovo T5) | FEITO | PR #170; pacote presente na `lab` | Integração é da UI. Não criar arte de espécies sem pedido/aprovação do usuário. |
| 29/11/2026 | Auditoria visual das molduras em retrato e paisagem | FEITO | PR #230 aberto, relatório e prints publicados; comentário “pronto para merge na lab” já enviado | **Coordenador:** decidir merge ou fechamento, pois o #227 do DIOH292 também contém auditoria visual e já foi mesclado. GPT não precisa repetir a auditoria. |
| 29/11/2026 | Amostras de Campanha Mini e Relíquias/Gotalume em pé | BLOQUEADO | PRs #164 e #192 em rascunho contra `lab` | Aguardar aprovação visual explícita do usuário antes de expandir os lotes ou integrar. |

| 29/11/2026 | Atlas Onírico tipo Pokédex, aberto ao clicar no retrato do card | HANDOFF | Branch limpa `codex/atlas-oniricos`, criada sobre `lab` `f6b9ba6c`, worktree `/tmp/psyworld-atlas-oniricos`; sem alterações de código | Implementação não iniciada. Próximo agente deve conectar os cards de resultado do Banner Permanente/Halloween a uma ficha do Atlas com seleção direta da espécie. Reutilizar `confusion/web/species.js`, `regiao1-halloween-dados.js` e `regiao1-batalha-habilidades.js`. O `Codex Onírico` atual limita-se a abates e 12 espécies. |

## Dependências para a próxima rodada

- **DIOH292:** concluir o #237 sobre a `lab` atual e validar a moldura de Relíquias; as margens PNG do #232 já estão na `lab`.
- **Coordenador:** decidir o destino do PR #230 aberto.
- **Usuário:** aprovar ou pedir alterações nas amostras #164 e #192. Até lá, não expandir esses lotes.
- **Bia/UI:** integrar as artes já entregues quando couber na fila de telas; não há novos arquivos pendentes nas tarefas de artes desta rodada.

## Atualização (30/11)
- Sem animação. Animação é do usuário. Não criar sprite, folha ou animação de espécie sem pedido.
- Artes de posição de batalha: só depois da regra das posições fixas (Use 291) e do pedido do usuário.

## Passagem (30/11, do usuário)
- Toda arte pendente fica com você. O Use 291 vai pedir PNG pela pasta feedback-rodada/ quando precisar.
- Sem código.
