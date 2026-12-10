import test from 'node:test';
import assert from 'node:assert/strict';
import { comprarEspacoBolsaReliquias, estadoExpansaoBolsaReliquias, reliquiasDe } from './regiao1-reliquias-regras.js';
import { criarEstadoInicial, desserializarEstado, serializarEstado } from './regiao1-estado.js';
import { iniciarCalaboucoNivel, batalhaRapidaCalabouco, calaboucosDe } from './regiao1-calaboucos-regras.js';

test('Calabouço com bolsa lotada bloqueia luta e rápida sem sortear, pagar ou consumir ouro', () => {
  const s = criarEstadoInicial(), id = 'forja-rubra', bolsa = reliquiasDe(s);
  const cal = calaboucosDe(s);
  bolsa.bolsa = Array.from({ length: 200 }, (_, i) => ({ id: `t${i}` }));
  cal.todosVivos[`${id}:1`] = true;
  const ouro = s.recompensas.gold;
  assert.equal(iniciarCalaboucoNivel(s, id, 1).lotada, true);
  assert.equal(batalhaRapidaCalabouco(s, id, 1, { rng: () => assert.fail() }).lotada, true);
  assert.equal(s.recompensas.gold, ouro);
  assert.equal(cal.moedas, 0);
  assert.equal(bolsa.bolsa.length, 200);
  // #643: a entrada exige pelo menos 5 vagas, inclusive na batalha rápida.
  for (let livres = 1; livres < 5; livres++) {
    bolsa.bolsa.pop();
    assert.equal(bolsa.bolsa.length, 200 - livres);
    assert.equal(iniciarCalaboucoNivel(s, id, 1).lotada, true);
    assert.equal(batalhaRapidaCalabouco(s, id, 1, { rng: () => assert.fail() }).lotada, true);
  }
  assert.equal(s.recompensas.gold, ouro);
  assert.equal(cal.moedas, 0);
  bolsa.bolsa.pop();
  assert.equal(iniciarCalaboucoNivel(s, id, 1).ok, true);
});

test('Expansão +5 a 10.000, 12.000, 14.400; persistência, teto, saldo e itens preservados', () => {
  const s = criarEstadoInicial(), r = reliquiasDe(s);
  const primeiros = [10_000, 12_000, 14_400];
  s.recompensas.gold = primeiros.reduce((a,b)=>a+b,0);
  const peca = { id: 'p', parte:'coroa' };
  r.bolsa.push(peca);
  for (const [idx,custo] of primeiros.entries()) {
    const antes = s.recompensas.gold;
    assert.equal(comprarEspacoBolsaReliquias(s).custo, custo);
    assert.equal(r.capacidade, 200 + (idx+1)*5);
    assert.equal(s.recompensas.gold, antes-custo);
  }
  assert.equal(r.bolsa[0], peca);
  assert.equal(comprarEspacoBolsaReliquias(s).ok,false);
  assert.equal(s.recompensas.gold,0);
  const rec = desserializarEstado(serializarEstado(s));
  assert.equal(estadoExpansaoBolsaReliquias(rec).custo, 17_280);
  assert.equal(reliquiasDe(rec).capacidade, 215);
  r.capacidade = 500;
  s.recompensas.gold = 1_000_000_000;
  assert.equal(comprarEspacoBolsaReliquias(s).ok,false);
  assert.equal(r.capacidade,500);
  assert.equal(s.recompensas.gold,1_000_000_000);
});
