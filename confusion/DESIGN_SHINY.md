# Shiny (Brilhante) — regra de obtenção

Decisão do usuário em 02/12/2026. Ainda **não implementado** no código.

## Regra decidida

- **Aparição:** qualquer inimigo, em qualquer conteúdo (Idle/AFK, Campanha Mini, chefes de capítulo, Torres, Calabouços, eventos), tem **1% de chance** de aparecer shiny. Chefes também.
- **Drop:** ao ser derrotado, o inimigo shiny tem **10% de chance** de soltar a **Essência Shiny da própria espécie** (ex.: "Essência Shiny de Cervomusgo").
- **Ovo shiny direto:** ao ser derrotado, o inimigo shiny também tem **0,3% de chance** de soltar o **próprio ovo, já shiny**, sem precisar de essência (decisão do usuário, 02/12; leitura: ovo da mesma espécie do shiny derrotado).
- **Uso:** a essência é usada num **ovo da família** daquela espécie (as formas da mesma linhagem), antes de chocar, para tentar transformar o ovo em shiny.
- **Só jogando:** shiny e essência nunca são vendidos, nem por dinheiro nem por 💎. Monetização do jogo é só cosmética (skins, molduras, efeitos, arte), e nenhuma skin usa a paleta ou o brilho do shiny.

## Valores adotados (recomendação seguida em 02/12; confirmar com o usuário antes de implementar)

- **Ovo:** cada Essência Shiny usada dá **25%** de chance de o ovo virar shiny. Se falhar, a essência é gasta; a **4ª** essência na mesma família é garantida (média de 2,7 essências por ovo shiny).
- **Chefe shiny:** só aparece na **repetição** de uma fase já vencida, nunca na primeira vitória (o chefe 1-10 está em 5,3% de vitória).

## Já decidido em outros documentos

- Bônus do shiny: **+30% de HP/ATQ/DEF base**, aplicado uma vez, sem compor equipamento, buffs ou estrelas, mantido nas evoluções (João; `status/md.md` na branch `coordenacao`). Sem Velocidade é hipótese de teste.
- Shiny soma por cima da mutação (Corrupção +20% ATQ e vel. de ataque; Bênção +20% HP, curas e escudos), também via fusão e reprodução (doc "Fusão de 4 Oníricos iguais", 02/12).
- Inimigo shiny usa o mesmo bônus de +30%.

## Pendente (depende de decisão do usuário)

1. **1% vale para cada abate do Idle?** O Idle tem ~1.300 (casual) a ~2.000 (ativo) abates por dia. Com 1% em cada um, o jogador vê 13 a 21 shinies por dia e ganha 1 a 2 essências por dia. Sem contar o Idle, são 0,4 a 0,9 shiny por dia e 1 essência a cada 11 (ativo) a 26 (casual) dias.
2. **Visual Brilhante do Kit Boas-vindas (R$ 4,99):** com o shiny tendo bônus, vender o mesmo visual conflita com a regra só cosmética. Proposta: renomear para uma paleta própria.
3. PvP e limite diário de essência de chefe.

## Números de referência (`python3 tools/simular_economia_e2e.py`)

| Perfil | Encontros/dia | Shinies/dia | Essências/dia | Essências/dia sem Idle |
|---|---:|---:|---:|---:|
| Casual (15–20 min) | ~1.340 | ~13 | ~1,3 | ~0,04 |
| Ativo (45–60 min) | ~2.090 | ~21 | ~2,1 | ~0,09 |

Ovo shiny direto (0,3% por shiny derrotado): casual 1 a cada ~25 dias, ativo 1 a cada ~16 dias. Sem contar o Idle, 1 a cada ~877 (casual) a ~375 (ativo) dias.

Média de shiny por jogador: pela essência, até ~0,5 (casual) e ~0,8 (ativo) Onírico shiny por dia, **se** sempre houver ovo da família. O ovo direto soma ~8% a esse teto. Na prática, como o ovo da família certa é o gargalo, o ovo direto é a única fonte que não depende dele: garante 1 shiny a cada 16–25 dias mesmo sem Fazenda.

O pagante tem os mesmos números do ativo: pagar não muda chance de shiny nem de essência.
