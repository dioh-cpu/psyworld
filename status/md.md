# Passe, ovos e artes — andamento

## Lab · sessão de 2 de dezembro · #363–#370

**[Lab pública](https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0):** conteúdo até #369 (`ed7387ba`) confirmado no link pelas impressões Git de Formação, Nível, Missões, Halloween e Mini. João já recebeu o link em voz e no chat. HEAD de `lab` atualmente #370; não confundir com o que o Pages serve. Nenhuma alteração na `main`.

| PR | Estado | Entrega |
|---|---|---|
| [#363](https://github.com/dioh-cpu/psyworld/pull/363) | Público | Campanha Mini → Coletar tudo para baús de fase, com pagamento único e atualização direta. |
| [#364](https://github.com/dioh-cpu/psyworld/pull/364) | Público | IA Mini tática em 10% dos ataques elegíveis; respeita provocação e evita piora do ritmo de 1-4 observada no foco estrito. |
| [#365](https://github.com/dioh-cpu/psyworld/pull/365) | Público | Classes, elementos e atributos na Formação; símbolos elementais também na Equipe e no Refúgio. |
| [#366](https://github.com/dioh-cpu/psyworld/pull/366) | Público | Passe renovado com nível/XP, próxima recompensa, trilhas e calendário; preços e recompensas intactos. |
| [#367](https://github.com/dioh-cpu/psyworld/pull/367) | Público | Vitória horizontal com dano/cura efetivos, Equipe e baú local; Domador legível e molduras apenas em Personalizar; 30★ em um capítulo dá cinco tickets permanentes sem reabrir resgates. |
| [#368](https://github.com/dioh-cpu/psyworld/pull/368) | Público via #369 | Guia Campanha, Marcos e objetivos reais de Paralelas; XP do Domador na Mini e Vínculo para ambos; Força ataque para ambos, Vida/Defesa e poder elemental só Oníricos. Halloween sem aba Poções; Poção de Onírico bloqueada para Domador principal. |
| [#369](https://github.com/dioh-cpu/psyworld/pull/369) | Público | Quatro cards grandes 2×2 com retratos inteiros, Coleção lateral intacta. Refúgio/Mochila usam a mesma curva de nível do Domador. |
| [#370](https://github.com/dioh-cpu/psyworld/pull/370) · `036c114f` | Mesclado, Pages a confirmar | Códex com 207 entradas publicadas, arte original, filtros e consulta sem marcar descobertas. Repetição ativa não pede Continuar em vitórias; QA de seis vitórias seguidas, cancelamento e aba oculta em desktop e mobile. Avisar uma vez após confirmação. |

**Pendências e decisões.** Custo de 1★ a 5★ e Calabouço de Fragmentos de Estrela continuam em desenho. Confirmar se fragmentos substituem ou se somam às cópias, fases e valores antes de alterar a economia. Dez fragmentos a 1% com um por acerto equivalem a mil vitórias em média, não como requisito fixo. Curva de Teste de 4% no atributo de classe continua opt-in. Na 1-3, dois Planta são condição da terceira estrela, não do desbloqueio. Manguito e Musguito têm arte, mas não foram adicionados ao sorteio. Não mexer no Permanente até confirmação das taxas em aberto. **Reversão:** reverter apenas o merge correspondente na `lab`, testar dependências entre a repetição do #362/#367/#370 e o baú do #363/#367, sem limpar saves nem tocar na produção.

## Sessão de testes ao vivo · 2 de dezembro de 2026

**[Lab pública](https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0).** Estas entradas prevalecem sobre os estados históricos abaixo. Nenhuma entrega na `main`.

| PR | Andamento | Mudança validada |
|---|---|---|
| [#353](https://github.com/dioh-cpu/psyworld/pull/353) · `04b7d2a1` | Publicado e avisado | Comparativo de relíquias/arma única na Mini normal, conferido no combate e sem gravar ao abrir. #362 o recoloca na Equipe. |
| [#354](https://github.com/dioh-cpu/psyworld/pull/354) · `56ae6b16` | Publicado e avisado | Na Fazenda de teste, a escala do Onírico depende do posto e não da ocupação. Vagas, produção e isolamento do save mantidos. Incubadora é só demonstração, não deposita ovo ou Onírico na conta. |
| [#355](https://github.com/dioh-cpu/psyworld/pull/355) · `78875ea1` | Publicado e avisado | Sair volta à tela de conta e não reabre a sessão após reload; falha de autenticação não mostra sucesso falso. Save preservado em testes com provedor simulado. |
| [#356](https://github.com/dioh-cpu/psyworld/pull/356) · `4a1d5ab7` | Publicado e avisado | Seleção inicial maior, cenários por elemento e clipes laterais, teclado, toque e movimento reduzido. |
| [#357](https://github.com/dioh-cpu/psyworld/pull/357) · `516ab9b6` | Publicado e avisado | Refúgio: a troca compartilhada de Idle/andar não mostra mais a arte estática com zoom gigante. Testado com Brasinha, Gotalume e Sementil. |
| [#358](https://github.com/dioh-cpu/psyworld/pull/358) · `6c6d9674` | Publicado e avisado | Vale de Outono com mapa maior, pintura nova e marcadores legíveis; Domadores Auxiliares preenche a largura sem molduras douradas. |
| [#359](https://github.com/dioh-cpu/psyworld/pull/359) · `c8908f30` | Publicado e avisado | Mini normal e Equipe: Tanque > Suporte > Guerreiro em HP/DEF. Trovoresta perde HP e ganha ATQ; Melifalcão ganha ATQ sem mudar HP/VEL. Curva de teste, iniciativa e crítico mantidos. |
| [#360](https://github.com/dioh-cpu/psyworld/pull/360) · `a7a7eff0` | Publicado e avisado | Coleção à direita da Formação filtra por Nível, Tier, Estrelas e Elemento, sem mexer no save. |
| [#361](https://github.com/dioh-cpu/psyworld/pull/361) · `2339436d` | Publicado e avisado | Barra ilustrada no HUD novo, Cervomusgo Veneno, Cobrabúfalo Normal, dez poções pequenas (80 XP) para partidas novas. A recompensa da 1-1 não mudou. |
| [#362](https://github.com/dioh-cpu/psyworld/pull/362) · `90274472` | Publicado e avisado | Repetição da mesma fase opcional e cancelável; detalhes das habilidades na Equipe; Ficha & Evolução mantém três formas, fragmentos, XP, estrelas e equipamentos sem dados repetidos; Refúgio respeita forma atual do Trovoresta. |

**Decisões durante os testes.** Manter a dificuldade da 1-3 e 1-4. O playtest mostrou progresso por repetição na 1-3, com desafio preservado na 1-4. Vantagem do Gotalume na 1-1 vem de Água ×2 nas duas ondas, não de bônus incorreto; não reduzir seu poder por esse caso. A exploração de Água com Domador e equipe continua pela [entrada do piloto](https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0&idleAguaPiloto=1) → **Explorar com a equipe**; o farm automático ainda não troca os marcadores pelos personagens. O HUD jogável novo é na Mini → **Lutar**; **Prévia 4×4** é uma imagem, e **Batalha rápida** não abre a arena.

**Permanente ainda não publicado:** bloquear as formas evoluídas até a conclusão do Capítulo 4, manter os três iniciais no pool, revisar Ignavor F2 T4 e aguardar confirmação se 7% e 5% são por Onírico ou pelo grupo. A garantia de T5 não deve ser consumida enquanto não houver candidato elegível. A evolução normal e os banners sazonais ficam separados. As artes e o Idle de Vento de Dracovelo preparados para o Flow não entraram no jogo nem no banner.

## Decisão de elenco — Dragões (2 de dezembro)

- João excluiu **a linhagem inicial inteira** do banner de Dragão: Gotalume, Vaelith e Vaelirion não são candidatos. Não modificar seu papel de inicial ou as fontes atuais (Permanente/Passe).
- Dracotiran e Wyvernodon seguem somente em Dinossauros. Calaverno é material de QA. João aprovou a direção da primeira arte original de Dracovelo, sem inclusão em sorteio. Revisão de artes pausada por João, que vai trabalhar no Flow; não substituir nem remontar ZIP sem nova direção.
- O primeiro ZIP reunia referências existentes, não artes novas nem elenco aprovado. Decisões anteriores que tratavam a linhagem inicial como candidata estão superadas. Não publicar a prévia antiga nem alterar sorteios ativos.

## Balanceamento e prévia da Fazenda — 2 de dezembro

- [#351](https://github.com/dioh-cpu/psyworld/pull/351) · Crítico base na Campanha Mini: 10% para as demais classes, 15% para Assassino, aliados e inimigos, inclusive ondas. Equipamentos somam em uma rolagem; dano, recarga e outros modos intactos. A Ficha mostra a chance da Mini. Mesclado só na Lab em `379737e2`; publicado, conferido e avisado a João.
- [#352](https://github.com/dioh-cpu/psyworld/pull/352) · **Curva de teste** opcional na Mini, com piso 2% bilateral (HP/ATQ/DEF/VEL) e 4% total no atributo de especialidade: Guerreiro ATQ, Assassino VEL, Tanque DEF, Suporte HP. A curva normal é padrão; nível das fases, tiers, estrelas, recarga e recompensas inalterados. Ficha ainda usa curva normal; as lutas salvam no perfil usado, então testar do zero como Convidado separado. 62 testes combinados e 1-1 no Chromium mobile/desktop, mais validação isolada de níveis altos até Nv600. Mesclado só na Lab em `72dc74ac`, deploy 46851801790; quatro arquivos conferidos por hash e modo de teste entregue no chat. Próximo: observar o playtest do João e deixar legível na Ficha o que as relíquias acrescentam antes de sugerir novo ajuste.
- [#350](https://github.com/dioh-cpu/psyworld/pull/350) · Fazenda contínua confirmada no Pages em cinco arquivos e link entregue; prévia isolada com ponte ilustrada, arraste e terreno vizinho, sem save de conta ou desbloqueios.
- #349 panorama do Vale e #348 movimento contínuo de Água confirmados no link público e já avisados.

## Continuidade — batalha e artes · 2 de dezembro

- [#347](https://github.com/dioh-cpu/psyworld/pull/347): novo layout padrão apenas na Campanha Mini, com **Layout antigo** para reversão na aba. Confirmado no link público da Lab e avisado a João. Testes 667×320/740×360/1280×720, 4×4 de QA com Abyssar, entrada e retorno reais, 517 JS e 75 Python.
- [#349](https://github.com/dioh-cpu/psyworld/pull/349): panorama novo no Vale de Outono só em fases comuns da Mini com HUD novo, sem alterar outras arenas. O fundo anterior permanece como fallback, pixels iguais no teste com 404. 8 cenários Chromium e 28 testes focados; mesclado na Lab em `5a934e86`, verificação pública pendente.
- Pacote provisório de referências Dragão entregue a João. Nenhum elenco ou sorteio alterado.
- João pediu não interromper as demais frentes. [#348](https://github.com/dioh-cpu/psyworld/pull/348) Movimento contínuo na exploração manual de Água: tocar dá um passo; segurar e soltar controlam a caminhada; foco volta ao botão Explorar. 15 testes e Chromium mobile/desktop; mesclado na Lab em `75d3ed4f`, verificação pública pendente. Fazenda contínua já tem arraste e câmera testados localmente; acabamento da ponte em revisão, ainda não publicado.

## Lab — 2 de dezembro · #344 a #346

- [#344](https://github.com/dioh-cpu/psyworld/pull/344) · Novo layout jogável da Campanha Mini. No seletor, acione **Batalha nova** e inicie uma fase. Testes com fase real 1-6 e oito vagas de QA, sem alterar regras ou save.
- [#345](https://github.com/dioh-cpu/psyworld/pull/345) · No [piloto Água](https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0&idleAguaPiloto=1), escolha **Explorar com a equipe** para mover o Domador com a formação na praça. Patrulha automática é a entrada padrão; sem alterar recompensas ou formação.
- #344 e #345 disponíveis na Lab pública; [deploy concluído](https://github.com/dioh-cpu/psyworld/actions/runs/46844283286) e sete arquivos verificados pelos hashes. Não houve alteração da `main`.
- [#346](https://github.com/dioh-cpu/psyworld/pull/346) · **Abyssar:** decisão final de João é usar o mesmo loop de 4 s do aliado e espelhá-lo apenas no lado inimigo. As duas versões separadas foram descartadas. Comparação espelhada entregue no chat, teste real 1-1 no HUD novo e fixture 4×4 em celular/desktop. Mesclado só na `lab` em `42fe42b2`; arquivo WebM e código do jogo conferidos por hash na Lab pública. Arte do banner, Equipe, Refúgio e Idle de Água intacta.
- Próxima rodada por prioridade de João: batalha e artes. Frentes independentes: tornar o novo layout da Mini o padrão somente se validado com opção de reversão; revisão focal da arte da arena; auditoria de animações no 4×4; inventário de fontes do pacote Dragão, sem alterar sorteios. Fazenda e expansão do Idle em segundo plano.

## Atualização — 2 de dezembro de 2026 · PRs #339–#342 e entregas

**[Lab pública](https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0):** `fbaf1821` (#342). Sem publicação na `main`.

| Mudança | Estado |
| --- | --- |
| [#339](https://github.com/dioh-cpu/psyworld/pull/339) · Missões Paralelas | Subidas reais de nível contam para Treino da Equipe; invocações concluídas do Permanente contam para Chamado do Banner. |
| [#340](https://github.com/dioh-cpu/psyworld/pull/340) · Torres | Menu novo e legível no celular; dificuldade, requisitos e prêmios preservados. |
| [#341](https://github.com/dioh-cpu/psyworld/pull/341) · Maré nas Redes | Mochila cheia deixa a relíquia pendente para resgate posterior, sem repetir a batalha. |
| [#342](https://github.com/dioh-cpu/psyworld/pull/342) · Interface | Retira as molduras ornamentais douradas do Refúgio, de Missões/Marcos e de Relíquias; preserva foco e seleção. |

- **Entregas fora do jogo:** ZIP dos Dinossauros com 150 artes validadas e índice para o Flow; pacote do Halloween com 13 artes oficiais; MP4 do Idle do Abyssar com asas e pata restauradas e loop de 4,8 s.
- **Prioridades para integração na Lab:** animação corrigida do Abyssar mantendo a arte estática do banner e da Equipe; controle do Domador e quatro Oníricos no Idle de Água; HUD novo da batalha da Campanha Mini. Esses três itens ainda não foram confirmados na versão pública nesta revisão.
- **Dragão:** Dracotiran e Wyvernodon permanecem somente em Dinossauros. Gotalume é candidato de prévia, não decisão de elenco; Calaverno ainda não faz parte dos sorteios publicados. Nenhum sorteio foi alterado por essa revisão.

## Histórico — 2 de dezembro de 2026 · PRs #331–#338

**Lab pública, arquivos conferidos:** [jogo](https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0). `lab` em `1b2a2ab3` (#338). Os testes de viewport em Chromium não substituem recepção no aparelho físico. Nada na `main`. Este quadro atualiza as referências antigas ao HEAD abaixo.

| PR | Entrega na Lab | Verificação |
|---|---|---|
| [#331](https://github.com/dioh-cpu/psyworld/pull/331) | Atalhos para Formação; Formação e Autoformar acessíveis na Mini sem alterar o time só de abrir. | Chromium 667×320/740×360 e retorno à fase. |
| [#332](https://github.com/dioh-cpu/psyworld/pull/332) | Luz: +50% uma vez no escudo de habilidade por turnos. Sem mudar Trevas, cura ou Idle. | Casos do motor e suíte: 513 JS + 75 Python. |
| [#333](https://github.com/dioh-cpu/psyworld/pull/333) | Mochila/Domador: remove molduras ornamentais, preserva foco e contraste. | Chromium 667×320/740×360/1280×720. |
| [#334](https://github.com/dioh-cpu/psyworld/pull/334) | Formação: mínimos e vagas livres explícitos, equipe preservada no erro e algoritmo intacto. | 6 testes focados e E2E desktop/toque. |
| [#335](https://github.com/dioh-cpu/psyworld/pull/335) | Florivel F3: tira pulinhos do repouso frontal, sem tocar caminhada ou outras direções. | Dois ciclos e fallback em Chromium móvel/desktop; hash público. |
| [#336](https://github.com/dioh-cpu/psyworld/pull/336) | Idle Água: Voltar ao Refúgio sem recarregar, em tela cheia e no aviso de rotação. | Chromium móvel com zoom e reentrada; arquivos públicos. |
| [#337](https://github.com/dioh-cpu/psyworld/pull/337) | Cards dos banners mostram a silhueta inteira sem mexer no conteúdo ou nas chances. | Abyssar/Cervomusgo em três viewports, 21 testes e hashes públicos. |
| [#338](https://github.com/dioh-cpu/psyworld/pull/338) | Ovos da Loja da Torre Halloween vão à Mochila e eclodem no tier sazonal; recupera compras antigas comprovadas, sem duplicar. | 24 testes, E2E desktop/740×360 com recarga e hashes públicos. |

- **Ainda fora da Lab:** modo de teste do movimento do Domador e visual dos quatro Oníricos no Idle Água, visual das Torres sem mudança de regras, revisão de molduras em Refúgio/Missões/Relíquias, cenário da Coleção e prévia só de catálogo do Dragão.
- **Dragão:** incluir no seu banner os Oníricos já cadastrados com traços dracônicos verificáveis, sem sorteá-los nos demais banners. Preservar iniciais escolhidos, dados já obtidos, Passe e ovos; a prévia não muda sorteios ativos. Candidatos da primeira prévia: famílias Gotalume, Dracotiran e Wyvernodon. Calaverno permanece em teste, não em elenco publicado.
- **Artes Flow:** Halloween foi entregue em ZIP com 13 PNGs do jogo e prompt global; Abyssar tem recorte 16:9 e prompt de 6 s separados, ainda em teste de animação. Dinossauros: 50 famílias × 3 formas, produção em lotes, o ZIP final de 150 ainda não foi entregue. Todos os PNGs finais precisam passar revisão de nitidez e folga nas extremidades em 16:9.
- **Bugs de missões a corrigir:** Treino da Equipe (`par_1_5`) e Chamado do Banner (`par_1_9`) não registram ações válidas; Maré nas Redes (`par_1_1`) perde a relíquia se a Mochila está cheia. A falha dos ovos Halloween foi corrigida pelo #338.

## Estado vigente — 1º de dezembro de 2026

Este quadro atualiza o andamento sem substituir os registros históricos abaixo. **Lab pública**: [jogo](https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0), [#312](https://github.com/dioh-cpu/psyworld/pull/312) · `ccedd4e`. Consulte o [quadro dos agentes na `lab`](https://github.com/dioh-cpu/psyworld/blob/lab/confusion/AGENTES.md) para regras, donos e mapa de entregas #298–#312. Coordenação fica separada de produção; nada na `main` sem autorização explícita.

| Frente | Status comprovado | Dono / pendência real |
|---|---|---|
| Campanha antiga, Mundo e Reinos | Fora do fluxo da Lab, sem apagar dados, [#301](https://github.com/dioh-cpu/psyworld/pull/301). A Mini e a abertura pelo Refúgio ficam. | Não atribuir de novo a Bia, Use 291 e asutaroto291. Não reabrir a remoção física sem novo escopo. |
| Batalha, Equipe, Formação e Relíquias | #298–#311: VFX no alvo, espaçamento e variantes de poses; 19 fundos da Equipe, Formação separada com Autoformar, times, arraste e Detalhes; compatibilidade de Relíquias visível. [#275](https://github.com/dioh-cpu/psyworld/pull/275) já tratou autoavanço/cut-in dos modos do PR. | Um integrador por tela. #252/#245 podem se sobrepor ao #311; conferir antes de retomar. Arena temática ainda é piloto local; não se mexe na dificuldade da Mini. |
| Campanha Mini e prêmios | [#306](https://github.com/dioh-cpu/psyworld/pull/306): 1-1 vence solo com os três iniciais. [#309](https://github.com/dioh-cpu/psyworld/pull/309): substituído o prêmio de 90 mil XP no baú de 20 estrelas do capítulo 1. [#310](https://github.com/dioh-cpu/psyworld/pull/310): baús animados com recibo, prévia com ondas e vantagens. | Balanceamento/QA: repetir 1-2, ganhar 1–2 níveis e testar 1-3; curva global de XP e dificuldade permanecem. Depois da auditoria #312, a regra de 100 diamantes × capítulo para o baú de 10 estrelas foi mesclada à Lab no [#315](https://github.com/dioh-cpu/psyworld/pull/315). |
| Tutorial, Penúmbrio e Luz/Trevas | [#312](https://github.com/dioh-cpu/psyworld/pull/312): 10 invocações na trilha da primeira vitória, guia da poção pela ficha, Xistolim F1, Penúmbrio inicial salvo preservado com fallback visual, ovo único de Penúmbrio ou Solinho ao vencer o chefe do capítulo 8. | Regras/economia + UI: ligar efetivamente o banner ao predicado publicado; catálogo/pity amplo segue aberto. O capítulo 4 antigo não vale para Luz/Trevas. Não confundir com Torres: [#288](https://github.com/dioh-cpu/psyworld/pull/288) permanece. |
| Idle: lógica de área, ligação e câmera | #286, #287, #289, #290, #291, #292 e #294 **já mesclados**; #284 fechado sem merge. #293 trouxe a seleção inicial, ainda com Fogo/Planta/Água sobre `farm-r1` e Fanalino provisório. | Catálogo real dos 19 elementos: asutaroto291; menu e pools: dioh293; patrulha específica e E2E: dioh292. Doze `farm-r*` não são o catálogo de 19. |
| Idle: mapas, efeitos e som | [#295](https://github.com/dioh-cpu/psyworld/pull/295) e [#297](https://github.com/dioh-cpu/psyworld/pull/297) em rascunho. Piloto Água em preparação/validação; não equivale aos 171 fragmentos finais. #297 contém 19 loops FLAC e módulo de mudo, ainda sem integração no fluxo. [#296](https://github.com/dioh-cpu/psyworld/pull/296) é um rascunho de status para `coordenacao`, não publicação do som. | GPT/Codex (fragmentos), Luna (câmera e efeitos), dioh292 (QA), Patrícia (áudio); faltam loops do Flow e pontos de ancoragem para efeitos, validação de spawn/câmera antes de ativar área. |
| Cobertura de animações | Xistolim F1 entregue no #312 e lateral de Vaelirion no #304. Cobertura de todo o elenco ainda não concluída. | dioh292/UI: validar fontes por espécie e evolução, incluindo lacunas Fanalino/Cerifogo; não reutilizar vídeo de outra forma. |
| PRs antigos | Abertos para Lab: #252, #245, #220 e #219; rascunhos #207, #192 e #164. #230 fechado e mesclado; #223 fechado sem merge por redundância. #268 e #269 já estão mesclados na Lab; o status divergente abaixo é histórico. | Coordenação/QA: comparar #207 e #220 com #312; revalidar #219 para a base atual e só fechar/mesclar #245/#252 após comparação. Arte ainda depende de aceite das amostras #164/#192 quando houver escopo não coberto. |

> As seções de 30/11 abaixo ficam como histórico, inclusive responsáveis anteriores e autorizações daquela rodada. Propostas de alteração de progressão, valores T5, fases, clareiras e outros banners não equivalem a decisões vigentes. A divisão atual permite trabalho paralelo, com um dono por entrega; revisões duplicadas não viram tarefas novas automaticamente.

---

### Atualização da Lab e prioridades seguintes

- **[PR #323](https://github.com/dioh-cpu/psyworld/pull/323) publicado só na Lab:** Refúgio → Temporada & Passe → Prévia do Passe Cosmético. Três artes existentes/provisórias, catálogo fixo de aparência e R$ 3,49 como referência simulada. Nenhum checkout, cobrança, assinatura, sorteio, bônus, entrega ou persistência; Passe atual intocado. QA: Chromium 740×360 e 1280×720, 512 JS e 75 Python. Reversão isolada pelo PR. Antes de pagamento real, revisar classificação indicativa, controles parentais e plataforma; manter dinheiro separado de ovos, sorteios e poder.
- **[PR #324](https://github.com/dioh-cpu/psyworld/pull/324) publicado só na Lab:** Refúgio → Atalhos → Menu Principal → Kit Boas-vindas · Prévia. Skin Brasa do Refúgio em uma das três opções de inicial, efeito de entrada e lanterna decorativa; artes ilustrativas, preço de R$ 4,99 simulado. Sem cobrança, conta, progresso ou sorteio; separado do Passe e da Loja de Votação. QA: 512 JS, 75 Python, Chromium celular/PC. Reversão isolada pelo PR.
- **[PR #325](https://github.com/dioh-cpu/psyworld/pull/325) publicado na Lab:** R$ 4,99 é o piso decidido por João e a nova referência simulada do Passe Cosmético. Kit já segue o valor. Não prova valor aceito por uma integração, e nenhum pagamento foi ativado.
- **[PR #326](https://github.com/dioh-cpu/psyworld/pull/326) publicado na Lab:** piloto opt-in de produção na Fazenda com Fornalha/Fogo, Madeireira/Planta e Mina/Terra, todas automáticas, bônus por quantidade e tier de Oníricos, idle/walk e materiais na Mochila de teste. 5 vagas globais no piloto; sem preço, save real, janela offline ou economia. Incubadora ainda separada; expansão, rendimento, custos e integração no jogo precisam ser definidos/testados.
- **[PR #327](https://github.com/dioh-cpu/psyworld/pull/327) publicado só na Lab:** visual Brilhante como paleta alternativa na prévia do Kit, com os Idle laterais oficiais de sete das nove formas; Vaelith e Brotavel sem clipe lateral. Artes originais no Anel e na Lanterna; anel estático. Retratos antigos não viraram sprites. R$ 4,99 simulado, sem compra, save ou atributos. 512 JS, 75 Python e Chromium em 1280×720, 740×360 e 667×320. O MP4 de comparação e WebM alfa do Brasinha a partir dos frames originais foram enviados à parte e não pertencem ao PR.
- **Brilhante no gameplay:** João confirmou que deve ter bônus além da cor. Fixture independente testa +30% de HP/ATQ/DEF base de nível e papel uma vez, sem compor equipamento/buffs/estrelas, mantendo espécie/tier e o bônus nas evoluções. Não ativado na Lab. Sem Velocidade é hipótese de teste; obtenção, PvP e regra real do jogo ainda não definidos. Manter o bônus separado de vendas.
- **[PR #328](https://github.com/dioh-cpu/psyworld/pull/328) publicado na Lab:** [piloto espacial](https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/fazenda-qa.html?piloto=1&vista=espacial) com cenário costeiro original e quatro construções ilustradas. Postos clicáveis com contribuição individual e caminhada no solo; incubação de um ovo descartável. Chromium em 4 tamanhos, 512 JS, 75 Python e 4 focados. Preserva modo anterior, save, conta e economia; sem produção offline. Reversão isolada pelo PR.
- **Expansão da Fazenda (direção aprovada):** pátios amplos e novos terrenos conforme nível da Fazenda e materiais. Sugestão de design: nível libera área, materiais constroem estruturas; níveis, custos, construção canônica e produção offline ainda não definidos. Incubação antecede cruzamento.
- **[PR #329](https://github.com/dioh-cpu/psyworld/pull/329) publicado na Lab:** Perfil do Domador → aba Domador com saldo e efeitos dos atributos mais claros, foco preservado e sem moldura decorativa. Não muda regras, pontos ou save; Chromium em 3 telas e suíte completa.
- **[PR #330](https://github.com/dioh-cpu/psyworld/pull/330) mesclado só na Lab:** piloto Água opt-in em 3×2, mesma arte, variante leve em viewport pequeno, 2,83 MB entre as duas densidades e miniatura carregadas apenas sob demanda. Não altera Idle padrão, áudio, spawns, economia ou save. Sem emendas perceptíveis em Chromium a 100/200%; fonte nativa 1672×941 e texturas ampliadas, precisa de teste físico. 3×3 fica plano B.
- **Batalha e Fazenda (correções posteriores de direção):** não usar comparação de escala no HUD antigo. Primeiro aproximar a batalha jogável da arte aprovada de Prévia 4×4/Moldura do #302; auditar pelo caminho Campanha Mini → Lutar, sem mexer em combate. Na Fazenda, tratar como mundo contínuo em tela inteira que ganha áreas contíguas; não trocar de mapa. Ajustar textura das construções ao cenário, começando pela Fornalha, antes de substituir artes.
- **Recorte recomendado para beta fechada (não é compromisso de lançamento):** capítulo 1 da Mini jogado por contas novas sem recarga, uma área Idle Água completa e validada (incluindo arte/câmera/som/pools), QA em celular/PC, cadastro e recuperação sem perda de progresso e página/privacidade/suporte. Teste humano até o capítulo 8 no Fácil com os recursos gratuitos antes da campanha completa.
- **[PR #317](https://github.com/dioh-cpu/psyworld/pull/317) publicado:** em paisagem curta, Missões → Paralelas mostra o detalhe antes da lista; Invocação → Permanente mostra os botões acima da arte. Não muda regras, custos ou tutorial. Reversão isolada pelo PR.
- **[PR #318](https://github.com/dioh-cpu/psyworld/pull/318) mesclado:** Idle → Onde caçar? mantém título, Cancelar, áreas e foco acessíveis em telas curtas. Sem mudanças de catálogo/câmera. Diferenciar merge de confirmação do Pages.
- **[PR #319](https://github.com/dioh-cpu/psyworld/pull/319) mesclado:** arte própria Vale Ecos da Maré no Resultado da Mini, sem moldura decorativa, ações acessíveis em paisagem curta e XP separado do ícone da poção. Outras modalidades mantêm sua arte. Sem mudança em combate, prêmios ou tutorial; teste Chromium em três resoluções e reversão isolada pelo squash.
- **[PR #320](https://github.com/dioh-cpu/psyworld/pull/320) publicado:** Equipe preserva posição e foco ao selecionar e voltar da Ficha; validar separadamente nos outros menus.
- **[PR #321](https://github.com/dioh-cpu/psyworld/pull/321) mesclado:** Ficha e Evolução 16:9 com três formas, atual, bloqueadas cinza, próximo elegível com brilho e requisitos; não altera evolução/tier. Conferir deploy antes de anunciar.
- **Velocidade:** maior valor deve jogar primeiro; só buff lançado de Velocidade reduz recarga. Protótipo `4dda7aa`, sem publicação. Não incorporar mudanças de prazo do Abade nem usar novos buffs de tier para a fila sem aprovação/testes.
- **[PR #322](https://github.com/dioh-cpu/psyworld/pull/322) publicado na Lab:** regras e interface de tier fixo implementadas juntas, sem rebaixar nem consumir itens em saves legados. Evolução normal mantém requisitos; estrelas sobem, e doces continuam aceitos na Loja. Sem novo desbloqueio de forma sazonal ou rebalanceamento de atributos. QA: 512 JS, 75 Python, 2 focados e Chromium desktop/celular. Verificar Pages separadamente.
- **Estrelas (decisão posterior):** máximo 30★, 1★ base; +20 pontos percentuais por avanço comum e +40 ao chegar em 6/11/16/21/26/30★. Soma uma vez sobre os atributos base, não multiplica no total acumulado. Até 5★, usar Oníricos do mesmo elemento; depois, cópias idênticas ou essência mítica. Quantidades e a definição completa de cópia continuam pendentes. Não mexe no tier de origem.
- **Abyssar (Torre Halloween, projeto):** marcos 100/200/300/400 com 1% na primeira vitória; repetição paga uma nova chance de 0,03% só no 400, vitória jogada, sem conclusão rápida e sem limite diário. Proteger contra replay do mesmo resultado; não cobrar dinheiro ou alterar odds do banner. Apenas fixture, sem publicação.
- **Fazenda:** incubação prioritária; base técnica local com 1 espaço e reserva persistida de ovo, sem duplicar eclosão. Definir tempo e regra de aquisição antes de substituir eclosão instantânea. Cruzamento/mutação separados; regras antigas incompatíveis com tier fixo ainda não reaproveitadas.
- **Decisão posterior: tier fixo.** A partir da obtenção, o tier não sobe; progride por estrelas. A forma não pode elevar a raridade, nem um T1 deve herdar automaticamente a aparência exclusiva de um T5 de origem. Preservar níveis, estrelas, itens, doces e tier atual de saves antigos quando o tier de origem não puder ser provado; sem migração destrutiva. Revisar os caminhos via item de tier, doces de Halloween, evolução de iniciais e normalização de Noctarn. A nova regra sazonal de desbloqueio de formas não está definida aqui. UI, lógica e QA devem ser integrados antes de ativar.
- **Tier sazonal:** a Lab aplica a regra antiga e não reproduz a especificação. Simulação até +50% piorou T4/T5 sem peças, não publicar. Direção: bônus sazonal T5 de +80% aplicado uma vez ao subtotal (base, fixos aprovados, equipamento); 500+500→1.800. Não multiplicar de novo o T1 calculado nem duplicar origem. Luz/Trevas separadas. Fixos ausentes por atributo/tier continuam pendentes de tabela. O piloto não recalibra fase, nem afirma valores fixos de ATQ/DEF.
- **Partida de conta nova no Fácil:** a primeira derrota foi na elite 1-5. Duas repetições da 1-4 deram +89 XP por Onírico cada, e a mesma equipe venceu a 1-5 no Manual sem novas poções. É evidência desse save, não conclusão para C8 ou para a dificuldade toda.
- **Prioridade:** Campanha Mini e Idle. Revisar todos os menus da Lab, preservando arte própria aprovada e retirando molduras decorativas sem remover foco, seleção ou contraste. Criar guias interativos opcionais e revisitáveis por menu; trilha obrigatória da 1-1 continua separada. Missões novas ligadas a ações reais, sem inventar prêmios. Resultado da Mini: arte nova e ações de toque em validação separada.
- **Mapas Idle:** primeiro lote Água/Fogo/Planta. Cada mapa tem identidade visual própria; ângulo comum, rotas caminháveis, zoom e costuras 3×3. Água tem tiles nativos de teste, mas a primeira emenda não passou visualmente. Fogo/Planta têm prévias e ainda não têm atlas nativo aprovado.
- **Protótipos separados:** Corrida 2D local, sem economia/save. Expedição 3D de captura permanece em segundo plano; não apresentar geometria provisória como piloto. Planejar cenário e Oníricos autênticos, ação em tempo real, captura e controles de celular; Legends: Z-A é referência de ritmo, não de assets.
- **Supremas:** implementar preferência por vídeo no menu e manter o impacto na arena independente do clipe. Referência inicial de Hora do Terror entregue para o teste do Flow, sem novo MP4 publicado. **Dragão de Halloween:** dois MP4 em avaliação de animação em 3/4 e espelho; Dragão/Fantasma é recomendação de teste, raridade e configuração do banner não definidas. Preservar a chance e garantia do Abyssar.

### Decisões mais recentes e execução

- **Fácil:** chefes sobem 10 níveis de um capítulo para o próximo (C1 Nv. 10, C8 Nv. 80). É uma meta de design, não o nível que a Lab executa hoje; na base auditada, o chefão do C8 está no Nv. 210. Nv. 200 foi dado como referência do capítulo 10 no Normal, não como alvo do Fácil. Não alterar dificuldade com base somente em simulação. Playtest em conta nova pela interface, sem recarga/Halloween, observando repetições, estratégia, equipes, cópias/tier, evoluções, equipamentos e essências das torres.
- **Recompensas:** baú de diamantes por capítulo: 100 no C1, 200 no C2, em diante. Implementado no baú existente de 10 estrelas ([#315](https://github.com/dioh-cpu/psyworld/pull/315)), sem duplicar resgates antigos; não mexe na curva global, nas fases nem nos marcos de 20/30 estrelas. Coleção (diamantes por espécie/tier/forma) ainda precisa de tabela e regra de resgate; não contar como saldo disponível.
- **Halloween:** Abyssar com 1% e garantia na 150ª invocação se ainda não saiu um T5; ajuste e reabertura da edição de teste pela [#316](https://github.com/dioh-cpu/psyworld/pull/316), até 31/12/2026 na Lab. Os 2 pontos percentuais restantes ficam no T1; preço, elenco, tickets e contador existentes foram preservados. Outros percentuais discutidos: Mensal 2%, Quinzenal 3%, Semanal 4%, Permanente 5%. Cada categoria precisa de auditoria, sem presumir que já está aplicada. Catálogo/variações por banner não fechado.
- **Luz/Trevas:** somente após vencer o chefe do capítulo 8; o ovo único já funciona, a ligação do banner ainda falta. Travas das Torres (C4/C10) são independentes.
- **Idle Água:** nove WebPs e carregamento sob demanda prontos para revisão local, testados em três tamanhos de tela. O piloto foi ampliado a partir de uma imagem menor, não atende ao requisito de resolução nativa. Ainda não publicado. Faltam integração de pools reais, os demais mapas e material para camadas animadas. Som ambiente tem 19 loops prontos em rascunho; falta ligar ao fluxo. 
- **Animações:** cobertura confirmada de 9 das 26 formas sorteáveis no Permanente; três iniciais base com repouso/caminhada. Próximo lote prioritário: Tatuveludo, Fanalino e Cobrabúfalo F1, sem substituir a animação pela de outra evolução. 
- **Outras entregas:** arenas temáticas em validação visual sem mudar HP ou dificuldade; Missões e Invocação mobile em revalidação; Torres/Passe em QA (rotativas ainda sem progresso/resgate no jogo). Chat em tempo real, trocas e mercado seguem como desenho, sem implantação ou recarga autorizada.

## Histórico

| data | tarefa | estado | PR/commit | feito | precisa / responsável |
|---|---|---|---|---|---|
| 2026-11-30 | Passe: borda prata FREE, missões sem bordas e dica de rolagem | FEITO | [PR #269](https://github.com/dioh-cpu/psyworld/pull/269), merge `ae1b16bc` | 25 cards FREE prateados, 25 Premium com moldura preservada, 4 linhas de missões sem bordas; dica sutil de rolagem aparece com conteúdo abaixo e some no fim. `npm test`: 489 JS + 75 Python; E2E local 1280×720, 844×390, 740×360; sem overflow/erro de página ou assets ausentes. `/api/confusion-config` retorna 404 no servidor estático; save local funcionou. Capturas em `docs/qa-passe-trilha-free/`. | Integrado à `lab`. |
| 2026-11-30 | XP do Passe | FEITO | [PR #268](https://github.com/dioh-cpu/psyworld/pull/268) | +10 XP por vitória na Campanha Mini. O ganho de +1 XP por Onírico abatido já existia. | PR pronto; coordenador revisa/integra na `lab`. |
| 2026-11-30 | Drops de ovos | FEITO | [PR #267](https://github.com/dioh-cpu/psyworld/pull/267) | 3% por vitória na Campanha Mini e 1% no Auto/AFK. Simulação: 10h AFK produziram 960 abates e 12 ovos num seed (média esperada 9,6); 20 fases Mini distintas produziram 1 ovo num seed (média esperada 0,6). | PR pronto; coordenador revisa/integra na `lab`. As contagens são amostras de um seed; as médias correspondem às probabilidades configuradas. |
| 2026-11-30 | Tela da Equipe: palco e ficha | FEITO | [PR #270](https://github.com/dioh-cpu/psyworld/pull/270), merge `4a9b2d17`; correção visual [#273](https://github.com/dioh-cpu/psyworld/pull/273), merge `924886dd` | A ficha exibe arte transparente em alta resolução (1536×864) da forma atual, sem ampliar o preview de idle 256×256. Level +/Tier Up/Star Up; corpo inteiro visível. `npm test`: 477 JS + 75 Python; E2E 1280×720, 844×390 e 740×360; 0 erros de página/HTTP. Capturas em `docs/qa-equipe-arte-alta/`. | Sem pendência visual na ficha; idle animado permanece nas telas de Refúgio e batalha. |
| 2026-11-30 | Animações em batalha e no Refúgio | FEITO | [PR #271](https://github.com/dioh-cpu/psyworld/pull/271), merge `327ebe1c` | dioh292 integrou loops WebM alfa para 19 formas do Banner Permanente e 3 iniciais. E2E em batalha e Refúgio passou nos três tamanhos; 0 erros de página/HTTP. | Fanalino, Xistolim e Cerifogo ainda não têm vídeo; podem ser acrescentados quando os assets estiverem disponíveis. |
| 2026-11-30 | Idle frontal HD na Equipe | FEITO | [PR #276](https://github.com/dioh-cpu/psyworld/pull/276), merge `2fa36fa7` | 19 formas permanentes ganharam loops frontais WebM alpha 512×512 usando os MP4 1080p originais; inventário usa os loops HD e batalha/Refúgio mantêm os atuais. `npm test`: 477 JS + 75 Python; E2E 1280×720, 844×390 e 740×360. | Brasinha, Gotalume e Sementil não têm fontes frontais HD; arte estática até o usuário fornecer novos frames. ZIP com 25 referências PNG 256×256 entregue ao usuário. |

## Direção nova (30/11, decisão do usuário)

Cada tarefa tem um responsável externo. O chat não executa mais nada; os agentes de fora assumem e registram aqui.

| data | tarefa | estado | PR/commit | feito | precisa / responsável |
|---|---|---|---|---|---|
| 2026-11-30 | Remover a Campanha principal por completo; Torres passam a exigir fase da Campanha Mini | PENDENTE | — | Some do jogo, com os menus e o fluxo ligados a ela (`regiao1-conta.js`, `abrirRefugioPrimeiro`). A Campanha Mini fica. | Use 291 (reatribuído de asutaroto291, cota diária restaurada) |
| 2026-11-30 | Remover Mundo e Reinos | PENDENTE | — | Retirar os dois do menu e do fluxo. | Use 291 (reatribuído de asutaroto291, cota diária restaurada) |
| 2026-11-30 | Autoavanço entre fases (Torre e demais modos mantidos) | PENDENTE | — | Batalha automática deve ir direto para a próxima fase; hoje não vai. | dioh292 |
| 2026-11-30 | Remover a faixa da habilidade especial | PENDENTE | — | Sprite cortada no efeito; remover a faixa agora, nova arte fica para depois. | dioh292 |
| 2026-11-30 | Passe: borda prata na trilha FREE e sem bordas nas missões | EM ANDAMENTO | [PR #269](https://github.com/dioh-cpu/psyworld/pull/269) (aberto, não mesclado) | Visual pedido; validação local pendente. | Bia |
| 2026-11-30 | XP do Passe (+10 por vitória da Campanha Mini) | EM ANDAMENTO | [PR #268](https://github.com/dioh-cpu/psyworld/pull/268) (aberto, não mesclado) | Implementado; falta integrar na `lab`. | Luna |
| 2026-11-30 | Ficha da Equipe: fundo transparente e zoom do card | PENDENTE | — | Fundo do card transparente mostrando a arte da Equipe; aumentar o zoom do centro do inventário. | Bia |
| 2026-11-30 | Sprite correta no idle de casa | PENDENTE | — | Usar os idle novos em todos os lugares onde aparece o Onírico. | Bia |
| 2026-11-30 | Arte do menu de ficha (mesma proporção, sem bordas de menu) | PENDENTE | — | Gerar arte idêntica em proporção à ficha atual; bordas só nos cards, indicando raridade. | GPT/Codex |
| 2026-11-30 | Layout da batalha: proporção e tela cheia | PENDENTE | — | Arte encaixada na tela inteira, Oníricos com espaço entre si e habilidades corretas. | Luna |
| 2026-11-30 | MP4 de todos os Oníricos do Refúgio | PENDENTE | [PR #271](https://github.com/dioh-cpu/psyworld/pull/271) (integrado, cobertura incompleta) | Verificar quais Oníricos ainda não aparecem com o vídeo; o usuário gerou o MP4 de todos do banner. | Luna |
| 2026-11-30 | Área Idle grande com combate em tempo real | EM ANDAMENTO | Tela visual [PR #289](https://github.com/dioh-cpu/psyworld/pull/289) (rascunho); motor [PR #284](https://github.com/dioh-cpu/psyworld/pull/284) (rascunho) | Luna criou a tela 16:9 isolada para representar estado; dioh292 mantém o motor, a ponte e a integração em `regiao1-idle.js` no #287. O runtime ainda precisa montar a tela #289. Nenhum dos PRs foi mesclado. | asutaroto291: áreas e pools de inimigos; dioh292: motor/recompensas/integração; Luna: tela visual. Base atual `lab` `1cfbeb90`. |
| 2026-11-30 | Posições fixas e IA em tempo real | PENDENTE | branch `use291/posicoes-fixas` (sem PR) | Restaurar a asserção de espaçamento do teste (commit 9dff3c1 a removeu) e abrir PR em rascunho. | Use 291 |

Integradas na `lab` neste ciclo: #261, #262, #263, #264, #265, #266, #267, #270, #271, #272, #273, #276.
Ainda abertas, não mescladas: #268 e #269.
Campanha Mini: mantida como modo secundário, por turnos.
Idle: foco principal, com áreas grandes de farm e combate em tempo real.


## Documentos de referência (30/11)

- `status/TUTORIAL_100.md`: ordem de trabalho, responsáveis por etapa, critério de pronto e validação. Leia antes de qualquer tarefa.
- `status/CONTEXTO_E_GUIA.md`: contexto, decisões com data, decisões em aberto (D1 a D4), estado verificado, método e erros a evitar.

| 2026-11-30 | Clareira Secreta de cada capítulo (12 zonas) como zona de ondas infinitas | PENDENTE | `status/SPEC_ZONA_INFINITA_CAP1.md` | Liberada ao concluir o capítulo; batalha única; dificuldade cresce por onda; derrota fecha a zona, mostra recompensa e volta à dezena da queda. Dados de crescimento e recompensa em aberto. | Use 291, depois da remoção da Campanha principal |
| 2026-11-30 | Recompensas por capítulo (10× banner permanente, 10 tickets, ovo T1–T4), tipagens, evoluções por nível e tiers do banner | PENDENTE | `status/SPEC_RECOMPENSAS_CAPITULOS.md` | Tipagem dos capítulos 2–4 e 6–12 e 'nível' ainda para confirmar. | Use 291 ou asutaroto291 (a confirmar) |
| 2026-11-30 | Banner permanente por capítulo (pool cresce até todos, sem Halloween); banner diurno/noturno a partir do capítulo 4; elementos duplos ou normal em todos os ~180 Oníricos | PENDENTE | `status/SPEC_BANNER_PERMANENTE_E_ELEMENTOS.md` | Falta a tabela de quantos Oníricos entram por capítulo e a aprovação da auditoria de elementos. | asutaroto291 (dados), usuário (aprovação) |
| 2026-11-30 | Pontas soltas, sugestões de balance e tipagem por capítulo (proposta) | PENDENTE | `status/PONTAS_SOLTAS_E_BALANCE.md` | Itens 1 a 15 abertos; tipagem dos capítulos 2–4 e 6–12 é proposta; balance precisa de simulação. | usuário (decisões), asutaroto291 (balance) |
| 2026-11-30 | Torres com 4 níveis de dificuldade de 100 andares (400 por torre) e chance de T5 pela progressão | PENDENTE | `status/SPEC_TORRES_DIFICULDADE_E_T5.md` | Chance de T5 no cap. 5 e durante as andares precisa de valor; número de tickets sazonais precisa revisão (3 por 10 andares em 400 andares = 120, não 30). | asutaroto291 (regras), usuário (valores) |
| 2026-11-30 | Bônus de T5 por banner (sazonal 80%, passe e mensal 70%, quinzenal 60%, semanal 50%, permanente 40%) e status base por tier e origem | PENDENTE | `status/SPEC_BONUS_T5_POR_BANNER.md` | Valores base de T2–T5 e se o bônus soma ou multiplica ainda não definidos. | asutaroto291, aprovação do usuário |
| 2026-11-30 | Chance de T5 por categoria (permanente 5%, semanal 4%, quinzenal 3%, mensal/passe 2%, sazonal 1%), pity de T5 de 200 e tickets por raridade | PENDENTE | `status/SPEC_BONUS_T5_POR_BANNER.md` (seção 7) | Escopo do pity de 200 e valores de tickets em aberto. | usuário (valores), asutaroto291 (implementação) |
| 2026-11-30 | Pity de T5 final: 200 nos banners acima do permanente e 150 no permanente | PENDENTE | `status/SPEC_BONUS_T5_POR_BANNER.md` (seção 8) | Confirmar '15 capítulos' (campanha tem 12) e o que aumenta de dificuldade por capítulo. | usuário, asutaroto291 |
| 2026-11-30 | Balance de status por tier e categoria (cálculo), modos de dificuldade após o capítulo 12 | PENDENTE | `status/SPEC_BALANCE_STATUS_E_DIFICULDADES.md` | Fórmula de dano não definida; soma ou multiplica; número de modos. | asutaroto291 (balance), usuário (valores) |
| 2026-11-30 | Sistema de fases, níveis, estrelas, tiers, banners e pity (código e testes); catálogo de fases como dados | PENDENTE | `status/SPEC_BALANCE_STATUS_E_DIFICULDADES.md` (seções 9 a 15), `status/SPEC_BONUS_T5_POR_BANNER.md` | Depois da remoção da Campanha principal. Fases preenchidas por outros agentes. Número de Oníricos por capítulo no pool ainda aberto. | Use 291 |

## Rodada de implementação (30/11) — ordem e responsáveis

| Ordem | Tarefa | Responsável | Depende de | Fonte |
|---|---|---|---|---|
| 1 | Remover Campanha principal, Mundo e Reinos | Use 291 | — | seção anterior |
| 2 | Dados: tabela de formas por linhagem (188 formas), tipagem (luz/trevas/duas), pool do permanente sem luz e trevas | asutaroto291 | — | `SPEC_BANNER_PERMANENTE_E_ELEMENTOS.md`, lista de 27 formas de luz (seção 16 do spec de balance) |
| 3 | Sistema de fases: 10/13/15/20 fases, nível contínuo, teto acumulado 10/23/38/58, +20 por capítulo a partir do 5, 3 estrelas por fase, força do inimigo +20% por capítulo | Use 291 | 1 | `SPEC_BALANCE_STATUS_E_DIFICULDADES.md` seções 9 a 15 |
| 4 | Tiers, bônus por banner e tier, teto somado por categoria, chance de T5 e pity (200 / 150) | Use 291 | 3 | `SPEC_BONUS_T5_POR_BANNER.md` |
| 5 | Banners: permanente (sem luz e trevas), sazonal, quinzenal, mensal, passe e luz/trevas (libera ao concluir o capítulo 4) | Use 291 com dados da ordem 2 | 2, 4 | `SPEC_BANNER_PERMANENTE_E_ELEMENTOS.md` |
| 6 | Bônus de luz (+30% HP, +50% cura) e trevas (+30% ATK, +50% efeito negativo) | Use 291 | 4 | seção 16 do spec de balance |
| 7 | Torres: 4 níveis de 100 andares, tickets de conclusão rápida com limite de 20 por dia | asutaroto291 | — | `SPEC_TORRES_DIFICULDADE_E_T5.md` |
| 8 | Telas: banners, fases e estrelas, auto batalha e repetir fase | Luna (ou Bia) | 3, 5 | — |
| 9 | Testes E2E nas resoluções obrigatórias e simulação de balance (time de 4) | dioh292 | 3 a 8 | — |

Regras para todos: branch própria a partir da `lab`; `npm test` verde; E2E nas 3 resoluções antes de merge; merge só com aprovação do usuário; nunca na `main`.

> Correção ao prompt do Use 291 (30/11): os exemplos de teste são **nível** e **estrelas**, não misturados. Nível: chefe do capítulo 3 = nível 38 (teto acumulado 10 + 13 + 15). Estrelas: capítulo 2 = 39 (13 fases × 3). T5 sazonal com base 50: (50 + 500) × 1,8 = 990 HP.

## Autorização (30/11, usuário)

- Autorizado: **commit 1 (predicado das Torres por capítulo concluído)** e **commit 2 (fases por capítulo 10/13/15/20 com testes)**, em branch própria a partir da lab.
- Mapa da etapa 1 (remoção de Campanha principal, Mundo e Reinos): deve ser enviado ao usuário antes de qualquer commit de remoção. Não remover antes da aprovação.
- Predicados: Elementais, sazonal, quinzenal, mensal e passe em `cm.capitulosConcluidos[4]`; luz e trevas em `[4]`; Torre Única em `[10]`. Fase escondida fora de qualquer predicado.
- Testes obrigatórios: capítulo 3 concluído não libera Torre; capítulo 4 libera; Torre Única só com o 10; chefe do capítulo 3 = nível 30; chefe do capítulo 10 = nível 100; estrelas do capítulo 2 = 39.
- Calibração dos capítulos 2 a 12 precisa de revisão posterior por outro agente.

| 2026-11-30 | Áreas grandes de farm e pool de inimigos por área (tempo real) | EM ANDAMENTO (PR em rascunho) | [PR #286](https://github.com/dioh-cpu/psyworld/pull/286) (`203d9d3`) | 12 áreas (`farm-r1`..`farm-r12`, 40×24 sqm, 6 zonas de spawn, respawn 10 s, pool real de `CATALOGO_REGIOES`). `npm test` 495 JS + 75 Py PASS. Aguarda ligação ao loop (#284 / dioh292) e tela (Luna). | asutaroto291 |
| 2026-11-30 | Idle em tempo real — fatias 3b (ponte lado a lado) e 3c (ligação em `regiao1-idle.js`) | EM ANDAMENTO (PR em rascunho) | [PR #287](https://github.com/dioh-cpu/psyworld/pull/287) (`3aa5eff`) | Ponte pura `regiao1-tempo-real-ponte.mjs` (XP, ouro e drops idênticos ao `resolverAbateAuto` com mesma semente) + ligação em `regiao1-idle.js` (`criarLoopIdleTempoReal`, `avancarLoopIdleTempoReal`). Tempo real 35/35 PASS; `npm test` 489 JS + 75 Py PASS; E2E 3/3 PASS (`1280×720`, `844×390`, `740×360`). | dioh292 (aguarda aprovação para merge na `lab`) |

## Idle em tempo real — atualização da trava das Torres (01/12)

| Agente | Tarefa | Estado | PR | Verificação / pendência |
|---|---|---|---|---|
| Bia | Ligar `liberacaoTorres(save)` na tela das Torres | PR em rascunho | [#288](https://github.com/dioh-cpu/psyworld/pull/288), branch `bia/trava-torres` | UI bloqueia Elementais, Quinzenal e Mensal até capítulo 4 e Torre Única até capítulo 10; fase escondida não libera. `npm test`: 492 JS + 75 Python. E2E em 1280×720, 844×390 e 740×360. Cartão de bloqueio compacto. Aguardando aprovação; sem merge. Evidências em `docs/qa-torres-liberacao/`.
| 2026-12-01 | Ligar Idle em tempo real ao jogo (botão no painel Idle, tela visual, tick e save) | EM ANDAMENTO (PR em rascunho) | [PR #290](https://github.com/dioh-cpu/psyworld/pull/290) (`f404e38`) | Botão `#btn-idle-tempo-real` em `regiao1-ui-idle.js` monta `criarTelaIdleTempoReal`, roda `avancarLoopIdleTempoReal` a cada `PASSO_MS` (fallback ao modo antigo ao fechar) e grava `idle.modoTempoReal` (default `false` em `regiao1-idle.js`). `regiao1-tempo-real-ponte.test.mjs` 2/2 PASS; `npm test` completo verde; E2E 3/3 PASS (`1280×720`, `844×390`, `740×360`) com 9 prints em `docs/qa-idle-tempo-real-ligacao/`. | dioh292 (aguarda aprovação para merge na `lab`) |
| 2026-12-01 | Patrulha automática do líder entre as 6 zonas de spawn (lógica pura + ligação no loop) | EM ANDAMENTO (PR em rascunho) | [PR #291](https://github.com/dioh-cpu/psyworld/pull/291) (`bd28aa6`) | `regiao1-tempo-real-patrulha.mjs` + `regiao1-tempo-real-patrulha.test.mjs` + ligação em `regiao1-tempo-real-loop.mjs`. Passa pelas 6 zonas em ordem e volta em laço, montaria acelera, para no aggro e retoma do mesmo ponto, determinístico. Tempo real 39/39 PASS; `npm test` 495 JS + 75 Py PASS. | dioh292 (aguarda aprovação para merge na `lab`) |
| 2026-12-01 | Tela do Idle: cenário por área + desenho do líder da patrulha | FEITO (merge na lab) | [PR #292](https://github.com/dioh-cpu/psyworld/pull/292), merge `dba662d9` | A tela enquadra a área 40×24 sqm e desenha a posição do líder do estado do loop. A câmera que o acompanha entrou no #294. | Continuação da tarefa Luna: fragmentos sob demanda no PR #295. |

## Pendente da Bia (01/12): remoção da Campanha principal, Mundo e Reinos

| 2026-12-01 | Remover Campanha principal, Mundo e Reinos (UI, entradas, fluxo e tutorial) | BLOQUEADO (espera dependências na `lab`) | sem branch e sem PR | Mapa aprovado como escopo, mas nenhum commit de remoção ainda. Aguardar a tela atualizada (#295) e o Idle em tempo real estarem integrados à `lab`. Preservar Campanha Mini, seu tutorial e os dados `regiao1-kits-reinos.js`, `regiao2-altos-ambar.js`, `regiao1-regioes-regras.js`; saves antigos continuam carregando. | Bia |

Pendências da Bia: #219 e #220 estão prontos para revisão/merge na `lab`; #223 já está incluído na `lab` e foi fechado como redundante. A remoção da Campanha principal, Mundo e Reinos permanece bloqueada até a tela #295 e o Idle em tempo real estarem integrados na `lab`.

| 2026-12-01 | Missões em landscape mobile | PR pronto para revisão | [#219](https://github.com/dioh-cpu/psyworld/pull/219) · `9aadf472` | Detalhe priorizado sobre a lista em viewport estreito. `npm test`: 495 JS + 75 Python; E2E 1280×720, 844×390 e 740×360, sem overflow horizontal/erros. Capturas em `docs/qa-missoes-landscape/`. | Bia; aguarda revisão/merge na `lab` |
| 2026-12-01 | Invocação em landscape mobile | PR pronto para revisão | [#220](https://github.com/dioh-cpu/psyworld/pull/220) · `24a35974` | Ações acima da arte, alvos de 44 px e marcadores em rolagem. `npm test`: 495 JS + 75 Python; E2E 1280×720, 844×390 e 740×360, Invocar ×10 funcional, sem overflow horizontal/erros. Capturas em `docs/qa-invocacao-landscape/`. | Bia; aguarda revisão/merge na `lab` |
| 2026-12-01 | Tutorial interativo da primeira partida | FEITO / PR encerrado como redundante | [#223](https://github.com/dioh-cpu/psyworld/pull/223) · `8cc36bc` | A base original era `bia/equipe-mobile`; retarget para `lab` foi recusado sem commits exclusivos, pois o conteúdo já está na `lab`. `npm test`: 495 JS + 75 Python. E2E 1280×720, 844×390 e 740×360 passou: vitória, Poção XP P, uso pela Equipe, tutorial concluído e zero erros. Capturas em `docs/qa-tutorial-pocao-landscape/`. | Bia; fechado sem merge |

## Rodada do Idle em tempo real — o que falta, com responsável (01/12)

Decisão do usuário: mapas de caça em fragmentos de resolução nativa (3×3 por área, 1600×900 cada), com carregamento sob demanda pela câmera. Arte em 2k não basta para zoom.

| # | Tarefa | Responsável | Depende de | Pronto quando |
|---|---|---|---|---|
| 1 | Fragmentos de arte: 19 elementos × 9 fragmentos de 1600×900, costurados com a borda do vizinho, estilo anime pintado, inclinação de 20 a 25 graus | GPT/Codex | — | 171 arquivos WebP, nomeados `<elemento>-<linha><coluna>.webp`, com teste de costura |
| 2 | Renderização por fragmento na tela: câmera segue o líder, carrega só os fragmentos visíveis, zoom sem perda de nitidez | Luna | 1 (pode começar com a área de teste) | Em andamento no [PR #295](https://github.com/dioh-cpu/psyworld/pull/295): código/E2E 100–200% pronto; aguarda os WebPs finais para conferir nitidez real. |
| 3 | Camadas de efeito animado por área (lava, vento, água) sobre os fragmentos | Luna (integra) · usuário (gera no Flow) | 1 e 2 | BLOQUEADO até receber os loops do Flow e a lista de posições dos efeitos; então integrar em camada muda sobre os fragmentos. |
| 4 | Catálogo das 19 áreas: dimensões, zonas de spawn, pool de inimigos por área e por estágio | asutaroto291 | — | Catálogo em dados, com teste de cada área |
| 5 | Mapeamento área → elemento → inimigos na escolha do Idle (menu "Onde caçar?") | dioh293 | 4 | Menu com as 19 áreas e os inimigos corretos por estágio |
| 6 | Patrulha por área (usa as dimensões e as zonas de cada uma), batalha automática e repetição de fase no Idle | dioh292 | 4 | Patrulha passa pelas zonas da área escolhida; testes verdes |
| 7 | Validação E2E nas 3 resoluções, inclusive a câmera inclinada | dioh292 | 2 e 6 | Prints e resultado de `npm test` + E2E |
| 8 | Tabela de liberação do banner permanente por capítulo (quantos Oníricos entram em cada um) | asutaroto291 (proposta) · usuário (aprova) | — | Tabela aprovada em dados |
| 9 | Simulação de balance: tempo de batalha 10 a 30 s no 3x, constante de dano real, XP/ouro/drops por hora | asutaroto291 | 4 | Relatório com a constante escolhida |
| 10 | Som ambiente por área (loop de água e dos outros elementos), com controle de mudo salvo no save e tocado só após um clique | Patrícia | 2 | Loops sem clique, botão de mudo, valor salvo. <br>**Andamento (01/12):** módulo e 19 loops testados; [branch de áudio](https://github.com/dioh-cpu/psyworld/tree/patricia/idle-som-ambiente). A tela está no [PR #295](https://github.com/dioh-cpu/psyworld/pull/295); faltam ligar e validar o áudio no fluxo do jogo. |
| 11 | Remoção da Campanha principal, Mundo e Reinos (UI, entradas, tutorial) | Bia | merge da tela da Luna e do Idle na lab | PR em rascunho sem tocar nos arquivos de dados |
| 12 | Pendências antigas da Bia: #219, #220, #223 | Bia | — | #219 e #220 estão prontos para revisão/merge na `lab`; #223 já consta na `lab` e foi encerrado como redundante após revalidar. |
| 13 | Verificação de luz e trevas: banner e torre liberam no capítulo 8 | dioh292 | — | Teste no Idle e na tela de Torres |
| 14 | Fragmentos de arte gerados no Flow, se o GPT não conseguir gerar em 4800×2700 | usuário | 1 | Mesmo padrão de nome e tamanho |

Regras para todos: branch própria a partir da `lab`, PR em rascunho, `npm test` completo verde antes de pedir merge, e nenhum merge na `lab` sem aprovação do usuário.
