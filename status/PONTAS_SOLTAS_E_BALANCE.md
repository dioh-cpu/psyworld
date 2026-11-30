# Pontas soltas, balance e tipagem por capítulo

Atualizado em 30/11/2026. Lista o que ainda falta decidir, sugestões de balance e a proposta de tipagem por capítulo. Nada aqui está aprovado: itens marcados como proposta precisam de confirmação do usuário.

## 1. Pontas soltas (ordem de prioridade)

1. **Remoção da Campanha principal, Mundo e Reinos** — Use 291. Bloqueia quase todo o resto.
2. **Tabela de liberação do banner permanente**: quantos Oníricos entram por capítulo (`SPEC_BANNER_PERMANENTE_E_ELEMENTOS.md`, item 1).
3. **Auditoria de elementos dos ~180 Oníricos**: elemento 1, elemento 2 opcional e justificativa visual ou de poder. Aprovação do usuário.
4. **"Nível" nas evoluções 41 e 81**: é do jogador, do capítulo ou do Onírico?
5. **Tipagem dos capítulos 2–4 e 6–12**: ver seção 3 (proposta).
6. **Zona infinita**: valor de crescimento por onda (proposta +10%), conteúdo da tela de recompensa e o sentido de "recomeçar" (dezena da queda ou onda 1).
7. **Torres sazonais, quinzenal, mensal e de passe no capítulo 4**: confirmar que as torres base continuam no capítulo 1.
8. **Ovos**: confirmar que T1 a T3 vale do capítulo 1 ao 12 sem variação.
9. **Tier do banner permanente** (T3 nos capítulos 1–3, T4 nos 4–8, T5 do 9): confirmar que convive com o pool crescente.
10. **Torre de Halloween**: prompts dos 45 Oníricos de Halloween são enviados quando o usuário pedir.
11. **Área Idle grande**: tamanho dos mapas, número de zonas e o que é um hunt (decisão D1).
12. **Curva de XP e balanceamento de chefes**: adiados pelo usuário.
13. **Critério de desempenho em celular** (30 fps, 3 s para a batalha ficar jogável): proposta, não aprovada.
14. **Bugs em aberto**: 404 de `/api/confusion-config` (testar na URL da Vercel); Brasinha pequeno no palco do tutorial; autoavanço entre fases na Torre; faixa de habilidade cortando a sprite; MP4 do Refúgio incompleto; Fanalino, Xistolim e Cerifogo sem animação.
15. **Use 291**: restaurar a asserção de espaçamento em `use291/posicoes-fixas` (commit `9dff3c1` a trocou por `d > 0`).

## 2. Sugestões de balance (propostas)

- **Zona infinita:** +10% por onda, linear, pode ficar difícil cedo demais. Sugestão: +6% nas primeiras 10 ondas e +10% depois, para o pico de dificuldade ficar perto da onda 30–40 com o time do capítulo. Medir antes de liberar, com um simulador parecido com `tools/simular_iniciais_cap1.mjs`.
- **Zona infinita vs. Idle:** medir o XP e o drop por hora na zona. Ela não pode virar o farm principal sem a área Idle existir.
- **Pool do banner permanente no capítulo 1:** se entrarem só 3 ou 4 Oníricos, o 10× repete muito. Sugestão: pelo menos 10 Oníricos no pool do capítulo 1.
- **Torres sazonais no capítulo 4 com T5 livre:** pode quebrar a progressão. Sugestão: limitar T5 por ticket ou por teto diário nesses banners.
- **Ovos diurno/noturno (10% + 10%):** verificar que um Onírico dual (ex.: cervomusgo normal/venenoso) não ganha vantagem de tipagem sem custo.
- **Passe:** +10 XP por vitória da Campanha Mini e +1 XP por Onírico no Auto ON. Medir XP por hora nos dois modos para não ficar desigual.

## 3. Tipagem por capítulo (proposta, para não repetir)

Regra usada: cada capítulo tem 4 a 5 elementos principais, e nenhum elemento principal se repete em mais de dois capítulos. Diurno e noturno não entram nesses conjuntos: são elementos próprios do banner e dos ovos a partir do capítulo 5.

| Capítulo | Elementos principais (proposta) | Situação no catálogo |
|---|---|---|
| 1 | fogo, água, terra, planta, elétrico | Definido pelo usuário |
| 2 | pedra, inseto, veneno, gelo | Pedra e inseto existem; veneno e gelo são novos |
| 3 | voador, luz, aço, espírito | Voador e luz existem; aço existe; espírito é novo |
| 4 | trevas, psíquico, água, terra | Trevas existe; psíquico é novo; água e terra repetem o capítulo 1 |
| 5 | aço, inseto, trevas, voador, neutro | Já existe no catálogo |
| 6 | fogo, luz, terra | Já existe no catálogo |
| 7 | pedra, terra, trevas, luz | Já existe no catálogo |
| 8 | água, planta | Já existe no catálogo |
| 9 | aço, fogo, pedra | Já existe no catálogo |
| 10 | água, elétrico, luz | Já existe no catálogo |
| 11 | inseto, luz, terra | Já existe no catálogo |
| 12 | água, elétrico, luz | Igual ao capítulo 10: revisar |

Observações:
- O catálogo atual de reinos 3 a 12 tem 50 linhagens. Os ~180 Oníricos incluem outras fontes, então a tabela acima é só o ponto de partida.
- Capítulos 10 e 12 estão iguais no catálogo atual. Sugestão: trocar um dos dois para não repetir.
- Elementos novos (gelo, veneno, espírito, psíquico) precisam de decisão antes de entrar em regra, porque o jogo ainda não os usa em outro lugar.

## 4. Como usar este arquivo

- Quem for implementar as regras de tipagem: usar a seção 3 como base e confirmar com o usuário antes de mudar o catálogo.
- Quem for balancear: seguir a seção 2 e medir com simulador antes de liberar qualquer mudança.
