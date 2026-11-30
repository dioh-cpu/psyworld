# VIGENTE — regras atuais do Confusion Waves (30/11/2026)

Este é o único documento de regras vigente. Os SPECs anteriores têm seções substituídas: onde houver conflito, vale este arquivo. Atualizado a cada decisão do usuário.

## 1. Remoção
- Campanha principal, Mundo e Reinos saem por completo (telas, menus, fluxo, tutorial). Campanha Mini fica, por turnos.

## 2. Fases e níveis da Campanha Mini
- Fases por capítulo: 1 = 10; 2 = 13; 3 = 15; 4 em diante = 20 (fixo).
- Faixa de nível por capítulo, independente do número de fases: capítulo N = níveis 10(N−1)+1 a 10N.
- Chefe (última fase) = nível 10N. Ex.: chefe do capítulo 3 = nível 30; chefe do capítulo 10 = nível 100.
- Distribuição de níveis entre as fases do capítulo: a definir (proposta: linear dentro da faixa).
- Modos: fácil = níveis 1 a 120; normal = 121 a 240; difícil = 241 a 360; +120 por modo.
- Ondas: 2 nas fases 1 a 5; 3 nas fases 6 a 10. Fases seguintes: a definir.
- Força do inimigo: multiplicador 1,2^(capítulo − 1).
- Estrelas: 3 por fase (capítulo 1 = 30; capítulo 2 = 39; capítulo 3 = 45; capítulo 4 = 60).
- Farm: batalha automática e repetir fase liberados.
- Fase escondida de cada capítulo = endless zone. Não libera Torres.
- Revogado: teto acumulado 10/23/38/58 e qualquer "chefe do capítulo 3 = 38".

## 3. Atributos e tiers
- Base: 50 HP, 20 ATK, 30 DEF. Somada ao cálculo por nível (não substitui).
- Teto somado por categoria: permanente +50; semanal +100; quinzenal +150; mensal/passe +250; sazonal +500.
- Cada nível: 2% composto sobre o valor atual. Valor = (base + teto) × (1 + bônus do tier) × 1,02^(nível − 1).
- Bônus de T5 por banner: sazonal 80%; passe e mensal 70%; quinzenal 60%; semanal 50%; permanente 40%.
- Cada tier abaixo reduz 20% relativo do tier de cima.
- Campanha = permanente (mesma linha).
- Revogado: TIERCFG (T1 0%, T2 12%, T3 28%, T4 50%, T5 85%).
- Exemplo de teste: T5 sazonal, base 50, teto 500, nível 1 = 990 HP.

## 4. Chance e pity de T5
- Por invocação: permanente 5%; semanal 4%; quinzenal 3%; mensal/passe 2%; sazonal 1%.
- Pity: 200 nos banners acima do permanente; 150 no permanente.

## 5. Banners
- Permanente: todos os Oníricos criados, exceto Halloween e luz/trevas. Pool por capítulo: a definir.
- Elementais: um slot único, com botão para escolher o banner de cada torre. Exceto diurno e noturno.
- Luz e trevas (libera ao concluir o capítulo 4):
  - Luz — 24 formas: Lavândria (1, 2, 3); Grifinho, Grifonivo, Grifoneve; Corujita, Corujalva, Alvacoruja; Argilita, Argilume, Argiluz; Geadinha, Geadante, Geadaurora; Vitrita, Vitralgo, Vitraluz; Escarabito, Escaravéu, Escarassol; Perolinha, Perolumo, Perolfarol.
  - Trevas — 18 formas: Noctarn, Penumbrio, Noctarion, Prisminha, Prismaço, Prismalito, Drusinha, Veludrusa, Velugeodo, Lapinha, Lapiolho, Lapivisor, Escorita, Escorvaz, Escorvalha, Mirinha, Miragél, Miragália.
  - Total: 42 formas. Halloween (7 formas de trevas) fica fora.
- Sazonal, quinzenal, mensal e passe: liberam ao concluir o capítulo 4.

## 6. Tickets e compra
- 1 invocação = 1 ticket. Compra individual, com escolha da quantidade.
- Preço: elementais 1.500 💎 por 10 (150 por ticket); luz e trevas 2.000 💎 por 10 (200 por ticket).
- Limite diário: elementais sem limite; sazonais 20 por dia; luz e trevas 50 por dia.

## 7. Torres
- 4 dificuldades de 100 andares (400 por torre). Ao completar: 4.000 💎 e 120 tickets elementais.
- Tickets elementais: 3 a cada 10 andares.
- Liberação:
  - Elementais, sazonal, quinzenal, mensal e passe: concluir o capítulo 4.
  - Luz e trevas: junto com o banner de luz e trevas (capítulo 4).
  - Torre Única: concluir o capítulo 10.
- Tickets de conclusão rápida: 20 por dia.

## 8. Torre Única e arma única
- Separadas por tipagem. Fragmentos da tipagem do Onírico.
- Arma única = 100 fragmentos, em 50 andares consecutivos. Dificuldade: nível 100 a 150.
- Fragmentos por andar: 1 a 50 = 2; 51 a 100 = 4; 101 a 150 = 6; 151 a 200 = 8; +2 a cada bloco de 50.

## 9. Ovos
- Campanha Mini: 3% por vitória; 1% no Auto e AFK; teto fixo.
- Recompensa de capítulo: ovo T1 a T3. A partir do capítulo 5: 80% normal, 10% luz, 10% trevas.
- Recompensa fixa por capítulo: 10× invocação do permanente, 10 tickets e 1 ovo.

## 10. Luz e trevas (bônus)
- Luz: +30% HP; +50% de cura nas habilidades de cura.
- Trevas: +30% ATK; +50% relativo sobre a chance de efeito negativo (20% vira 30%).

## 11. Tipagem
- Tabela de TABELA_ELEMENTO em confusion/web/core.js (2×, 0,5×, 0×). Luz e trevas seguem a tabela do Pokémon.
- Oníricos com dois elementos: multiplicador = produto contra o alvo.

## 12. Poções de nível
- Pequena, média e grande. XP proporcional à raridade. Valores, teto diário e limite de nível: a definir.

## 13. Balance de batalha
- Meta: 10 a 30 s por fase no 3x.
- Constante de dano C e fórmula real: a definir. Testado com C entre 0,15 e 0,20.

## 14. Em aberto (usuário decide)
- Distribuição de níveis dentro do capítulo.
- Ondas a partir da fase 11.
- Pool do permanente por capítulo.
- Poções: XP, teto diário, limite de nível.
- Fórmula de dano.
