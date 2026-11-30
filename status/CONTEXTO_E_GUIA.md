# Contexto, decisões e método — Confusion Waves

Atualizado em 30/11/2026. Complementa `status/TUTORIAL_100.md`. Quando algo aqui contradizer o GitHub, o GitHub vale e este arquivo deve ser corrigido.

## 1. Jogo e repositório

- Jogo: https://cwdp-lake.vercel.app/jogar (único link válido).
- Repositório: `dioh-cpu/psyworld`.
- Branches: `main` (produção, Vercel; só o usuário promove), `lab` (integração e testes do usuário; publicada no GitHub Pages), `coordenacao` (status e `confusion/AGENTES.md`).
- Código ativo: `confusion/web/teste-quarteirao/` (`regiao1*.js`, `regiao1.html`, `regiao1-interface.css`).
- Deploy automático desligado. Publicação só pelo usuário via Deploy Hook.

## 2. Agentes

Fonte de propriedade: `confusion/AGENTES.md`. Responsáveis por etapa: `status/TUTORIAL_100.md`, seção 2.

- dioh293: UI, HUD, telas, batalha (sem cota no momento).
- dioh292: QA e E2E, pipeline de animação, tutoriais, desempenho.
- asutaroto291: regras, economia, drops, XP, Gold, Torres (regras). Sem cota no momento.
- Bia: layout, Equipe, inventário, Passe visual.
- Luna: arena em tela cheia, integrações.
- Use 291: posições fixas e IA de tempo real; remoção da Campanha principal (com exceção temporária de UI em `AGENTES.md`). Cota diária restaurada.
- GPT/Codex: artes PNG. Sem código, sem animação, sem laterais dos Oníricos.
- Chat do Claude: coordena e revisa. Não executa código no chat; o trabalho vai para agentes de fora.

## 3. Decisões do usuário (com data)

- **30/11** — Jogo landscape-only. Em retrato, o gameplay não inicializa (#265).
- **30/11** — Layout de referência 16:9 (1280×720). Arena escalada como unidade; fundo cobre; HUD nas bordas com margem de 16 px.
- **30/11** — Campanha principal, Mundo e Reinos saem por completo.
- **30/11** — Torres liberam pelo primeiro capítulo da Campanha Mini.
- **30/11** — Idle é o foco; Campanha Mini é modo secundário por turnos.
- **30/11** — Ovos: 3% na Campanha Mini; 1% no Auto e AFK; teto fixo.
- **30/11** — Passe: +10 XP por vitória da Campanha Mini; +1 XP por Onírico no Auto ON.
- **30/11** — Tiers T1 +10%, T2 +20%, T3 +30%, T4 +50%, T5 +80%. Bônus por cadência: sazonal +30%, mensal +20%, quinzenal +15%, semanal +10%. Luz: +50% de cura só em cura. Trevas: +50% sobre chance de efeito negativo.
- **30/11** — Sem bordas nos menus; bordas só nos cards, indicando raridade.
- **30/11** — Animações: o usuário faz no Flow.
- **30/11** — Balanceamento de chefes e curva de XP: adiados.
- **30/11** — Campanha Mini: 12 capítulos × 10 fases + 1 fase escondida por capítulo (código: `regiao1-campanha-mini-regras.js`).

## 4. Decisões em aberto (precisam do usuário)

- **D1 — Área Idle:** tamanho dos mapas, número de zonas e o que é um "hunt". Sem isso a etapa C não tem alvo de tamanho.
- **D2 — RESOLVIDA (30/11):** a clareira secreta do capítulo 1 vira zona de ondas infinitas, liberada após concluir o capítulo 1. Ver `status/SPEC_ZONA_INFINITA_CAP1.md`. Premissas e dados em aberto estão no spec.
- **D3 — Critério de desempenho:** os números da seção 5 do tutorial são proposta, não aprovados.
- **D4 — Causa do 404 de `/api/confusion-config` e do Brasinha pequeno:** não confirmada. Verificar na URL da Vercel.

## 5. Estado verificado (30/11, lab `c55856f`)

Mesclados na `lab`: #261 a #267, #268 (squash `66d0bd0`), #269, #270, #271, #272, #273, #276, #281, #282 (squash `c55856f`).

Pendentes:
- Remoção da Campanha principal, Mundo e Reinos; Torres pelo capítulo 1 — Use 291.
- `use291/posicoes-fixas` sem PR; commit `9dff3c1` trocou asserção por `d > 0`, precisa ser restaurada — Use 291.
- Ficha da Equipe: fundo transparente e zoom do inventário; idle de casa — Bia.
- Arte do menu de ficha — GPT/Codex.
- Autoavanço entre fases e faixa de habilidade — dioh292.
- MP4 do Refúgio: nem todos os Oníricos têm vídeo — Luna.
- Fanalino, Xistolim, Cerifogo estáticos — aguardar o usuário.

## 6. Testes e ferramentas

- `npm test`: último resultado na `lab` `c55856f` — 489 JS passaram, 75 Python passaram, 0 falhas.
- `python3 tools/e2e_jogador_novo.py --strict-quality`: 21 passos por resolução.
- `python3 tools/e2e_regra_tela.py`: 4 resoluções, incluindo 1365×945 (PR #281).
- `python3 tools/e2e_batalha_mobile.py --viewport <WxH> --screenshot-dir <pasta>`.
- `node tools/simular_iniciais_cap1.mjs --todos --lutas 80`: simulador de iniciais.
- Testes exigem clone do repositório com rede. Sem clone, não há como rodar.

## 7. Método de trabalho

1. Confirme o estado: `git fetch origin lab coordenacao`, leia `status/md.md`, confira cada PR citado no GitHub (ex.: `gh api repos/dioh-cpu/psyworld/pulls/<n> --jq '[.state,.merged_at,.base.ref,.mergeable_state]|join(" | ")'`).
2. Confira a propriedade em `confusion/AGENTES.md` antes de editar.
3. Trabalhe em branch própria a partir da `lab`. Commits pequenos.
4. Antes do merge: `npm test` verde e E2E nas resoluções obrigatórias.
5. Merge por squash via API, só com aprovação do usuário: `gh api -X PUT repos/dioh-cpu/psyworld/pulls/<n>/merge -f merge_method=squash`. Espere `mergeable_state: clean`.
6. Nunca merge na `main` sem pedido explícito.
7. Atualize o próprio `status/<agente>.md`, com data, PR, commit e resultado.

## 8. Erros já cometidos (não repetir)

- Atribuir tarefa sem conferir o `AGENTES.md`. Resultado: dois agentes pararam para perguntar.
- Dar um PR como "pronto" ou "mesclado" sem checar o GitHub. Resultado: correção de status.
- Aceitar teste afrouxado (`d > 0` no lugar da regra de espaçamento).
- Filtro de caminho que zera a busca: `grep -v -i test` apaga `teste-quarteirao`. Filtre pelo nome do arquivo.
- Commitar pasta temporária de rascunho. Não commite rascunho; mova para fora do repositório.

## 9. Preferências do usuário

- Respostas curtas e diretas, sem contexto que não foi pedido.
- Código não é feito no chat; é dividido entre agentes de fora para não estourar o consumo.
- Quando o usuário diz "faz", faça sem pedir confirmação de novo.
- Status fica no `status/md.md` e nos `status/<agente>.md`, com data, PR e resultado.
- Não citar nome de modelo em commit, PR ou arquivo.
