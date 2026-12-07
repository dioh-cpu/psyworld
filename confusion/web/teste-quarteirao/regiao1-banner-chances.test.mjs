import test from 'node:test';
import assert from 'node:assert/strict';
import { CHANCE_T5_BANNER_PCT, CHANCE_T6_BANNER_PCT, rotuloChanceBrilhanteBanner } from './regiao1-banner-chances.js';
import { BANNER_HW } from './regiao1-halloween-dados.js';
import { tierDaPosicao } from './regiao1-halloween-regras.js';
import { CATALOGO_BANNERS, CHANCES_BANNER_PERMANENTE_PCT } from './regiao1-exp-regras.js';
test('cadências usam a tabela distinta, somam 100% e preservam 4% T5 e 1% T6 no Halloween com os mesmos marcos', () => {
  assert.deepEqual(CHANCE_T5_BANNER_PCT, { permanente: 5, semanal: 4, quinzenal: 3, mensal: 2, sazonal: 4 });
  assert.deepEqual(CHANCE_T6_BANNER_PCT, { permanente: 0, semanal: 1, quinzenal: 0, mensal: 0, sazonal: 1 });
  assert.deepEqual(Object.values(CATALOGO_BANNERS).map(c => c.chanceT5Pct), [5, 4, 3, 2, 4]);
  assert.deepEqual(Object.values(CATALOGO_BANNERS).map(c => c.chanceT6Pct), [0, 1, 0, 0, 1]);
  assert.deepEqual(CHANCES_BANNER_PERMANENTE_PCT,{ comum:66, rara:22, epica:7, lendaria:5 });
  assert.equal(BANNER_HW.chances[5],0.04);
  assert.equal(BANNER_HW.chances[6],0.01);
  assert.equal(Object.values(BANNER_HW.chances).reduce((a, b) => a + b, 0), 1);
  assert.equal(tierDaPosicao(1,()=>0.989999).tier,5);
  assert.equal(tierDaPosicao(1,()=>0.99).tier,6);
  assert.equal(tierDaPosicao(50,()=>0.5).tier,4);
  assert.equal(tierDaPosicao(150,()=>0).tier,5);
});
test('taxa Brilhante continua 0,3% e independente do tier', () => {
  assert.match(rotuloChanceBrilhanteBanner(), /^0,3% por invocação.*independente do tier$/);
});
