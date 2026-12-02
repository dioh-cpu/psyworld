# Shiny (Brilhante) — regra de obtenção

Decisão do usuário em 02/12/2026. Ainda **não implementado** no código.

## Regra decidida

- **Aparição:** qualquer inimigo, em qualquer conteúdo (Idle/AFK, Campanha Mini, chefes de capítulo, Torres, Calabouços, eventos), tem **1% de chance** de aparecer shiny. Chefes também.
- **Drop:** ao ser derrotado, o inimigo shiny tem **10% de chance** de soltar a **Essência Shiny da própria espécie** (ex.: "Essência Shiny de Cervomusgo").
- **Uso:** a essência é usada num **ovo da família** daquela espécie (as formas da mesma linhagem), antes de chocar, para tentar transformar o ovo em shiny.
- **Só jogando:** shiny e essência nunca são vendidos, nem por dinheiro nem por 💎. Monetização do jogo é só cosmética (skins, molduras, efeitos, arte), e nenhuma skin usa a paleta ou o brilho do shiny.

## Já decidido em outros documentos

- Bônus do shiny: **+30% de HP/ATQ/DEF base**, aplicado uma vez, sem compor equipamento, buffs ou estrelas, mantido nas evoluções (João; `status/md.md` na branch `coordenacao`). Sem Velocidade é hipótese de teste.
- Shiny soma por cima da mutação (Corrupção +20% ATQ e vel. de ataque; Bênção +20% HP, curas e escudos), também via fusão e reprodução (doc "Fusão de 4 Oníricos iguais", 02/12).
- Inimigo shiny usa o mesmo bônus de +30%.

## Pendente (depende de decisão do usuário)

1. **Chance de o ovo virar shiny ao usar 1 essência.** Proposta: 25% por essência, garantido na 4ª da mesma família (média de 2,7 essências por shiny).
2. **1% vale para cada abate do Idle?** O Idle tem ~1.300 (casual) a ~2.000 (ativo) abates por dia. Com 1% em cada um, o jogador vê 13 a 21 shinies por dia e ganha 1 a 2 essências por dia. Sem contar o Idle, são 0,4 a 0,9 shiny por dia e 1 essência a cada 11 (ativo) a 26 (casual) dias.
3. **Chefe shiny na primeira vitória.** Proposta: só em repetição, para o chefe 1-10 (hoje 5,3% de vitória) não ficar impossível.
4. **Visual Brilhante do Kit Boas-vindas (R$ 4,99):** com o shiny tendo bônus, vender o mesmo visual conflita com a regra só cosmética. Proposta: renomear para uma paleta própria.
5. PvP e limite diário de essência de chefe.

## Números de referência (`/mnt/project-files/economia-e2e/sim.py`)

| Perfil | Encontros/dia | Shinies/dia | Essências/dia | Essências/dia sem Idle |
|---|---:|---:|---:|---:|
| Casual (15–20 min) | ~1.340 | ~13 | ~1,3 | ~0,04 |
| Ativo (45–60 min) | ~2.090 | ~21 | ~2,1 | ~0,09 |

O pagante tem os mesmos números do ativo: pagar não muda chance de shiny nem de essência.
