import test from 'node:test';
import assert from 'node:assert/strict';
import { ehBrilhanteRevelado } from './regiao1-revelacao-brilhante.js';

test('revelação identifica só Shiny real do dado recebido, nunca prévia, extra ou raridade alta', () => {
  assert.equal(ehBrilhanteRevelado({ shiny: true }), true);
  assert.equal(ehBrilhanteRevelado({ brilhante: true }), true);
  const anterior = globalThis.window;
  globalThis.window = { location: { search: '?brilhante=1' } };
  try {
    for (const normal of [null, {}, { tier: 5, shiny: false }, { shiny: 'true' }, { extra: { shiny: true } }]) {
      assert.equal(ehBrilhanteRevelado(normal), false);
    }
  } finally { if (anterior === undefined) delete globalThis.window; else globalThis.window = anterior; }
});
