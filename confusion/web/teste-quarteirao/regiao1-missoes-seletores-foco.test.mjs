import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tratarCliqueMissoes } from './regiao1-missoes-ui.js';

test('filtro e capítulo de missões devolvem foco ao mesmo seletor após remontar a tela', () => {
  const documentoAnterior = globalThis.document;
  const focos = [];
  const estado = { filtro:'todas', selId:'missao-antiga' };
  let capitulo = 1, montagens = 0;
  const mapa = {
    '#modal-exp [data-mis-filtro]': ['todas','disponiveis'],
    '#modal-exp [data-mis-cap]': ['1','2'],
  };
  globalThis.document = {
    querySelectorAll(seletor) {
      const montagem = montagens;
      return mapa[seletor].map(valor => ({
        getAttribute() { return valor; },
        focus(op) { focos.push([seletor, valor, montagem, op]); },
      }));
    },
  };
  try {
    const ctx = { st:estado, setCapParalela(n) { capitulo = n; }, render() { montagens++; } };
    assert.equal(tratarCliqueMissoes({ misFiltro:'disponiveis' }, ctx), true);
    assert.deepEqual(estado, { filtro:'disponiveis', selId:null });
    assert.equal(tratarCliqueMissoes({ misCap:'2' }, ctx), true);
    assert.equal(capitulo, 2);
    assert.deepEqual(focos, [
      ['#modal-exp [data-mis-filtro]', 'disponiveis', 1, { preventScroll:true }],
      ['#modal-exp [data-mis-cap]', '2', 2, { preventScroll:true }],
    ]);
  } finally {
    if (documentoAnterior === undefined) delete globalThis.document;
    else globalThis.document = documentoAnterior;
  }
});
