# Economia e Progressão — Capítulos 1 a 12 (`asutaroto291`)

Documento oficial da curva de dificuldade e progressão da **Campanha Mini (Capítulos 1 a 12)** e do **Idle/AFK** em `Confusion Waves` (https://cwdp-lake.vercel.app/jogar).

---

## 1. Critério Oficial de Balanceamento
- **Fonte única da verdade:** `node tools/simular_iniciais_cap1.mjs` (padrão Cap. 1 com 300 lutas/fase; `--cap N` para qualquer capítulo `1..12`; `--todos` para o painel completo dos 12 capítulos).
- **Formação realista (4 Oníricos + Domador Azazel):**
  - **Cap. 1 (Dia 1):** jogador usa as **10 invocações grátis** logo no começo (`Inicial T4` + `Cervomusgo T3` garantido + `Tatuveludo T2` + `Fanalino T2`, sem relíquias) e sobe nível com Campanha + Auto/AFK Idle (`Nv.5 → Nv.27`, Azazel `Nv.1 → Nv.5`).
  - **Cap. 2 (Dias 2–3):** Inicial evoluído para **Forma 2** (`Ignavor/Vaelith/Brotavel/Solarin/Noctarn`, `T4 2★`), aliados das invocações grátis acumuladas (`T3/T2`), relíquias `+12%` e Azazel `Nv.6 → Nv.10`.
  - **Cap. 3 a 12 (Dias 4+ até Endgame):** Inicial na **Forma 3 T5** (`Nv.81+`, ver seção 3), aliados escalando com as garantias acumuladas do banner (`10→T3 / 30→T4 / 50→T5`), estrelas (`2★ → 5★`), relíquias + Arma Única (`+20% → +60%`, dentro do teto de `+70%`) e Azazel (`Nv.11 → Nv.90`).
- **Metas oficiais por capítulo:** Fases `1–3` **`~95%`**, Fases `4–7` **`~85%`**, Fases `8–10` **`~70%`** (chefes podem pedir nível, evolução ou relíquias; se travar, o jogo orienta, não reduz a dificuldade).

---

## 2. Tabela Consolidada — Capítulos 1 a 12 (`node tools/simular_iniciais_cap1.mjs --todos`)

**Medição de 29/11 sobre a `lab` (`876d8ff`), reproduzida em 30/11 com `--lutas 20`.**

> **Ressalva sobre a amostra.** A medição de referência do documento usava `--lutas 80` por fase. A reprodução abaixo usou **20 lutas por fase**, porque a execução completa de 80 nos 12 capítulos excede o limite de tempo do ambiente em que foi rodada. Com 20 lutas a margem de erro por fase é maior; os valores servem para localizar desvios, não para calibrar chefe.
>
> **A tabela do documento anterior não corresponde a esta medição.** Os números antigos (chefe 10 do Cap. 1 em `77,3%`, fases `4–7` entre `83%` e `86%`) foram obtidos antes das mudanças de XP e de configuração que estão na `lab`. Abaixo vai o que a `lab` mede hoje, com os desvios anotados.

| Cap. | Faixa Nv. | Ritmo esperado | Relíquias | Fases 1–3 (`~95%`) | Fases 4–7 (`~85%`) | Fases 8–9 (`~70%`) | Chefe 10 (`~70%`) |
|---:|---|---|---:|---:|---:|---:|---:|
| **1** | `1–25` | Dia 1 (0–60 min) | `+0%` | 99,3% | 76,0% | 53,0% | **2,0%** |
| **2** | `20–45` | Dias 2–3 | `+12%` | 91,3% | 82,3% | 60,5% | 60,0% |
| **3** | `40–70` | Dias 4–6 | `+20%` | 95,7% | 86,5% | 74,0% | 71,0% |
| **4** | `65–95` | Dias 7–10 | `+26%` | 97,0% | 91,0% | 82,0% | 79,0% |
| **5** | `90–120` | Dias 11–14 | `+32%` | 97,0% | 90,8% | 77,5% | 87,0% |
| **6** | `115–150` | Semana 3 | `+36%` | 98,3% | 95,8% | 89,5% | 83,0% |
| **7** | `145–180` | Semana 4 | `+40%` | 100,0% | 95,5% | 93,0% | 92,0% |
| **8** | `175–210` | Semana 5 | `+44%` | 99,0% | 96,5% | 87,5% | 99,0% |
| **9** | `205–240` | Semana 6 | `+48%` | 99,7% | 99,5% | 95,5% | 98,0% |
| **10** | `235–265` | Semana 7 | `+52%` | 99,3% | 98,3% | 94,5% | 99,0% |
| **11** | `260–285` | Semana 8 | `+56%` | 100,0% | 98,5% | 94,0% | 97,0% |
| **12** | `280–300` | Endgame | `+60%` | 99,3% | 99,3% | 96,0% | 97,0% |

### Desvios em relação à meta

- **Cap. 1 — chefe `1-10` em `2,0%` (meta `~70%`): PENDÊNCIA.** É a fase mais crítica do jogo e está muito abaixo da meta. O balanceamento de chefes está adiado por decisão do usuário; este valor fica registrado como pendência, sem ajuste.
- **Cap. 1 — fases `8–9` em `53,0%` (meta `~70%`)** e **fases `4–7` em `76,0%` (meta `~85%`)**: abaixo da meta, mesmo efeito da curva de XP sobre o nível do time realista.
- **Cap. 4 a 12 — fases `4–7` entre `90,8%` e `99,5%` (meta `~85%`)**: acima da meta. O jogo fica mais fácil do que o projetado no meio da campanha.

---

## 3. Auditoria de XP das Áreas de Idle / AFK (`regiao1-idle.js`) e Ajustes Consolidados

Curva de XP dos Oníricos (`regiao1-progressao.js`): **quadrática a partir do Nv.21**, `xpPara(n) = 30 + 10n` até o Nv.20 e `xpPara(n) = 30 + 10n + 8·(n−20)²` daí em diante. O acréscimo quadrático existe para impedir saltos rápidos de nível e manter os mapas de Nv.150+ lentos. O Nv.1–20 permanece idêntico ao núcleo, então saves antigos ficam no mesmo nível.

Valores de referência da curva (XP acumulado para chegar ao nível / XP exigido pelo próximo nível):

| Nível | XP acumulado | XP para o próximo |
|---:|---:|---:|
| 20 | 2.470 | 230 |
| 41 | 32.360 | 3.968 |
| 50 | 82.160 | 7.730 |
| 81 | 625.280 | 30.608 |
| 100 | 1.392.310 | 52.230 |
| 150 | 5.907.460 | 136.730 |
| 300 | 58.682.910 | 630.230 |

Rendimento do Idle revisado (`XP_IDLE_CFG` em `regiao1-idle.js`) — reduzido para ficar **abaixo da Campanha Mini** e evitar disparidade entre nível dos Oníricos e do Domador:
- **Auto-Caça ativa:** `4 + 0,6 × nvArea` XP/abate por Onírico (`Nv.6 = 8 XP`, `Nv.10 = 10 XP`, contra `~78–140 XP` da Campanha Mini); Domador: `4 + 0,8 × nvArea` XP/abate (acompanha os Oníricos).
- **Offline / AFK (`1,6 abates/min`, teto 12h):** `3 + 0,45 × nvArea` XP/abate por Onírico (`Nv.6 = 6 XP`, `~92 XP` em 10 min offline); Domador: `3 + 0,6 × nvArea` XP/abate.
- **Evolução de Forma:** 2ª forma a partir do **Nv.41**; 3ª forma (e T5 dos iniciais) a partir do **Nv.81**. As duas exigem **Fragmentos de Sonho do elemento** e **Essências** do par elemental, cumulativamente.
- **Tiers e Estrelas (`regiao1-progressao.js`):** `T1 +0% / T2 +12% / T3 +28% / T4 +50% / T5 +85%` (salto real de `+23,3%` do T5 Lendário sobre o T4); estrelas douradas `+5%/★` (subindo até `+10%/★` na faixa arco-íris).
- **Relíquias (Gold obrigatório + teto por raridade):** `comum +10 / incomum +20 / rara +30 / epica +50 / lendaria +80 / mitica +100`. Custo em Gold por nível `k`: `150 + 75k` até `+15`, depois `1.275 + 120×(k-15)` (×1,15 na mítica).

---

## 4. Doces de evento — regra vigente no `#200`

Fonte no código: `DOCES` e `chanceDropDoce` (`regiao1-halloween-dados.js` e `regiao1-halloween-regras.js`), com os tetos por modo.

| Modo | Chance base | Progressão | Teto |
|---|---|---|---:|
| Campanha manual / batalhas | 5% | bônus de drop sobre a base | **10%** |
| Campanha Mini | 5% | **+1% por Onírico dentro da fase** | **15%** |
| Idle / AFK / Auto ON | 2,5% | bônus de drop sobre a base | **5%** |

- Cada drop entrega **1 ou 2 doces** por Onírico derrotado.
- Os bônus de drop incidem sobre a chance base do modo e o resultado é limitado pelo teto daquele modo.
- Tetos no código: `tetoCampanha` (`0.10`), `tetoCampanhaMini` (`0.15`), `tetoIdle` (`0.05`); o acréscimo por Onírico é `bonusPorOniricoCampanhaMini` (`0.01`).

- **Produção:** https://cwdp-lake.vercel.app/jogar
