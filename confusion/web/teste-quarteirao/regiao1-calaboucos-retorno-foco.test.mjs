import assert from 'node:assert/strict';
import { test } from 'node:test';
import { focarRetornoResultadoCalabouco, tratarCliqueCalaboucos } from './regiao1-calaboucos-ui.js';
import { criarEstadoInicial } from './regiao1-estado.js';
import { calaboucosDe } from './regiao1-calaboucos-regras.js';

test('ao voltar do resultado, o foco segue a Bolsa se cheia ou o andar selecionado', (t) => {
  const doc = globalThis.document;
  let destino = '', painelAtivo = true, andar = true, bolsaCheia = false;
  const alvos = {
    '[data-cal-nv][aria-pressed="true"]:enabled': { focus: () => { destino = 'andar atual'; } },
    '[data-cal-liberar-vagas]:enabled': { focus: () => { destino = 'liberar vagas'; } },
    '#exp-fechar': { focus: () => { destino = 'fechar painel'; } },
  };
  globalThis.document = { querySelector(sel) {
    assert.equal(sel, '#modal-exp.aberto[data-tela="calaboucos"]');
    return painelAtivo ? { querySelector(s) { return (s.includes('data-cal-nv') && !andar) || (s.includes('data-cal-liberar-vagas') && !bolsaCheia) ? null : alvos[s]; } } : null;
  } };
  t.after(() => { if (doc === undefined) delete globalThis.document; else globalThis.document = doc; });
  focarRetornoResultadoCalabouco();
  assert.equal(destino, 'andar atual');
  bolsaCheia = true;
  focarRetornoResultadoCalabouco();
  assert.equal(destino, 'liberar vagas');
  andar = false;
  delete alvos['[data-cal-liberar-vagas]:enabled'];
  focarRetornoResultadoCalabouco();
  assert.equal(destino, 'fechar painel');
  painelAtivo = false;
  destino = '';
  focarRetornoResultadoCalabouco();
  assert.equal(destino, '');
});

test('só uma luta realmente iniciada sincroniza o andar selecionado para voltar após fugir', () => {
  const save = criarEstadoInicial();
  calaboucosDe(save).maiorNivel['forja-rubra'] = 1;
  const st = { calId: 'forja-rubra', nivel: 2 };
  const renders = [];
  let luta = null;
  const ctx = {
    save, st, salvar() {}, mostrarToast() {}, render: () => renders.push(st.nivel),
    aliadosDoSave: () => [], tela: { abrir: (config) => { luta = config; } },
  };
  assert.equal(tratarCliqueCalaboucos({ calLutar: 'forja-rubra:3' }, ctx), true);
  assert.equal(st.nivel, 2);
  assert.equal(luta, null);

  assert.equal(tratarCliqueCalaboucos({ calLutar: 'forja-rubra:1' }, ctx), 'iniciou');
  assert.match(luta.titulo, /Nv\.1$/);
  assert.equal(st.nivel, 1);
  luta.onFim(false, null, false, { motivoFim: 'fuga' });
  assert.deepEqual(renders, [2, 1, 1]);
});
