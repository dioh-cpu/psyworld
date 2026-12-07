import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOGO_BANNERS } from './regiao1-exp-regras.js';
import { rotuloChancesBanner as rotulo } from './regiao1-compra-tickets-banner-ui.js';

// O rótulo do modal usa a mesma função pura que a UI renderiza.
test('rótulo de chances do modal mostra T6 quando o banner tem T6', () => {
  assert.equal(rotulo(CATALOGO_BANNERS.semanal), '200 💎 · 4% T5 · 1% T6');
  assert.equal(rotulo(CATALOGO_BANNERS.tematico), '250 💎 · 4% T5 · 1% T6');
  assert.equal(rotulo(CATALOGO_BANNERS.permanente), '100 💎 · 5% T5');
  assert.equal(rotulo({ custoUnitario: 200, chanceT5Pct: 3, chanceT6Pct: 0 }), '200 💎 · 3% T5');
});
