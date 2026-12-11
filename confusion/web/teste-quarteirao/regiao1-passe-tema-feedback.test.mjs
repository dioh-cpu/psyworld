import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rotuloPassePremium, cotacaoGastoPasse } from './regiao1-ui-idle.js';

test('tooltip e confirmação usam a edição real do Passe, inclusive após troca de mês', () => {
  const dezembro = new Date(2026, 11, 15, 12).getTime();
  const janeiro = new Date(2027, 0, 15, 12).getTime();
  assert.equal(rotuloPassePremium(dezembro), 'Passe Premium Dinossauros');
  assert.equal(rotuloPassePremium(janeiro), 'Passe Premium Marés Profundas');
  const save = { idle: { passe: {} }, recompensas: { diamantes: 7000 } };
  assert.equal(cotacaoGastoPasse(save, 'premium', dezembro).item, rotuloPassePremium(dezembro));
  assert.equal(cotacaoGastoPasse(save, 'premium', janeiro).item, rotuloPassePremium(janeiro));
  const fonte = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
  assert.match(fonte, /const tituloPremium = `\$\{rotuloPassePremium\(agora\)\}/);
});
