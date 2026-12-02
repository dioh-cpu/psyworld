import test from 'node:test';
import assert from 'node:assert/strict';
import { atorAtual, criarBatalha, criarUnidade, decidir, executar, resumoBatalha } from './regiao1-estrategia-regras.js';
import { INDICE_SUPREMA_MINI as SUP, estadoSupremaMini as estado } from './regiao1-mini-suprema.js';
import { avaliarEstrelasFase } from './regiao1-campanha-mini-regras.js';
const rng = () => 0.5;
const autoRng = () => 0.1;
const unidade = (id, lado) => {
  const u = criarUnidade({ id, especie: 'Brasinha', nivel: 5, lado });
  return Object.assign(u, { hp: 1000000, hpMax: 1000000, atk: lado === 'a' ? 10 : 1 });
};
const ataque = { tipo: 'atacar' }, defesa = { tipo: 'defender' }, esperar = { tipo: 'esperar' };
const usar = (idx = SUP) => ({ tipo: 'habilidade', idx });
function irAte(b, id) {
  for (let n = 0; n < 30; n++) {
    const u = atorAtual(b);
    if (u.id === id) return u;
    executar(b, ataque, rng);
  }
  assert.fail('O ator não chegou ao seu turno');
}
const setup = (ondas = []) => {
  const orig = unidade('a', 'a'), parceiro = unidade('b', 'a'), inimigo = unidade('i', 'i');
  const kitAnterior = orig.kit;
  const b = criarBatalha([orig, parceiro], [inimigo], { campanhaMini: true, ondas });
  return { b, kitAnterior, orig, parceiro: b.aliados[1], a: b.aliados[0], inimigo };
};

test('só Mini aliada tem quarto slot; os três golpes e a IA inimiga mantêm o kit', () => {
  const { b, kitAnterior, a, inimigo } = setup();
  assert.equal(a.kit.length, 4);
  assert.deepEqual(a.kit.slice(0, 3), kitAnterior);
  assert.equal(inimigo.kit.length, 3);
  assert.equal(criarBatalha([unidade('n', 'a')], [inimigo]).aliados[0].kit.length, 3);
  assert.equal(decidir(b, inimigo, autoRng).idx === SUP, false);
});

test('dois ataques próprios liberam; espera, defesa, dano de outro turno e terceira habilidade não contam como uso da Suprema', () => {
  const { b, a, parceiro } = setup();
  irAte(b, 'a');
  const turnos = b.turnos;
  executar(b, usar(), rng);
  assert.equal(b.turnos, turnos, 'uma tentativa travada não vira ataque e não gasta o turno');
  executar(b, defesa, rng);
  irAte(b, 'a'); executar(b, esperar, rng);
  irAte(b, 'a');
  assert.deepEqual(estado(a), { faltamAtaques: 2, recarga: 0, liberada: false });
  assert.equal(estado(parceiro).liberada, true, 'carga individual');
  executar(b, usar(2), rng);
  assert.equal(resumoBatalha(b).supremasUsadas, 0);
  assert.equal(estado(a).faltamAtaques, 2, 'o terceiro golpe do Brasinha é apoio');
  irAte(b, 'a'); executar(b, usar(0), rng);
  assert.equal(estado(a).faltamAtaques, 1);
  irAte(b, 'a'); executar(b, ataque, rng);
  assert.equal(estado(a).liberada, true);
  irAte(b, 'a'); executar(b, usar(), rng);
  assert.equal(resumoBatalha(b).supremasUsadas, 1);
  assert.equal(estado(a).recarga, 4);
  assert.equal(a.cd.length, 3);
  for (let resta = 3; resta >= 0; resta--) {
    irAte(b, 'a'); executar(b, defesa, rng);
    assert.equal(estado(a).recarga, resta);
  }
  irAte(b, 'a');
  assert.equal(estado(a).liberada, true);
});

test('Auto não usa travada, usa disponível, e a recarga persiste ao limpar a onda', () => {
  const { b, a, inimigo } = setup([[unidade('w2', 'i')]]);
  // Torna a quarta a melhor opção nesse cenário determinístico; demais testes cobrem kit intacto.
  a.kit[SUP] = { ...a.kit[SUP], mult: 3 };
  assert.notEqual(decidir(b, irAte(b, 'a'), autoRng).idx, SUP);
  executar(b, ataque, rng); irAte(b, 'a'); executar(b, ataque, rng); irAte(b, 'a');
  inimigo.hp = 1;
  const acao = decidir(b, a, autoRng);
  assert.equal(acao.idx, SUP);
  executar(b, acao, rng);
  assert.equal(b.onda, 2);
  assert.equal(estado(a).recarga, 4);
  assert.notEqual(decidir(b, irAte(b, 'a'), autoRng).idx, SUP);
});

test('terceira estrela por Suprema lê uso exclusivo da quarta na Mini', () => {
  const { b } = setup();
  irAte(b, 'a'); executar(b, usar(2), rng);
  const fase = { condicaoEstrela3: { tipo: 'suprema', minimo: 1 } };
  assert.equal(avaliarEstrelasFase(fase, { ...resumoBatalha(b), venceu: true }).estrela3, false);
  irAte(b, 'a'); executar(b, ataque, rng);
  irAte(b, 'a'); executar(b, ataque, rng);
  irAte(b, 'a'); executar(b, usar(), rng);
  assert.equal(avaliarEstrelasFase(fase, { ...resumoBatalha(b), venceu: true }).estrela3, true);
});
