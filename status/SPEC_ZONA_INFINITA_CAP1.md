# Spec — Zona infinita (Clareira Secreta) de cada capítulo da Campanha Mini

Decisão do usuário (30/11/2026). Substitui a fase escondida fixa `N-escondida` por uma zona de ondas infinitas, uma por capítulo.

## Regras aprovadas pelo usuário

- **Uma zona por capítulo:** são 12 zonas, cada uma com os Oníricos do seu capítulo.
- **Liberação:** a zona do capítulo N abre ao concluir o capítulo N (fases N-1 a N-10).
- **Formato:** uma única batalha com ondas infinitas. Sem limite de turnos. Continua enquanto o time aguentar.
- **Dificuldade:** cada onda fica mais difícil que a anterior.
- **Inimigos:** Oníricos aleatórios do capítulo, em grupo.
- **Derrota:** a batalha termina. A zona fecha, aparece a tela de recompensa e há a opção de recomeçar.
- **Retorno ao derrotar:** o próximo início fica na dezena da onda em que o jogador caiu. Regra: início = max(1, floor((onda − 1) / 10) × 10).
  - Caiu na onda 1 a 10 → começa na 1.
  - Caiu na onda 11 a 20 → começa na 10.
  - Caiu na onda 21 a 30 → começa na 20.
  - Exemplos do usuário: caiu na 10 → volta para 1; caiu na 11 → volta para 10.

## Regras aprovadas pelo usuário

- **Liberação:** após concluir o Capítulo 1 da Campanha Mini (fases 1-1 a 1-10).
- **Formato:** uma única batalha com ondas infinitas. O jogo continua enquanto o time aguentar.
- **Dificuldade:** cada onda fica mais difícil que a anterior.
- **Sem limite de turnos.**
- **Inimigos:** Oníricos aleatórios, em grupo. Não é um chefe fixo.

## Premissas que eu assumi (confirmar com o usuário)

- **"Recomeçar" na tela de recompensa:** interpretei como iniciar nova corrida a partir do início calculado pela regra de dezena. A alternativa é recomeçar sempre da onda 1. Precisa confirmar.

- **Modo de combate:** por turnos, porque a zona fica dentro da Campanha Mini, que é por turnos. Se o usuário quiser tempo real, muda aqui.
- **Pool dos Oníricos aleatórios:** os mesmos Oníricos do Capítulo 1 (lista de `montarOndasFase` para o capítulo 1). Outra escolha: todo o banner.
- **Quantidade por onda:** 3 inimigos por onda, como nas fases de elite.
- **Crescimento de dificuldade:** +10% de atributos por onda (proposta; o usuário não definiu valor).
- **Fim da batalha:** derrota do time. A recompensa é o maior número de ondas vencidas.
- **Recompensa:** a definir. Proposta: recompensa por marco de 10 ondas, sem recompensa por onda isolada.
- **Recorde:** guardar a maior onda alcançada por conta, como o recorde da Campanha.

## Dados que precisam ser definidos

- Conteúdo da tela de recompensa (o que mostrar e quanto dar por onda vencida).

- Crescimento exato por onda (proposta +10%).
- Recompensa de cada marco e teto de recompensa.
- Se a zona tem recompensa de Torre ou só de diamantes e ouro.

## Onde mexer

- Cada capítulo tem seus Oníricos. Confirmar a lista por capítulo no código antes de implementar.

- `confusion/web/teste-quarteirao/regiao1-campanha-mini-regras.js`: remover a `faseEscondida` fixa (`escondida: true`, `tipo: 'escondida'`, `coordenadaEscondida`); criar a regra de onda infinita.
- `confusion/web/teste-quarteirao/regiao1-campanha-mini.js`: exibir a zona e liberá-la após o capítulo 1.
- `regiao1-tutoriais-modos.js`: explicar a zona no tutorial da Campanha Mini.
- Testes em `*.test.mjs`: liberação, ondas crescentes, fim pela derrota, recorde.

## Relação com a remoção da Campanha principal

Esta spec só mexe na Campanha Mini. Não mexer em nada da Campanha principal, Mundo ou Reinos (essa é a Etapa A).

## Responsável

Use 291, com a exceção de UI e regras já registrada em `confusion/AGENTES.md`. Começar depois de concluir a remoção da Campanha principal, para não haver conflito no mesmo arquivo.
