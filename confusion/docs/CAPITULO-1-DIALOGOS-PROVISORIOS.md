# Vale de Outono · diálogos provisórios

Revisão isolada sobre o código do PR #691. Não publicar na Lab. Reutiliza o roteiro nas fases regulares 1-2 a 1-10. Após vitória, o desfecho aparece no resultado existente; o chefe fecha com seu epílogo. A revisão não toca na fase 1-1 nem nas duas cinemáticas da sua prévia privada.

## Testar

Sirva a raiz do checkout local (`python -m http.server 8000 --bind 127.0.0.1`). Abra:
`http://127.0.0.1:8000/confusion/web/teste-quarteirao/regiao1.html?testeLocal=1&historiaProvisoriaC1=1`.
Use uma partida descartável. Não combine com a flag anterior `historiaMini=1`. A flag nova só funciona em loopback.

Toque na caixa ou use o botão para completar a fala enquanto ela aparece. O próximo toque avança. **Pular** fica no topo e chama a arena existente. Com movimento reduzido o texto aparece inteiro; leitores de tela também recebem a fala inteira.

## Trocar retratos

Edite `portraits`, `starters` e `fallbackPortrait` em `regiao1-historia-campanha-dados.js`. O Domador e o companheiro preservam o retrato selecionado no jogo, quando disponível. Arquivos indisponíveis usam o retrato neutro, ou uma silhueta se ele também estiver ausente. Nenhuma nova mídia.

## Verificação

- `node --test confusion/web/teste-quarteirao/regiao1-historia-campanha.test.mjs`.
- `CHROME=/caminho/para/chromium python tools/testar-historia-provisoria-c1.py 1`, com viewport desktop e celular deitado emulados, rede externa bloqueada e save descartável. Não testa o vídeo hospedado da 1-1.
