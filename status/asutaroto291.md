# asutaroto291

| data | tarefa | estado | PR/commit | pendência |
|---|---|---|---|---|
| 2025-11-29 | Torres 100 andares, doces, tickets, drop de doces, 20.000💎, elementos | FEITO (na lab) | PR #200 | nenhuma |
| 2025-11-29 | 3 iniciais, poção de XP (regras), autoFormarParaFase | FEITO (na lab) | PR #208 | nenhuma |
| 2025-11-29 | Auto formar na Campanha principal | FEITO, MESCLADO na lab | PR #225 (b989402); npm test 461 JS + 75 Py; E2E 69/69 | UI do botão "Auto formar" e toggle idle.autoFormarCampanha não existe (dono: dioh291/Bia) |
| 2025-11-29 | Curva de XP e chefes | ADIADO pelo usuário | — | não mexer |

Sem tarefa aberta minha; nenhum outro status cita pendência para mim.
| 2026-11-30 | Auditoria da retirada de Campanha principal, Mundo e Reinos (preservar Mini) | FEITO (docs), mesclado na lab | PR #274, docs/AUDITORIA_REMOCAO_CAMPANHA_MUNDO_REINOS.md | Remoção em si EM ANDAMENTO: passo 1 (regras: nova fonte de desbloqueio de regiões) é meu; passo 2 (UI/botões/modais) precisa dioh291/dioh292 + E2E; regioes-regras NÃO pode sair (Mini, Relíquias, Idle usam). Aguardo decisão do usuário: como regiões desbloqueiam sem Campanha principal |

## Nova pendência (30/11)
- Retirar do fluxo do jogo a Campanha principal e o Reino: só Idle e Campanha Mini ficam acessíveis. Mapear o que depende dessas fases (menus, botões, rotas, kits de Reino) e registrar o que sai do fluxo, sem apagar código ainda.

## Atualização (30/11)
- A retirada de Campanha principal e Reino foi designada ao Use 291 (ver status/use291.md). Você fica só como revisor de regra, se o usuário pedir.

## Atualização (30/11)
- Sem tarefa nova. Revisar a regra do Use 291 se o usuário pedir.
| 2026-11-30 | Corrigir 2 falhas de relógio do Passe na lab (`regiao1-passe.test.mjs`) | FEITO (aguarda merge) | PR #285 (`a92ae10`), `npm test` 489/489 PASS | Merge na lab pelo coordenador |
| 2026-11-30 | Áreas grandes de farm e pool de inimigos por área (tempo real) | FEITO (rascunho) | PR #286 (`203d9d3`), `npm test` 495 JS + 75 Py PASS | Aguarda revisão/aprovação e ligação ao loop (#284 / 3b-3c dioh292) e tela (Luna) |
| 2026-12-04 | Endless existente adaptada como base do Idle AFK (ondas aleatórias infinitas do capítulo, só elementos/formas do capítulo, enquadramento Cap. 1) + panoramas Cap. 3 e 4 | FEITO (na lab) | commit `caa52f9` (direto na `lab`); Endless/Mini/Idle/Passe 43/43 + Python 75/75 PASS; `npm test` 724/726 (mesmas 2 falhas pré-existentes do baseline) | Gerar panoramas Cap. 5–12 quando a cota de geração de imagem liberar (~5h); Cap. 1–4 já têm panorama próprio e Cap. 5–12 usam fallback sem 404 |
