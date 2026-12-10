import assert from 'node:assert/strict';
import { test } from 'node:test';
import { focarRetornoResultadoCalabouco } from './regiao1-calaboucos-ui.js';

test('ao voltar do resultado, o foco segue o andar realmente selecionado no painel ativo', (t) => {
  const doc = globalThis.document;
  let destino = '', painelAtivo = true, andar = true;
  const alvos = {
    '[data-cal-nv][aria-pressed="true"]:enabled': { focus: () => { destino = 'andar atual'; } },
    '[data-cal-liberar-vagas]:enabled': { focus: () => { destino = 'liberar vagas'; } },
    '#exp-fechar': { focus: () => { destino = 'fechar painel'; } },
  };
  globalThis.document = { querySelector(sel) {
    assert.equal(sel, '#modal-exp.aberto[data-tela="calaboucos"]');
    return painelAtivo ? { querySelector(s) { return s.includes('data-cal-nv') && !andar ? null : alvos[s]; } } : null;
  } };
  t.after(() => { if (doc === undefined) delete globalThis.document; else globalThis.document = doc; });
  focarRetornoResultadoCalabouco();
  assert.equal(destino, 'andar atual');
  andar = false;
  focarRetornoResultadoCalabouco();
  assert.equal(destino, 'liberar vagas');
  delete alvos['[data-cal-liberar-vagas]:enabled'];
  focarRetornoResultadoCalabouco();
  assert.equal(destino, 'fechar painel');
  painelAtivo = false;
  destino = '';
  focarRetornoResultadoCalabouco();
  assert.equal(destino, '');
});
