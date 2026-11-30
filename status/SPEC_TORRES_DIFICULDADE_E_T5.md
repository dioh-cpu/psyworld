# Spec — Dificuldades das torres e caminho livre para T5

Decisão do usuário (30/11/2026). Complementa `SPEC_RECOMPENSAS_CAPITULOS.md` e `PONTAS_SOLTAS_E_BALANCE.md`.

## 1. Dificuldades por torre

- Cada torre tem **4 níveis de dificuldade**, cada um com **100 andares**.
- Total: **400 andares por torre**.
- Motivo do usuário: impedir que os 100 andares sejam vencidos rápido demais.
- Isso já bate com o código atual: `core.js` tem até 3 níveis extras por torre (+30% de drop e +25% de força por nível). A regra nova é a mesma base, com os 100 andares por nível.

## 2. Caminho para T5

- Vencer os 400 andares de uma torre dá **chance de T5**, e a conclusão total dá o caminho livre para T5 sem pagar.
- Os tickets sazonais vêm dos andares: concluir mais andares dá mais tickets.
- "Se tiver sorte de pegar antes, pegou": existe chance de T5 antes de completar as 400 andares.

Conflito a resolver: a regra de tier do banner permanente (T5 só do capítulo 9) e a chance de T5 pelo capítulo 5 não são a mesma coisa. Confirmar em qual banner e com que valor a chance de T5 do capítulo 5 aparece.

## 3. Pontos a confirmar

1. **Chance de T5 ao concluir o capítulo 5:** em qual banner (permanente, sazonal ou ambos)? Qual valor?
2. **Chance de T5 durante as 400 andares:** qual percentual por torre, e se tem pity (garantia após N tentativas)?
3. **"Basicamente T5 sem pagar":** as 400 andares garantem T5 ou só dão chance? Se for garantido, define o momento.
4. **Recargas (monetização) e tickets:** tickets comprados com diamantes (limite de 10 por dia) já aceleram o caminho. Confirmar que é aceitável, para não parecer que quem paga pula a progressão.
5. **Recompensa por nível de dificuldade:** cada um dos 4 níveis tem prêmio próprio? Hoje a regra do código dá +30% de drop por nível.

## 4. Sugestões de balance

- **Curva de dificuldade entre os níveis:** o nível 2 não deve ser só o nível 1 com mais força. Sugestão: cada nível muda a composição dos inimigos (um elemento a mais, um chefe a cada 10 andares), para o jogador sentir progressão real.
- **Tempo estimado para zerar 400 andares:** medir antes de liberar, para não virar um trabalho de semanas nem de um dia.
- **Recargas:** a regra de recarga (manter o servidor online) não pode dar vantagem de T5 que não existe no caminho gratuito. Por isso o item 4 acima importa.
- **Tickets sazonais por andar:** mantêm a conta de tickets que o usuário já definiu (3 tickets a cada 10 andares, 30 no total por torre). Com 400 andares, rever o total: 3 por 10 andares daria 120 tickets por torre, não 30. Confirmar o número.

## 5. Responsável

- Regras de torre e dificuldade: asutaroto291 (ou Use 291, conforme a remoção da Campanha).
- Balance: medir com simulação antes de liberar.

## 6. Limite de compra de tickets de conclusão rápida (decisão do usuário, 30/11)

- Os tickets comprados com diamante são os **tickets de conclusão rápida** da torre.
- Limite de compra: **20 por dia**. Substitui o limite de 10 da especificação anterior.
- Motivo: quem gasta muito dinheiro não sobe acima de quem joga só porque comprou tudo de uma vez.
- Efeito no sazonal: as 60 invocações que faltam (12.000 💎) levam **3 dias** no limite de 20 por dia. Isso encaixa no intervalo de 2 a 5 dias.

## 7. Liberação das Torres (usuário, 30/11) — substitui a liberação pelo capítulo 1

- As Torres liberam ao concluir o **capítulo 4**, e não o capítulo 1.
- Isso vale para as torres sazonal, quinzenal, mensal e passe. Confirmar se as torres base (Elementais e Únicas) também passam para o capítulo 4 ou ficam no capítulo 1.
