# Shiny (Brilhante) — regra de obtenção

Decisões do usuário em 02/12/2026. Visual, bônus, inimigo shiny e ovo shiny dos banners implementados; drops de essência/ovo do shiny derrotado ainda não.

## Fontes de shiny

| Fonte | Chance | Decidido por |
|---|---|---|
| Inimigo aparecer shiny: Campanha Mini, chefes, Torres, Calabouços, eventos | **1%** por inimigo | Usuário |
| Inimigo aparecer shiny: Idle/AFK | **0,1%** por abate | Usuário |
| Shiny derrotado solta a **Essência Shiny da própria espécie** | **10%** | Usuário |
| Shiny derrotado solta o **próprio ovo, já shiny** (sem essência) | **0,3%** | Usuário |
| Ovo de breeding nascer shiny | **1%** por ovo (igual à Fusão; antes 0,1%) | Usuário |
| Ovo shiny em **qualquer banner** (Permanente, sazonais, Halloween) | **0,3%** por invocação | Usuário |
| Essência usada num **ovo da família** (antes de chocar) | **25%** por essência, garantido na **4ª** da mesma família (média 2,7) | Recomendação seguida; confirmar |

- **Chefe shiny:** só aparece na **repetição** de uma fase já vencida, nunca na primeira vitória (o chefe 1-10 está em 5,3% de vitória). Recomendação seguida; confirmar.
- **Família:** as formas da mesma linhagem da espécie da essência.
- **Só jogando:** shiny, essência e ovo shiny nunca são vendidos, nem por dinheiro nem por 💎. Monetização do jogo é só cosmética (skins, molduras, efeitos, arte), e nenhuma skin usa a paleta ou o brilho do shiny.
- Leitura assumida: o ovo de 0,3% é da mesma espécie do shiny derrotado.

## Visual (implementado)

- Método do Brasinha brilhante do Kit (Dot): filtro SVG em tempo real, sem arte nova. Tira a saturação, aplica gama nas artes escuras e um mapa de gradiente de 5 tons. Clipe, quadro-chave, recorte e ponto de referência não mudam.
- Código: `confusion/web/teste-quarteirao/regiao1-brilhante.js`. Uma paleta por família (89 famílias, 199 espécies); as três formas da linha usam a mesma. Brasinha mantém a paleta original do Kit.
- Liga com `brilhante: true` no Onírico (save) ou no inimigo (`op.brilhante`). Aparece na arena (sprite, clipe, pose, retratos da ordem), Equipe, Ficha e Refúgio.
- Prévia: `?brilhante=1` na URL (ou `localStorage cw-brilhante-previa=1`) mostra tudo brilhante.
- Ainda **não** implementado: drops de essência/ovo do shiny derrotado.

## Bônus +30% (implementado, 02/12/2026)

- Onírico com `shiny: true` (Fusão/Reprodução) ou `brilhante: true` ganha +30% de HP/ATQ/DEF base (`efeitosMutacao` em `regiao1-mutacao-regras.js`, somado ao bônus de tier/estrelas/forma, sem multiplicar por eles). Vale na batalha e na Ficha.
- Inimigo com `op.brilhante`/`op.shiny` no encontro recebe o mesmo +30% (`bonusInimigoShiny`).
- `shiny: true` também liga o visual brilhante. A prévia `?brilhante=1` é só visual e não dá bônus.
- Conferência: `python3 tools/e2e_brilhante.py` (caixas de layout e clipe idênticos entre normal e brilhante).

## Sorteio (implementado, 02/12/2026)

- Chances em `MUTACAO_CFG.chancesShiny` (`regiao1-mutacao-regras.js`): `inimigo` 1%, `inimigoIdle` 0,1%, `banner` 0,3%, `reproducao` 1%, `fusaoRepetida` 1%.
- **Batalha:** `regiao1-batalha-tela.js` sorteia cada inimigo de todas as ondas (`sortearInimigosShiny`), em toda luta que abre a arena. Chefe só com `chefeRepeticao: true`: Campanha Mini (fase já vencida) e Calabouços (nível já vencido). Torres não repetem andar, então o chefe de Torre nunca sai shiny. `semShiny: true` desliga o sorteio numa luta.
- **Idle/AFK:** `resolverAbateAutoDireto` e `aplicarGanhoOffline` (`regiao1-idle.js`) rolam 0,1% por abate e guardam a contagem em `idle.shinyIdle` (`derrotados`, últimos 20). Aviso em toast.
- **Banners:** `sortearPermanente` (`regiao1-exp-regras.js`) e `invocarHW` (`regiao1-halloween-regras.js`, vale para toda edição sazonal) rolam 0,3% por invocação depois do sorteio normal. O ovo shiny é da espécie sorteada (taxas e garantias do banner não mudam) e nasce com `shiny: true`. A revelação e o resultado mostram a carta brilhante com "✨ … · Shiny".
- Testes: `regiao1-shiny-sorteio.test.mjs`.

## Já decidido em outros documentos

- Bônus do shiny: **+30% de HP/ATQ/DEF base**, aplicado uma vez, sem compor equipamento, buffs ou estrelas, mantido nas evoluções (João; `status/md.md` na branch `coordenacao`). Sem Velocidade é hipótese de teste.
- Shiny soma por cima da mutação (Corrupção +20% ATQ e vel. de ataque; Bênção +20% HP, curas e escudos), também via fusão e reprodução (doc "Fusão de 4 Oníricos iguais", 02/12).
- Inimigo shiny usa o mesmo bônus de +30%.

## Pendente

1. **Visual Brilhante do Kit Boas-vindas (R$ 4,99):** com o shiny tendo bônus, vender o mesmo visual conflita com a regra só cosmética. Proposta: renomear para uma paleta própria.
2. PvP e limite diário de essência de chefe.
3. Breedings por dia na Fazenda (a simulação supõe 1 no casual e 3 no ativo).

## Números de referência (`python3 tools/simular_economia_e2e.py`)

| Perfil | Shinies vistos/dia | Essências/dia | Ovo shiny direto | Breeding shiny | Shiny por mês (teto) |
|---|---:|---:|---|---|---:|
| Casual (15–20 min) | ~1,7 | ~0,17 (1 a cada 6 dias) | 1 a cada ~200 dias | 1 a cada ~100 dias | ~2 |
| Ativo (45–60 min) | ~2,9 | ~0,29 (1 a cada 3 dias) | 1 a cada ~115 dias | 1 a cada ~33 dias | ~4 |

- **Teto** = todas as fontes somadas, supondo que sempre há ovo da família para gastar a essência. A essência responde por ~75% do total; breeding (1%) ~20%; ovo direto ~5%.
- Primeiro shiny pela essência: perto do dia 9 (ativo) e 16 (casual), se houver ovo da família.
- Sem ovo da família, só sobram ovo direto e breeding: 1 shiny a cada ~26 (ativo) a ~66 (casual) dias. Não conta o ovo shiny de 0,3% dos banners. A Fazenda é o que destrava a essência.
- O pagante tem os mesmos números do ativo: pagar não muda nenhuma chance.
