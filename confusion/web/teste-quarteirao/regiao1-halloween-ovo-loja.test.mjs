import test from 'node:test';
import assert from 'node:assert/strict';
import { comprarLoja, ehHW, hwDe, migrarHW } from './regiao1-halloween-regras.js';
import { EDICAO } from './regiao1-halloween-dados.js';
import { chocarPrimeiroOvo } from './regiao1-idle.js';
import { criarEstadoInicial, desserializarEstado, serializarEstado } from './regiao1-estado.js';

const novo = (doces = 3000) => {
  const save = criarEstadoInicial();
  hwDe(save).doces = doces;
  return save;
};

test('ovos comprados usam a fila da Mochila e chocam espécies sazonais do tier cadastrado', () => {
  const save = novo();
  for (const [tier, especie] of [[1, 'Abobrisco'], [2, 'Velalume'], [4, 'Vitrarco'], [5, 'Abyssar']]) {
    assert.equal(comprarLoja(save, `ovo_t${tier}`, {}, { agoraMs: 123, confirmado: true }).ok, true);
    const r = chocarPrimeiroOvo(save);
    assert.equal(r.ok, true);
    assert.equal(r.ovo.obtidoEm, 123);
    assert.equal(r.onirico.especie, especie);
    assert.equal(r.onirico.tier, tier);
    assert.equal(r.onirico.tierHW, tier);
    assert.equal(r.onirico.evento, EDICAO.id);
    assert.equal(r.onirico.origem, 'loja-torre-halloween');
    assert.equal(r.onirico.cadencia, 'sazonal');
    assert.equal(ehHW(r.onirico), true);
  }
  assert.equal(save.idle.hw.doces, 0);
  assert.equal(chocarPrimeiroOvo(save).ok, false);
  assert.equal(save.idle.hw.ovos, undefined);
});

test('saldo insuficiente e limite de compra continuam sem prêmio ou nova cobrança', () => {
  const save = novo(2000);
  assert.equal(comprarLoja(save, 'ovo_t5', {}, { confirmado: true }).ok, true);
  assert.equal(comprarLoja(save, 'ovo_t5', {}, { confirmado: true }).limiteConta, true);
  assert.equal(comprarLoja(save, 'ovo_t4', {}, { confirmado: true }).ok, false);
  assert.equal(save.idle.hw.doces, 400);
  assert.equal(save.idle.hw.loja.ovo_t5, 1);
  assert.equal(save.idle.mochila.ovos.length, 1);
});

test('legado: converte só ovos pendentes comprovados e não duplica após recarregar ou chocar', () => {
  const save = novo(15);
  save.idle.hw.ovos = { ovo_t1: 2, ovo_t4: 2, ovo_t5: 1, desconhecido: 2 };
  save.idle.hw.loja = { ovo_t1: 2, ovo_t4: 1, desconhecido: 2 };
  save.idle.mochila = { ovos: [{ especie: 'Solarin', origem: 'outro-evento', tier: 2 }] };
  const recarregar = (s) => desserializarEstado(serializarEstado(s));
  let loaded = recarregar(save);
  assert.equal(migrarHW(loaded), true);
  migrarHW(loaded);
  assert.deepEqual(loaded.idle.mochila.ovos.map((o) => o.especie), ['Solarin', 'Abobrisco', 'Abobrisco']);
  assert.equal(loaded.idle.hw.ovos.ovo_t1, undefined);
  assert.equal(loaded.idle.hw.ovos.ovo_t4, 2);
  assert.equal(loaded.idle.hw.ovos.ovo_t5, 1);
  assert.equal(loaded.idle.hw.ovos.desconhecido, 2);
  assert.equal(loaded.idle.hw.loja.ovo_t1, 2);
  assert.equal(loaded.idle.hw.doces, 15);
  assert.equal(chocarPrimeiroOvo(loaded).onirico.tierHW, undefined);
  assert.equal(chocarPrimeiroOvo(loaded).onirico.tierHW, 1);
  assert.equal(chocarPrimeiroOvo(loaded).onirico.tierHW, 1);
  loaded = recarregar(loaded);
  migrarHW(loaded);
  assert.equal(chocarPrimeiroOvo(loaded).ok, false);
  assert.equal(loaded.idle.equipe.filter((m) => m.especie === 'Abobrisco').length, 2);
});
