import assert from 'node:assert/strict';
import { test } from 'node:test';
import { limitarChipsPremiosPasse } from './regiao1-ui-idle.js';

test('recibo do Passe preserva todos os chips de até seis recompensas', () => {
  const itens = Array.from({ length: 6 }, (_, i) => ({ nome: `Item ${i + 1}` }));
  assert.deepEqual(limitarChipsPremiosPasse(itens), itens);
});

test('recibo do Passe distingue as recompensas não mostradas sem exceder seis chips', () => {
  const itens = Array.from({ length: 10 }, (_, i) => ({ nome: `Item ${i + 1}` }));
  const recibo = limitarChipsPremiosPasse(itens);
  assert.equal(recibo.length, 6);
  assert.deepEqual(recibo.slice(0, -1), itens.slice(0, 5));
  assert.deepEqual(recibo.at(-1), { nome: '+5 recompensas' });
  assert.equal(itens.length, 10);
});
