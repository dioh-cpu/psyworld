import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resumirMateriaisHunt } from './regiao1-idle-hunts-ui.js';
import { acumularPremiosHunt, compactarPremiosHunt, criarPremiosHuntVazio } from './regiao1-idle-hunts-regras.js';

test('recibo acumula apenas fibra e cristal já creditados e sobrevive a ciclo e reload', () => {
  let premios = criarPremiosHuntVazio();
  premios.materiais = resumirMateriaisHunt(premios.materiais, { fibra: 1 });
  premios = acumularPremiosHunt(premios, { ouro: 500, xpFormacao: 27 });
  premios = compactarPremiosHunt(JSON.parse(JSON.stringify(premios)));
  premios.materiais = resumirMateriaisHunt(premios.materiais, { fibra: 1, cristal: 1 });
  assert.deepEqual(premios.materiais, { fibra: 2, cristal: 1 });
  assert.equal(premios.ouro, 500);
  assert.equal(premios.xpFormacao, 27);
});

test('sem materiais não inventa loot e ignora valores inválidos de resumo legado', () => {
  assert.deepEqual(resumirMateriaisHunt(), {});
  assert.deepEqual(resumirMateriaisHunt({ fibra: false, cristal: -2, leite: 4 }, { fibra: 0, cristal: Infinity }), {});
  assert.deepEqual(resumirMateriaisHunt({ fibra: '2', cristal: 3.4 }), { fibra: 2, cristal: 3 });
});
