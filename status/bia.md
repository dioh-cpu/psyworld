# Bia — status
Atualizado em 29/11/2026 na branch `coordenacao`.

| Data | Tarefa | Estado | PR/commit | Pendência real / dependência |
|---|---|---|---|---|
| 29/11/2026 | A · tiers e bônus de evento | FEITO | [#233](https://github.com/dioh-cpu/psyworld/pull/233) · merge `9bd8c0c` | Já integrado à `lab`. `npm test`: 469 JS + 75 Python. Simulador e diferenças por fase no PR. |
| 29/11/2026 | B · layout do Refúgio e porte da equipe | FEITO | [#235](https://github.com/dioh-cpu/psyworld/pull/235) · `d392bc6` | Revisão enviada com formação de quatro em duas filas em retrato e posições preservadas em paisagem. Silhueta e porte ajustados. E2E em cinco resoluções e `npm test` 461 JS + 75 Python. Prints no PR. Aguarda coordenador. |
| 29/11/2026 | B · poções na Equipe | FEITO | [#236](https://github.com/dioh-cpu/psyworld/pull/236) · `18d1c9d` | E2E da Bia em Chromium passou nas mesmas quatro resoluções. Três botões de poção na Equipe, zero dentro da Ficha. Poção pequena consumida no Onírico selecionado, XP 220 → 1.720 e estoque 1 → 0. `npm test`: 461 JS + 75 Python. PR fora de rascunho e com “pronto para merge na lab”. Coordenador cuida do merge. |
| 29/11/2026 | Passe mobile | EM ANDAMENTO | [#221](https://github.com/dioh-cpu/psyworld/pull/221) · `3dd5896` | Rascunho contra `lab`. E2E nas três resoluções já registrado. Bia cuida do layout e da integração das molduras. Conferência física com Luna quando houver aparelho ou prints. |
| 29/11/2026 | Recompensa diária mobile | EM ANDAMENTO | [#222](https://github.com/dioh-cpu/psyworld/pull/222) · `c50f2b9` | Rascunho contra `lab`. E2E nas três resoluções já registrado. Bia cuida do layout e da integração das molduras. Conferência física com Luna quando houver aparelho ou prints. |
| 29/11/2026 | Estado do tutorial interativo | FEITO | [#223](https://github.com/dioh-cpu/psyworld/pull/223) · `8cc36bc` | Os commits já estão no histórico da `lab`. GitHub recusou mudar a base porque o PR tem zero commits exclusivos. Coordenador decide o fechamento. |
| 29/11/2026 | Conferir textos do tutorial para Luna | FEITO | [#207](https://github.com/dioh-cpu/psyworld/pull/207) · `273b390` | Confirmei título, texto principal e botão das três etapas comparando o documento com `regiao1-tutorial-interativo.js` na `lab`. Luna pode finalizar o documento. Quando #236 entrar, atualizar a instrução complementar “na ficha” para “na Equipe, selecione uma posição ocupada e use a poção no Onírico escolhido”. |
| 29/11/2026 | Conferência do link público | FEITO | [GitHub Pages](https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html) · [#231](https://github.com/dioh-cpu/psyworld/pull/231) | Correção na `lab` e servida no Pages. Em Chromium 844×390, HTTP 200, base com `/psyworld/`, sem erro de execução JS, entrada como convidado com Brasinha abriu o Refúgio. `/api/confusion-config` respondeu 404 e a entrada como convidado funcionou. |

| 29/11/2026 | Entrada e tutorial visível | FEITO | [#238](https://github.com/dioh-cpu/psyworld/pull/238) · `a046519` | Commit enviado. Sempre abre o Refúgio no fim da entrada e no recarregamento. A invocação de 10 fica visível ao rolar. A Campanha Mini indica 1-1. E2E em 1280×720, 844×390, 740×360, 390×844 e 360×740 com save convidado. `npm test` 469 JS + 75 Python. PR aberto contra `lab`. Coordenador integra. |
| 29/11/2026 | Abyssar com capa no Banner de Halloween | EM ANDAMENTO | `bia/halloween-abyssar` (workspace) | Palco já aponta para `03-capa.png` e dá mais espaço ao T5 nas duas orientações. Validar visual, registrar, enviar branch e abrir PR. |
| 29/11/2026 | Revelação do banner nas duas orientações | EM ANDAMENTO | `bia/revelacao-retrato` (workspace) | Grade já calcula o maior tamanho que cabe e responde à rotação. Validar lote de dez cartas e Continuar em retrato e paisagem. Enviar branch e abrir PR. |
| 29/11/2026 | HUD da Campanha principal sem cobrir o minilog | EM ANDAMENTO | `bia/hud-sem-sobreposicao` (workspace) | Rodapé já separa log, atalhos e controles em grade. Conferir log aberto, recolhido e botões nas duas orientações. Enviar branch e abrir PR. |
| 29/11/2026 | Molduras novas do GPT nos menus | EM ANDAMENTO | `bia/molduras-menus` (workspace) | Primeira aplicação em painéis da Equipe/Ficha, Invocação, filtros de Torres e demais modais. Conferir títulos, recortes e abas sem ornamentos, em retrato e paisagem. Coordenar com #237 de Relíquias. |
| 29/11/2026 | Referências dos Oníricos na Ficha e Banner | EM ANDAMENTO | `bia/retratos-oniricos` (workspace) | Gotalume de quatro patas localizado em `codex/troca-sprites-iniciais`. Animações e vistas do banner em `codex/banner-permanente-animacoes` e `codex/lote-animacoes-2026-11-28`, fora da `lab`. Integrar a referência correta e preparar as animações para o formato do jogo. |
| 29/11/2026 | Filtros + Fusão de Estrelas na Equipe | EM ANDAMENTO | `bia/equipe-filtros-fusao` (workspace) | Filtros de tier, elemento, classe e estrelas. Aba própria de Fusão. Confirmar custos e elegibilidade por tier/banner/cadência com as regras já registradas antes de implementar o consumo. |
| 29/11/2026 | Poções de XP na Mochila | EM ANDAMENTO | — | Mostrar XP de Domador e XP de Onírico como itens separados. WebPs dos três tamanhos encontrados em `assets/confusion/interface/eventos/halloween/itens/`. Definir classificação e preservar estoque de saves antigos. |

| 29/11/2026 | Enquadramento da arena nas duas orientações | EM ANDAMENTO | `bia/batalha-retrato` (workspace) | Reagrupar turno, domador, controles e dicas. Em retrato, evitar que o cabeçalho e a dica cubram unidades. Em paisagem, dar espaço entre as unidades, as barras de HP e os botões. Validar com 4 aliados e múltiplos inimigos. |
| 29/11/2026 | Botão de tela cheia em todos os menus | EM ANDAMENTO | — | Controle flutuante sempre visível sobre menus e arena. Permitir entrar e sair de tela cheia na orientação atual. Conferir área segura e TVs/navegadores com suporte à API. |

Fila geral no [md global prioridade](../md%20global%20prioridade.md).

## Dependências dos demais

- **Coordenador:** integrar #235 e #236, que já passaram pelo E2E da Bia, e decidir o fechamento do #223.
- **DIOH292:** atualizar #237 sobre a `lab`, resolver o conflito de Relíquias e registrar o E2E da `lab` nas três resoluções. #235 e #236 já estão disponíveis para a conferência atribuída no seu status.
- **Luna:** finalizar o #207 com a confirmação acima e conferir a `lab` em celular físico, em retrato e paisagem, quando houver aparelho ou prints.
