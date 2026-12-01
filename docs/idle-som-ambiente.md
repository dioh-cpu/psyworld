# Som ambiente do Idle em tempo real

Tarefa 10 da rodada de 01/12. O módulo e os arquivos já podem ser validados separadamente. **Na tela nova ainda falta ligar o módulo nos pontos de entrada, troca de área e saída** (dependência da tarefa 2). A tela, os efeitos em vídeo, o catálogo e o schema do save não foram alterados.

## Encaixe na tela

- Importe `montarSomAmbienteIdle` de `regiao1-idle-ambiente.mjs`. Monte uma vez no contêiner de controles do Idle, com `{ raiz, elemento, obterSave: ctx.getSave, salvar: ctx.salvar }`. Se os métodos dependerem de `this`, passe funções `() => ctx.getSave()` e `() => ctx.salvar()`.
- Use o elemento da área **selecionada**, não o do inimigo e não o id legado `farm-r1`. Os ids canônicos vêm de `ELEMENTOS` em `core.js`. A mesma área usa o mesmo áudio nas três evoluções. Id desconhecido fica sem áudio.
- Se a seleção acontece via clique, invoque `som.ativarPorClique(evento)` com o evento original, no mesmo handler, após montar. Chamadas programáticas não liberam a reprodução; um clique posterior no contêiner de controles pode liberá-la.
- Use `som.definirElemento(elemento)` se a área trocar sem remontar. Na saída, chame `som.destruir()` antes de remover a tela. Deixe todos os vídeos de efeitos mudos.
- O botão atualiza `save.idle.somAmbienteMudo` e chama o gravador existente. O desserializador preserva esse booleano dentro de `idle`; saves antigos sem o campo ficam com o som habilitado, mas continuam em silêncio até um clique. Não há nova chave no `localStorage`.
- A classe `cw-idle-ambiente` está disponível para o dono do layout. O botão nativo indica o estado visualmente e com `aria-pressed`.

## Arquivos e validação

São 19 paisagens sonoras originais, sintetizadas sem gravações externas. Os FLAC mono de 12 s não têm silêncio de preenchimento: o Web Audio repete o buffer inteiro. Apenas o arquivo da área ativa é solicitado, depois de um clique. Para reproduzir os arquivos: `python3 tools/gerar-ambientes-idle.py` (NumPy e FFmpeg).

`npm test` inclui cobertura dos 19 arquivos, clique real versus sintético, mudo e ida e volta pelo save, troca de área e cancelamento na saída.
