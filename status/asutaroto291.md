# status/asutaroto291.md — regras, economia, motor (sem UI/CSS/arte)
Atualizado: 2025-11-29

## FEITO (na lab)
- 2025-11-29 · PR #200 · FEITO · torres 100 andares, 10💎/andar, doces graduais, tickets, XP ≤10%, drop de doces (Campanha 5→10%, Mini 5%+1%/Onírico até 15%, Idle/AFK/Auto 2,5→5%), bônus 20.000💎, auditoria de elementos
- 2025-11-29 · PR #208 · FEITO · 3 iniciais, poção de XP (regras), autoFormarParaFase (regra pura)
- 2025-11-29 · PR #225 · FEITO (aguarda merge) · autoFormarParaFase ligado em iniciarBatalha; só age com autoFormar:true ou idle.autoFormarCampanha. npm test 461 JS + 75 Py; E2E 69/69 (3 resoluções, dioh292) · b989402

## PENDÊNCIAS QUE DEPENDEM DE OUTROS
- Coordenador: mesclar #225 na lab (já comentado "pronto para merge na lab").
- Bia: tiers/cadência/luz/trevas (TIERCFG em regiao1-progressao.js, aplicarEfeito, bonusCategoriaPoder) — não conflita com meus arquivos de regras se ela partir da lab com #225.
- UI (dioh291/Bia): botão "Auto formar" e toggle idle.autoFormarCampanha ainda NÃO têm interface; a lógica expõe window.autoFormarCampanhaPrincipal.

## O QUE EU PRECISO DE OUTROS
- Nada bloqueante. Se o E2E ou o celular mostrar bug de regra, abrir issue/comentário no PR citando asutaroto291.

## ADIADO PELO USUÁRIO (não mexer)
- Curva de XP e balanceamento de chefes (chefe 1-10 = 5,3%).

## PRÓXIMA AÇÃO MINHA
- Corrigir qualquer bug de regra reportado; do contrário, aguardar novas tarefas.
