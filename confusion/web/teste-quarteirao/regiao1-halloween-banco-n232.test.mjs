import assert from 'node:assert/strict';
import { listarColecaoHalloween } from './regiao1-halloween.js';
import { test } from 'node:test';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { migrarHW } from './regiao1-halloween-regras.js';

test('N232: aliases do Banco viram definitivos sem mudar tier/forma/estrelas ou IDs ativos', () => {
  const s = criarEstadoInicial();
  s.idle = {
    equipe: [{ especie: 'Sementil', uid: 'o0', tier: 4, estrelas: 5, nivel: 26, xp: 100 }],
    formacao: ['o0', null, null, null],
    banco: [
      { especie: 'Abóborgo', uid: 'o1', tier: 2, tierHW: 2, estrelas: 6, nivel: 20, xp: 700, formaFase: 2, shiny: true },
      { especie: 'Ceifalume', tier: 6, tierHW: 6, estrelas: 15, nivel: 99, xp: 543, formaFase: 5 },
      { especie: 'Sentinoite', tier: 4, tierHW: 4, estrelas: 8, nivel: 33 },
    ],
  };
  const equipeAntes = structuredClone(s.idle.equipe), bancoAntes = structuredClone(s.idle.banco);
  assert.equal(migrarHW(s), true);
  assert.deepEqual(s.idle.equipe, equipeAntes);
  assert.deepEqual(s.idle.formacao, ['o0', null, null, null]);
  assert.deepEqual(s.idle.banco, [
    { ...bancoAntes[0], especie: 'Abobrisco' },
    { ...bancoAntes[1], especie: 'Abyssar', uid: 'o2' },
    { ...bancoAntes[2], especie: 'Vitrarco', uid: 'o3' },
  ]);
  const rest = desserializarEstado(serializarEstado(s));
  assert.equal(migrarHW(rest), false);
  assert.deepEqual(rest.idle.banco, s.idle.banco);
});

test('N232: não recria IDs existentes e nova vaga da Equipe não pega UID do Banco', () => {
  const s = criarEstadoInicial();
  s.idle = { equipe: [{ especie: 'Candelúmia', tier: 2, estrelas: 1 }], banco: [{ especie: 'Almaterna', uid: 'o0' }] };
  migrarHW(s);
  assert.equal(s.idle.equipe[0].especie, 'Velalume');
  assert.equal(s.idle.equipe[0].uid, 'o1');
  assert.equal(s.idle.banco[0].especie, 'Mortálio');
  assert.equal(s.idle.banco[0].uid, 'o0');
  assert.equal(s.idle.banco[0].tier, undefined);
  assert.equal(s.idle.banco[0].estrelas, undefined);
});

test('Coleção do evento recupera o Banco sem duplicar o mesmo UID', () => {
  const a = { uid: 'a', especie: 'Abobrisco', nivel: 12, tierHW: 1 };
  const b = { ...a, uid: 'b' };
  const semId = { ...a, uid: undefined };
  const estado = {
    equipe: [a, { uid: 'regular', especie: 'Sementil' }],
    banco: [{ ...a, nivel: 3 }, b, semId, null],
  };
  const antes = structuredClone(estado);
  assert.deepEqual(listarColecaoHalloween(estado), [a, b, semId]);
  assert.deepEqual(estado, antes);
  assert.deepEqual(listarColecaoHalloween({ banco: [b] }), [b]);
  assert.deepEqual(listarColecaoHalloween({ banco: 'legado-inválido' }), []);
});
