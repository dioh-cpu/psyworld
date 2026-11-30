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

## 2. Status base por tier e origem

- Os status base variam pelo **tier** e pela **origem** (campanha, banner e o tipo de banner acima).
- Exemplo do usuário, tier 1 da Campanha Mini: **50 HP, 20 ATK e 30 DEF**.
- A partir daí, o status sobe conforme a classificação (sazonal, quinzenal etc.).
- **Pendente:** valores base de T2, T3, T4 e T5 por origem. O usuário disse que "vai aumentando" mas não informou os números.

## 3. Pontos a confirmar

1. Valores base de T2 a T5 por origem (campanha e banners).
2. O bônus de banner se soma ao base, ou multiplica? Ex.: base 50 HP com +80% = 90 HP, ou base já é o total?
3. Os bônus de T1 a T4 (+10%, +20%, +30%, +50%) continuam valendo por banner ou só o de T5 tem a tabela acima?

## 4. Onde mexer

- `regiao1-progressao.js`: `TIERCFG.bonusPorTier` (hoje tem um valor único por tier).
- Status base por tier e origem: definir o local (provavelmente o mesmo arquivo ou os dados de Oníricos).

## 5. Responsável

asutaroto291 (regras e balance), com aprovação do usuário nos valores.
