# Spec — Bônus de T5 por tipo de banner e status base

Decisão do usuário (30/11/2026). Substitui o bônus fixo de T5 (+80%) de `TIERCFG.bonusPorTier` em `regiao1-progressao.js`.

## 1. Bônus de T5 por tipo de banner

| Banner | Bônus de T5 |
|---|---|
| Sazonal | +80% |
| Passe | +70% |
| Mensal | +70% |
| Quinzenal | +60% |
| Semanal | +50% |
| Permanente | +40% |

O usuário confirmou que o +80% (sazonal) está ótimo. Os demais valem para a faixa de T5 de cada banner.

## 1b. Bônus por tier (decisão do usuário, 30/11)

| Tier | Bônus |
|---|---|
| T1 | +10% |
| T2 | +20% |
| T3 | +40% |
| T4 | +60% |
| T5 | +80% (base; varia por banner, ver tabela 1) |

Substitui os valores antigos (T3 +30%, T4 +50%). O teto é 80% no T5 e reduz de 20 em 20 até 10% no T1 (80, 60, 40, 20, 10). Pendente de confirmação: a tabela 1 vale só para o bônus de T5, ou o bônus de T5 de cada banner substitui o +80% base?

## 2. Status base por tier e origem

- Os status base variam pelo **tier** e pela **origem** (campanha, banner e o tipo de banner acima).
- Exemplo do usuário, tier 1 da Campanha Mini: **50 HP, 20 ATK e 30 DEF**.
- A partir daí, o status sobe conforme a classificação (sazonal, quinzenal etc.).
- **Pendente:** valores base de T2, T3, T4 e T5 por origem. O usuário disse que "vai aumentando" mas não informou os números.

## 3. Pontos a confirmar

1. Valores base de T2 a T5 por origem (campanha e banners).
2. O bônus de banner se soma ao base, ou multiplica? Ex.: base 50 HP com +80% = 90 HP, ou base já é o total?
3. Confirmado acima: T1 +10%, T2 +20%, T3 +40%, T4 +60%. Só o T5 varia por banner?

## 4. Onde mexer

- `regiao1-progressao.js`: `TIERCFG.bonusPorTier` (hoje tem um valor único por tier).
- Status base por tier e origem: definir o local (provavelmente o mesmo arquivo ou os dados de Oníricos).

## 5. Responsável

asutaroto291 (regras e balance), com aprovação do usuário nos valores.

## 6. Tabela final de bônus por categoria e tier (decisão do usuário, 30/11)

Redução de 20% sobre o valor do tier acima, a cada passo. Sem piso de 10%: os valores abaixo são os finais.

| Categoria | T5 | T4 | T3 | T2 | T1 |
|---|---|---|---|---|---|
| Sazonal | 80 | 64 | 51,2 | 41,0 | 32,8 |
| Passe / Mensal | 70 | 56 | 44,8 | 35,8 | 28,7 |
| Quinzenal | 60 | 48 | 38,4 | 30,7 | 24,6 |
| Semanal | 50 | 40 | 32 | 25,6 | 20,5 |
| Permanente | 40 | 32 | 25,6 | 20,5 | 16,4 |

Racional do usuário: um T5 permanente equivale a um T4 semanal (40 contra 40), o que mantém a força próxima entre categorias.
