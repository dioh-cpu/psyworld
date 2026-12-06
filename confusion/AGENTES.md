# Confusion Waves — divisão de trabalho entre agentes

## Decisões da rodada de auditoria da Lab

- **Diárias:** lista fixa, sem troca; cinco das oito atividades bastam para 100 de Reputação diária. Cinco marcos repartem os mesmos 720 de Ouro e 1.220 XP nominais de Passe, respeitando sua cota vigente. O save que já começou o dia no modelo antigo mantém objetivos, progresso e prêmios até virar o dia. Inspiração: Diário das Três Irmãs (Orbis Guide), com metas e prêmios próprios do jogo.
- **Derrota:** Torres Elementais, Únicas, de Estrelas e de Halloween não pagam XP. Derrotas na Campanha Mini mantêm sua regra anterior.
- **Caçador (4 peças):** bônus relativo de até 10%, pela média da formação, nos Fragmentos Míticos da Torre de Estrelas, poções Média/Grande e drops de relíquias melhores já elegíveis. Não afeta a chance fixa de relíquia Mítica, invocação, prêmios garantidos ou raids.

- **Altar Ametista:** todos os locais de origem podem ser escolhidos desde o início, sem abrir ou vencer combates. Ainda custa 1.000 moedas e exige espaço na Bolsa; lutas de Luz e Trevas continuam bloqueadas até concluir o capítulo 8.

- **Bolsa cheia:** Calabouços avisam antes de lutar ou fazer uma Rápida e oferecem acesso à bolsa, Fusão ou expansão. Ampliação compra +5 vagas por 10.000 Gold na primeira vez, +20% por compra e até 500 vagas. Vaga única ainda permite lutar; o resultado alerta se o segundo drop não coube.

## Auditoria funcional da Lab — 6 de dezembro de 2026

Lote isolado, sobre `b7048e8`; nenhum asset/kit da Nebulimperatriz, curva, taxa, preço ou elenco foi alterado. Para desfazer, reverta só o PR desta auditoria na Lab; não limpe saves. A recuperação de tickets antigos do Passe é idempotente; não recopie os saldos manualmente.

- **Relíquias/Calabouços (#1, #21, #30–33, #50):** desmonte retira a peça; resultado informa o que não coube na Bolsa, sem guardar os itens num novo estoque; conclusão valida o recibo da batalha. Corrigidos os rótulos de raridade, Torres Únicas, Shiny de batalha rápida e a descrição de Sanguessuga.
- **Torres (#2, #3, #14, #15):** ingresso grátis diário e repetição com Ticket pagam a vitória correta; o dia novo não usa o ticket do dia anterior; regra de acesso aplicada à conclusão e treino. Ajuda usa os andares e faixas de essência atuais. Quinzenal e Mensal são legadas: ficam fora do menu e não iniciam/pagam; progresso histórico não é apagado. Feriados mostra Halloween e a preparação do Natal, com banner previsto para 24/12. A Lab não inicia a janela de um mês do Halloween, que conta da estreia oficial.
- **Combate (#8, #12, #24, #25, #28, #40–42, #52, #54):** regeneração não ressuscita após DoT, efeitos de contra-ataque e Pânico Contido aparecem, empate encerra a arena, fúria é verificada ao cruzar o limiar, impactos e energia usam valores válidos. Transição de onda por efeito periódico tem feedback; removidos atraso/trecho sem uso, preservada a duração do Véu Estelar.
- **Mensagens e navegação (#7, #16–20, #43, #45–48, #55):** tickets do Passe entram na carteira sazonal; ovos T5 do Premium mostram a revelação; resultados legados de Idle mostram XP. Removido indicador fictício, Temporada acessível, quantidades reais, erro de foto não simula moderação, foto aprovada pode alternar com ícone sem ser apagada, mini-log preserva leitura e Mochila exibe saldos antigos. O comentário obsoleto de missões não era um limite do catálogo.
- **Compatibilidade (#4, #10, #13, #26, #36, #38, #44):** a apresentação do Brumacervo já está no repositório; se falhar, não repete o download por quadro nem acelera a caminhada. Formas corretas no helper de animação; vistas vazias da Trovoresta ficam estáticas. Capítulos legados comprovados pelo chefe são recuperados sem duplicar prêmio, pontos inválidos são rejeitados, HP inicial não passa do máximo, histórico de patrulha é limitado sem reduzir voltas.
- **Intencional/sem regressão confirmada:** #5/#6 (Diário e Mapa legados ocultos; não voltar Campanha antiga), #11 (o arquivo tem nome histórico f4, mas a arte aprovada é a F3; F4 sem clipe), #27 (recarga e relógio à meia-noite local no teste de São Paulo; 21h refere-se ao reset UTC de outro sistema), #29 (fusão usual termina em Épica), #34 (NPCs estáticos na rotina atual), #53 (Suprema indisponível não consome turno).
- **Pendente de regra/conteúdo:** elenco/prêmios/calendário de ativação da Torre de Natal, começo oficial do Halloween, paridade de XP rápida/manual (#9), tratamento de relíquia que não coube mesmo iniciando a batalha com espaço (#21), elenco de guardas (#22/#51). Não alterar essas regras por inferência.

## Direção atual — 6 de dezembro de 2026

- **Idle abre Caçadas AFK**: o jogador escolhe uma caçada com Oníricos definidos, organizada por capítulo e elemento. O progresso na Campanha Mini libera novas caçadas. A direção aprovada é permitir que a caçada prossiga enquanto o jogador está fora ou em outro conteúdo do jogo. O **Idle em tempo real no estilo PokéTibia** é um projeto futuro: não trazer os pilotos antigos, mapas ou caminhada de volta ao fluxo padrão da Lab.
- A tela de Caçadas AFK foi publicada no [#544](https://github.com/dioh-cpu/psyworld/pull/544). A revisão confirmou o bloqueio do capítulo 12 no save de teste e o início de uma caçada de Água. Isso não é uma medição do rendimento em segundo plano.
- **Cobertura da revisão de menus** (telas abertas em 568×320, 844×390 e 1280×720): Campanha Mini, Torres, Calabouços, Equipe, Relíquias, Formação, Invocação, Códex, Guilda, Mochila, Passe/Login de 7 dias, Configurações, Idle, Missões e Eventos/Halloween. Foram 45 aberturas, sem erro JavaScript não tratado nessas verificações. Não equivale a repetir todo o E2E.
- A nota anterior sobre Torres Quinzenal/Mensal foi substituída pela decisão de manter apenas sazonais de feriado; os dados antigos continuam arquivados.
- A separação entre invocações grátis e Tickets Permanentes na tela de derrota já consta na Lab pública em `regiao1-resultado-ui.js`. Não reaplicar a mesma mudança a partir do PR antigo [#488](https://github.com/dioh-cpu/psyworld/pull/488).
- As notas abaixo são históricas. Esta atualização é só documental: para revertê-la, reverter apenas o commit do Markdown, sem impacto no jogo ou nos saves.

## Campanha Mini: toque de repetição antes da luta

- O botão de preparar repetição da mesma fase recupera a altura mínima de 44 px no painel atual. **Lutar** continua acessível em paisagem compacta. Sem alterar repetição, prêmios ou saves. Para desfazer, reverter apenas este PR na Lab.

## Campanha Mini: barra do jogador

- A barra não exibe mais «Layout antigo», «Prévia 4×4» ou «Moldura». Refúgio, recursos e Tickets continuam acessíveis. O HUD atual é padrão, inclusive em abas com a antiga preferência de teste.
- QA manual do HUD antigo continua disponível só via parâmetro `batalha-preview=antigo`; a prévia de ondas dentro da fase permanece. Não há mudança de save. Reverter apenas o PR da barra na `lab`.

## Destaque do Halloween — 6 de dezembro de 2026

- A capa aprovada do Abyssar é o primeiro visual do banner; **Ver Elenco** mostra os cinco Oníricos da edição e **Ver Capa** retorna à ilustração. O resultado da invocação, as regras e o Abyssar jogável (T5 de Trevas) permanecem iguais. Para desfazer, reverter só o PR da vitrine na `lab`.

## Campanha Mini: elementos dos capítulos — 6 de dezembro de 2026

- Os 12 cards da Mini mostram os elementos reais dos encontros regulares, inclusive secundários, sem alterar o elemento de recompensa. Mortálio (Fantasma) entra em 11-6 e Vaelirion (Água/Dragão) em 12-7, ocupando vagas repetidas. São 17 elementos com arte oficial; Lutador e Psíquico aguardam sprites de Pugilume e Mentálio. Dinossauro não é elemento.
- Os visitantes não entram em caçadas ou Endless e não geram Shiny nem novos ovos. Os sorteios de ovos naturais e de elementos de relíquia mantêm a ordem e o peso originais; cada adversário substituído ainda aparece na mesma fase. Mantidos 1-10, chefes de capítulo, níveis, condições de estrelas e saves. Para desfazer, reverter só o PR #553 na `lab`.

## Varredura da Arena de Teste 1×4 — 3 de dezembro de 2026

- Hortinha mantém o Idle: o controle de caminhada fica desativado quando não há clipe, em vez de derrubar o vídeo existente. Escape volta ao seletor, bloqueado para foco durante a arena.
- As 255 opções continuam no seletor; cinco entradas do Códex não têm sprite oficial (Dracovelo, Mentálio, Peçonhito, Pugilume, Silfélia). O seletor avisa que ali o teste é apenas do combate. Não inserimos arte provisória como oficial.
- Chromium desktop e dois tamanhos de celular: seleção, troca, 1×4, Idle sem caminhada, navegação por teclado. Missões → Marcos/Secundárias/Campanha transitam entre menus com foco restaurado e sem mudar o save; teste atualizado para o menu vigente. Reverter apenas este PR na `lab`.

## Varredura da Formação e da Incubadora — 3 de dezembro de 2026

- Na Formação em paisagem baixa, o quinto filtro fazia uma fila extra e deixava os Oníricos fora da área de arraste. Filtros na mesma linha e rolagem da coleção dentro do painel. Teste com mouse e toque, troca de vagas, cotas e dois times após recarregar (1280×720, 844×390, 667×300).
- Em Mochila → Ovos, um ovo normal na frente bloqueava o acesso ao ovo de banner/evento com todas as vagas cheias. **Chocar agora** atua só no ovo instantâneo selecionado; não mexe nos quatro ovos já incubados. Confirmado em desktop e celular, com registro único no histórico.
- Também passaram a repetição da Forja Rubra, os ícones dos ovos e a conferência Códex/Ficha/Arena e Fazenda. Reverter este PR da `lab` desfaz a interface, sem migração de saves, custos ou chances.

## Varredura de regressões da Lab — 3 de dezembro de 2026

- O #456 corrige a contagem visual de ovos nos espólios e a descrição de bônus de relíquias no Idle. Confirmado no Pages; sem mudança de prêmio ou multiplicadores.
- Na arena nova em paisagem, as silhuetas da frente invadiam a fileira de trás em telas baixas, especialmente com o Abyssar em determinadas vagas. A caixa reserva uma coluna por sprite e limita a altura da frente, contabilizando o zoom do PNG. Mantém o palco solo, a orientação retrato e o combate.
- Cobertura no Chromium com estados de teste descartáveis: oito vagas do 4×4 verificadas com PNG e vídeo em tamanhos de desktop e celular; XP no resultado da Mini e Secundárias; repetir antes da Mini; seleção e cobrança na fusão. Não equivale a uma ida jogada até o último capítulo ou auditoria de todo o catálogo.
- Reversão: reverter somente o PR desta arena na `lab`; sem alteração de saves, dificuldade, chances ou economia.

## Sessões e entrada da Lab — 3 de dezembro de 2026

- Logout online encerra a sessão nas outras abas e exige login para retomar o save vinculado, inclusive após recarregar ou ficar offline. Save preservado. Testado com provedor simulado; o ambiente público ainda não tem autenticação real configurada.
- O carregamento da Lab usa URLs novas no módulo inicial e no de contas, para não reutilizar os módulos antigos do navegador. Sementil F1 usa apenas o quadro inteiro na escolha inicial e no Refúgio; as outras formas, as batalhas e os outros iniciais não mudam.
- Reversão: reverter este PR na `lab`; preserva partida de teste e modo sem WebGL da #425.

## Avisos no Refúgio — 3 de dezembro de 2026

- Ponto amarelo estático em atalhos com ações disponíveis. Não cobra moeda, não concede prêmios e não grava progresso. Verificado antes e depois do resgate de um baú, em desktop e mobile.
- Reversão: reverter apenas este PR da `lab`.

## Entrada da Lab e partida de teste — 3 de dezembro de 2026

- GitHub Pages: **Voltar à tela inicial** oferece **Nova partida de teste**, separada por aba, e **Continuar progresso principal**. Recarregar preserva a partida de teste na mesma aba; fechar a aba encerra esse teste. Não migra nem apaga o progresso principal.
- Se WebGL não estiver disponível só na Lab do Pages, o jogo ainda pode abrir o Refúgio e a Campanha Mini; o mapa 3D não inicia. Verificado no Chromium em desktop e mobile, com e sem WebGL: escolha inicial, Mini 1-1, vitória e gravação.
- Produção intacta. Para reverter a entrada e o modo sem WebGL, reverter somente este PR na `lab`.

## Bônus de Death Time — 3 de dezembro de 2026

- Abyssar aplica três turnos de Pânico: +50% de Velocidade reduz recargas em andamento uma vez; +10 pontos de crítico; roubo de 15% do HP efetivamente retirado nos golpes comuns. Sangramento, recarga do Death Time e clipe preservados.
- Provoca todos os adversários vivos por três turnos deles, forçando golpes que escolhem alvo para o Abyssar enquanto vivo. Ataques que já acertam todos não mudam. A Suprema avança uma etapa por uso de Death Time (primeira carga ou recarga). Sua própria cura continua em 10%.
- Sem migração. Para reverter, reverter este PR na `lab`, preservando #421–#423.

## Perseguição do Abyssar — 3 de dezembro de 2026

- Até três inimigos vivos sorteados por uso, sem adicionar alvos nos reinícios. Cinco golpes, efeitos, recarga e Suprema inalteradas. Os cortes em vídeo aparecem uma vez por alvo atingido, não na formação inteira.
- Reversão: reverter apenas este PR na `lab`; #421 e #422 ficam.

## Nomes das habilidades do Abyssar — 3 de dezembro de 2026

- **Death Time** é a terceira habilidade (Pânico, MP4 `1000359486`); **Hora do Terror** é a quarta habilidade da Mini (área, MP4 `1000359516`). Apenas rótulos: IDs, clipes, recarga, ritmo e regras não mudam.
- Para reverter, reverter este PR na `lab`, sem tocar no #421.

## Suprema do Abyssar — 3 de dezembro de 2026

- Base verificada: [#420](https://github.com/dioh-cpu/psyworld/pull/420). Os ícones e a correção da Hora do Terror já estão na Lab; não duplicar essas entregas.
- A quarta habilidade da Mini toca `1000359516.mp4` (quadro de referência: 3,46 s). Hora do Terror toca `1000359486.mp4` e mantém a aura no campo. Ambos os originais em 1080p já estão na Lab em `assets/videos/abyssar/`; a abertura do banner não muda.
- Sem alterações no cálculo de dano, nos efeitos, na cura ou na recarga. Se o clipe não tocar, o efeito da arena continua disponível. A composição contém o quadro inteiro e acompanha a velocidade da luta.
- Validação: mídia decodificada e 45 testes direcionados. Antes de publicar, conferir o acionamento, o retorno do campo e o impacto no navegador em desktop e mobile, inclusive sem vídeo.
- Reversão: reverter somente o futuro PR desta cinemática na `lab`, preservando o #420 e os saves.

Repositório: `dioh-cpu/psyworld` · Produção (único endereço oficial): https://cwdp-lake.vercel.app/jogar (deploy automático da `main`).
Código do jogo: `confusion/web/teste-quarteirao/` · Artes: `assets/confusion/interface/` · Testes: `npm test`.

## Quadro operacional vigente — 1º de dezembro de 2026

**Lab pública:** [Confusion Waves](https://dioh-cpu.github.io/psyworld/confusion/web/teste-quarteirao/regiao1.html?mapa=C0). Base auditada: `ccedd4e`, [PR #312](https://github.com/dioh-cpu/psyworld/pull/312), [Pages publicado](https://github.com/dioh-cpu/psyworld/actions/runs/46757685931). A produção continua separada. A lista de andamento e os registros individuais ficam na branch [`coordenacao`, em `status/md.md`](https://github.com/dioh-cpu/psyworld/blob/coordenacao/status/md.md). O [checkpoint de 23/11](../docs/PSYWORLD_ESTADO_ATUAL_E_PROMPT_CONTINUACAO.md) retrata outra branch, não esta Lab.

### Regras em vigor

- Branch própria a partir da `lab` e PR para `lab`. Só publicar na Lab quando o escopo estiver autorizado e validado. Nunca mexer na `main` sem autorização explícita. Um PR aberto, um commit local e um merge ainda não publicado no Pages são estados diferentes.
- Um responsável ativo por tela ou arquivo. Dividir arte, regras, teste e integração; quando dois PRs mexerem no mesmo arquivo, combinar a ordem e retestar na base atual. Interface em português; não mudar IDs estáveis nem perder dados de saves.
- A Campanha Mini permanece por turnos; o Idle em tempo real é outra frente. Campanha antiga, Mundo e Reinos estão **fora do fluxo** da Lab, sem apagar dados e código histórico. Não confundir o item antigo de remoção completa com autorização para apagar arquivos.
- Manter dificuldade e curva global de XP. Facilitar a 1-1 solo é a exceção já entregue. Ajustes de prêmio da Mini são pontuais; repetir a 1-2 para subir 1–2 níveis antes de tentar a 1-3 é uma hipótese em teste, não rebalanceamento aprovado.
- Luz/Trevas: predicado de desbloqueio e um ovo único de Penúmbrio ou Solinho pelo **chefe do capítulo 8**. Isso não altera a trava já publicada das Torres Elementais/Quinzenais/Mensais no capítulo 4 nem da Torre Única no 10. Fase escondida não substitui o chefe. O banner ainda não consulta efetivamente esse predicado no fluxo de invocação; essa integração segue pendente.
- Fundos da Equipe seguem os 19 elementos atuais, incluindo Normal. Dinossauros é uma expansão; seus Oníricos têm elementos do catálogo. Fundos de Equipe não são automaticamente mapas de Idle ou arenas aprovadas.

### Entregue na Lab — #298 a #312

| Frente | Evidência | Entrega |
|---|---|---|
| Batalha e VFX | [#298](https://github.com/dioh-cpu/psyworld/pull/298), [#299](https://github.com/dioh-cpu/psyworld/pull/299), [#300](https://github.com/dioh-cpu/psyworld/pull/300), [#302](https://github.com/dioh-cpu/psyworld/pull/302), [#304](https://github.com/dioh-cpu/psyworld/pull/304) | Impacto no alvo, espaçamento das formações, indicação de turno, tamanho por evolução, composição de referência com arte piloto e correção da vista lateral de Vaelirion. |
| Refúgio, entrada e primeiro capítulo | [#301](https://github.com/dioh-cpu/psyworld/pull/301), [#303](https://github.com/dioh-cpu/psyworld/pull/303), [#305](https://github.com/dioh-cpu/psyworld/pull/305), [#306](https://github.com/dioh-cpu/psyworld/pull/306) | Fluxo antigo desativado sem apagar dados; retorno à Mini; poção pequena de 80 XP; enquadramento no Refúgio e arte de Abyssar; 1-1 ajustada para os três iniciais solo. |
| Equipe, Formação e Relíquias | [#307](https://github.com/dioh-cpu/psyworld/pull/307), [#308](https://github.com/dioh-cpu/psyworld/pull/308), [#309](https://github.com/dioh-cpu/psyworld/pull/309), [#311](https://github.com/dioh-cpu/psyworld/pull/311) | Ficha redesenhada e Formação separada; 19 fundos originais, atributos e habilidades; Autoformar por mínimos de elemento, oito times, arrastar e Detalhes por indivíduo; compatibilidade de Relíquias visível sem retirar a restrição de elemento. |
| Campanha Mini: prêmios e fases | [#309](https://github.com/dioh-cpu/psyworld/pull/309), [#310](https://github.com/dioh-cpu/psyworld/pull/310), [#312](https://github.com/dioh-cpu/psyworld/pull/312) | Baú de 20 estrelas do capítulo 1 sem a poção de 90 mil XP; baús animados com recibo; prévia usa inimigos, ondas e vantagens do motor; recompensa única de Luz/Trevas no capítulo 8. |
| Primeira vitória e animações | [#312](https://github.com/dioh-cpu/psyworld/pull/312) | Uma conta que segue a trilha nova recebe dez invocações sem gastar recursos após a 1-1; setas guiam a Ficha e a poção. Xistolim F1 recebe animações compatíveis; Penúmbrio inicial salvo é preservado com arte de segurança no Refúgio. Não declara cobertura completa do elenco. |

### Decisões mais recentes e execução

- **Fácil:** chefes sobem 10 níveis de um capítulo para o próximo (C1 Nv. 10, C8 Nv. 80). É uma meta de design, não o nível que a Lab executa hoje; na base auditada, o chefão do C8 está no Nv. 210. Nv. 200 foi dado como referência do capítulo 10 no Normal, não como alvo do Fácil. Não alterar dificuldade com base somente em simulação. Playtest em conta nova pela interface, sem recarga/Halloween, observando repetições, estratégia, equipes, cópias/tier, evoluções, equipamentos e essências das torres.
- **Recompensas:** baú de diamantes por capítulo: 100 no C1, 200 no C2, em diante. Implementado no baú existente de 10 estrelas ([#315](https://github.com/dioh-cpu/psyworld/pull/315)), sem duplicar resgates antigos; não mexe na curva global, nas fases nem nos marcos de 20/30 estrelas. Coleção (diamantes por espécie/tier/forma) ainda precisa de tabela e regra de resgate; não contar como saldo disponível.
- **Halloween:** Abyssar com 1% e garantia na 150ª invocação se ainda não saiu um T5; ajuste e reabertura da edição de teste pela [#316](https://github.com/dioh-cpu/psyworld/pull/316), até 31/12/2026 na Lab. Os 2 pontos percentuais restantes ficam no T1; preço, elenco, tickets e contador existentes foram preservados. Outros percentuais discutidos: Mensal 2%, Quinzenal 3%, Semanal 4%, Permanente 5%. Cada categoria precisa de auditoria, sem presumir que já está aplicada. Catálogo/variações por banner não fechado.
- **Luz/Trevas:** somente após vencer o chefe do capítulo 8; o ovo único já funciona, a ligação do banner ainda falta. Travas das Torres (C4/C10) são independentes.
- **Idle Água:** nove WebPs e carregamento sob demanda prontos para revisão local, testados em três tamanhos de tela. O piloto foi ampliado a partir de uma imagem menor, não atende ao requisito de resolução nativa. Ainda não publicado. Faltam integração de pools reais, os demais mapas e material para camadas animadas. Som ambiente tem 19 loops prontos em rascunho; falta ligar ao fluxo. 
- **Animações:** cobertura confirmada de 9 das 26 formas sorteáveis no Permanente; três iniciais base com repouso/caminhada. Próximo lote prioritário: Tatuveludo, Fanalino e Cobrabúfalo F1, sem substituir a animação pela de outra evolução. 
- **Outras entregas:** arenas temáticas em validação visual sem mudar HP ou dificuldade; Missões e Invocação passaram no fluxo real mobile: detalhe acima da lista e ações do banner normal acima do palco; a adaptação é restrita a paisagem curta e pode ser revertida em um PR separado; Torres/Passe em QA (rotativas ainda sem progresso/resgate no jogo). Chat em tempo real, trocas e mercado seguem como desenho, sem implantação ou recarga autorizada.

### O que ainda está aberto

| Item | Estado em relação à Lab | Dono / próximo passo |
|---|---|---|
| Idle: fragmentos e câmera | A base de 12 áreas, ligação, patrulha e câmera já entrou ([#286](https://github.com/dioh-cpu/psyworld/pull/286), [#287](https://github.com/dioh-cpu/psyworld/pull/287), [#289](https://github.com/dioh-cpu/psyworld/pull/289), [#290](https://github.com/dioh-cpu/psyworld/pull/290)–[#294](https://github.com/dioh-cpu/psyworld/pull/294)). [#295](https://github.com/dioh-cpu/psyworld/pull/295) segue em rascunho. Fogo, Planta e Água ainda compartilham `farm-r1`/Fanalino provisório; #284 foi fechado sem merge. | Luna (carregamento/câmera), GPT/Codex (artes), asutaroto291 (dados), dioh293 (menu/pools), dioh292 (QA). Validar piloto Água, spawn e costuras antes de ativar cada área. Piloto local não equivale a 171 fragmentos finais nem a catálogo completo das 19 áreas. Loops animados ainda precisam do material do Flow e dos pontos de ancoragem. |
| Idle: som ambiente | [#297](https://github.com/dioh-cpu/psyworld/pull/297) em rascunho: contém 19 loops FLAC e módulo de mudo, mas não está ligado ao fluxo. [#296](https://github.com/dioh-cpu/psyworld/pull/296) é um rascunho documental para `coordenacao`, não uma entrega da Lab. | Patrícia prepara os loops e a integração; validar troca de área, mudo persistente e início após interação. |
| Campanha Mini: fases repetíveis e economia | Em teste, sem alterações de dificuldade ou curva nesta frente. Arenas por elemento e baú de 10 estrelas com 100 diamantes × capítulo ainda não estão na Lab auditada. | Balanceamento/QA: medir repetir a 1-2 e tentar a 1-3 após ganhar 1–2 níveis; medir XP de recompensas separadamente. UI/QA: confirmar contraste e ancoragem no chão antes de levar fundos de Equipe à batalha. |
| Animações restantes | Xistolim F1 deixou de ser lacuna no #312; cobertura do conjunto ainda parcial. | dioh292 (pipeline/QA) e integração de animação na UI; confirmar fontes e fase correta de Fanalino/Cerifogo e demais lacunas, sem reutilizar animação de outra evolução. |
| Propostas de sistemas, banners, torres e clareiras | Não tratar os desenhos de 30/11 como decisão final ou entrega. Passe: #268 e #269 já mesclados. Trava de Torres separada no [#288](https://github.com/dioh-cpu/psyworld/pull/288); autoavanço/cut-in tratado no [#275](https://github.com/dioh-cpu/psyworld/pull/275). | Regras/economia (asutaroto291/Use 291), com um dono indicado por proposta antes de editar; João decide valores e escopo. |
| PRs mais antigos de tela | [#252](https://github.com/dioh-cpu/psyworld/pull/252), [#245](https://github.com/dioh-cpu/psyworld/pull/245), [#220](https://github.com/dioh-cpu/psyworld/pull/220), [#219](https://github.com/dioh-cpu/psyworld/pull/219) seguem abertos. Não presumir que sejam necessários só por estarem abertos. | Coordenador indica um integrador. Comparar Autoformar e retratos com #311; comparar Invocação com #312. Revalidar Missões e Invocação na Lab atual antes de rebase/importação. |
| PRs de material e tutorial | [#207](https://github.com/dioh-cpu/psyworld/pull/207), [#192](https://github.com/dioh-cpu/psyworld/pull/192), [#164](https://github.com/dioh-cpu/psyworld/pull/164) em rascunho; amostras não são aprovação para expandir lotes. [#230](https://github.com/dioh-cpu/psyworld/pull/230) fechado e mesclado; #223 fechado sem merge por redundância registrada. | Coordenação + QA comparam #207 com a trilha atual; arte/coordenação avaliam sobreposição das amostras com #302, #309 e #311 antes de pedir aprovação ou expandir. |

---

## Registro histórico de divisão e prompts

As tabelas e os prompts abaixo foram preservados como registro. Donos duplicados e instruções antigas de publicação não substituem o quadro vigente acima: confirmar o dono ativo na coordenação, não aplicar instruções antigas de abrir/publicar na `main`, e não reabrir uma entrega já mesclada sem comparar os diffs.

| Agente | Responsabilidade | Arquivos que só ele edita |
|---|---|---|
| **asutaroto291** | Regras, equilíbrio, conteúdo, catálogo, economia, saves e **motor de combate** | `*-regras.js` (incluindo `regiao1-estrategia-regras.js`), catálogos de dados, saves e testes de regras |
| **dioh293** | Interfaces, HUD, telas, **tela de batalha, VFX e poses/animações no jogo** e integração das artes | `regiao1.html`, `regiao1.js`, `regiao1-ui-idle.js`, `regiao1-expansao.js`, `regiao1-*-ui.js`, `regiao1-campanha-mini.js`, `regiao1-batalha-tela.js`, `regiao1-vfx.js`, `regiao1-poses.js` |
| **dioh292** | Pipeline de animações (`tools/processar_animacao.py`), QA/E2E, tutoriais e desempenho | `tools/processar_animacao.py`, `tools/e2e_*.py`, `regiao1-perf-mobile.js`, `regiao1-tutoriais-modos.js`, `confusion/RELATORIO_JOGADOR_NOVO.md` |
| **GPT / Codex** | Produção e organização de artes e upload dos vídeos originais do Flow | `assets/**` (não altera código de runtime, regras, HUD, combate, save nem integração) |
| **Claude** | Coordenação e prompts | Não altera código |

Regras comuns: interface em português; ids de habilidades, espécies e locais nunca mudam (o VFX e as artes dependem deles); nada de segredos no repositório; cada um abre PR para a `main` (máx. 2–3 PRs/dia por causa do limite da Vercel) e valida com `npm test` + E2E em `1280×720` e `844×390`.

## Contrato de revelação e animação (Claude → Antigravity)

O Claude é dono de `regiao1-revelacao.js`, `regiao1-conexao-fx.js`, `regiao1-sfx.js` e `regiao1-vfx-motor.js`. O sistema entrega o resultado já gravado; a animação só apresenta.

- **Invocação**: `revelarInvocacao({ edicao, titulo, cartas, revelados, aoRevelar })` devolve uma Promise que resolve ao fechar com `{ revelados }`.
  - `edicao`: `'halloween' | 'dinossauros' | 'adventurer' | 'elementais' | 'dragoes' | 'padrao'`.
  - `cartas`: `[{ especie, nome?, tier: 1–5, arte, elemento?, lado?: 'luz'|'sombra' (Dragões), extra?: { nome, arte } (Adventurer) }]`.
  - Para reabrir o painel no mesmo ponto, passe `revelados` (booleans) e grave o que `aoRevelar(i)` avisar.
- **Ovo do Passe**: `revelarOvo({ edicao, recompensa, nivel, aberto, aoRevelar })`. O ovo T5 do nível 100 recebe a apresentação máxima. Use `aberto: true` para mostrar direto, já chocado.
- **Recompensas comuns do Passe**: `mostrarRecompensas([{ nome, icone|arte, qtd }])`, rápida e sem bloquear a tela.
- **Conexão Onírica**: `tocarConexao({ ponto, para: 'montaria'|'domador', montaria, aoTrocar })`. A troca de sprite acontece dentro de `aoTrocar`, no auge do efeito. Nova montaria = nova entrada em `CONEXAO` (cor, cor2, partícula). Clipes e prompts do Flow em `confusion/FLOW_MONTARIAS.md`.
- **Preferências** (`regiao1-sfx.js`): `pref.volume`, `pref.reduzir` (segue o sistema por padrão) e `pref.pular`.
- **Manto Violeta**: `FX_HABILIDADES.manto_violeta` já está cadastrado e lê `MORTALIO_VIOLETA_CFG` quando ele existir. O clipe toca se `clip` carregar; senão, entra a coreografia violeta procedural. O impacto aplica os quatro efeitos no `impactoMs`. Para alvo `'aliados'`, o clipe ancora no centro dos alvos.

---

## Expansão 1 — divisão atual (12 regiões, Reinos 03–12 e sistemas 01–10)

asutaroto291 está indisponível: catálogo e saves passam para o Antigravity; kits, chefes e equilíbrio de combate, para o Claude.

**Estado de partida:** Região 1 jogável (Praia e C1); faixas de nível das 12 regiões em `REGIOES` (`regiao1-progressao.js`). Reinos 1 e 2 jogáveis no modo Estratégia; artes dos Reinos 03–12 entregues (cidade, chefe, Oníricos), Reino 04 só com a cidade. Sistemas 01–10 com regras prontas em Menu → Mundo e artes prontas, ainda como polígonos no mapa.

| Agente | Entregas |
|---|---|
| **Antigravity** (integração, interfaces, catálogo e saves) | 1. Catálogo das 12 regiões (id, nome, faixa, desbloqueio pelo chefe anterior, recompensa de primeira vitória paga uma vez, encontros), em `*-regras.js` com testes. 2. Regiões 2–12 jogáveis (mapa, portal, missões, encontros, chefe), começando pela Região 2 ligada ao Reino 2. 3. Reinos 03–12 no modo Estratégia, no molde de `regiao1-estrategia-r2.js`, com as cadeias do `REINOS.md`; espécie, elemento e classe vêm de `LINHAGENS_REINOS` (`regiao1-kits-reinos.js`). 4. Sistemas 01–10 ligados ao mapa e à campanha, com as artes de `interface/mundo/` e sem recompensa duplicada. 5. Seletor de reinos e regiões com cadeado e progresso. 6. Todo campo novo na lista branca de `desserializarEstado`; save antigo carrega sem perdas, inclusive pela nuvem. |
| **Claude** (combate, VFX, animação e montaria) | 1. Kits das 50 linhagens dos Reinos 03–12 (**feito**: `regiao1-kits-reinos.js` + `KITS_REINOS`/`kitDe`). 2. Chefes regionais e dos reinos (**kit, atributos e fúria feitos**: `CHEFES_REINOS`/`specChefeReino`; falta VFX de entrada e derrota e clipes do Flow dos golpes especiais). 3. Equilíbrio de combate por faixa das 12 regiões. 4. VFX em vídeo das 24 habilidades que faltam e VFX por elemento para os kits novos. 5. Azazel montado no Brumacervo (4 direções, repouso e caminhada) quando chegarem os vídeos novos. 6. Poses de ataque das linhagens novas. |
| **GPT / Codex** (artes) | 1. Mapas jogáveis, arenas e chefes das Regiões 2–12. 2. Reino 04: chefe, arena e as 5 linhagens. 3. Poses de ataque (`ataque-0N.png`) das linhagens dos Reinos 03–12. 4. Pendências do Prompt 2 (molduras do banner, bustos de Herói × Vilão, Crise), se faltarem. |

**Ordem:** Região 2 de ponta a ponta (com Reino 2 e sistemas 01–10) como molde → Regiões e Reinos 3–6 → 7–12 → equilíbrio, VFX dos chefes e testes de save.

**Contrato de kits (Claude → Antigravity):** `LINHAGENS_REINOS` traz `{ reino, nome, elemento, classe, habilidades }` das 50 linhagens; `kitDe(nome)` já devolve o kit e `PAPEL_PADRAO` já tem o papel da classe. Ids das habilidades = slug do nome e não mudam. Formas base/final de cada linhagem entram em `LINHA_DO_KIT` quando o catálogo der nome a elas. O Antigravity não edita `regiao1-batalha-habilidades.js` nem `regiao1-kits-reinos.js`; para mudar kit, chefe ou elemento, pede ao Claude.

**Contrato de chefes (Claude → Antigravity):** chefe da Região N = chefe do Reino N (`CHEFES_REINOS` em `regiao1-kits-reinos.js`). Para a batalha, use `specChefeReino(reino, nivel)` como tupla de inimigo (mesmo formato de `{ chefe: true, nome, bonus }` já usado na campanha); a arte vem de `reinos/NN/chefe.(png|webp)`. Kit, fúria (abaixo de 50% da vida, uma vez por batalha) e o VFX da fúria já ficam ligados pelo nome.

**Regras comuns:** um PR por entrega, merge só depois da checagem em celular (844×390) e desktop com `npm test` verde; ids de espécies, habilidades e locais nunca mudam.

## Prompt 1 — Claude (VFX das habilidades)

Você cuida só do VFX de batalha do Confusion Waves (`confusion/web/teste-quarteirao/`).

Base existente: `regiao1-vfx.js` (`FX_HABILIDADES` por id de habilidade, com `estilo`, `camera`, `clip`, `impactoMs`; quatro momentos preparação → execução → impacto → dissipação; impacto por elemento em `ELEM`), disparado por `tocarEvento` a partir de `b.evento` do motor (`regiao1-estrategia-regras.js`). Só Noctarn tem estilo próprio (mordida, chama, véu).

Entregar:
1. Estilo próprio para cada habilidade escrita à mão em `KITS` (`regiao1-batalha-habilidades.js`): Noctarn, Ignavor, Vaelith, Brotavel, Solarin (todas as formas da linha usam o kit), Abobrisco, Velalume, Mortálio, Vitrarco e Abyssar (Facada, Perseguição com golpes em alvos aleatórios e reinício, Hora do Terror).
2. Estilos genéricos por arquétipo e elemento para os kits gerados por `kitDe` (golpe único, área, cura, apoio, provocação), para que nenhuma habilidade fique sem VFX.
3. VFX de efeitos de status no início do turno e na aplicação: queimadura, veneno, sangramento, congelamento, atordoamento, silêncio, escudo, regeneração, defesa/ataque alto e baixo, provocação, invencível, veloz, pânico; e de purificação, cura, ressurreição e roubo de vida.
4. Câmera: zoom e tremor proporcionais ao peso; T5 e chefes com impacto maior; celular com menos partículas e sem desfoque; modo rápido (`rapido`) encurta tudo.
5. Gancho `clip` pronto para clipes do Flow e para as folhas de sprite que o GPT entregar em `assets/confusion/interface/vfx/` (usar se existirem; sem elas, VFX procedural).
6. Validar no navegador (Playwright, paisagem 844×390 e desktop), sem quebrar `npm test`; publicar na `main`.

## Prompt 2 — GPT / Codex (artes)

Você produz as artes que faltam no Confusion Waves. Estilo: o mesmo das artes atuais (anime HD, vista 3/4, pintura limpa, cores saturadas de outono), sem texto nem logotipos dentro das imagens. Cenários em `.webp` (qualidade ~85); personagens, ícones e molduras em `.png` com fundo transparente e margem para caudas, asas e chifres. Personagens virados para a DIREITA (o jogo espelha os inimigos). Arenas de batalha 1920×1080, horizontais, sem personagens, com chão livre nos 45% de baixo para uma formação 4×4. Commit na branch `codex/artes`, listando no commit o caminho de cada arquivo. Não renomeie nem apague artes existentes.

Prioridade 1 (sistemas já prontos esperando arte):
1. Calabouço “Ruínas Rastejantes” — pasta `assets/confusion/interface/expansao1/calabouco/`:
   - `fundo.webp` 1920×1080 (entrada do calabouço, ruínas sob a floresta, raízes e pedra rachada).
   - Arenas `arena-corredor.webp` (Corredor de raízes), `arena-galeria.webp` (Galeria rachada), `arena-coracao.webp` (Coração das ruínas, sala do chefe).
   - Cartas de sala 512×512: `sala-luta.webp`, `sala-corrompida.webp` (névoa roxa, sussurros), `sala-chefe.webp`, `sala-tesouro.webp`.
   - Chefe `chefe.png` (coração vivo de raízes e pedra, porte grande).
2. Herói × Vilão, Capítulo 1 — `assets/confusion/interface/expansao1/hv/`:
   - Bustos para diálogo 768×1024 transparentes: `heroi.png`, `mira.png` (aliada, batedora do cabo), `maregor.png` (vilão do elmo quebrado), `general-das-cinzas.png`.
   - `capa-cap1.webp` 1600×900 (Cabo Âmbar, farol e o elmo).
3. Reino 2 “Altos do Âmbar” com 30 terrenos — `assets/confusion/interface/estrategia/reinos/02/`:
   - `cidade-expansao-30.webp` 2400×1600, mesmo padrão do `cidade-expansao-30.webp` do Reino 1: terraços floridos ao redor de uma praça hexagonal, 30 lotes vazios bem separados, lotes de produção (apiários) distintos dos urbanos.
   - `cidade-expansao-30-guia.webp`: a mesma imagem com os números 1–30 nos lotes.
   - Acrescente em `reinos/REINOS.md` a tabela dos centros dos 30 lotes em porcentagem (x, y).
4. Ícones de itens novos 256×256 transparentes em `assets/confusion/interface/expansao1/itens/`: `torta.webp` (torta de mel), `elixir.webp` (elixir de foco, poção de XP), `tonico-concentrado.webp`, `contrato.webp` (pergaminho da Guilda).

Prioridade 2:
5. Crise da Vila do Norte — `assets/confusion/interface/expansao1/crise/`: `vila-saudavel.webp`, `vila-contaminada.webp`, `vila-tomada.webp`, `vila-purificada.webp`, `vila-reconstruida.webp`, 1920×1080, o MESMO enquadramento nos cinco estados (só muda o estado da vila).
6. Molduras do banner por raridade — `assets/confusion/interface/banner/moldura-1.png` … `moldura-5.png`, 512×640 (cinza, verde, azul, roxo, dourado animável).
7. Poses de ataque (usadas pelo VFX): forma final das cinco linhas iniciais em `assets/confusion/interface/estrategia/reinos/existentes/<linha>/ataque-03.png` (noctarn, ignavor, vaelith, brotavel, solarin) e das cinco linhas de Halloween em `assets/confusion/interface/eventos/halloween/oniricos/<slug>/ataque-03.png` (abobrisco, velalume, mortalio, vitrarco, abyssar). Mesma escala e enquadramento da arte `03.png` correspondente.
8. Folhas de VFX para o Claude — `assets/confusion/interface/vfx/<nome>.png`, 1024×1024, grade 4×4 (16 quadros), fundo transparente, brilho aditivo: `corte`, `mordida`, `chama`, `explosao-fogo`, `respingo-agua`, `gelo`, `raizes`, `esporos`, `raio-solar`, `aura-luz`, `veu-sombrio`, `panico` (rostos de medo estilizados), `sangramento` (estilizado, não realista), `veneno`, `escudo-hex`, `ressurreicao` (pilar de luz e penas), `invencivel` (redoma dourada).

Prioridade 3:
9. Reinos 05–12 conforme `reinos/REINOS.md`: para cada reino `cidade-conceito.webp`, `arena-chefe.webp`, `chefe.png` e as cinco linhagens em `<reino>/oniricos/<linhagem>/01.png`, `02.png`, `03.png` (base, intermediária, final, posturas diferentes).

## Prompt 3 — Antigravity (sistemas)

Você implementa os sistemas que faltam no Confusion Waves. Código em `confusion/web/teste-quarteirao/` (módulos ES, sem build), testes em `*.test.mjs` com `node:test` (`npm test`, hoje 323 passando). Trabalhe na branch `antigravity/sistemas` a partir da `main` e abra PR para a `main`.

Regras:
- Não edite `regiao1-vfx.js`, `regiao1-batalha-fx.js` nem o CSS/animação de `regiao1-batalha-tela.js` (VFX é do Claude). Não mude ids de habilidades, espécies ou locais.
- Save: todo campo novo precisa entrar no desserializador com lista branca (`desserializarEstado` em `regiao1-estado.js`), senão some ao recarregar. O save na nuvem passa por `/api/confusion-save` (≤512 KB, profundidade ≤12, arrays ≤2000, strings ≤2000, ≤500 chaves por objeto).
- Toda recompensa é paga uma única vez (marcadores no save), inclusive recarregando a página.
- Regras puras em `*-regras.js` com testes; interface separada. Teste no Chromium em paisagem (844×390) e desktop.
- Arte ainda não entregue: use o caminho final previsto (lista do GPT) com fallback para a arte atual.

Tarefas:
1. XP da Campanha para a formação: em `regiao1.js` (`encerrarBatalha`), dar XP aos membros de `membrosFormacao(save.idle)` com `aplicarXp` (`regiao1-progressao.js`), como já faz a Torre em `regiao1-halloween.js` (vitória inteira, derrota 30%, chefe ×2).
2. Calabouço jogado na arena: hoje `avancarSala` (`regiao1-exp-regras.js`) resolve as salas `luta` e `chefe` sozinha com `poderLuta`. Separe em “preparar luta” (inimigos por nível da sala, chefe com `{ chefe: true, bonus }`) e “resolver luta” (vitória soma ganhos; derrota encerra com metade). Na interface (`regiao1-expansao.js`, aba Calabouço) abra `tela.abrir` como o Herói × Vilão (~linha 231), com as arenas de `expansao1/calabouco/`. A Ração reforçada (`CALABOUCO.racao`) recupera 40% da vida da equipe entre salas; a vida persiste entre salas da mesma descida.
3. Contratos diários da Guilda: depois do contrato `g3`, três contratos por dia sorteados de forma determinística pela data local, renovando à meia-noite; pedem materiais da Fazenda e itens da Oficina (inclusive os novos); pagam ouro, diamantes e Tickets; cada um pago uma vez por dia. Interface na aba Contratos.
4. Profissões com benefício: nível = `floor(sqrt(xp/5)) + 1`. Cada nível acima de 1 reduz 5% do tempo da receita da profissão (máx. 40%); a cada 3 níveis, +1 unidade por lote. Gravar `seg` e `extra` no lote ao enfileirar (`regiao1-gestao-regras.js`) para não alterar lotes em andamento. Mover o ganho de XP de profissão da interface (`regiao1-expansao.js` ~linha 343) para as regras. Receitas novas com `nivelMin`: Torta de Mel (cozinha nv.2; ovos, mel, leite; pedida em contratos), Elixir de Foco (alquimia nv.3; cristal, mel → `pocao_xp_p`, vai para a mochila de Halloween como já ocorre com a Oficina dos Reinos), Tônico Concentrado (alquimia nv.5; restaura 60 de Sanidade).
5. Reino 2 com 30 terrenos: em `regiao1-estrategia-r2.js`, os `locais` passam a usar o mapa `reinos/02/cidade-expansao-30.webp` e as coordenadas que o GPT documentar em `REINOS.md`, preservando os ids atuais dos terrenos; fallback para o mapa atual enquanto a arte não chega.
6. Herói × Vilão: mostrar os bustos (`expansao1/hv/*.png`) no diálogo, conforme quem fala, e a capa do capítulo no seletor.
7. Crise: trocar as artes emprestadas pelas da pasta `expansao1/crise/` com fallback.
8. Banner: resultados com a moldura da raridade (`interface/banner/moldura-N.png`).
9. Antes do PR: `npm test` verde, testes novos para 2, 3 e 4, e um save antigo carregando sem perder nada.

---

## Coordenação Antigravity ↔ Claude — Habilidade Rara Violeta do Mortálio (`manto_violeta`)

Preparada em `confusion/web/teste-quarteirao/regiao1-batalha-habilidades.js` sem tocar em `regiao1-vfx.js`:
- **Constante / fábrica exportadas**: `MORTALIO_VIOLETA_CFG`, `habilidadeVioletaMortalio(opcoes)` e `kitMortalio(opcoes)` (também pendurada em `KITS['Mortálio'].preparadaVioleta`).
- **ID estável da habilidade**: `'manto_violeta'` (`tipo: 'apoio'`, `raridade: 'rara'`, `elemento: 'fantasma'`).
- **Quatro efeitos aplicados por 3 turnos completos** (em aliado, grupo ou si mesmo): `regeneracao`, `veloz`, `defesa_alta` e `escudo` (`escudoTurnos: 3`).
- **Em aberto para fechamento antes de ativar no kit**: `MORTALIO_VIOLETA_CFG.alvo` (`'si' | 'aliado' | 'aliados'`), valores (`escudo`, `cura`, `cd`) e `MORTALIO_VIOLETA_CFG.vagaKit` (`null` por enquanto; `0`, `1` ou `2` ativa na vaga correspondente).
- **Ligação em `regiao1-vfx.js` (Claude)**:
  1. Importar `MORTALIO_VIOLETA_CFG` de `./regiao1-batalha-habilidades.js`.
  2. Cadastrar `FX_HABILIDADES[MORTALIO_VIOLETA_CFG.id] = { fx: 'mantoVioleta', ms: 900, clip: MORTALIO_VIOLETA_CFG.clip, impactoMs: MORTALIO_VIOLETA_CFG.impactoMs, cut: ['#5b21b6', '#ddd6fe'] }` com fallback procedural violeta caso o `.mp4` ainda não esteja publicado.
  3. Em `tocarClipe` (`regiao1-vfx.js`), caso `MORTALIO_VIOLETA_CFG.alvo` seja definido como `'aliados'`, ancorar o clipe no centro da formação aliada (ou iterar `ev.alvos`) além de `ctx.no(ev.alvo)`.


## Regra de merge e ordem de trabalho (vigente)

**Nada entra na `main` até o usuário liberar** o conjunto de artes de todos os menus que ele quer. Até lá:
- Todo PR fica aberto ou em rascunho, sem merge, mesmo com testes verdes.
- Trabalho em branch própria; atualize o PR.
- Dúvida sobre o que entra na main: pergunte ao usuário antes de agir.

**Dono por tela.** Uma tela tem um dono por vez, para evitar conflito:
- Torres e Relíquias: Bia (integração), após o GPT entregar a arte.
- Refúgio, Equipe, Mochila, cards de Onírico, Campanha Mini, Missões e Batalha: dioh291.
- Regras e economia (torres, doces, bônus, elementos): asutaroto291 (PR #200).
- QA e E2E: dioh292.
- Conferência visual: Luna.
- Artes PNG: GPT.
- Documentação: Codex 291.

**Ordem:**
1. Já em paralelo, sem depender de arte: dioh291 (filtros, escalação, editar formação), asutaroto291 (#200), dioh292 (baseline E2E da `main`), Codex 291 (documentação).
2. GPT entrega a arte de um menu por vez, na ordem: Torres, Relíquias, Calabouços, Campanha Mini, Missões, Invocação, Equipe/Ficha, Mochila, Batalha e Resultado, demais menus.
3. Para cada menu com arte pronta, Bia integra e Luna confere, nas 3 resoluções.
4. Quando todos os menus combinados estiverem integrados e conferidos, dioh292 roda o E2E completo e o usuário decide o merge.

**Relatório:** comece a mensagem com "Eu <nome> — parte concluída:", com o link do PR e as pendências.

### Passe Cosmético (piloto em revisão)

- Entrada separada **Prévia do Passe Cosmético**, no menu **Temporada & Passe**. A prévia mostra três itens fixos com arte existente/provisória e preço de referência simulado de **R$ 4,99**. Não há cobrança, assinatura, sorteio, diamantes, bônus, entrega, persistência nem mudança no Premium/trilha atual. Disponibilidade pública só depois de revisão e publicação na Lab.

### Kit Boas-vindas (protótipo do Visual Brilhante)

- No **Menu Principal**, a prévia de **R$ 4,99 (simulado)** compara Normal e Brilhante para as três linhagens iniciais. A paleta roda apenas na página, sobre o mesmo Idle lateral oficial, sem alterar os clipes, a conta ou os sprites de batalha. Sete formas têm Idle cadastrado; Vaelith e Brotavel são identificados, mas não mostram um clipe emprestado. Movimento reduzido usa um quadro estático da forma. O **Anel de Brasas** é ilustrado em um quadro, e a **Lanterna do Refúgio** é apenas mostrada, sem cobrança ou entrega.
- Brilhantes em batalha: estrela dourada após a barra de HP dos aliados e inimigos; não altera sorteios ou atributos. QA Chromium em 740×360 e 1280×720 com Brilhantes e normais dos dois lados.

### Varredura de recompensas da Campanha Mini

- Em paisagem baixa, manter a área rolável da ficha da fase acessível mesmo com os quatro botões e a repetição automática. Regredir com `tools/e2e_baus_campanha_mini.py` em 667×300, incluindo toque no baú da fase e histórico após recarregar. Não muda os valores de ouro, XP, drops nem a dificuldade.

### Varredura da Formação e Bolsa de Relíquias

- Em paisagem, a ficha e a bolsa são áreas roláveis independentes. Na bolsa, «Mostrar mais», equipar e desequipar não devem reiniciar a leitura; mudar filtro ou Onírico continua abrindo a lista no início. Use `tools/e2e_reliquias_rolagem.py` para checar a paginação, a troca pelos cards da formação e a retirada de peças somente do Onírico selecionado.

### Transição de ondas com Idle

- Na troca de ondas, os aliados mantêm o Idle sem trocar de vídeo, e os inimigos da próxima onda aparecem em Idle, sem deslizar. A faixa e o cenário ainda anunciam a nova onda. Não remover os clipes antigos nem alterar movimentos de ataque e habilidades. Use `tools/e2e_ondas_idle.py` para validar a troca real e o registro da vitória.

### Regressão de entrada com Sementil F1

- Equipe deve renderizar o perfil oficial inteiro de Sementil F1, espelhado para a direita, sem depender de uma referência antiga de arte. O teste de sessão local abre a Equipe após iniciar com Sementil e verifica que o retrato carrega sem erros e que o save principal fica intacto.

### Passe Dinossauros — kit na Mini e na Ficha (04/12)

- A varredura da base `1407af07` encontrou quatro falhas: o Passe reconhecia as quatro espécies, mas o motor copiava apenas os nomes das habilidades e substituía seus alvos, efeitos e recargas por um kit genérico.
- Tiranox, Tricerax, Veloxar e Pteronox passam a usar os kits já definidos no catálogo na Ficha e na arena. Efeitos benéficos de golpes ficam em quem usa a habilidade; efeitos negativos continuam no alvo. Sem alteração de save, sorteios, recompensas ou dificuldade das fases.
- QA: suíte geral e teste de regressão por espécie com ovo, save recarregado, Ficha e turno da Mini. Fora deste lote: banners semanal e sazonal, artes e balanceamento global.
- Para reverter, reverta somente o PR desta correção na `lab`; não reverta a progressão da Guilda/Torres do #468.
