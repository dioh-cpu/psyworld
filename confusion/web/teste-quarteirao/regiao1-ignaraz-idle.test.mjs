import test from 'node:test';
import assert from 'node:assert/strict';
import { resolverAnimacaoArena, resolverAnimacaoOnirico } from './regiao1-poses.js';

test('Ignaraz F3 na arena usa o idle lateral reparado durante repouso e entrada', () => {
  for (const direcao of ['direita','esquerda']) {
    for (const acao of ['idle','andar']) {
      const r = resolverAnimacaoArena('Ignaraz', acao, direcao, 3);
      assert.match(r.url, /ignaraz-f3\/idle-direita\.webm\?v=ignaraz-f3-cauda-20261204$/);
      assert.equal(r.espelhar, direcao === 'esquerda');
      assert.equal(r.exigirAlfa, true);
    }
  }
  assert.match(resolverAnimacaoOnirico('Ignaraz','andar','direita',3).url, /andar-direita\.webm$/);
  assert.match(resolverAnimacaoArena('Ignavor','andar','direita',2).url, /ignavor-f2\/andar-direita\.webm$/);
});
