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

## 8. Atualização de T5 e pity (decisão do usuário, 30/11)

- **Todos os banners com T5 liberam a partir do capítulo 5**, inclusive o permanente. Isso substitui a regra anterior de T5 só a partir do capítulo 9 no permanente.
- Liberar **não** significa receber T5 de imediato: cada invocação tem chance própria.
- **Chance de T5 por invocação: 3%.**
- **Pity de T5:** garantia após 100 invocações nos banners de evento (sazonal, quinzenal, mensal, passe).
- **Pity de T5 no banner permanente: 300 invocações.**
- Balance: o usuário acha os aumentos de status de T5 baixos demais em relação à dificuldade de conseguir. T5 deve ser **muito mais forte** que os outros tiers. Os valores atuais estão em `TIERCFG.bonusPorTier` (`regiao1-progressao.js`): T1 +10%, T2 +20%, T3 +30%, T4 +50%, T5 +80%. Proposta a medir: subir T5 bem acima de +80%, com o valor exato a ser definido na simulação.

### Tabela de tier do banner permanente (atualizada)

| Capítulos concluídos | Tier máximo do permanente |
|---|---|
| 1 a 3 | T3 |
| 4 | T4 |
| 5 em diante | T5 liberado, com chance de 3% por invocação |

Atenção: a tabela anterior dizia T4 nos capítulos 4 a 8 e T5 só do 9 em diante. Pela decisão mais recente, T5 vale a partir do 5. Confirmar se T4 continua de 4 a 8 (o que sobra de T4 no 5 em diante) ou se T4 vira mais restrito.

## 9. Banners elementais agrupados (usuário, 30/11)

- Cada torre elemental tem seu banner próprio, mas os banners elementais são agrupados em **um único slot**, com um botão para escolher qual banner usar.
- **Exceto diurno e noturno** (luz e trevas), que têm banner separado.
- Tickets elementais: **3 por cada 10 andares** da torre elemental.
- Preço: **10 invocações = 1.500 💎** nos banners elementais; **10 invocações = 2.000 💎** no banner de luz e trevas.
- A confirmar: o usuário escreveu "10 tickets", mas o contexto (banner, invocação, preço por 10) indica 10 invocações. Confirmar se o preço é por 10 invocações.

## 10. Compra de tickets (usuário, 30/11)

- Cada invocação usa 1 ticket. Os tickets podem ser comprados **individualmente**, e o jogador escolhe a quantidade.
- Exemplo do usuário: tem 3 tickets elementais e quer invocar 10 de uma vez. Precisa de 7. Ele compra 7 e invoca 10.
- Preço por ticket:
  - elementais: 1.500 ÷ 10 = **150 💎 por ticket**;
  - luz e trevas: 2.000 ÷ 10 = **200 💎 por ticket**.
- **Limite de compra por dia** (regra do usuário, 30/11: "sem limites. Somente nos sazonais e luz e trevas"):
  - luz e trevas: **50 tickets por dia**;
  - elementais (sem limite): sem limite de compra.
  - sazonais: **20 por dia**.
  - Limite de 50 por dia vale para luz e trevas (ver acima).

## 11. Luz e trevas: liberação no capítulo 8 (usuário, 01/12) — substitui as seções 5 e 22

- Banner de luz e trevas e torres de luz e trevas liberam ao concluir o **capítulo 8**.
- Substitui a liberação no capítulo 4 (banner) e no capítulo 5 citadas antes.
- Áreas de farm: 19 elementos × 3 estágios de evolução = 57 áreas (uma por elemento em cada estágio).

## 12. Áreas de farm: 19 imagens, reaproveitadas por estágio (usuário, 01/12) — substitui a seção 11 quanto ao número de imagens

- São **19 imagens**, uma por elemento.
- Cada imagem é usada pelos **3 estágios de evolução** do elemento (primeira, segunda e terceira). O estágio muda a dificuldade e o inimigo, não a arte da área.
- Total de áreas de farm: 19 imagens, 57 locais de farm (19 × 3).
- Nomeação: `<elemento>.webp` (ex.: `fogo.webp`), com os três estágios apontando para a mesma arte.

## 13. Câmera: inclinação sutil (usuário, 01/12)

- Não é primeira pessoa nem câmera 3/4 completa.
- A câmera fica de cima, com uma inclinação sutil (valor de partida: cerca de 20 graus a partir da vertical), para melhorar a leitura das colisões e dos obstáculos.
- Continua com zoom +/- e com o personagem como sprite 2D.
- Efeito na arte: os mapas podem ter uma perspectiva leve (poucos graus), suficiente para dar altura a árvores e rochas.
- Ajuste fino da inclinação: validar no E2E nas três resoluções antes de fechar o valor.
