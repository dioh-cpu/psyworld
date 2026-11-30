# Auditoria: retirada da Campanha principal, Mundo e Reinos (asutaroto291)

Base: lab 924886d. Direção do usuário (30/11): remover Campanha principal, Mundo e Reinos; preservar Campanha Mini (turnos); foco em Idle.
Nenhum código removido neste PR — só mapa de dependências e ordem segura.

## Pontos de entrada (regiao1.js)
- imports: `iniciarSeletorRegioes` (l.13), `iniciarMundo` (l.60), `iniciarReinos` (l.65), `iniciarExpansao` (l.72), `kits-reinos` (l.11, só CHEFE_POR_NOME).
- `TELA_POR_MODAL` (l.747-749): modal-mundo/regioes/reinos já apontam para tela 'campanha-mini'.
- autoFormar da Campanha principal (l.~1194, PR #225) vive em `iniciarBatalha`.
- CSS de modais em regiao1.html l.199-235 cita #modal-mundo/#modal-regioes/#modal-reinos.

## Módulos exclusivos (podem sair)
- `regiao1-mundo.js` (723), `regiao1-mundo-mapa.js` (241), `regiao1-reinos.js` (77), `regiao1-regioes.js` (131, seletor UI)
- Testes: `regiao1-mundo-mapa.test.mjs`, `regiao1-regioes.test.mjs` (UI do seletor).

## NÃO podem sair (dependentes mantidos)
- `regiao1-regioes-regras.js` (381) e `regiao1-regioes-r3-r12-regras.js` (508): importados por
  - `regiao1-campanha-mini-regras.js` (CATALOGO_REGIOES) — Campanha Mini
  - `regiao1-reliquias-regras.js` (registrarGeradorReliquiaRegiao)
  - `regiao1-ui-idle.js` (regiaoDesbloqueada) — Idle
  - `regioes-3-12-mapas.js` (mapas, base das futuras áreas Idle)
  - teste: `regiao1-regioes-r3-r12.test.mjs` fica.
- `regiao1-progressao.js`, `regiao1-idle.js`, `regiao1-estado.js`, Torres, Passe, Relíquias.

## Riscos
1. Save: chaves da Campanha principal/Mundo/Reinos (progresso de fases, `regioes`) devem continuar na whitelist de save; remover só leitura, não apagar dados do jogador.
2. `iniciarBatalha` é compartilhado (Torres, Mini, Idle); remover só ramo Campanha principal, não o motor.
3. Desbloqueio de regiões (`regiaoDesbloqueada`) hoje depende do progresso da Campanha; Idle e Mini precisam de nova regra (decisão do usuário).
4. `iniciarExpansao` esconde `#btn-reinos` (regiao1-expansao.js l.114): limpar junto.
5. Recompensas/ovos/fragmentos hoje vindos da Campanha principal: confirmar fonte equivalente (Mini, Torres, Idle).

## Ordem proposta (PRs separados contra lab)
1. Regras: nova fonte de desbloqueio de regiões sem Campanha principal (asutaroto291).
2. UI: remover botões/entradas e modais de Mundo/Reinos/Seletor + imports (dioh291/dioh292, E2E 3 resoluções).
3. Remover arquivos exclusivos e testes obsoletos; ajustar `package.json` test.
4. Limpar CSS/`TELA_POR_MODAL` e atualizar tutoriais.
