# Spec — Clareira Secreta do Capítulo 1 como zona infinita

Decisão do usuário (30/11/2026). Substitui a fase escondida fixa `1-escondida` por uma zona de ondas infinitas.

## Regras aprovadas pelo usuário

- **Liberação:** após concluir o Capítulo 1 da Campanha Mini (fases 1-1 a 1-10).
- **Formato:** uma única batalha com ondas infinitas. O jogo continua enquanto o time aguentar.
- **Dificuldade:** cada onda fica mais difícil que a anterior.
- **Sem limite de turnos.**
- **Inimigos:** Oníricos aleatórios, em grupo. Não é um chefe fixo.

## Premissas que eu assumi (confirmar com o usuário)

- **Modo de combate:** por turnos, porque a zona fica dentro da Campanha Mini, que é por turnos. Se o usuário quiser tempo real, muda aqui.
- **Pool dos Oníricos aleatórios:** os mesmos Oníricos do Capítulo 1 (lista de `montarOndasFase` para o capítulo 1). Outra escolha: todo o banner.
- **Quantidade por onda:** 3 inimigos por onda, como nas fases de elite.
- **Crescimento de dificuldade:** +10% de atributos por onda (proposta; o usuário não definiu valor).
- **Fim da batalha:** derrota do time. A recompensa é o maior número de ondas vencidas.
- **Recompensa:** a definir. Proposta: recompensa por marco de 10 ondas, sem recompensa por onda isolada.
- **Recorde:** guardar a maior onda alcançada por conta, como o recorde da Campanha.

## Dados que precisam ser definidos

- Crescimento exato por onda (proposta +10%).
- Recompensa de cada marco e teto de recompensa.
- Se a zona tem recompensa de Torre ou só de diamantes e ouro.

## Onde mexer

- `confusion/web/teste-quarteirao/regiao1-campanha-mini-regras.js`: remover a `faseEscondida` fixa (`escondida: true`, `tipo: 'escondida'`, `coordenadaEscondida`); criar a regra de onda infinita.
- `confusion/web/teste-quarteirao/regiao1-campanha-mini.js`: exibir a zona e liberá-la após o capítulo 1.
- `regiao1-tutoriais-modos.js`: explicar a zona no tutorial da Campanha Mini.
- Testes em `*.test.mjs`: liberação, ondas crescentes, fim pela derrota, recorde.

## Relação com a remoção da Campanha principal

Esta spec só mexe na Campanha Mini. Não mexer em nada da Campanha principal, Mundo ou Reinos (essa é a Etapa A).

## Responsável

Use 291, com a exceção de UI e regras já registrada em `confusion/AGENTES.md`. Começar depois de concluir a remoção da Campanha principal, para não haver conflito no mesmo arquivo.
