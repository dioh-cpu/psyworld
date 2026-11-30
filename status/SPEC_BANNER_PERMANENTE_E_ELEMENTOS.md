# Spec — Banner permanente por capítulo, banner diurno/noturno e elementos duplos

Decisão do usuário (30/11/2026). Complementa `SPEC_RECOMPENSAS_CAPITULOS.md` e `SPEC_ZONA_INFINITA_CAP1.md`.

## 1. Banner permanente: pool cresce com os capítulos

- O banner permanente contém **todos os Oníricos já criados, exceto os de Halloween e os de elemento diurno ou noturno**. Esses dois elementos ficam só no banner diurno e noturno.
- Mas a lista só cresce conforme os capítulos são concluídos. Ao concluir cada capítulo, entram novos Oníricos no pool.
- Quando o último capítulo for concluído, o pool chega ao total de Oníricos do jogo (exceto Halloween).
- Objetivo do usuário: não deixar o jogador chegar ao endgame rápido demais.
- O usuário vai criar mais Oníricos depois. Por isso o pool deve ser montado por tabela (capítulo → Oníricos liberados), não por lista fixa no código.

**Pendente:** quantos Oníricos entram em cada capítulo. O usuário não definiu. Sem essa tabela, a etapa não fecha.

## 2. Banner diurno e noturno

- Libera a partir da conclusão do **capítulo 4**, junto com os outros banners (sazonal, quinzenal, mensal, passe).
- Contém **somente Oníricos de dois elementos: diurno e noturno**.
- Diurno e noturno são os elementos que aparecem a partir do capítulo 5 na Campanha Mini.

## 3. Elementos duplos e neutros

Hoje cada Onírico tem um elemento. A nova regra:

- Cada Onírico pode ter **até 2 elementos**.
- **Não é obrigatório ter 2.** Se não há peculiaridade visual ou de poder, o Onírico é **normal** (sem elemento).
- Um Onírico pode ter o elemento principal de outro tipo se tiver uma peculiaridade visível ou de poder.
- Exemplos do usuário:
  - Coelho: sem peculiaridade, **normal**.
  - Cervomusgo: **normal / venenoso**, por causa do cogumelo.
- Um elemento novo precisa ter uma razão visual ou de poder, não pode ser atribuído sem motivo.

## 4. Auditoria dos ~180 Oníricos

- Cada Onírico precisa de revisão: elemento atual, elementos propostos, justificativa (peculiaridade visível ou poder).
- Resultado: tabela `Onírico | elemento 1 | elemento 2 (opcional) | justificativa`.
- Quem decide a aprovação final é o usuário.
- Onírico de Halloween não entra nessa auditoria do banner permanente, mas segue a mesma regra de elementos.

## 5. Regras de tipagem por capítulo

- Capítulo 1: fogo, água, terra, planta e elétrico (já definido).
- Capítulo 5 em diante: diurno e noturno aparecem nos encontros.
- Capítulos 2 a 4 e 6 a 12: pendentes (já registrado em `SPEC_RECOMPENSAS_CAPITULOS.md`).

## 6. Pontos a confirmar

1. **Tabela de liberação:** quantos Oníricos entram no pool em cada capítulo, ou como distribuir o total.
2. **Elementos dos Oníricos:** a auditoria é feita pelo agente com aprovação sua, ou você quer revisar Onírico a Onírico?
3. **Halloween e diurno/noturno:** confirmado pelo usuário: o banner permanente nunca inclui Oníricos de Halloween nem Oníricos diurnos ou noturnos, mesmo depois do capítulo 12.
4. **Tier do banner permanente:** a regra do capítulo (T3 nos capítulos 1 a 3, T4 nos 4 a 8, T5 do 9 em diante) continua valendo com o pool crescente? (Ver `SPEC_RECOMPENSAS_CAPITULOS.md`, item 4.)

## 7. Responsáveis (proposta)

- Tabela de liberação e regra de pool: asutaroto291 (regras) ou Use 291, depois que a remoção da Campanha principal estiver concluída.
- Auditoria de elementos: asutaroto291 (dados), com revisão visual do usuário.
- Banner diurno e noturno: quem fizer o banner (Bia ou dioh291, a confirmar).
