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

## 5. Banners sazonais, quinzenal, mensal e de passe

- A regra de tier do item 4 **não se aplica** a esses banners.
- Eles liberam **T5 a partir da conclusão do capítulo 1**, porque o capítulo 1 já libera a Torre e esses banners.
- Efeito: o jogador pode tirar T5 cedo, em qualquer momento depois do capítulo 1.

## 6. Pontos a confirmar com o usuário

1. "Nível" é do jogador, do capítulo ou do Onírico? (item 3)
2. Tipagem dos capítulos 2 a 4 e 6 a 12. Proposta: derivar de `LINHAGENS_REINOS`. (item 2)
3. Confirmar que os banners sazonais ignoram a regra de tier do permanente. (item 5)
4. O ovo sai de qual pool: só dos Oníricos do capítulo, ou de todos os já liberados? (item 1)
5. O ovo segue o mesmo teto de tier do item 4? Proposta: sim. Ovo T3 nos capítulos 1 a 3; a partir do capítulo 4 o ovo pode ser T3 ou T4 conforme o teto; T5 só do capítulo 9 em diante, com a exceção sazonal do item 5. Confirmar.

## 7. Responsável e ordem

- Regras e dados: Use 291 ou asutaroto291 (regras da Campanha Mini). Confirmar quem assume.
- Só começar depois da remoção da Campanha principal (Etapa A) e da zona infinita (`SPEC_ZONA_INFINITA_CAP1.md`).
