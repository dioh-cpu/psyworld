# Captura com esferas oníricas

Todos os números abaixo são **sugestão de balanceamento** e ficam numa tabela de dados (`dados/captura.json`), nunca espalhados no código.

## Fluxo
1. O jogador vence um Onírico **selvagem** (Onírico de treinador, chefe de calabouço/torre e de campanha não podem ser capturados, salvo se a tabela marcar `capturavel: true`).
2. Em vez de sumir, o Onírico fica **atordoado**: deitado ou cambaleando, com **estrelinhas girando em volta da cabeça**.
3. Aparece o botão **"Capturar"** com a quantidade de esferas (ex.: `Capturar ×5`) e a chance aproximada em palavras ("Alta", "Média", "Baixa", "Muito baixa"). Ao lado, "Sair" leva ao resultado normal.
4. Se o jogador tem mais de um tipo de esfera, um seletor pequeno escolhe qual.
5. Jogar a esfera: arco até o Onírico, ele é absorvido, a esfera **balança até 3 vezes** e então prende (sucesso) ou abre (falha).
6. Sucesso: efeito de brilho, nome e level na tela, entra na coleção (`idle.equipe`, pelo mesmo caminho que `chocarOvo` usa), vai para o resultado.
7. Falha: o Onírico volta a ficar atordoado e dá para tentar de novo, até um limite (ver regras).

## Onde acontece
- Na tela de batalha atual, no lugar da animação de derrota do selvagem. É o jeito que **não mexe nas regras de combate**: só troca o fim da batalha selvagem.
- No código atual (auditoria da Fase 0): `encerrarBatalha` em `regiao1.js` aplica drops e salva antes de `mostrarResultadoBatalha`. A captura entra nesse ponto, só na vitória manual contra selvagem, e **não pode aplicar drops nem salvar duas vezes**: drops uma vez, captura, um save, depois o resultado.
- Rota automática: sem captura, segue como hoje (sugestão; decisão do dono do jogo).
- Se um dia houver combate direto no mundo, o mesmo componente "atordoado + capturar" roda no mundo.

## Estrelinhas
- 3 a 5 estrelas pequenas de pixel art girando numa elipse acima da cabeça (eixo maior ~0,8 da largura do sprite), uma volta a cada ~1,2 s, piscando de leve.
- Posição da cabeça vem de um ponto de ancoragem por espécie (`ancoraCabeca: [x, y]` em pixels do quadro), porque cada Onírico tem altura diferente.
- Estrelas na frente da cabeça desenhadas na frente; atrás, atrás (ordem pela fase da elipse).
- Arte das estrelas e da esfera: Vassago. Até chegar, placeholder simples.

## Chance de captura
```
chance = base
       × multEsfera[esfera]
       × fatorTier[tier]
       × fatorLevel(level)
       × fatorDiferenca(level, levelEquipe)
       × (shiny ? fatorShiny : 1)
       × bonusEvento
       + bonusTentativa × tentativasFalhas
chance = limitar(chance, chanceMin, chanceMax)        // esfera garantida ignora tudo e dá 1
```
- `fatorLevel(L) = max(0,30 ; 1 − (L − 1) × 0,008)`  → level 1: 1,00 · 25: 0,81 · 50: 0,61 · 100: 0,30
- `fatorDiferenca(L, E) = max(0,40 ; 1 − max(0, L − E) × 0,03)`  → só pesa se o selvagem for mais forte que a equipe (E = level médio da equipe)

### Tabela sugerida
| Chave | Valor |
|---|---|
| base | 0,60 |
| esfera comum / superior / suprema | 1,0 / 1,5 / 2,2 |
| esfera garantida (rara, evento) | captura certa |
| tier 1 / 2 / 3 / 4 / 5 | 1,00 / 0,70 / 0,45 / 0,25 / 0,10 |
| fatorShiny | 0,60 |
| bonusTentativa | +0,04 por falha |
| chanceMin / chanceMax | 0,02 / 0,95 |
| tentativas por encontro | 3 (depois disso o Onírico foge) |

Exemplos com esfera comum, equipe no mesmo level: tier 1 lv 5 ≈ 58%; tier 2 lv 20 ≈ 36%; tier 3 lv 40 ≈ 19%; tier 5 lv 60 ≈ 3%. Com esfera suprema o tier 5 lv 60 sobe para ≈ 7%.

### Balançar 3 vezes
Cada balanço passa com `chance^(1/3)`. Assim a chance total continua igual a `chance`, e quanto mais balanços antes de abrir, "mais perto" foi. Números aleatórios vêm de um gerador com semente injetável, para os testes serem repetíveis.

### Texto da chance
"Alta" ≥ 50%, "Média" 25–49%, "Baixa" 10–24%, "Muito baixa" < 10%. Mostrar a porcentagem exata é decisão sua (sugestão: não mostrar).

## Regras
- O botão só aparece com o Onírico atordoado, selvagem e pelo menos 1 esfera.
- Uma esfera por vez; o botão trava durante a animação. A esfera é gasta ao jogar, mesmo na falha.
- Sem esferas: botão desativado com o texto "Sem esferas".
- Fuga depois de 3 falhas ou ao apertar "Sair" (sugestão).
- Capturado entra com o mesmo level, golpes e Normal/Shiny que tinha na batalha.
- Hoje não existe armazém separado: o capturado entra em `idle.equipe` como um ovo chocado, e a formação escolhe quem luta. Não criar armazém nem limite de coleção sem pedido.
- O save grava logo após a captura, para não perder ao fechar o jogo.

## Esferas no jogo
- Itens da mochila: comum (loja e baús), superior (loja mais cara, recompensa), suprema (rara: calabouço, torre, passe), garantida (eventos).
- A mochila (`idleUI.abrirMochila`) ainda não tem esferas: criar a categoria e os itens novos sem mexer nos existentes.
- Preço e drop em `dados/itens.json` (decisão sua).

## Testes obrigatórios (Node, sem navegador)
1. Chance sempre entre `chanceMin` e `chanceMax`, e 1 na esfera garantida.
2. Tier maior → chance menor; level maior → chance menor; esfera melhor → chance maior.
3. Com semente fixa, 20 000 tentativas dão taxa de sucesso a ±1% da chance calculada.
4. Botão bloqueado sem esferas, com Onírico de treinador e fora do estado atordoado.
5. A esfera é descontada uma vez por tentativa; depois de 3 falhas o Onírico foge.
6. Capturado preserva level, golpes e Shiny e entra em `idle.equipe`; drops e save acontecem uma vez só por batalha (teste com estado sintético).
