import test from 'node:test';
import assert from 'node:assert/strict';
import { TORRES_ELEMENTAIS_CATALOGO } from './regiao1-torres-regras.js';
import { selecionarTorreDaEssencia } from './regiao1-torres-ui.js';

test('atalho de evolução escolhe a torre do par de essência canônico mesmo com filtro de outro elemento', () => {
  const save = { idle: {} };
  for (const torre of TORRES_ELEMENTAIS_CATALOGO) {
    const st = { torreElId: 'chama', elementoFiltro: 'fogo', andarEl: 7 };
    assert.equal(selecionarTorreDaEssencia(save, st, torre.parEssencia), true);
    assert.equal(st.torreElId, torre.id);
    if (torre.id !== 'chama') {
      assert.equal(st.elementoFiltro, 'todos');
      assert.equal(st.andarEl, 1);
    } else assert.equal(st.andarEl, 7);
  }
  const st = { torreElId: 'raiz', elementoFiltro: 'planta', andarEl: 4 };
  assert.equal(selecionarTorreDaEssencia(save, st, undefined), false);
  assert.deepEqual(st, { torreElId: 'raiz', elementoFiltro: 'planta', andarEl: 4 });
});
