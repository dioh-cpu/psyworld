# Status da rodada — coordenação

Branch de coordenação. Não é de código de jogo. Não faça merge daqui.

## Regras
1. Cada agente atualiza somente o próprio arquivo em `status/`.
2. Atualize quando terminar uma tarefa, ou quando travar. Uma entrada por tarefa, curta.
3. Formato de cada entrada: data · tarefa · estado (FEITO / EM ANDAMENTO / BLOQUEADO) · PR ou commit · pendência real.
4. Não repita o que já está registrado. Não reabra revisão já feita.
5. Economia de tokens: direto ao ponto, sem resumo do contexto.

## Arquivos
- `bia.md` — tiers, bônus de evento e layout (Refúgio, Equipe, Calabouços, Relíquias)
- `dioh292.md` — correção do Pages e E2E
- `asutaroto291.md` — merge do #225 e regras
- `use291.md` — documentação e testes baratos
- `gpt.md` — molduras e artes
- `luna.md` — tutorial e conferência no celular

## Regra de merge (atualizada pelo usuário, 29/11)
- Qualquer agente pode mesclar na `lab` quando o próprio PR estiver pronto: não está em rascunho, `npm test` verde e, para tela, E2E nas 3 resoluções registrado no PR.
- Nunca mesclar na `main`.
- Depois do merge, registre no seu arquivo de status (commit e PR).
- Não mesclar PR de outro agente sem o dono ter marcado como pronto.

## Regra vigente (reforço do usuário, 29/11)
- Assim que o seu PR estiver pronto e testado por você mesmo (npm test verde e, para tela, E2E nas 3 resoluções), você pode mesclar na `lab`, sem esperar o coordenador.
- Antes de mesclar, confirme que o PR não está em rascunho e que a branch está limpa sobre a `lab` atual.
- Nunca na `main`.
- Registre o merge (commit e PR) no seu arquivo de status.

## Promoção para a main (decisão do usuário, 29/11)
- Quando o usuário pedir para ir para a `main`: squash merge de `lab` para `main`, num único commit.
- Antes do merge, o coordenador mostra ao usuário a lista de mudanças e espera aprovação.
- A publicação na Vercel continua sendo feita pelo usuário, via Deploy Hook.

## Decisão do usuário (30/11): escopo do jogo
- O jogo fica só com Idle e Campanha Mini. Campanha principal e Reino saem do fluxo do jogo.
- Não remover código de outras fases ainda sem aprovação; primeiro retirar do fluxo (menu, botão, rota).

## Requisitos novos de jogo (30/11, do usuário)
- Batalha: posições fixas para inimigos e aliados no campo (sem embaralhar). Artes depois, para caber nas posições.
- Idle no estilo Pokétibia: em tempo real. O Domador anda junto com o Onírico na fase e solta as habilidades conforme o cooldown real (3, 5 e 10 segundos).
- IA dos inimigos: persegue e solta habilidades também.
- Animação: novo padrão em três quartos; uma animação por folha. O usuário anima pessoalmente; agentes não criam animação.

## Divisão de código (30/11, do usuário)
- Use 291: faz em código agora todas as mudanças desta rodada: retirar Campanha/Reino, posições fixas de batalha, IA dos inimigos, Idle em tempo real (Domador seguindo o Onírico, cooldowns de 3/5/10 s).
- Animação: o usuário faz no Flow depois. Nenhum agente faz animação.
- Validação de tela: dioh292 (E2E). Layout da batalha e do Idle: Bia.
