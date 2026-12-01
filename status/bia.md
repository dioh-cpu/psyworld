# Bia — status
Atualizado em 01/12/2026 na branch `coordenacao`.

| Data | Tarefa | Estado | PR/commit | Feito | Pendência real / dependência |
|---|---|---|---|---|---|
| 2026-12-01 | Trava de liberação das Torres na tela | EM ANDAMENTO (PR em rascunho) | [PR #288](https://github.com/dioh-cpu/psyworld/pull/288) · `4aad2ca3` | Usa `liberacaoTorres(save)` para bloquear Elementais e ciclos antes do capítulo 4 e Torre Única antes do capítulo 10. Fase escondida não libera. Aviso compacto centralizado. `npm test`: 492 JS + 75 Python; E2E 1280×720, 844×390 e 740×360, 0 erros. Evidências em `docs/qa-torres-liberacao/`. | Aguardar aprovação do usuário; sem merge. |
| 30/11/2026 | Passe FREE prateado, missões sem bordas e indicação de rolagem | FEITO | [PR #269](https://github.com/dioh-cpu/psyworld/pull/269) · merge `ae1b16bc` | 25 cards FREE com borda prata, 25 Premium preservando moldura, 4 missões diárias sem borda. Indicador `⌄ Role para ver mais` aparece se há conteúdo abaixo e some no fim. `npm test`: 489 JS + 75 Python. E2E local nos viewports landscape 1280×720, 844×390 e 740×360: sem overflow, erro JS, imagem faltando ou HTTP inválido além do 404 esperado do `/api/confusion-config` no servidor estático. Capturas e relatório em `docs/qa-passe-trilha-free/`. | Integrado à `lab`; continuar as pendências da Equipe e dos idles. |
| 29/11/2026 | Molduras GPT, ícones de elementos e contraste dos menus | FEITO | [PR #255](https://github.com/dioh-cpu/psyworld/pull/255) · merge `54a3ea4` | Mesclado na `lab` com autorização do usuário. Emblemas em Calabouços, Relíquias, evolução e Mochila; molduras nos menus; contraste claro; corrigido abrir Diário. `npm test`: 475 JS + 75 Python; auditoria: 24 painéis, 0 falhas; E2E de 15 menus em 1280×720, 844×390 e 740×360 (45 aberturas), 0 erros JS/overflow. Capturas em `docs/qa-menu-visual/`. |
| 29/11/2026 | A · tiers e bônus de evento | FEITO | [#233](https://github.com/dioh-cpu/psyworld/pull/233) · merge `9bd8c0c` | Já integrado à `lab`. `npm test`: 469 JS + 75 Python. Simulador e diferenças por fase no PR. |
| 29/11/2026 | B · layout do Refúgio e porte da equipe | FEITO | [#235](https://github.com/dioh-cpu/psyworld/pull/235) · `d392bc6` | Revisão enviada com formação de quatro em duas filas em retrato e posições preservadas em paisagem. Silhueta e porte ajustados. E2E em cinco resoluções e `npm test` 461 JS + 75 Python. Prints no PR. Aguarda coordenador. |
| 29/11/2026 | B · poções na Equipe | FEITO | [#236](https://github.com/dioh-cpu/psyworld/pull/236) · `18d1c9d` | E2E da Bia em Chromium passou nas mesmas quatro resoluções. Três botões de poção na Equipe, zero dentro da Ficha. Poção pequena consumida no Onírico selecionado, XP 220 → 1.720 e estoque 1 → 0. `npm test`: 461 JS + 75 Python. PR fora de rascunho e com “pronto para merge na lab”. Coordenador cuida do merge. |
| 29/11/2026 | Passe mobile | EM ANDAMENTO | [#221](https://github.com/dioh-cpu/psyworld/pull/221) · `3dd5896` | Rascunho contra `lab`. E2E nas três resoluções já registrado. Bia cuida do layout e da integração das molduras. Conferência física com Luna quando houver aparelho ou prints. |
| 29/11/2026 | Recompensa diária mobile | FEITO | [#222](https://github.com/dioh-cpu/psyworld/pull/222) · `ab84692` | Atualizado sobre `lab` `97d571c`; `npm test`: 475 JS + 75 Python. E2E Chromium 1280×720, 844×390 e 740×360: 7/7 dias, coleta visível, moldura carregada e Dia 7 inteiro acessível pela rolagem nas duas paisagens; 0 erros HTTP/página. Capturas e relatório no PR. Fora de rascunho, com “pronto para merge na lab”. Falta conferência física do usuário em retrato e paisagem. |
| 29/11/2026 | Estado do tutorial interativo | FEITO | [#223](https://github.com/dioh-cpu/psyworld/pull/223) · `8cc36bc` | Os commits já estão no histórico da `lab`. GitHub recusou mudar a base porque o PR tem zero commits exclusivos. Coordenador decide o fechamento. |
| 29/11/2026 | Conferir textos do tutorial para Luna | FEITO | [#207](https://github.com/dioh-cpu/psyworld/pull/207) · `273b390` | Confirmei título, texto principal e botão das três etapas comparando o documento com `regiao1-tutorial-interativo.js` na `lab`. Luna pode finalizar o documento. Quando #236 entrar, atualizar a instrução complementar “na ficha” para “na Equipe, selecione uma posição ocupada e use a poção no Onírico escolhido”. |
| 29/11/2026 | Conferência do link público | FEITO | [GitHub Pages](https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html) · [#231](https://github.com/dioh-cpu/psyworld/pull/231) | Correção na `lab` e servida no Pages. Em Chromium 844×390, HTTP 200, base com `/psyworld/`, sem erro de execução JS, entrada como convidado com Brasinha abriu o Refúgio. `/api/confusion-config` respondeu 404 e a entrada como convidado funcionou. |
| 29/11/2026 | Entrada e tutorial visível | FEITO | [#238](https://github.com/dioh-cpu/psyworld/pull/238) · `a046519` | Commit enviado. Sempre abre o Refúgio no fim da entrada e no recarregamento. A invocação de 10 fica visível ao rolar. A Campanha Mini indica 1-1. E2E em 1280×720, 844×390, 740×360, 390×844 e 360×740 com save convidado. `npm test` 469 JS + 75 Python. PR aberto contra `lab` e marcado pronto. Coordenador integra. |
| 29/11/2026 | Abyssar com capa no Banner de Halloween | FEITO | [#240](https://github.com/dioh-cpu/psyworld/pull/240) · `85a5534` | Capa aberta e maior figura do elenco nas cinco resoluções. `npm test`: 469 JS + 75 Python. Marcado pronto para a lab. |
| 29/11/2026 | Revelação do banner nas duas orientações | FEITO | [#239](https://github.com/dioh-cpu/psyworld/pull/239) · `745c828` | Lote de 10, rotação e Continuar passaram. Cartas 63→116 px em 390×844 e 86→106 px em 740×360. Validação completa no PR. Marcado pronto para a lab. |
| 29/11/2026 | HUD da Campanha principal sem cobrir o minilog | FEITO | [#257](https://github.com/dioh-cpu/psyworld/pull/257) · merge `7aeeb9f` | Integrado à `lab`. E2E 1280×720, 844×390, 740×360 e 390×844; minilog aberto/recolhido, 0 overflow/sobreposição. `npm test`: 475 JS + 75 Python. |
| 29/11/2026 | Referências dos Oníricos na Ficha e Banner | EM ANDAMENTO | [`bia/retratos-oniricos`](https://github.com/dioh-cpu/psyworld/tree/bia/retratos-oniricos) · `fb240b1` | Arte do Gotalume de quatro patas já trocada na branch. Falta validar Ficha, Equipe e Banner. Animações e vistas do banner em `codex/banner-permanente-animacoes` e `codex/lote-animacoes-2026-11-28`, fora da `lab`. Preparar as animações para o formato do jogo. |
| 29/11/2026 | Filtros + Fusão de Estrelas na Equipe | EM ANDAMENTO | [`bia/equipe-filtros-fusao`](https://github.com/dioh-cpu/psyworld/tree/bia/equipe-filtros-fusao) · `54e64b3` | Filtros combináveis de tier, elemento, classe e estrelas já enviados para validação. Falta aba operacional de Fusão. Confirmar custos e elegibilidade por tier/banner/cadência com as regras já registradas antes de implementar o consumo. |
| 29/11/2026 | Poções de XP na Mochila | EM ANDAMENTO | — | Mostrar XP de Domador e XP de Onírico como itens separados. WebPs dos três tamanhos encontrados em `assets/confusion/interface/eventos/halloween/itens/`. Definir classificação e preservar estoque de saves antigos. |
| 29/11/2026 | Enquadramento da arena nas duas orientações | FEITO | [#258](https://github.com/dioh-cpu/psyworld/pull/258) · merge `5717e24` | Integrado à `lab`. E2E com 4 aliados e 3 inimigos: 1280×720, 844×390, 740×360 e 390×844; 7 unidades dentro da arena, controles visíveis nas três resoluções móveis, sem erro/tip sobre as unidades. `npm test`: 475 JS + 75 Python. |
| 29/11/2026 | Botão de tela cheia em todos os menus | FEITO | [#256](https://github.com/dioh-cpu/psyworld/pull/256) · merge `c4059fd` | Integrado à `lab`. Playwright/Chromium: entrou e saiu em 1280×720, 844×390, 740×360 e 390×844; manteve orientação e `aria-pressed` correto. `npm test`: 475 JS + 75 Python. |
| 29/11/2026 | Resultado da batalha, dano e loot | FEITO | [#242](https://github.com/dioh-cpu/psyworld/pull/242) · merge `5d1ef08` | Integrado à `lab` conforme o registro de QA: dano real por Onírico, XP e ouro no topo e loot em cards. `npm test`: 470 JS + 75 Python; E2E nas três resoluções passou. |
| 29/11/2026 | Tipografia e cartões de contratos da Guilda | FEITO | [#259](https://github.com/dioh-cpu/psyworld/pull/259) · merge `ce9a8d7` | Integrado à `lab` com autorização do usuário. Contraste/tamanho/posição da fonte melhorados, cartões retangulares limpos e botão fullscreen movido para não cobrir texto. E2E 1280×720, 844×390, 740×360 e 390×844 passou; zero sobreposição/erros. `npm test`: 475 JS + 75 Python. Capturas before/after em `docs/qa/guilda-moldura/`. |

| 29/11/2026 | Animações dos Oníricos já prontas no GitHub | EM ANDAMENTO / HANDOFF LUNA | branch local `bia/animacoes-oniricos-validas` · base `c820223`; edição não commitada em `tools/processar_animacao.py` | #260 integrou Cervomusgo F1–F3. Pendência: reprocessar 19 formas/38 vídeos da branch de banner; ver [`status/animacoes_banner.md`](animacoes_banner.md) para escala/crop/direções. Sem PR. |
| 29/11/2026 | Tipografia global e remoção de bordas | EM ANDAMENTO / HANDOFF LUNA | branch local `bia/fonte-sem-bordas` · base `c820223` · sem commit/PR | As bordas globais ainda NÃO foram removidas. Alterações locais em `regiao1-interface.css` e `regiao1-expansao.js`, mais `tools/e2e_tipografia_equipe.py` e capturas em `docs/qa-tipografia-sem-bordas/`. E2E prévio passou em 844×390, 740×360 e 390×844 para menus verificados; 1280×720 ainda tem textos auxiliares de Torres/Calabouços em 9,58px, Relíquias 11px e Invocação 10,5px (meta 13px). `npm test` passou antes dos últimos ajustes alfa/layout (475 JS + 75 Python). Não houve matriz final após a decisão landscape-only. |
| 29/11/2026 | Equipe: ficha detalhada, filtros e símbolos elementais | EM ANDAMENTO / HANDOFF LUNA | branch local `bia/fonte-sem-bordas` · base `c820223` · sem commit/PR | Já existe lógica de filtros combináveis, símbolos elementais, coleção ampliada e estrutura com 5 slots reais (4 Relíquias + Arma Única), atributos e rail. Após ajuste alfa local, a captura portrait mostra o corpo inteiro e os 5 slots, mas essa tela é obsoleta pela decisão de landscape-only. E2E final de ficha não rodou em 1280×720, 844×390 e 740×360; validar também o portrait gate 390×844. `npm test` foi antes dos últimos ajustes. Não há commit/PR. |
| 29/11/2026 | Refúgio e batalha: proporções/arte/loops disponíveis | FEITO | [#260](https://github.com/dioh-cpu/psyworld/pull/260) · merge `c820223` | Já está na `lab`. PR trouxe fundo vertical próprio, escala e ancoragem. Pela decisão nova de landscape-only, o fundo/lay-out portrait deixa de ser alvo; o asset permanece no repo sem uso até a Luna decidir se remove. E2E original passou; revalidar em landscape após o gate. |

| 29/11/2026 | Forçar landscape e bloquear portrait | EM ANDAMENTO / HANDOFF LUNA | sem PR; #256 só fornece fullscreen, não trava orientação | Implementar pedido novo: tentar `screen.orientation.lock("landscape")` após gesto/fullscreen; se indisponível, ocultar gameplay em portrait e mostrar instrução para girar. Confirmar landscape em 1280×720, 844×390, 740×360 e portrait gate em 390×844. Branch limpa criada `bia/orientacao-landscape-lock` em `c820223`, mas lock/gate ainda não foi implementado. Handoff à Luna. |

Fila geral no [md global prioridade](../md%20global%20prioridade.md).

## Dependências dos demais

- **Coordenador:** integrar #235 e #236, que já passaram pelo E2E da Bia, e decidir o fechamento do #223.
- **DIOH292:** atualizar #237 sobre a `lab`, resolver o conflito de Relíquias e registrar o E2E da `lab` nas três resoluções. #235 e #236 já estão disponíveis para a conferência atribuída no seu status.
- **Luna:** finalizar o #207 com a confirmação acima e conferir a `lab` em celular físico, em retrato e paisagem, quando houver aparelho ou prints.

| 30/11/2026 | Ficha da Equipe: arte nítida, ações e escala do palco | FEITO | [#270](https://github.com/dioh-cpu/psyworld/pull/270) · merge `4a9b2d17`; correção visual [#273](https://github.com/dioh-cpu/psyworld/pull/273) · merge `924886dd` | O palco usa a ilustração transparente de alta resolução da forma atual (1536×864); não amplia os previews de idle 256×256. Level +/Tier Up/Star Up; corpo inteiro visível. `npm test`: 477 JS + 75 Python; E2E 1280×720, 844×390 e 740×360, 0 erros de página/HTTP. Capturas em `docs/qa-equipe-arte-alta/`. | Sem pendência na ficha. As animações seguem em Refúgio e batalha; o palco da Ficha usa ilustração estática detalhada. |

## Nova pendência (30/11)
- Layout da batalha em paisagem: a escala e os badges de HP e nível estão ruins; a barra de comandos fica apertada. Corrigir a tela de batalha em retrato e paisagem (dona da UI). E2E nas 3 resoluções e marcar pronto.

## Atualização (30/11)
- Batalha em paisagem: continua com você (precisa de navegador). Pode mesclar na lab depois do E2E nas 3 resoluções registrado no PR.

## Batalha (30/11)
- Layout da batalha em paisagem e retrato (escala, badges, barra de comandos).
- Depois que o Use 291 definir as posições fixas (regra), encaixar a tela nelas. Não renderizar antes disso.
- Idle em tempo real (Domador junto do Onírico): a tela é sua; a regra vem do Use 291.

## Atualização do coordenador (30/11)
- Mesclado: #272 (layout da batalha, ocupa a tela inteira). Validar no celular.
- Seus rascunhos continuam: #223 (tutorial), #219 (missões em retrato), #220 (invocação no celular). Terminar, rodar E2E e marcar pronto; quem mescla é você ou o coordenador.

## Passagem (30/11, do usuário)
- Suas pendências de código (#223, #219, #220) passam para o Use 291. Você não precisa mais fazer isso.
- Arte e validação visual continuam com você e com o dioh292, quando o Use 291 avisar.

## Câmera (30/11, do usuário)
- Vista de cima em ângulo, altura parecida com a de um Pokétibia em versão mobile.
- Zoom + e - disponível para o jogador.
- Aplicar na tela de batalha em tempo real e no Idle quando o Use 291 entregar a regra.

## Pendências de pronto (30/11, coordenador)
- #223 (tutorial), #220 (invocação) e #219 (missões): você termina, testa em retrato e paisagem, roda E2E nas 3 resoluções e comenta "pronto para merge na lab".
- Batalha em tempo real e câmera: você renderiza; o Use 291 define os valores.
