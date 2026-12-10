import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

const fonte = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');

test('consultar outra receita preserva foco quando a receita foi ativada pelo controle focado', () => {
  const bloco = fonte.match(/(    if \(d\.rec\) \{[\s\S]*?\n    \})\n    if \(d\.qtd\)/)?.[1];
  assert.ok(bloco);
  for (const focado of [false, true]) {
    const botao = {};
    const acoes = [];
    const ctx = {
      d: { rec: 'pao' }, t: botao, loteRec: 'leite',
      document: { activeElement: focado ? botao : null },
      CSS: { escape: s => s },
      render() { acoes.push('render'); },
      modal: { querySelector(sel) {
        assert.equal(sel, 'button[data-rec="pao"]');
        return { focus() { acoes.push('foco'); } };
      } },
    };
    runInNewContext(`(() => {${bloco}})()`, ctx);
    assert.equal(ctx.loteRec, 'pao');
    assert.deepEqual(acoes, focado ? ['render', 'foco'] : ['render']);
  }
  assert.match(fonte, /data-rec="\$\{r\.id\}" aria-pressed="\$\{r\.id === loteRec\}"/);
});
