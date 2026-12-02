import test from 'node:test';
import assert from 'node:assert/strict';
import { molduraUnicaDoTier, corMolduraDoTier } from './regiao1-molduras-tier.js';

test('cada tier usa uma única moldura e cor próprias; T5 conserva o asset original', () => {
  const tiers = [1, 2, 3, 4, 5];
  const molduras = tiers.map(molduraUnicaDoTier);
  assert.equal(new Set(molduras).size, 5);
  assert.equal(new Set(tiers.map(corMolduraDoTier)).size, 5);
  assert.ok(molduras.slice(0, 4).every((m) => /^assets\/confusion\/interface\/molduras-tier\/t[1-4]\.svg$/.test(m)));
  assert.equal(molduras[4], 'assets/confusion/interface/kit-v2/moldura-t5.png');
});
test('tier inválido é normalizado sem montar caminho arbitrário', () => {
  assert.equal(molduraUnicaDoTier('javascript:alert(1)'), molduraUnicaDoTier(1));
  assert.equal(molduraUnicaDoTier(99), molduraUnicaDoTier(5));
  assert.equal(molduraUnicaDoTier('3'), molduraUnicaDoTier(3));
});
