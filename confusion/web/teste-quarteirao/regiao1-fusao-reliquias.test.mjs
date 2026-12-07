import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gerarReliquia, reforcarReliquia } from './regiao1-reliquias-regras.js';
import { candidatasFusaoReliquias, fundirReliquias, ouroADevolverNaFusao } from './regiao1-fusao-reliquias.js';

function bolsa(raridade, qtd) {
  const bolsa = Array.from({ length: qtd }, (_, i) => gerarReliquia({
    id: 'rel_' + (i + qtd + 1), parte: i ? 'anel' : 'coroa',
    elemento: i ? 'fogo' : 'agua', conjunto: 'cacador', raridade, rng: () => .25,
  }));
  return { idle: { calaboucos: { moedas: 5500 }, reliquias: { bolsa, equipadas: {}, seq: 0, capacidade: qtd, poReforco: 777 } }, recompensas: { gold: 321, diamantes: 650 } };
}
const ids = s => s.idle.reliquias.bolsa.map(it => it.id);

for (const [origem, destino, taxa] of [['comum', 'incomum', 20], ['incomum', 'rara', 100], ['rara', 'epica', 300]]) {
  test(`5 ${origem} → ${destino}, só cobra moedas do calabouço e conserva a peça líder mesmo na bolsa cheia`, () => {
    const s = bolsa(origem, 6);
    const selecionadas = ids(s).slice(0, 5);
    const x = fundirReliquias(s, selecionadas, { rng: () => .1 });
    assert.equal(x.ok, true);
    assert.equal(x.sucesso, true);
    assert.equal(x.reliquia.raridade, destino);
    assert.equal(x.reliquia.reforco, 0);
    assert.equal(x.reliquia.elemento, 'agua');
    assert.equal(x.reliquia.conjunto, 'cacador');
    assert.equal(x.reliquia.parte, 'coroa');
    assert.equal(x.consumidas, 5);
    assert.equal(x.moedasGastas, taxa);
    assert.equal(s.idle.calaboucos.moedas, 5500 - taxa);
    assert.equal(ids(s).length, 2);
    assert(!selecionadas.includes(x.reliquia.id));
    assert.deepEqual(s.recompensas, { gold: 321, diamantes: 650 });
    assert.equal(s.idle.reliquias.poReforco, 777);
    assert.equal(fundirReliquias(s, selecionadas).ok, false);
    assert.equal(s.idle.calaboucos.moedas, 5500 - taxa);
  });
}

test('fusão rejeita épicas, quantidade errada, IDs repetidos, raridade mista, equipada/trancada e seleção obsoleta, sem qualquer mutação', () => {
  const s = bolsa('rara', 9);
  const r = s.idle.reliquias;
  const i = ids(s);
  r.bolsa[5].raridade = 'comum';
  r.bolsa[6].trancada = true;
  r.equipadas.a = { anel: i[7] };
  const antes = structuredClone(s);
  for (const x of [i.slice(0, 4), [i[0], i[0], ...i.slice(1, 4)], [i[5], ...i.slice(0, 4)], [i[6], ...i.slice(0, 4)], [i[7], ...i.slice(0, 4)], ['sumiu', ...i.slice(0, 4)]]) {
    assert.equal(fundirReliquias(s, x, { rng: () => { throw Error('Não pode sortear material inválido'); } }).ok, false);
    assert.deepEqual(s, antes);
  }
  assert.deepEqual(candidatasFusaoReliquias(s, 'rara').map(it => it.id), [...i.slice(0, 5), i[8]]);
  const epicas = bolsa('epica', 5);
  assert.equal(fundirReliquias(epicas, ids(epicas)).ok, false);
});

test('10 lendárias: limiar de 50%, perda das dez se falhar, sem segundo pagamento com IDs antigos', () => {
  for (const [roll, venceu] of [[.499, true], [.5, false]]) {
    const s = bolsa('lendaria', 12);
    const escolhidas = ids(s).slice(0, 10);
    const restantes = ids(s).slice(10);
    const r = fundirReliquias(s, escolhidas, { rng: () => roll });
    assert.equal(r.ok, true);
    assert.equal(r.sucesso, venceu);
    assert.equal(r.consumidas, 10);
    assert.equal(r.moedasGastas, 5000);
    assert.equal(s.idle.calaboucos.moedas, 500);
    if (venceu) assert.equal(r.reliquia.raridade, 'mitica');
    else assert.equal(r.reliquia, undefined);
    assert.deepEqual(ids(s), venceu ? [...restantes, r.reliquia.id] : restantes);
    assert.equal(fundirReliquias(s, escolhidas).ok, false);
    assert.equal(s.idle.calaboucos.moedas, 500);
  }
});

test('saldo insuficiente não desconta moedas nem peças e não roda RNG', () => {
  for (const [raridade, qtd, saldo] of [['comum', 5, 19], ['lendaria', 10, 4999]]) {
    const s = bolsa(raridade, qtd);
    s.idle.calaboucos.moedas = saldo;
    const antes = structuredClone(s);
    const r = fundirReliquias(s, ids(s), { rng: () => { throw Error('Não pode sortear sem saldo'); } });
    assert.equal(r.ok, false);
    assert.match(r.motivo, /Moedas de calabouço insuficientes/);
    assert.deepEqual(s, antes);
  }
});

test('reembolsa reforço real, calcula legado e exclui peça não consumida', () => {
  const s = bolsa('comum', 6);
  s.recompensas.gold = 10000;
  const [a,b,,,,fora] = s.idle.reliquias.bolsa;
  assert.equal(reforcarReliquia(s, a.id).custo.ouro,500);
  assert.equal(reforcarReliquia(s, a.id).custo.ouro,550);
  assert.equal(a.ouroReforcoPago,1050);
  delete b.ouroReforcoPago;
  b.reforco=2;
  assert.equal(reforcarReliquia(s, fora.id).custo.ouro,500);
  const sel=ids(s).slice(0,5);
  assert.equal(ouroADevolverNaFusao(s.idle.reliquias.bolsa.slice(0,5)),2100);
  const antes=s.recompensas.gold;
  const r=fundirReliquias(s, sel, {rng:()=>.25});
  assert.equal(r.ouroDevolvido,2100);
  assert.equal(s.recompensas.gold,antes+2100);
  assert.equal(s.idle.calaboucos.moedas,5480);
  assert.equal(r.reliquia.ouroReforcoPago,0);
  assert.equal(r.reliquia.reforco,0);
  assert.equal(fundirReliquias(s, sel).ok,false);
  assert.equal(s.recompensas.gold,antes+2100);
});

test('falha mítica consome peças e moedas, mas devolve ouro do reforço', () => {
  const s=bolsa('lendaria',10);
  s.recompensas.gold=12000;
  const sel=ids(s);
  const reforco=reforcarReliquia(s,sel[0]);
  assert.equal(reforco.ok,true);
  const r=fundirReliquias(s,sel,{rng:()=>.50});
  assert.equal(r.sucesso,false);
  assert.equal(r.ouroDevolvido,reforco.custo.ouro);
  assert.equal(s.recompensas.gold,12000);
  assert.equal(s.idle.calaboucos.moedas,500);
  assert.equal(ids(s).length,0);
});

test('Fusão (N10): fundir peças limpa as referências penduradas na predefinição', () => {
  const s = bolsa('comum', 6);
  const sel = ids(s).slice(0, 5);
  const sobrevivente = ids(s)[5];
  s.idle.reliquias.predefinicoes = { f0: { padrao: { coroa: sel[0], anel: sobrevivente } } };
  const r = fundirReliquias(s, sel, { rng: () => .1 });
  assert.equal(r.ok, true);
  assert.equal(r.sucesso, true);
  assert.equal(s.idle.reliquias.predefinicoes.f0.padrao.coroa, undefined);
  assert.equal(s.idle.reliquias.predefinicoes.f0.padrao.anel, sobrevivente);
});
