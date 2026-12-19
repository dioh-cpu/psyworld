import test from 'node:test';
import assert from 'node:assert/strict';
import { valorStatusFormacao } from './regiao1-formacao-ui.js';

test('números grandes da Formação cabem no cartão da vaga', () => {
  assert.equal(valorStatusFormacao(99999), '99.999');
  assert.equal(valorStatusFormacao(953645), '950\u00a0mil');
  assert.equal(valorStatusFormacao(27470307), '27\u00a0mi');
  assert.equal(valorStatusFormacao(191493), '190\u00a0mil');
  assert.equal(valorStatusFormacao(0), '0');
  for (const n of [110845, 54980386, 27470307, 112602]) assert.ok(valorStatusFormacao(n).length <= 7, n);
});
