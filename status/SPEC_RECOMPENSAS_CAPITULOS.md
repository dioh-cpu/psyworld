# Spec — Recompensas, tipagens e banners por capítulo (Campanha Mini)

Decisão do usuário (30/11/2026). Complementa `status/SPEC_ZONA_INFINITA_CAP1.md`.

## 1. Recompensa fixa ao concluir cada capítulo

Recompensas crescem com o capítulo, mas são sempre fixas (não aleatórias):

- **10× invocação do banner permanente** (10 rolagens).
- **10 tickets** (prêmio de Torre, conforme o capítulo).
- **1 ovo entre T1 e T3**, sorteado a partir dos Oníricos do capítulo. Não sai T4 no ovo: o T4 só é liberado a partir do capítulo 4 no banner permanente, e o ovo segue a mesma lógica.
- Dificuldade e recompensas aumentam a cada capítulo.

## 2. Tipagem e elementos por capítulo

- Cada capítulo tem seus próprios elementos.
- **Capítulo 1:** 5 tipagens — fogo, água, terra, planta, elétrico.
- **A partir do capítulo 5:** aparecem Oníricos diurnos e noturnos.
- **Capítulos 2 a 4 e 6 a 12:** pendentes. O usuário pediu para "definir cada capítulo com suas tipagens". Ponto de partida no código: `LINHAGENS_REINOS` (elementos por reino) em `regiao1-progressao.js`. Precisa de confirmação.
- Há cerca de 180 Oníricos no jogo. A lista por capítulo sai do mesmo catálogo.

## 2b. Ovos e diurno/noturno (decisão do usuário, 30/11)

- A partir do **capítulo 5**, os ovos das recompensas de capítulo têm **10% de chance de diurno** e **10% de chance de noturno** (decisão do usuário, 30/11).
- Somado, dá **20% de chance** de o ovo sair diurno ou noturno.
- Frase do usuário: "pegando 20% do teto". Ainda não confirmado o que 'teto' quer dizer aqui (ver item 0 de confirmação).
- Antes do capítulo 5, o ovo sai só dos elementos normais do capítulo.

## 3. Evoluções por nível

- Nível 1 a 40: primeira forma.
- A partir do nível 41: Oníricos de segunda evolução entram no pool.
- A partir do nível 81: Oníricos de terceira evolução entram no pool.
- Pendente: "nível" aqui é o nível do **jogador**, o do **capítulo** ou o do **Onírico**? O texto diz "quanto maior for seu capítulo e level". Confirmar.

## 4. Tier liberado pelo banner permanente

Depende do progresso de capítulos:

| Capítulos concluídos | Tier máximo do banner permanente |
|---|---|
| Capítulos 1 a 3 | T3 |
| Capítulos 4 a 8 | T4 |
| Capítulo 9 em diante | T5 |

Exemplo: uma conta nova no banner 10× só recebe T3 nos capítulos 1 a 3.

## 5. Torres e banners sazonais, quinzenal, mensal e de passe

- Essas torres e seus banners são liberados a partir da **conclusão do capítulo 4** (decisão do usuário, 30/11).
- A regra de tier do item 4 **não se aplica** a esses banners: a partir do capítulo 4, podem sair T5 a qualquer momento.
- Torres Elementais e Únicas (base): liberam pelo capítulo 1, como antes. Confirmar que só as sazonais, quinzenal, mensal e de passe mudam para o capítulo 4.

## 6. Pontos a confirmar com o usuário

0. Ovo diurno/noturno: confirmar o sentido de 'pegando 20% do teto' (total de 20% de diurno ou noturno, ou um teto de outra regra?). (item 2b)

1. "Nível" é do jogador, do capítulo ou do Onírico? (item 3)
2. Tipagem dos capítulos 2 a 4 e 6 a 12. Proposta: derivar de `LINHAGENS_REINOS`. (item 2)
3. Confirmar: sazonais, quinzenal, mensal e de passe liberam no capítulo 4 e ignoram o tier do permanente, e as torres base continuam no capítulo 1. (item 5)
4. O ovo sai de qual pool: só dos Oníricos do capítulo, ou de todos os já liberados? (item 1)
5. Ovo: fixo em T1 a T3, em todos os capítulos. Não sai T4 nem T5 no ovo, mesmo quando o banner permanente já libera T4. Confirmar se T1 a T3 vale do capítulo 1 até o 12 sem variação.

## 7. Responsável e ordem

- Regras e dados: Use 291 ou asutaroto291 (regras da Campanha Mini). Confirmar quem assume.
- Só começar depois da remoção da Campanha principal (Etapa A) e da zona infinita (`SPEC_ZONA_INFINITA_CAP1.md`).
