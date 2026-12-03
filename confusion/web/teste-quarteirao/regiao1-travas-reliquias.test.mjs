import test from 'node:test';
import assert from 'node:assert/strict';
import { custoTravaSecundario, definirTravaSecundarioReliquia } from './regiao1-travas-reliquias.js';
import { recalibrarReliquia } from './regiao1-reliquias-regras.js';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';

function fixture(raridade = 'mitica', saldo = 5000) {
  const s = criarEstadoInicial();
  s.recompensas.gold = 3000;
  s.idle ||= {};
  const relic = { id: 'rel_1', versaoAtributos: 2, raridade, parte: 'coroa', conjunto: 'cacador', elemento: 'agua', principal: { attr: 'vida_flat', valor: 10 }, secundarios: [{ attr: 'defesa_flat', valor: 15 }, { attr: 'ataque_pct', valor: .1 }, { attr: 'velocidade', valor: 3 }, { attr: 'critico', valor: .1 }] };
  s.idle.reliquias = { bolsa: [relic], poReforco: 60, seq: 1 };
  s.idle.calaboucos = { moedas: saldo };
  return { s, relic };
}

test('base de cada raridade e multiplicador de 2,6 a cada trava simultânea', () => {
  for (const [rar, valor] of Object.entries({ comum: 5, incomum: 10, rara: 20, epica: 40, lendaria: 80, mitica: 150 })) {
    assert.equal(custoTravaSecundario({ raridade: rar }), valor);
  }
  const { s, relic } = fixture();
  for (const [i, valor] of [150,390,1014,2637].entries()) {
    assert.equal(custoTravaSecundario(relic), valor);
    assert.deepEqual(definirTravaSecundarioReliquia(s, relic.id, i, true), { ok: true, alterou: true, custo: valor });
    assert.equal(definirTravaSecundarioReliquia(s, relic.id, i, true).custo, 0);
  }
  assert.equal(s.idle.calaboucos.moedas, 5000 - 150 - 390 - 1014 - 2637);
});

test('trava persistente protege só o atributo escolhido, desbloqueio grátis sem estorno', () => {
  const { s } = fixture('rara', 99);
  assert.equal(definirTravaSecundarioReliquia(s, 'rel_1', 0, true).custo, 20);
  const salvo = desserializarEstado(serializarEstado(s));
  const relic = salvo.idle.reliquias.bolsa[0];
  assert.equal(relic.secundarios[0].trancado, true);
  const antes = structuredClone(salvo);
  const bloqueio = recalibrarReliquia(salvo, 'rel_1', 0, 100);
  assert.equal(bloqueio.ok, false);
  assert.match(bloqueio.motivo, /Destrave/);
  assert.deepEqual(salvo, antes);
  assert.equal(recalibrarReliquia(salvo, 'rel_1', 1, 100, { rng: () => .1 }).ok, true);
  assert.equal(definirTravaSecundarioReliquia(salvo, 'rel_1', 0, false).custo, 0);
  assert.equal(salvo.idle.calaboucos.moedas, 79);
  assert.equal(relic.secundarios[0].trancado, undefined);
  assert.equal(recalibrarReliquia(salvo, 'rel_1', 0, 100, { rng: () => .1 }).ok, true);
});

test('saldo insuficiente e ação obsoleta não alteram moedas nem relíquias', () => {
  const { s } = fixture('mitica', 149);
  const antes = structuredClone(s);
  assert.equal(definirTravaSecundarioReliquia(s, 'rel_1', 0, true).ok, false);
  assert.equal(definirTravaSecundarioReliquia(s, 'rel_1', 4, true).ok, false);
  assert.equal(definirTravaSecundarioReliquia(s, 'rel_inexistente', 0, true).ok, false);
  assert.deepEqual(s, antes);
});
