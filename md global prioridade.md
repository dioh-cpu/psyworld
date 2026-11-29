# md global prioridade

Atualizado em 29/11/2026. Repositório `dioh-cpu/psyworld`. Consulte primeiro este arquivo e depois o [status da Bia](status/bia.md) para retomar. [Link público de teste](https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html).

[Evidências e índice das 15 capturas da conversa](evidencias/prioridade-mobile/README.md). Os prints de testes estão na pasta `reproduzidas/`.

## Prioridade 0 — liberar o teste

| Responsável | Tarefa | Estado e próximo passo |
|---|---|---|
| Bia ou substituto | **Sempre abrir no Refúgio** após login de conta nova ou existente, entrada como convidado e recarregamento. A escolha de retrato ou tela cheia deitada só define a orientação. | **Código e testes feitos** na [PR #238](https://github.com/dioh-cpu/psyworld/pull/238), commit `a046519`. Validação registrada. O coordenador integra na `lab`. O Pages ainda serve a versão integrada. |
| Bia ou substituto | **Tutorial visível durante todo o fluxo**. No Refúgio, mostrar a próxima etapa enquanto os outros atalhos estão bloqueados. Na Invocação, manter ×10 acessível mesmo rolando o elenco. Após revelar e continuar, orientar a Campanha Mini 1-1 e a poção na Equipe. | **Código e testes feitos** no mesmo commit. Chromium como convidada em 1280×720, 844×390, 740×360, 390×844 e 360×740. Testados ambos os botões de orientação, rolagem até o fim do elenco, recarregamento no meio, vitória 1-1, poção e persistência. O nível do inicial foi elevado apenas no save de QA para acelerar a batalha. `npm test` passou com 469 JS + 75 Python. Conferência com conta real fica com o teste do usuário. |
| Coordenador | **Refúgio com quatro Oníricos e poções da Equipe** | **PRs abertos** [#235](https://github.com/dioh-cpu/psyworld/pull/235) e [#236](https://github.com/dioh-cpu/psyworld/pull/236). No #235, revisão `d392bc6` faz duas filas em retrato, separa atalhos/Passe/guia e conserva as posições em paisagem. A escala e a área transparente da arte foram corrigidas para Vaelirion não ficar pequeno ao lado dos T4. Testes nas cinco resoluções, prints e 461 JS + 75 Python no PR. #236 move o uso da poção para a Equipe. |
| Bia ou substituto | **HUD da Campanha principal** | **Em andamento.** Log aberto/recolhido, atalhos e Auto/Config precisam caber sem sobreposição. A correção em `bia/hud-sem-sobreposicao` separa as áreas em grade. Validar com movimento e controles, nas duas orientações. |

| Bia ou substituto | **Tela cheia em todos os menus e na arena** | **Pendente.** Botão flutuante para entrar ou sair de tela cheia, mantendo retrato ou paisagem. Considerar área segura e disponibilidade da API. |
| Bia ou substituto | **Enquadramento da batalha nas duas orientações** | **Pendente.** Branch de trabalho `bia/batalha-retrato`. Em retrato, separar título, ordem dos turnos, retrato do Domador, dica e ações. Em paisagem, dar espaço a unidades, barras e ações. Validar por exemplo em Torre da Maré, com quatro aliados e múltiplos inimigos. |

## Prioridade 1 — banner, revelação e visual de menu

| Tarefa | Estado e próximo passo |
|---|---|
| **Abyssar no Banner de Halloween** | **Em andamento** em `bia/halloween-abyssar`. A versão pública usa o WebP do elenco. O pedido é usar Abyssar com a capa aberta e dar a ele a maior proporção do elenco em retrato e paisagem, mantendo o arranjo. A alteração aponta para o mesmo `03-capa.png` que a batalha já usa, com coluna mais larga. Validar e abrir PR. |
| **Revelação de recompensas** | **Em andamento** em `bia/revelacao-retrato`. Aumentar as cartas e as figuras do lote de dez em ambas as orientações, aproveitando o espaço vertical e lateral. O código já mede a área livre e reorganiza as cartas ao girar. Falta validar a abertura, as dez cartas visíveis e o botão Continuar. |
| **Molduras do GPT em todos os menus** | **Em andamento** em `bia/molduras-menus`. Usar as artes por sistema em `assets/confusion/interface/feedback-rodada/molduras/`. Aplicar nos retângulos dos painéis, cards, detalhes e painel de filtros de Torres. Retirar dos nomes, rótulos, abas e botões pequenos. Conferir a margem dos títulos e o acesso aos controles em retrato e paisagem. DIOH292 ainda cuida do conflito do [#237](https://github.com/dioh-cpu/psyworld/pull/237) em Relíquias. |
| **Referências e animações dos Oníricos** | **Fonte encontrada.** A imagem na árvore de evolução/ficha do Gotalume precisa mostrar a pose atual, em pé sobre quatro patas. O PNG confirmado está em [codex/troca-sprites-iniciais](https://github.com/dioh-cpu/psyworld/tree/codex/troca-sprites-iniciais), no caminho `assets/confusion/interface/estrategia/reinos/existentes/vaelith/01-gotalume.png`. Usar `bia/retratos-oniricos` para a integração. Os materiais enviados para o banner estão nas branches [codex/banner-permanente-animacoes](https://github.com/dioh-cpu/psyworld/tree/codex/banner-permanente-animacoes) e [codex/lote-animacoes-2026-11-28](https://github.com/dioh-cpu/psyworld/tree/codex/lote-animacoes-2026-11-28). Identificar forma e direção, converter originais para o formato de animação que o jogo já lê e testar. O enquadramento geral dos cards do banner em retrato e a composição em paisagem foram aprovados pelo usuário. Ajustar só as artes e as proporções sinalizadas. |

## Prioridade 2 — Equipe e inventário

| Tarefa | Estado e próximo passo |
|---|---|
| **Filtros na Equipe** | **Pendente de implementação.** Coleção com filtros combináveis de tier, elemento, classe (Guerreiro, Mago etc.) e estrelas. Preservar as quatro vagas e a abertura da ficha. Branch local reservada `bia/equipe-filtros-fusao`. |
| **Aba Fusão de Estrelas na Equipe** | **Pendente de implementação.** Usar as regras já definidas para subir estrelas por tier e para duplicatas de banner, especiais e sazonais. A `lab` tem `custoEvoluirEstrela` e `evoluirEstrela` usando fragmentos e ouro. Localizar as regras completas de elegibilidade por banner/cadência antes de ligar o consumo a essa aba. A interface deve mostrar custo, materiais aceitos e resultado. |
| **Poções de XP na Mochila** | **Pendente.** Em Itens, listar estoque de **XP de Domador** e **XP de Onírico** como itens separados e com ícones distintos. As artes dos três tamanhos já existem em `assets/confusion/interface/eventos/halloween/itens/pocao_xp_{p,m,g}.webp`. Reutilizar essas artes quando aplicáveis. Conferir como o save antigo guarda poções e onde elas são obtidas e usadas. #236 cobre a posição dos botões da Equipe. |
| **Layouts mobile já abertos** | #219 Missões, #220 Invocação, #221 Passe e #222 recompensa diária seguem em rascunho. Reusar os E2E registrados, conferir o que ficou efetivamente pendente e evitar duplicar o tutorial novo no #220. A adaptação deve acontecer automaticamente ao girar. |

## Integração e responsáveis

- DIOH292 já integrou a correção de caminho do Pages no [#231](https://github.com/dioh-cpu/psyworld/pull/231). O link público chegou ao Refúgio e à Campanha Mini no teste convidado. Os ajustes novos abaixo da fila de PR ainda precisam entrar na `lab`.
- O [#223](https://github.com/dioh-cpu/psyworld/pull/223) está aberto com base antiga, mas seu head já é ancestral da `lab`. O coordenador decide o fechamento. Luna tem a confirmação dos textos principais e finaliza o [#207](https://github.com/dioh-cpu/psyworld/pull/207). Quando #236 entrar, alinhar a instrução de poção à Equipe.
- Bia cuida da interface. Se a Bia estiver indisponível, o usuário atribui a fila urgente ao substituto. DIOH292 valida a `lab`. Luna confere o celular físico com os prints disponíveis. Use 291 segue com documentação de economia. O ajuste de chefes e de curva de XP continua adiado.
- Faça um PR por tarefa contra `lab`. Registre `npm test` e E2E em 1280×720, 844×390 e 740×360 para telas. Some as resoluções em retrato quando a falha for em pé. Com checks verdes, deixe o PR fora de rascunho e comente “pronto para merge na lab”. O coordenador faz os merges. Só o usuário publica. Atualize o seu arquivo em `status/` e este quadro quando assumir ou concluir um item.
