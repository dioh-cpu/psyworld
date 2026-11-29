# md global prioridade

Atualizado em 29/11/2026. Repositório `dioh-cpu/psyworld`; base de trabalho original em `f6b9ba6c`; retome da `lab` atual. Consulte primeiro este arquivo e depois os arquivos de `status/`. [Link público de teste](https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html).

[Evidências e índice das 16 capturas da conversa](evidencias/prioridade-mobile/README.md). Os prints de testes estão na pasta `reproduzidas/`.

## Frente atual — handoff da Bia para Luna (29/11)

| Responsável | Tarefa | Próximo passo |
|---|---|---|
| Luna | **Fonte global e remoção das bordas** | Ainda não foram removidas globalmente. Alterações locais em `/workspace/work/psyworld-fontes` branch `bia/fonte-sem-bordas` sobre `c820223`, sem commit/PR. Ver `status/bia.md`: CSS e Equipe com alterações parciais; os 3 tamanhos landscape passaram em menus amostrados, mas em 1280×720 textos auxiliares de Torres/Calabouços (9,58px), Relíquias (11px) e Invocação (10,5px) ainda precisam subir para pelo menos 13px. Fechar a varredura global de bordas/legibilidade antes do PR. |
| Luna | **Equipe: ficha detalhada, filtros e ícones** | Mesma branch local `bia/fonte-sem-bordas`. Já há filtros combináveis, símbolo elemental nos cards, retratos ampliados e estrutura para 4 Relíquias + Arma Única, com rail lateral/atributos. A captura após ajuste alfa local já exibe corpo inteiro e cinco slots; não há captura validada em landscape após as últimas mudanças. Refazer e validar ficha detalhada seguindo a referência de composição do usuário (sem copiar estilo/assets), somente landscape. |
| Luna | **Forçar landscape / bloquear portrait** | Novo pedido. #256 já tem botão fullscreen, mas não bloqueia orientação. Branch limpa pronta `bia/orientacao-landscape-lock` sobre `c820223`, sem código ainda. Implementar lock landscape após gesto/fullscreen e, se não suportado, gate portrait com instrução para girar. E2E em 1280×720, 844×390, 740×360; 390×844 deve mostrar apenas o gate. |
| Luna | **Refúgio e batalha** | #260 já integrado em `c820223`. Escalas/ancoragem, sprites no chão, Cervomusgo F1–F3 no Refúgio; repouso/marcha no combate. O fundo portrait de #260 permanece no repo, mas fica sem uso quando o gate landscape bloqueia portrait; remover só se fizer parte do cleanup. Revalidar as telas em landscape após o lock. |
| Bia / agente de arte/UI | **Animações no Refúgio e batalha** | PR #260 integrou loops Cervomusgo F1–F3 no Refúgio e comportamento de repouso/marcha na batalha. Ainda falta reprocessar e validar as 19 formas (38 vídeos) publicadas na branch de banner; ver `status/animacoes_banner.md` para recortes/escala e 7 direções ambíguas. |


O usuário pediu o handoff à Luna porque a execução da Bia está terminando. O único código pronto deste ciclo integrado na `lab` é o [#260](https://github.com/dioh-cpu/psyworld/pull/260), merge `c820223`. Bordas globais ainda não foram removidas e orientação landscape não foi implementada. Não há outra alteração pronta para integrar. As alterações locais incompletas estão preservadas em `/workspace/work/psyworld-fontes` e `/workspace/work/psyworld-oniricos-animacoes`; não apagar nem assumir que foram para GitHub.

## Prioridade 0 — liberar o teste

| Responsável | Tarefa | Estado e próximo passo |
|---|---|---|
| Bia ou substituto | **Sempre abrir no Refúgio** após login de conta nova ou existente, entrada como convidado e recarregamento. Landscape deve ser obrigatório; portrait mostra o gate para girar o aparelho. | **Código e testes feitos** no [PR #238](https://github.com/dioh-cpu/psyworld/pull/238), commit `a046519`. Validação registrada. Marcado pronto para merge. O coordenador integra na `lab`. O Pages ainda serve a versão integrada. |
| Bia ou substituto | **Tutorial visível durante todo o fluxo**. No Refúgio, mostrar a próxima etapa enquanto os outros atalhos estão bloqueados. Na Invocação, manter ×10 acessível mesmo rolando o elenco. Após revelar e continuar, orientar a Campanha Mini 1-1 e a poção na Equipe. | **Código e testes feitos** no mesmo commit. Chromium como convidada em 1280×720, 844×390, 740×360, 390×844 e 360×740. Testados ambos os botões de orientação, rolagem até o fim do elenco, recarregamento no meio, vitória 1-1, poção e persistência. O nível do inicial foi elevado apenas no save de QA para acelerar a batalha. `npm test` passou com 469 JS + 75 Python. Conferência com conta real fica com o teste do usuário. |
| Coordenador | **Refúgio com quatro Oníricos e poções da Equipe** | **PRs abertos** [#235](https://github.com/dioh-cpu/psyworld/pull/235) e [#236](https://github.com/dioh-cpu/psyworld/pull/236). No #235, revisão `d392bc6` faz duas filas em retrato, separa atalhos/Passe/guia e conserva as posições em paisagem. A escala e a área transparente da arte foram corrigidas para Vaelirion não ficar pequeno ao lado dos T4. Testes nas cinco resoluções, prints e 461 JS + 75 Python no PR. #236 move o uso da poção para a Equipe. |
| Bia | **HUD da Campanha principal** | Integrado na `lab` pelo [#257](https://github.com/dioh-cpu/psyworld/pull/257), merge `7aeeb9f`. E2E em 1280×720, 844×390, 740×360 e 390×844; minilog aberto/recolhido, 0 overflow/sobreposição. `npm test`: 475 JS + 75 Python. |
| Bia | **Tela cheia em todos os menus e na arena** | Integrado na `lab` pelo [#256](https://github.com/dioh-cpu/psyworld/pull/256), merge `c4059fd`; troca/retorno verificados em 1280×720, 844×390, 740×360 e 390×844. |
| Bia | **Enquadramento da batalha nas duas orientações** | Integrado na `lab` pelo [#258](https://github.com/dioh-cpu/psyworld/pull/258), merge `5717e24`. E2E com quatro aliados e três inimigos passou em 1280×720, 844×390, 740×360 e 390×844; controles móveis visíveis e dentro da arena. |
| Bia ou substituto | **Resultado da batalha: gráfico de dano e loot** | **Diagnóstico feito.** `resumoBatalha` em `regiao1-estrategia-regras.js` não retorna estatísticas por unidade. A arena entrega o resumo aos callbacks, mas `regiao1-torres-ui.js` não o passa para `mostrarResultadoBatalha`. `regiao1-resultado-ui.js` então lê os membros salvos com zero. Registrar métricas reais por batalha, propagar o resumo aos resultados, verificar barras após uma vitória na Torre da Maré. Mostrar XP e ouro como números no topo com ícones do GPT, e loot em cards quadrados com as artes de `feedback-rodada/icones-loot/`. |

| Bia | **Arena de batalha mobile** | Integrada na `lab` pelo [#258](https://github.com/dioh-cpu/psyworld/pull/258), merge `5717e24`; E2E 4 aliados + 3 inimigos nas quatro resoluções, controles dentro da tela nas três móveis; `npm test`: 475 JS + 75 Python. |
| Bia | **Botão persistente de tela cheia** | Integrado na `lab` pelo [#256](https://github.com/dioh-cpu/psyworld/pull/256), merge `c4059fd`; quatro resoluções verificadas e troca/retorno do fullscreen passou. |
| Bia | **Guilda: tipografia/contratos** | Integrado na `lab` pelo [#259](https://github.com/dioh-cpu/psyworld/pull/259), merge `ce9a8d7`. Cartões legíveis, textos bem posicionados, botão fullscreen sem cobrir conteúdo. E2E em quatro resoluções e `npm test` (475 JS + 75 Python). Prints em `docs/qa/guilda-moldura/`. Usuária aprovou o visual e pediu para não mexer mais nas bordas. |

## Prioridade 1 — banner, revelação e visual de menu

| Tarefa | Estado e próximo passo |
|---|---|
| **Abyssar no Banner de Halloween** | **Pronto para merge** no [#240](https://github.com/dioh-cpu/psyworld/pull/240), `85a5534`. Capa aberta `03-capa.png`; figura maior que as outras quatro nas cinco resoluções. `npm test`: 469 JS + 75 Python. |
| **Revelação de recompensas** | **Pronto para merge** no [#239](https://github.com/dioh-cpu/psyworld/pull/239), `745c828`. Lote de dez e Continuar passaram nas cinco resoluções, inclusive rotação com o painel aberto. Cartas 63→116 px em 390×844 e 86→106 px em 740×360. `npm test`: 469 JS + 75 Python. |
| **Fluxo do Banner Halloween** | **Integrado na lab** no [#241](https://github.com/dioh-cpu/psyworld/pull/241), `a91fba4d`. O HUD atualiza após gastar diamantes e cada nova invocação de 10 abre uma revelação limpa. E2E passou em 1280×720, 844×390 e 740×360; `npm test`: 469 JS + 75 Python. |
| **Resultado de batalha: dano e recompensas** | **Integrado na lab** no [#242](https://github.com/dioh-cpu/psyworld/pull/242), `5d1ef080`. Dano real por Onírico, XP e ouro no topo e loot em cards. `npm test`: 470 JS + 75 Python; E2E nas três resoluções passou. |
| **Passe Premium — rótulo de níveis futuros** | **Integrado na lab** no [#244](https://github.com/dioh-cpu/psyworld/pull/244), `04ee0561`. Comprar ativa apenas a trilha Premium; recompensas futuras mostram “Aguardando XP”; “Disponível” só aparece para nível ganho e não resgatado. `npm test`: 470 JS + 75 Python; E2E passou em 1280×720, 844×390 e 740×360. |
| **Molduras do GPT em todos os menus** | **Em andamento** na [branch `bia/molduras-menus`](https://github.com/dioh-cpu/psyworld/tree/bia/molduras-menus), `422d8c0`. Usar as artes por sistema em `assets/confusion/interface/feedback-rodada/molduras/`. Aplicar nos retângulos dos painéis, cards, detalhes e painel de filtros de Torres. Retirar dos nomes, rótulos, abas e botões pequenos. Conferir a margem dos títulos e o acesso aos controles em retrato e paisagem. DIOH292 ainda cuida do conflito do [#237](https://github.com/dioh-cpu/psyworld/pull/237) em Relíquias. |
| **Referências e animações dos Oníricos** | **Handoff; sem PR e sem testes finais.** `status/animacoes_banner.md` registra 38 arquivos em 19 formas e hashes conferidos. As saídas são preliminares: a escala antiga deixou personagens pequenos; falta reprocessar, regenerar saídas com correção de crop/chroma, confirmar sete direções ambíguas e validar pipeline/runtime. `npm test` e E2E ainda não foram rodados. |
| **Atlas Onírico estilo Pokédex** | **Novo pedido do usuário; pendente de implementação e handoff.** Deve abrir o Atlas na espécie ao clicar no retrato/card de resultado do Banner Permanente e do Halloween. Já existe `Codex Onírico`, mas hoje é uma lista de abates limitada às 12 primeiras espécies, não uma ficha completa. Dados disponíveis em `confusion/web/species.js`, `regiao1-halloween-dados.js` e `regiao1-batalha-habilidades.js`. Branch limpa preparada sobre `lab`: `codex/atlas-oniricos` (worktree `/tmp/psyworld-atlas-oniricos`), sem alterações. |

## Prioridade 2 — Equipe e inventário

| Tarefa | Estado e próximo passo |
|---|---|
| **Filtros na Equipe** | **Código enviado** na [branch `bia/equipe-filtros-fusao`](https://github.com/dioh-cpu/psyworld/tree/bia/equipe-filtros-fusao), `54e64b3`. Validar combinações de tier, elemento, classe e estrelas e verificar que as quatro vagas e a abertura da Ficha continuam funcionando. |
| **Aba Fusão de Estrelas na Equipe** | **Handoff; não concluída.** As regras estão confirmadas pelo usuário. Branch preparada `codex/fusao-estrelas-halloween` sobre `lab`; o agente interrompeu um patch local parcial e vai deixá-la limpa. Custos de T2–T5 por doces: 100/300/800/1.500. Estrelas 1★–5★: sem cópias; por estrela, 10% do valor-base das estrelas 6–10 do tier de nascimento (T1 20, T2 40, T3 60, T4 100, T5 200 doces). Da 6ª em diante, exigir cópias e doces. Custo-base de estrelas 6–10 por tier de nascimento: T1 200, T2 400, T3 600, T4 1.000, T5 2.000; multiplicadores por estrela-alvo: 1,00 até 10★, 1,20 em 11–15★, 1,30 em 16–20★, 1,40 em 21–25★, 1,50 em 26–30★. Preservar o tier de nascimento separadamente da força/tier atual; Onírico sazonal segue evoluindo após expirar o banner. Não inventar custos para outras cadências. |
| **Poções de XP na Mochila** | **Integrado na lab** no [#243](https://github.com/dioh-cpu/psyworld/pull/243), merge `d8291abf`. A separação é visual e usa o mesmo estoque legado. O erro ao abrir a Mochila foi corrigido em `6e4f58a8`. E2E passou nas três resoluções, com o último resultado publicado no PR. |
| **Layouts mobile já abertos** | #219 Missões, #220 Invocação, #221 Passe e #222 recompensa diária seguem em rascunho. Reusar os E2E registrados, conferir o que ficou efetivamente pendente e evitar duplicar o tutorial novo no #220. A partir do novo pedido, o jogo deve exigir landscape e bloquear o gameplay em portrait. |

## Integração e responsáveis

## Handoff para o próximo agente

- **Integrados na lab:** #241 (banner), #242 (resultado), #243 (poções), #244 (Passe Premium), #256 (tela cheia), #257 (HUD), #258 (arena mobile), #259 (tipografia da Guilda) e #260 (fundo portrait, porte/animações do Refúgio e batalha).
- **Atribuir pontos no Domador:** verificar na lab se o botão ainda faz a lista voltar ao topo. Se ocorrer, manter a posição de rolagem após atribuir o ponto.
- **Fusão sazonal:** branch `codex/fusao-estrelas-halloween` sobre `lab`; regras completas acima. O agente parou um patch local parcial e vai entregar a branch limpa para retomada.
- **Animações Banner Permanente:** [branch de retomada](https://github.com/dioh-cpu/psyworld/tree/codex/banner-permanente-integracao), commit preliminar `9b66589b`. Recalcular escala, confirmar sete direções, revisar os recortes e validar a integração. Ver [status](status/animacoes_banner.md).
- **QA visual:** strict E2E passou 23/23 em 1280×720 e 844×390; 740×360 teve 22/23 na execução concorrente por boot, e passou 23/23 isolado (boot 749 ms; Refúgio +478 ms). Em 390×844 o fluxo concluiu com minilog aberto/recolhido, poção, quatro aliados na Maré e fullscreen; 0 erros de página. Achado real: `#exp-nav` intercepta o centro do botão do minilog; só a borda esquerda é clicável. Sem PR de correção; ver `status/validacao_ui.md`.
- **Atlas Onírico:** abrir a ficha da espécie ao tocar no retrato do resultado. Implementação a começar sobre a lab atual.
- **Banner Permanente em retrato:** ampliar as criaturas em destaque e conferir a leitura dos nomes no celular. Tarefa ainda sem ajuste nesta frente.
- **Handoff imediato:** continuar os trabalhos locais em `/workspace/work/psyworld-fontes` e `/workspace/work/psyworld-oniricos-animacoes`. A frente de lock landscape precisa ser iniciada. #260 está pronto e já integrado em `lab` (c820223). Não fazer merge em `main`; não publicar; só o usuário publica.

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
