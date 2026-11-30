# Design do tempo real — premissas e pendências

Especificação do combate em tempo real. **Nenhuma parte disto está implementada.** O motor da `lab` é de combate **por turnos** (`criarBatalha`/`atorAtual`/`executar`, fila por rodada, `regiao1-estrategia-regras.js`).

Referências de produto: Pokémon Legends Z-A, Palworld e Aniimo.

---

## 1. Onde o tempo real vale

- **Tempo real:** Idle, Torres, Calabouços, Campanhas de evento e todas as batalhas fora da Campanha Mini.
- **Turnos (como hoje):** Campanha Mini, sem alteração.

## 2. O líder (Domador)

- Monta para andar mais rápido. **Dentro da batalha e fora dela**, sem limite de uso e sem custo.
- **Pode andar durante a luta**, para se aproximar ou fugir. **Não ataca.**
- Usa **apenas a habilidade de apoio do Domador**, com cooldown.
- **Só pode ser atingido quando todos os Oníricos aliados da formação estiverem derrotados.**

## 3. Oníricos aliados

- Lutam **em tempo real**: movem-se e têm animações próprias.
- Quando um é derrotado, **o próximo da formação entra sozinho** na vaga.
- **Batalha automática**: o jogador não comanda habilidades.

## 4. Inimigos

- Perseguem e usam habilidades, **em tempo real**.

## 5. Cooldowns

- **3 s, 5 s e 10 s por habilidade**, em tempo real.
- Substituem o modelo atual em **rodadas** (`cd: [1, 3, 5]`).

## 6. Regras retiradas

- **Sem energia.**
- **Sem opção de correr.**

## 7. Câmera (valores em código; tela com a Bia)

- Zoom **mínimo** e **máximo** definidos como constantes.
- **Altura** da vista de cima, com valores distintos para mobile.
- Os números finais ficam em aberto até a Bia definir o enquadramento.

---

## Pendências em aberto — não inventar

Estas perguntas **não têm resposta** e travam a implementação. Registradas para decisão do usuário:

1. **Como a luta começa:** encostar no inimigo, tocar nele, ou entrar num raio de visão?
2. **Até onde o inimigo persegue:** existe limite de distância da origem? Se sim, qual?
3. **Fugir:** a opção sai de vez, ou é só o *botão* que sai e a fuga continua possível andando para longe?
4. **Quais habilidades recebem 3, 5 e 10 s:** o mapeamento é golpe/técnica/suprema, ou outro critério?
5. **Tempo para o Onírico derrotado voltar:** volta na mesma batalha depois de N segundos, ou só na próxima?
6. **Quem cura:** existe cura em combate (habilidade de suporte), ou só fora dele?

## Decisões que a implementação precisa antes de começar

- Passo da simulação: fixo (ex. 100 ms) ou por `requestAnimationFrame`? Determinístico ou dependente do relógio?
- Tempo com a aba em segundo plano: cooldown anda ou congela? O Idle offline continua sendo a fonte do período fechado?
- Todos os Oníricos da formação se movem em campo ao mesmo tempo, ou um por vez na vaga ativa?
- O abate em tempo real **substitui** `resolverAbateAuto`/`XP_IDLE_CFG`, ou alimenta o mesmo caminho?

## O que já existe e pode ser reaproveitado

- `regiao1-movimento-selvagens.js` (`atualizarPasseioSelvagem`, `quadroFolha4Dir`) — movimento no mapa com folhas de 4 direções.
- `domador-montado.js`, `regiao1-montaria.js` — posicionamento do Domador montado.
- `regiao1-estrategia-regras.js` — funções de dano, efeitos e cura, reutilizáveis se o tempo real mantiver a mesma matemática.

## Decisões fechadas (30/11, do usuário)
- **Cooldowns**: habilidade 1 = 3 s, habilidade 2 = 5 s, habilidade 3 = 10 s. Recarga maior, habilidade mais forte. Na Campanha Mini seguem em rodadas.
- **Gatilho da luta**: aggro automático pelo campo de visão. Sem toque e sem clique. Visão do inimigo = tela inteira em 16:9.
- **Gatilho dos aliados**: quando o inimigo entra em 50% do alcance do Onírico aliado, o aliado corre atrás dele.
- **Perseguição**: até 1,5× o alcance de visão. Não volta ao ponto de origem antes desse limite.
- **Líder**: se move durante a luta, com ou sem montaria. A montaria só o deixa mais rápido. O movimento é independente do dos Oníricos. Não ataca; usa só a habilidade de apoio do Domador. Só é atingível quando os 4 Oníricos caírem.
- **Formação**: os 4 se movem ao mesmo tempo. A IA aliada decide quando curar quem está em apuros.
- **Recursos**: sem energia e sem opção de correr.
- **Luta**: automática, sem clique do jogador.
