# DIOH292 — status

## Feito
- PR #210 (QA da lab) mesclado. Corpo atualizado com o resultado real.
- Diagnóstico do Pages: o mapa abre no lugar do Refúgio; causa provável no <base> de regiao1.html (linha 5). Registrado no #210.
- E2E do #225 (b989402): 1280×720 e 740×360 com 23/23 PASS; 844×390 com 20/23 (falhas em cascata do RNG da fase 1-1 solo). Registrado no #225.

## Precisa (sua parte)
1. Corrigir o caminho do Pages (<base> de regiao1.html). PR contra lab, testar a URL do Pages e a do servidor local. Depende de: nada. Prioridade: alta — é o que trava o teste do usuário.
2. Repetir o E2E do #225 em 844×390 e registrar o resultado. Depende de: nada.
3. Layout Calabouços e Relíquias: cantos da moldura do #224 tocando os títulos (CSS). Um PR por tela. Depende de: GPT (margem do PNG), se o CSS não bastar.
4. Conferir nas 3 resoluções os PRs de layout da Bia quando forem marcados "pronto". Depende de: Bia.

## Depende de você
- Nada, exceto a correção do Pages (item 1).
