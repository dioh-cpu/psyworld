# md global prioridade

Atualizado em 29/11/2026. Repositório `dioh-cpu/psyworld`; base de trabalho `lab` em `f6b9ba6c`. Consulte primeiro este arquivo e depois os arquivos de `status/`. Os PRs abaixo continuam abertos; não houve merge nem deploy nesta rodada. [Link público de teste](https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html).

[Evidências e índice das 16 capturas da conversa](evidencias/prioridade-mobile/README.md). Os prints de testes estão na pasta `reproduzidas/`.

## Prioridade 0 — liberar o teste

| Responsável | Tarefa | Estado e próximo passo |
|---|---|---|
| Bia ou substituto | **Sempre abrir no Refúgio** após login de conta nova ou existente, entrada como convidado e recarregamento. A escolha de retrato ou tela cheia deitada só define a orientação. | **Código e testes feitos** no [PR #238](https://github.com/dioh-cpu/psyworld/pull/238), commit `a046519`. Validação registrada. Marcado pronto para merge. O coordenador integra na `lab`. O Pages ainda serve a versão integrada. |
| Bia ou substituto | **Tutorial visível durante todo o fluxo**. No Refúgio, mostrar a próxima etapa enquanto os outros atalhos estão bloqueados. Na Invocação, manter ×10 acessível mesmo rolando o elenco. Após revelar e continuar, orientar a Campanha Mini 1-1 e a poção na Equipe. | **Código e testes feitos** no mesmo commit. Chromium como convidada em 1280×720, 844×390, 740×360, 390×844 e 360×740. Testados ambos os botões de orientação, rolagem até o fim do elenco, recarregamento no meio, vitória 1-1, poção e persistência. O nível do inicial foi elevado apenas no save de QA para acelerar a batalha. `npm test` passou com 469 JS + 75 Python. Conferência com conta real fica com o teste do usuário. |
| Coordenador | **Refúgio com quatro Oníricos e poções da Equipe** | **PRs abertos** [#235](https://github.com/dioh-cpu/psyworld/pull/235) e [#236](https://github.com/dioh-cpu/psyworld/pull/236). No #235, revisão `d392bc6` faz duas filas em retrato, separa atalhos/Passe/guia e conserva as posições em paisagem. A escala e a área transparente da arte foram corrigidas para Vaelirion não ficar pequeno ao lado dos T4. Testes nas cinco resoluções, prints e 461 JS + 75 Python no PR. #236 move o uso da poção para a Equipe. |
| Bia ou substituto | **HUD da Campanha principal** | **Em andamento.** Log aberto/recolhido, atalhos e Auto/Config precisam caber sem sobreposição. A [branch `bia/hud-sem-sobreposicao`](https://github.com/dioh-cpu/psyworld/tree/bia/hud-sem-sobreposicao), `761f149`, já separa as áreas em grade. Validar com o log aberto, recolhido, movimento e botões nas duas orientações. |
| Bia ou substituto | **Tela cheia em todos os menus e na arena** | Controle implementado na [branch `bia/tela-cheia-global`](https://github.com/dioh-cpu/psyworld/tree/bia/tela-cheia-global), `3848282`. Validar entrar/sair nas duas orientações e conferir se a posição evita cobrir controles importantes em menus e arena. |
| Bia ou substituto | **Enquadramento da batalha nas duas orientações** | **Em andamento** na [branch `bia/batalha-retrato`](https://github.com/dioh-cpu/psyworld/tree/bia/batalha-retrato), `2b9ceeb`. Falta E2E e eventual refinamento em paisagem. Em retrato, separar título, ordem dos turnos, retrato do Domador, dica e ações. Em paisagem, dar espaço a unidades, barras e ações. Validar por exemplo em Torre da Maré, com quatro aliados e múltiplos inimigos. |
| Bia ou substituto | **Resultado da batalha: gráfico de dano e loot** | **Diagnóstico feito.** `resumoBatalha` em `regiao1-estrategia-regras.js` não retorna estatísticas por unidade. A arena entrega o resumo aos callbacks, mas `regiao1-torres-ui.js` não o passa para `mostrarResultadoBatalha`. `regiao1-resultado-ui.js` então lê os membros salvos com zero. Registrar métricas reais por batalha, propagar o resumo aos resultados, verificar barras após uma vitória na Torre da Maré. Mostrar XP e ouro como números no topo com ícones do GPT, e loot em cards quadrados com as artes de `feedback-rodada/icones-loot/`. |

## Prioridade 1 — banner, revelação e visual de menu

| Tarefa | Estado e próximo passo |
|---|---|
| **Abyssar no Banner de Halloween** | **Pronto para merge** no [#240](https://github.com/dioh-cpu/psyworld/pull/240), `85a5534`. Capa aberta `03-capa.png`; figura maior que as outras quatro nas cinco resoluções. `npm test`: 469 JS + 75 Python. |
| **Revelação de recompensas** | **Pronto para merge** no [#239](https://github.com/dioh-cpu/psyworld/pull/239), `745c828`. Lote de dez e Continuar passaram nas cinco resoluções, inclusive rotação com o painel aberto. Cartas 63→116 px em 390×844 e 86→106 px em 740×360. `npm test`: 469 JS + 75 Python. |
| **Fluxo do Banner Halloween** | **Pronto para merge** no [#241](https://github.com/dioh-cpu/psyworld/pull/241), `a91fba4d`. O HUD atualiza após gastar diamantes e cada nova invocação de 10 abre uma revelação limpa. E2E passou em 1280×720, 844×390 e 740×360; `npm test`: 469 JS + 75 Python. |
| **Resultado de batalha: dano e recompensas** | **Pronto para merge** no [#242](https://github.com/dioh-cpu/psyworld/pull/242), `5d1ef080`. Dano real por Onírico, XP e ouro no topo e loot em cards. `npm test`: 470 JS + 75 Python; E2E nas três resoluções passou. |
| **Passe Premium — rótulo de níveis futuros** | **Pronto para merge** no [#244](https://github.com/dioh-cpu/psyworld/pull/244), `04ee0561`. Comprar ativa apenas a trilha Premium; recompensas futuras mostram “Aguardando XP”; “Disponível” só aparece para nível ganho e não resgatado. `npm test`: 470 JS + 75 Python; E2E passou em 1280×720, 844×390 e 740×360. |
| **Molduras do GPT em todos os menus** | **Em andamento** na [branch `bia/molduras-menus`](https://github.com/dioh-cpu/psyworld/tree/bia/molduras-menus), `422d8c0`. Usar as artes por sistema em `assets/confusion/interface/feedback-rodada/molduras/`. Aplicar nos retângulos dos painéis, cards, detalhes e painel de filtros de Torres. Retirar dos nomes, rótulos, abas e botões pequenos. Conferir a margem dos títulos e o acesso aos controles em retrato e paisagem. DIOH292 ainda cuida do conflito do [#237](https://github.com/dioh-cpu/psyworld/pull/237) em Relíquias. |
| **Referências e animações dos Oníricos** | **Em validação, sem PR.** A nova rodada processou 38/38 MP4 (19 formas) na branch `codex/banner-permanente-integracao`; README/SHA e `meta.json` estão gerados. Ainda falta inspecionar os recortes e confirmar seis direções ambíguas, depois executar validação e abrir PR. Não tratar como pronto até fechar esses pontos. |
| **Atlas Onírico estilo Pokédex** | **Novo pedido do usuário; pendente de implementação e handoff.** Deve abrir o Atlas na espécie ao clicar no retrato/card de resultado do Banner Permanente e do Halloween. Já existe `Codex Onírico`, mas hoje é uma lista de abates limitada às 12 primeiras espécies, não uma ficha completa. Dados disponíveis em `confusion/web/species.js`, `regiao1-halloween-dados.js` e `regiao1-batalha-habilidades.js`. Branch limpa preparada sobre `lab`: `codex/atlas-oniricos` (worktree `/tmp/psyworld-atlas-oniricos`), sem alterações. |

## Prioridade 2 — Equipe e inventário

| Tarefa | Estado e próximo passo |
|---|---|
| **Filtros na Equipe** | **Código enviado** na [branch `bia/equipe-filtros-fusao`](https://github.com/dioh-cpu/psyworld/tree/bia/equipe-filtros-fusao), `54e64b3`. Validar combinações de tier, elemento, classe e estrelas e verificar que as quatro vagas e a abertura da Ficha continuam funcionando. |
| **Aba Fusão de Estrelas na Equipe** | **Handoff; não concluída.** As regras estão confirmadas pelo usuário. Branch preparada `codex/fusao-estrelas-halloween` sobre `lab`; o agente interrompeu um patch local parcial e vai deixá-la limpa. Custos de T2–T5 por doces: 100/300/800/1.500. Estrelas 1★–5★: sem cópias; por estrela, 10% do valor-base das estrelas 6–10 do tier de nascimento (T1 20, T2 40, T3 60, T4 100, T5 200 doces). Da 6ª em diante, exigir cópias e doces. Custo-base de estrelas 6–10 por tier de nascimento: T1 200, T2 400, T3 600, T4 1.000, T5 2.000; multiplicadores por estrela-alvo: 1,00 até 10★, 1,20 em 11–15★, 1,30 em 16–20★, 1,40 em 21–25★, 1,50 em 26–30★. Preservar o tier de nascimento separadamente da força/tier atual; Onírico sazonal segue evoluindo após expirar o banner. Não inventar custos para outras cadências. |
| **Poções de XP na Mochila** | **Em PR, com E2E bloqueado por falha real.** [#243](https://github.com/dioh-cpu/psyworld/pull/243), branch `codex/equipe-mochila-prioridade`, commit `eb8cb0da`: separa visualmente XP de Domador e XP de Onírico, sem duplicar o estoque legado. `npm test`: 471 JS + 75 Python; teste dedicado 2/2. E2E 1280×720 falhou ao abrir `#modal-mochila.aberto` no passo 14; agente investigando. Ainda faltam E2E 844×390 e 740×360 após resolver o bloqueio. Não marcar pronto enquanto falhar. |
| **Layouts mobile já abertos** | #219 Missões, #220 Invocação, #221 Passe e #222 recompensa diária seguem em rascunho. Reusar os E2E registrados, conferir o que ficou efetivamente pendente e evitar duplicar o tutorial novo no #220. A adaptação deve acontecer automaticamente ao girar. |

## Integração e responsáveis

## Handoff para o próximo agente

- **PRs #241, #242 e #244:** implementação e testes concluídos; todos abertos contra `lab`, aguardando revisão/merge do coordenador.
- **PR #243:** implementação de poções na Mochila concluída, mas E2E falhou no passo 14 (não abriu o modal); equipe está investigando. Terminar esse PR antes de pegar Fusão.
- **Fusão sazonal:** branch `codex/fusao-estrelas-halloween` sobre `lab`; regras completas acima. O agente parou um patch local parcial e vai entregar a branch limpa para retomada.
- **Animações Banner Permanente:** 38/38 MP4 processados na branch `codex/banner-permanente-integracao`; seis direções ainda ambíguas e recortes a inspecionar; sem PR.
- **QA visual:** branches de batalha/HUD/tela cheia foram verificadas. Strict E2E passou 21/21 em 1280×720 e 844×390; em 740×360 ficou 20/21 por boot acima da meta (2.528 ms). Retrato 390×844/minilog segue inconclusivo porque o aviso de orientação bloqueou o passo. Sem correção/PR.
- **Atlas Onírico:** usuário pediu que clicar no retrato do Onírico abra a ficha correspondente tipo Pokédex. A branch limpa `codex/atlas-oniricos` foi criada sobre `lab` e ainda não tem código.
- **Escopo de coordenação:** não fazer merge em `lab` ou `main`; não publicar; só o usuário publica.

## Regras de progressão de evento e Torres (usuário, 29/11/2026)

- Comprar o Passe Premium só libera a trilha Premium. Não concede XP nem desbloqueia níveis futuros; apenas recompensas de níveis alcançados podem ser resgatadas.
- Oníricos sazonais permanecem na coleção depois que o banner temporário termina. A Torre continua disponível; banners temporários podem expirar.
- Os tiers evoluem com doces nos custos acima, até T5. A origem do tier deve continuar registrada para os custos e a força: um Onírico nascido T1 não ganha a mesma base de um nascido T5 só por evoluir.
- Estrelas 1★–5★ não exigem cópias; cada uma custa 10% do valor-base das estrelas 6–10 para o mesmo tier de nascimento. Da 6ª estrela em diante, exigir cópias e doces.
- Custos de fusão sazonal usam tier de nascimento e faixas de estrela indicadas na seção Equipe. Os aumentos são de custo, sem multiplicar o bônus de atributos.
- Torres: três modos com 100 níveis cada para apoiar a progressão. Balanceamento deve respeitar a diferença de força por tier de origem.

- DIOH292 já integrou a correção de caminho do Pages no [#231](https://github.com/dioh-cpu/psyworld/pull/231). O link público chegou ao Refúgio e à Campanha Mini no teste convidado. Os ajustes novos abaixo da fila de PR ainda precisam entrar na `lab`.
- O [#223](https://github.com/dioh-cpu/psyworld/pull/223) está aberto com base antiga, mas seu head já é ancestral da `lab`. O coordenador decide o fechamento. Luna tem a confirmação dos textos principais e finaliza o [#207](https://github.com/dioh-cpu/psyworld/pull/207). Quando #236 entrar, alinhar a instrução de poção à Equipe.
- Bia cuida da interface. Se a Bia estiver indisponível, o usuário atribui a fila urgente ao substituto. DIOH292 valida a `lab`. Luna confere o celular físico com os prints disponíveis. Use 291 segue com documentação de economia. O ajuste de chefes e de curva de XP continua adiado. O #235 foi sinalizado novamente no commit `d392bc6`. O link público só mostra os ajustes após integração e publicação.
- Faça um PR por tarefa contra `lab`. Registre `npm test` e E2E em 1280×720, 844×390 e 740×360 para telas. Some as resoluções em retrato quando a falha for em pé. Com checks verdes, deixe o PR fora de rascunho e comente “pronto para merge na lab”. O coordenador faz os merges. Só o usuário publica. Atualize o seu arquivo em `status/` e este quadro quando assumir ou concluir um item.
