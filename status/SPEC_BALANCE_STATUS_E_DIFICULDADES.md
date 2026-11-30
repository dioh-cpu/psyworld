# Spec — Balance de status por tier e categoria, e modos de dificuldade

Proposta de 30/11/2026, com base nas decisões do usuário. Números marcados como cálculo são aritmética sobre a base; os marcados como proposta precisam de aprovação e simulação.

## 1. Base

- Base do T1 da Campanha Mini: **50 HP, 20 ATK, 30 DEF**.
- Bônus de tier da campanha: T1 +10%, T2 +20%, T3 +40%, T4 +60%, T5 +80%.
- Bônus por categoria de banner (tabela final, `SPEC_BONUS_T5_POR_BANNER.md`, seção 6).

## 2. Status resultantes (cálculo)

Campanha (bônus de tier):

| Tier | HP | ATK | DEF |
|---|---|---|---|
| T1 (+10%) | 55 | 22 | 33 |
| T2 (+20%) | 60 | 24 | 36 |
| T3 (+40%) | 70 | 28 | 42 |
| T4 (+60%) | 80 | 32 | 48 |
| T5 (+80%) | 90 | 36 | 54 |

Permanente = Campanha (decisão do usuário, 30/11): o banner permanente usa os mesmos atributos da campanha, ou seja, a tabela de tier da seção 2 (T5 = 90/36/54). A tabela por categoria (40/32/25,6/20,5/16,4) não se aplica ao permanente.

Banners de evento (cálculo, com a tabela por categoria):

| Categoria | Tier | Bônus | HP | ATK | DEF |
|---|---|---|---|---|---|
| Semanal | T5 | 50% | 75 | 30 | 45 |
| Quinzenal | T5 | 60% | 80 | 32 | 48 |
| Mensal / Passe | T5 | 70% | 85 | 34 | 51 |
| Sazonal | T1 | 32,8% | 66,4 | 26,6 | 39,8 |
| Sazonal | T5 | 80% | 90 | 36 | 54 |

Leitura: com permanente = campanha, o T5 permanente (90 HP) fica igual ao T5 da campanha e acima de qualquer banner de evento de tier baixo. A chance de T5 no permanente é 5%, contra 1% no sazonal, então a diferença de raridade continua sendo a principal.

## 3. Problema de balance que os números mostram

- **O salto entre tiers é pequeno em termos absolutos.** De T1 a T5 da campanha, o HP vai de 55 a 90 (+64%). Com base de 50, a diferença entre tiers é de poucos pontos. Sugestão: manter a tabela de bônus, mas escalar a base por tier (T5 com multiplicador maior, como o usuário pediu: "muito mais forte que os outros").
- **Permanente igual à campanha:** o T5 permanente (90 HP) empata com o T5 da campanha. Não há mais o efeito de categoria no permanente. Confirmar se é isso que você quer.
- **Dano não está definido.** Esta tabela só cobre HP, ATK e DEF. Sem a fórmula de dano, não dá para saber se um T5 realmente vence um T4. Sugestão: definir a fórmula antes de fechar os números.

## 4. Modos de dificuldade (proposta)

Ordem: após o capítulo 12, o jogo libera o modo seguinte, que repete os 12 capítulos com inimigos mais fortes.

| Modo | Multiplicador de força dos inimigos | Multiplicador de recompensa | Observação |
|---|---|---|---|
| Normal | ×1,0 | ×1,0 | Os 12 capítulos |
| Difícil | ×1,5 | ×1,5 | Libera após o Normal |
| Infernal | ×2,2 | ×2,0 | Inimigos com um elemento a mais |
| Modos seguintes | +0,7 por modo | +0,5 por modo | Ex.: 4º modo ×3,0 |

Dentro de cada modo, a dificuldade por capítulo segue a proposta anterior: +8% por capítulo até o 5, depois +5%.

Exemplo, capítulo 12 no Infernal: multiplicador de capítulo 1,67 × multiplicador do modo 2,2 = **×3,67** sobre a força base do capítulo 1.

## 5. Recomendações

1. Não mexer na chance de T5 por modo. A chance é do banner, não da dificuldade. Mexer na chance tornaria o pity inconsistente.
2. Manter o pity de T5 (200 acima do permanente, 150 no permanente) em todos os modos. Cada modo novo não deve reduzir o pity.
3. Recompensa de ticket e de ovo cresce com o modo, mas os ovos continuam limitados a T1–T3, como definido.
4. Medir cada modo com simulador antes de liberar. Meta de vitória: Normal como hoje (fases 1–3 ~95%, 4–7 ~85%, 8–10 ~70%); Difícil com metas 10 pontos mais baixas; Infernal com metas 20 pontos mais baixas.
5. Definir a fórmula de dano antes de publicar qualquer modo.

## 6. Pontos a confirmar

- Fórmula de dano e como a DEF reduz o dano.
- Se o bônus de tier soma à base (como nos cálculos acima) ou multiplica.
- Se o multiplicador por modo afeta só os inimigos, ou também o drop.
- Quantos modos existem (o pedido diz "e por aí vai").

## 7. Correção confirmada pelo usuário (30/11)

- Os bônus 80/70/60/50/40 são **só do T5 dos banners** (sazonal, passe/mensal, quinzenal, semanal, permanente).
- Cada tier abaixo do T5 perde 20% do valor do tier de cima.
- **Campanha = permanente** (mesmos atributos). Usa a linha do permanente: T5 40%, T4 32%, T3 25,6%, T2 20,5%, T1 16,4%.
- HP sobre base 50: **T5 70, T4 66, T3 62,8, T2 60,2, T1 58,2.**
- Os valores 10/20/40/60/80 usados nas seções 2 e 1b anteriores **não valem para a campanha**. Estão obsoletos.

## 8. Princípio de balance (decisão do usuário, 30/11)

- A diferença de poder entre categorias é grande de propósito. Sazonal T5 = 990 HP, contra 140 HP do permanente T5.
- **Sazonal T5 deve ser muito difícil de pegar.** Quem pega cedo teve sorte, mas isso não leva ao endgame.
- **Todo conteúdo escala com a data de liberação:** cada conteúdo nasce com níveis e atributos de inimigos proporcionais à dificuldade do momento em que libera. Isso impede que um T5 novo torne o conteúdo antigo fácil demais, e vice-versa.

### Consequências a tratar

1. **O inimigo escala por conteúdo e modo, não pelo poder do jogador.** Se escalasse pelo jogador, quem pegou T5 cedo tornaria o jogo mais difícil para os outros, o que o usuário não quer.
2. **Pity do sazonal:** com 1% por invocação e pity de 200, a garantia vem em no máximo 200 invocações. Sem pity, a chance de não pegar em 200 seria de cerca de 13% (0,99^200 ≈ 0,134). O pity é o que garante o T5 no pior caso.
3. **Custo do pity sazonal:** 200 invocações em banner de evento custam cerca de 40.000 💎 (2.000 💎 por 10 rolagens). Isso precisa ser lido junto com a monetização.
4. **Endgame não pode depender só de poder.** Se o conteúdo de endgame for só "tenha T5", quem não pegou fica sem como avançar. O conteúdo precisa de dificuldade própria (modos e torres de 400 andares), não só de atributo.

## 9. Decisões de 30/11 (usuário): farm, dificuldade e níveis

- **Farm:** batalha automática e repetição automática de fase estão liberadas, para farmar recursos.
- **Força do inimigo:** +20% a cada capítulo subsequente (substitui o +8%/+5% proposto antes).
- **Níveis:** o teto de nível sobe **10 por capítulo**. Segunda evolução (nível 41) só aparece a partir do capítulo 4.

### Conta a verificar

- Com teto = 10 × capítulo, o capítulo 4 chega ao nível 40, e a segunda evolução começa em 41. Para o nível 41 aparecer exatamente no capítulo 4, o teto do capítulo N precisa ser 10 × N + 1 (11, 21, 31, 41), ou o nível 41 precisa ser liberado no início do capítulo 4. Confirmar.

## 10. Nível dos inimigos por fase (decisão do usuário, 30/11)

- Cada fase sobe **1 nível** em relação à anterior, começando em 1.
- Cada capítulo tem **teto de nível = 10 × número do capítulo**: capítulo 1 até nível 10, capítulo 2 até nível 20, e assim por diante.
- O chefe é a última fase de cada capítulo: chefe do capítulo 1 = nível 10; chefe do capítulo 2 = nível 20.
- Capítulos podem ter mais de 10 fases (ex.: 15). As fases que passam do teto ficam no teto.

### Interpretação usada

Nível da fase *k* do capítulo *N* = min(*k* + 10 × (*N* − 1), 10 × *N*). Ou seja, a contagem de fases é contínua entre capítulos.

### A confirmar

1. "Começando todos level 1": a contagem é contínua (capítulo 2 começa em nível 11), ou cada capítulo recomeça em 1? Pelo exemplo do chefe do capítulo 2 (nível 20), a contagem é contínua.
2. "Aumentando 5 fases por capítulo a cada capítulo passado": não entendi essa parte. É o número de fases de cada capítulo, ou outro aumento?

## 11. Número de fases por capítulo (decisão do usuário, 30/11)

- Capítulos 1 a 3: **10 fases** cada.
- A partir do capítulo 4: acrescenta 5 fases por capítulo, com máximo de **20 fases** por capítulo.
- Leitura usada: capítulo 4 = 15 fases; capítulo 5 em diante = 20 fases. Confirmar se o capítulo 4 é 15 e não 10.

### Efeito com o nível (a verificar)

Com a contagem contínua de nível, o capítulo 5 começa com 45 fases já passadas. A fase do capítulo 5 chega ao teto de 50 logo nas primeiras fases, e as fases 6 a 20 ficam todas em nível 50. Isso pode não ser o que você quer: a progressão de nível termina antes do fim do capítulo.

Opções:
1. Manter o teto, e aceitar que as fases finais do capítulo ficam iguais.
2. Reiniciar a contagem de nível em cada capítulo (cada capítulo sobe de 1 até 10 × N, em 10 a 20 fases). Isso muda o chefe do capítulo 2, que cairia para nível 10 em vez de 20.
3. Manter a contagem contínua, e aumentar o teto por capítulo para acompanhar o número de fases.

## 12. Fases e estrelas por capítulo (decisão do usuário, 30/11 — substitui a seção 11)

| Capítulo | Fases | Estrelas (3 por fase) |
|---|---|---|
| 1 | 10 | 30 |
| 2 | 13 | 39 |
| 3 | 15 | 45 |
| 4 em diante | 20 (máximo) | 60 |

- Estrelas por capítulo = 3 × número de fases.
- Capítulo 4 em diante: 20 fases.

### Efeito com o teto de nível (a verificar)

Com nível = 1 por fase (contínuo) e teto = 10 × capítulo, os capítulos 2 a 4 ficam quase todos no teto:
- Capítulo 2: fases 11 a 20 chegam ao teto 20 na fase 10; as fases 11 a 13 ficam em 20.
- Capítulo 3: começa na fase global 24, teto 30; as fases 7 a 15 ficam em 30.
- Capítulo 4: começa na fase global 39, teto 40; as fases 2 a 20 ficam em 40.

Ou seja, a progressão de nível termina cedo em cada capítulo. Ajuste a decidir: o teto precisa acompanhar o número de fases, por exemplo teto = total de fases até o capítulo (10, 23, 38, 58...), ou o nível sobe 1 por fase e o teto é o total acumulado.

## 13. Teto de nível acompanha o total de fases (decisão do usuário, 30/11)

- Nível da fase = número global da fase (1 por fase, contínuo entre capítulos).
- **Teto do capítulo N = total de fases acumulado até o fim do capítulo N.**

| Capítulo | Fases | Teto de nível (acumulado) | Estrelas no capítulo |
|---|---|---|---|
| 1 | 10 | 10 | 30 |
| 2 | 13 | 23 | 39 |
| 3 | 15 | 38 | 45 |
| 4 | 20 | 58 | 60 |
| 5 em diante | 20 | +20 por capítulo | 60 |

- Estrelas por capítulo = 3 × fases do capítulo. Acréscimo de fases acrescenta estrelas na mesma proporção.
- Chefe de cada capítulo = última fase, com nível igual ao teto do capítulo.

## 14. Opção B confirmada (decisão do usuário, 30/11) — substitui a seção 13

- Nível da fase = posição da fase dentro do próprio capítulo, começando em 1 em cada capítulo.
- **Teto de nível do capítulo = número de fases do capítulo.**

| Capítulo | Fases | Níveis (1 a teto) | Teto (chefe) | Estrelas |
|---|---|---|---|---|
| 1 | 10 | 1 a 10 | 10 | 30 |
| 2 | 13 | 1 a 13 | 13 | 39 |
| 3 | 15 | 1 a 15 | 15 | 45 |
| 4 | 20 | 1 a 20 | 20 | 60 |
| 5 em diante | 20 | 1 a 20 | 20 | 60 |

- Estrelas por capítulo = 3 × fases do capítulo.
- Chefe = última fase do capítulo, no nível igual ao número de fases.
- Substitui a regra de teto 10 × capítulo (seção 10) e o teto acumulado (seção 13).

## 15. Decisão final de nível (usuário, 30/11) — prevalece sobre as seções 13 e 14

- **O nível não reinicia entre capítulos.** A contagem é contínua: a fase 1 do capítulo 2 é o nível 11.
- **Teto do capítulo N = soma das fases até o fim do capítulo N.**

| Capítulo | Fases | Níveis do capítulo | Teto (chefe) | Estrelas |
|---|---|---|---|---|
| 1 | 10 | 1 a 10 | 10 | 30 |
| 2 | 13 | 11 a 23 | 23 | 39 |
| 3 | 15 | 24 a 38 | 38 | 45 |
| 4 | 20 | 39 a 58 | 58 | 60 |
| 5 em diante | 20 (fixo, não cresce) | +20 por capítulo, acumulado | 78, 98, ... | 60 |

- Estrelas por capítulo = 3 × fases.
- Chefe = última fase de cada capítulo, no nível do teto.
- Seção 14 (teto = número de fases por capítulo) fica cancelada.

- Número de fases: 10, 13, 15 e 20 (capítulo 4 em diante). Não aumenta além de 20 por capítulo.
- O que acumula é o nível: cada capítulo a partir do 4 soma 20 níveis ao teto anterior.

## 16. Bônus de diurno (luz) e noturno (trevas) — decisão do usuário (30/11)

- **Trevas (noturno):** +30% de ATK, e +50% sobre a chance atual de causar efeito de status negativo.
- **Luz (diurno):** +30% de HP, e +50% de cura sobre a cura das habilidades.
- O +50% da luz vale só para habilidades de cura. O +50% das trevas é relativo: se a chance atual for 20%, passa a 30%.
- Banner de diurno e noturno: os Oníricos de luz e trevas saem do banner permanente e entram nele. Liberação: **capítulo 5** (decisão do usuário, 30/11; substitui o capítulo 4 da seção anterior). Ao concluir o capítulo 4, o banner é liberado.

## 17. Formas de trevas e meta de batalha (decisão do usuário, 30/11)

- **Banner de trevas:** 14 formas. Vêm de 21 marcadas em roxo na grade, menos 7 de Halloween.
- O usuário vai adicionar mais formas de trevas depois do balance geral.
- **Banner de luz e trevas, total atual:** 27 de luz + 14 de trevas = 41 formas.
- **Meta de batalha:** entre 10 e 30 segundos no máximo por fase, na velocidade 3x. A primeira batalha, hoje, leva menos de 10 segundos.
- O crescimento por nível (proposta de +2% por nível) ainda precisa ser testado no simulador para cumprir essa meta. Não está aprovado.

## 18. Simulação de tempo de batalha com ondas (30/11)

- Ondas: 2 nas fases 1 a 5; 3 nas fases 6 a 10. Time de 4 contra 4 por onda.
- Velocidade 3x: um turno dura 1/3 de segundo.
- Dano: ATK × C × 100 / (100 + DEF). C é a constante de dano, placeholder até existir a fórmula real.
- Resultado com C = 0,15 e crescimento de 2% por nível: fases 1 e 5 de 24 a 26 s; fases 8 e 10 de 39 a 41 s.
- Resultado com C = 0,20 e 2% por nível: fases 1 e 5 de 17 a 18 s; fases 8 e 10 de 26 a 31 s.
- Conclusão: o crescimento por nível (1,5% a 2,5%) muda o tempo em poucos segundos. Quem controla a meta de 10 a 30 s é a constante de dano C. Para a meta, C entre 0,15 e 0,20 (testado).
- Decisão pendente: definir a fórmula de dano real do jogo e confirmar o valor de C que a torna compatível com a meta.

## 19. Vantagem de tipagem e poções de nível (adendo para implementação, 30/11)

### Vantagem de tipagem
- Usar a tabela já existente em `confusion/web/core.js` (`TABELA_ELEMENTO`): 2× super efetivo, 0,5× pouco efetivo, 0× sem efeito.
- Luz (diurno) e trevas (noturno) seguem a tabela do Pokémon, com luz e trevas dando 2× contra si mesmos e sem desvantagem contra os outros elementos.
- Oníricos com dois elementos: o multiplicador é o produto dos dois tipos contra o alvo (ex.: 2 × 2 = 4×; 2 × 0,5 = 1×).
- Na simulação de tempo de batalha (seção 18), a vantagem de tipagem entra como multiplicador do dano. Sem ela, a meta de 10 a 30 s não está validada.

### Poções de nível
- Jogador pode usar poções para subir o nível de um Onírico (ex.: Poção de XP, já existente como `pocao_xp_p` nos prêmios da Campanha Mini).
- Valores de XP por poção, e o teto de uso por dia: **a definir pelo usuário**.
- Efeito na simulação: o nível sobe de forma real, e o time mais forte pode ter um nível acima do teto do capítulo. Isso precisa de um limite (ex.: teto do capítulo + 10), a confirmar.

### Impacto no balance
- Com tipagem e poções, o tempo de batalha varia mais entre jogadores. A meta de 10 a 30 s deve ser medida em duas condições: time sem vantagem de tipagem e time com vantagem máxima.

## 20. Crescimento por nível (decisão do usuário, 30/11)

- Os valores base (50 HP, 20 ATK, 30 DEF) são somados ao cálculo por nível, não substituem.
- Cada nível dá **2% sobre os status atuais** (crescimento composto).
- Fórmula: valor = (base + teto) × (1 + bônus do tier) × 1,02^(nível − 1). Nível 1 = valor sem crescimento.
- Tabela de tiers: a combinada, com máximo de 80% no T5 sazonal. A TIERCFG antiga (T1 0%, T2 12%, T3 28%, T4 50%, T5 85%) está obsoleta e sai.
- Exemplo de teste: T5 sazonal, base 50, teto 500, nível 1 = 990 HP. No nível 10: 990 × 1,02^9 ≈ 1.210 HP.

## 21. Correção das trevas (usuário, 30/11) — substitui as seções 17 e 19 quanto ao número

- Trevas com Halloween: **25 formas**.
- **18 formas** entram no banner de luz e trevas. As outras 7 são de Halloween e ficam fora desse banner.
- Banner de luz e trevas, total: **27 de luz + 18 de trevas = 45 formas**.
- O número 14 usado antes estava errado.

## 22. Linha Lapinha vai para trevas (usuário, 30/11) — substitui a contagem da seção 21

- A linha Lapinha, Lapiolho e Lapivisor (3 formas) é **trevas**, não luz.
- Luz: 27 − 3 = **24 formas**.
- Trevas: **18 formas** no banner (sem as 7 de Halloween).
- Banner de luz e trevas, total: 24 + 18 = **42 formas**.

## 23. Correção: fase escondida (usuário, 30/11)

- A fase escondida de cada capítulo **é a endless zone**. Não libera Torres.
- O que libera as Torres: concluir o capítulo 1 (fases 1 a 10). A pergunta sobre a fase escondida não se aplica à liberação.
- As referências anteriores à fase escondida como condição de liberação ficam canceladas.

## 24. Poções de nível (usuário, 30/11) — em aberto

- Poções: pequena, média e grande.
- XP dado por poção proporcional à raridade (ex.: pequena < média < grande).
- Regra de balance: um Onírico deve chegar ao chefe do capítulo sem poção no nível do chefe. Exemplo: chefe do capítulo 1 = nível 10.
- A partir daí, deduz-se quantas poções a campanha deve dar até o chefe (ex.: nas 9 fases antes do chefe do capítulo 1).
- **Não há curva de XP definida** (o usuário adiou a curva de XP). Sem a XP necessária por nível e a XP ganha por fase, o número de poções não fecha.

## 25. Liberação das Torres (usuário, 30/11)

- O que libera as Torres é concluir o **capítulo 4** (substitui o capítulo 1 citado na seção 23).
