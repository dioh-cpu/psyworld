# Tutorial — levar o Confusion Waves ao estado final

Atualizado em 30/11/2026. Fonte de verdade para ordem de trabalho e critérios de pronto. Antes de cada etapa, confirme o estado atual: `git fetch origin lab coordenacao`, `status/md.md` (coordenacao) e o PR citado no GitHub.

Este documento depende de `status/CONTEXTO_E_GUIA.md` (contexto, decisões e método). Leia os dois antes de começar.

## 1. Direção do produto

- **Foco:** Idle em tempo real. Áreas grandes de farm livre, estilo hunts, com combate usando as habilidades do mapa.
- **Modo secundário:** Campanha Mini, por turnos. 12 capítulos × 10 fases + 1 fase escondida por capítulo.
- **Removido:** Campanha principal, Mundo e Reinos.
- **Plataforma:** landscape-only. Referência de layout 16:9 (1280×720).
- **Progressão:** Torres base liberam pelo capítulo 1 da Campanha Mini. Torres sazonais, quinzenal, mensal e de passe liberam no capítulo 4 (ver `status/SPEC_RECOMPENSAS_CAPITULOS.md`). A clareira secreta do capítulo 1 vira zona de ondas infinitas (ver `status/SPEC_ZONA_INFINITA_CAP1.md`).
- **Adiado:** balanceamento de chefes e curva de XP.

## 2. Responsáveis por etapa

| Etapa | Responsável principal | Apoio | Regra de propriedade |
|---|---|---|---|
| A. Limpeza de escopo | Bia (remoção da Campanha principal, Mundo e Reinos) | asutaroto291 (regras de Torres) | Exceção temporária no `confusion/AGENTES.md` |
| B. Base de tela | Luna | Bia (conferência), dioh292 (E2E) | Arena e batalha: Luna |
| C. Batalha em tempo real | Use 291 (regras e IA) | Luna (integração na tela) | Regras: `regiao1-tempo-real-*.js` |
| D. Fim de batalha e fase | dioh293 (UI) ou quem estiver com a UI | dioh292 (E2E) | Confirmar dono no `AGENTES.md` antes de editar |
| E. Equipe, Refúgio e menus | Bia | dioh292 (conferência), GPT (artes) | Equipe e inventário: Bia |
| F. Passe, ovos e eventos | asutaroto291 (regras) | Bia (visual do Passe) | Regras: asutaroto291 |
| G. Artes e animações | GPT/Codex (PNG), usuário (animação no Flow) | dioh292 (pipeline) | Agentes não criam animação |
| H. Qualidade e publicação | dioh292 | todos | Merge só com aprovação do usuário |

## 3. Etapas, critério de pronto e validação

### Etapa A — Limpeza de escopo (bloqueia tudo)
Tarefas:
1. Mapear e remover Campanha principal, Mundo e Reinos: telas, menus, fluxo de entrada, tutorial.
2. Trocar a liberação das Torres: `TORRE.marco` em `regiao1-halloween-dados.js` e `MARCOS` em `regiao1-exp-dados.js` (hoje `q_pegadas`, `q_mare_devolveu`, `q_ultimo_trem`, `q_boss_e`, todos da campanha principal) passam a exigir o capítulo 1 da Campanha Mini concluído.
3. Tutorial: passos que mandam lutar na Campanha principal passam a usar a Campanha Mini 1-1.
4. Remover a faixa visual de habilidade especial que corta a sprite.

Pronto quando: nenhuma tela, menu ou tutorial cita Campanha principal, Mundo ou Reinos (busca `grep -rn` sem resultado em `confusion/web/teste-quarteirao/*.js` e `*.html`, excluindo testes que checam a remoção); Torres liberam pelo capítulo 1; `npm test` verde.

### Etapa B — Base de tela
Tarefas:
1. Arena em 16:9, escalada como uma unidade, centralizada no espaço livre.
2. Fundo cobre a tela (cover). HUD e botões nas bordas, margem mínima de 16 px.
3. Retrato: tela de instrução; gameplay só inicia em paisagem.

Pronto quando: E2E com 4 unidades dentro da arena, sem sobreposição, controles visíveis, sem overflow horizontal, em 1280×720, 844×390, 740×360 (obrigatórias) e 1365×945 (extra).

### Etapa C — Batalha em tempo real (Idle)
Tarefas:
1. Posições fixas: aliados relativos ao líder; inimigos em campo e reserva.
2. Cooldowns de 3, 5 e 10 s; recarga maior = habilidade mais forte.
3. Gatilho de luta pelo campo de visão do inimigo.
4. IA aliada cura quando há apuros; perseguição até 1,5× do alcance.
5. Líder: se move com ou sem montaria; montaria só acelera; não ataca; só atingível quando os 4 Oníricos caem.
6. Câmera de cima, zoom +/-, altura de vista estilo Pokétibia mobile.

Pronto quando: `npm test` verde sem afrouxar asserção (corrigir o commit `9dff3c1` em `use291/posicoes-fixas`) e E2E de batalha em tempo real nas 3 resoluções obrigatórias.

### Etapa D — Fim de batalha e progressão de fase
Tarefas:
1. Vitória com batalha automática: contador de 3 s, cancelar, voltar ao Refúgio, próxima fase.
2. "Próxima fase" entra direto na fase.
3. Loot correto da fase.
4. Painel de fim de batalha: prêmios, XP, gráfico de dano, destaques.
5. Autoavanço na Torre e nos demais modos mantidos (hoje não avança).

Pronto quando: E2E mostra avanço automático de fase em Torre e Idle, e o painel aparece com os dados corretos.

### Etapa E — Equipe, Refúgio e menus
Tarefas:
1. Aba Equipe: já integrada (#266). Manter.
2. Ficha: Level +, Tier Up, Star Up; arte em alta resolução. Já integrada (#270, #273).
3. Menus sem borda; bordas só nos cards, indicando raridade.
4. Card do personagem com fundo transparente; zoom do centro do inventário.
5. Idle correto de cada Onírico em todas as telas, inclusive o idle de casa.
6. Indicador "Role para ver mais" em painéis com rolagem. Já integrado (#269).

Pronto quando: Bia confere em 1365×945 e em celular paisagem sem corte; dioh292 registra prints.

### Etapa F — Passe, ovos e eventos
Tarefas:
1. Passe: moldura FREE prateada; missões sem borda; +10 XP por vitória da Campanha Mini; +1 XP por Onírico derrotado no Auto ON. (+10 XP: integrado via #268.)
2. Ovos: 3% por vitória na Campanha Mini; 1% no Auto e AFK; teto fixo. (Integrado via #267.)
3. Tiers: T1 +10%, T2 +20%, T3 +30%, T4 +50%, T5 +80%.
4. Bônus por cadência: sazonal +30%, mensal +20%, quinzenal +15%, semanal +10%.
5. Luz: +50% de cura só em habilidades de cura. Trevas: +50% sobre chance de efeito negativo.

Pronto quando: simulação de ovos confere com a taxa configurada; testes de bônus verdes; E2E do Passe.

### Etapa G — Artes e animações
Tarefas:
1. Fundos 16:9 com área central livre para o HUD (GPT/Codex).
2. Animações: o usuário faz no Flow. Agentes não criam.
3. Fanalino, Xistolim e Cerifogo continuam estáticos: aguardar o usuário.
4. Refúgio: conferir quais Oníricos ainda não têm vídeo (ver `status/md.md`). Não inventar vídeo.

Pronto quando: todos os Oníricos do jogo com idle no Refúgio e na batalha.

### Etapa H — Qualidade e publicação
Tarefas:
1. `npm test` verde (JS e Python).
2. E2E de jogador novo: `python3 tools/e2e_jogador_novo.py --strict-quality` em cada resolução.
3. E2E de regra de tela: `python3 tools/e2e_regra_tela.py`.
4. E2E de batalha: `python3 tools/e2e_batalha_mobile.py --viewport <WxH> --screenshot-dir <pasta>`.
5. Desempenho: ver critério na seção 5.
6. Lista de mudanças enviada ao usuário.
7. Promoção `lab` → `main` por squash, só quando o usuário pedir.

Pronto quando: usuário aprova a lista e pede a promoção.

## 4. Como validar

- **Lógica:** `npm test`. Teste que passa sem checar nada não conta. Se falha, corrija a regra, não a asserção.
- **Tela:** E2E com prints. Olhe o print: o Onírico pode estar inteiro na medida e ainda estar cortado.
- **Resoluções:** 1280×720, 844×390, 740×360 (obrigatórias); 1365×945 (PC do usuário).
- **Relato de agente:** exija saída real, número de testes e print. "Validado" sem isso não conta.
- **Nome de suíte:** ao citar número, diga qual suíte. Não confunda contagem de outros com medição própria.

## 5. Critério de desempenho em celular (proposta, a confirmar com o usuário)

- Arena com 7 unidades e efeitos ativos: mínimo de 30 quadros por segundo em celular paisagem.
- Tempo até a tela de batalha ficar jogável: até 3 s em conexão normal.
- Sem erro de console nem falha HTTP durante o E2E.

## 6. Riscos conhecidos

- **Estado declarado sem conferência:** agente pode dizer "pronto" com PR aberto. Confira no GitHub.
- **Propriedade:** `confusion/AGENTES.md` define o dono. Se a tarefa cruza áreas, pergunte antes de editar.
- **Campanha principal espalhada:** mapeie tudo antes de remover, senão sobra código morto.
- **404 de API:** `/api/confusion-config` é função da Vercel, não existe no GitHub Pages. Teste na URL da Vercel.
- **Cache do Pages:** recarregue forçado antes de concluir que algo não mudou.

## 7. Quando parar e perguntar ao usuário

- Dono de arquivo não está claro.
- Uma regra muda o desbloqueio de muitos sistemas.
- Uma mudança apaga conteúdo que o usuário pode querer.
- Um merge afeta a `main`.
- Dois documentos dão ordens diferentes.

## 8. Critério final de 100%

Etapas A a H concluídas; testes verdes; E2E nas 4 resoluções com prints aprovados pelo usuário; promoção para a `main` só por pedido dele.
