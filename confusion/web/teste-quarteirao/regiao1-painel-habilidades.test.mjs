import test from 'node:test';
import assert from 'node:assert/strict';
import { cartaPertenceAoAtor, estadoPainelHabilidades } from './regiao1-batalha-tela.js';

const a = (id, especie, hp = 30) => ({ id, especie, hp, lado: 'a' });
const chefe = { id: 'i0', especie: 'Chefe do Vale', hp: 200, lado: 'i' };

test('Mini: escolhe o último aliado vivo durante o turno do chefe, sem depender do HUD ou Auto', () => {
  const primeiro = a('a0', 'Sementil');
  const ultimo = a('a1', 'Gotalume');
  for (const auto of [true, false]) {
    const estado = estadoPainelHabilidades(chefe, [primeiro, ultimo], ultimo, { campanhaMini: true, auto });
    assert.deepEqual(estado, { dono: ultimo, controlador: ultimo, manual: false });
  }
  const morto = { ...ultimo, hp: 0 };
  const alternativa = estadoPainelHabilidades(chefe, [primeiro, morto], ultimo, { campanhaMini: true });
  assert.deepEqual(alternativa, { dono: primeiro, controlador: primeiro, manual: false });
  assert.deepEqual(estadoPainelHabilidades(chefe, [morto], ultimo, { campanhaMini: true }), {
    dono: null, controlador: null, manual: false,
  });
});

test('Mini: controle de cartas é do aliado no turno manual; fora da Mini o retrato de turno segue igual', () => {
  const sementil = a('a0', 'Sementil');
  assert.deepEqual(estadoPainelHabilidades(sementil, [sementil], null, { campanhaMini: true, auto: false }), {
    dono: sementil, controlador: sementil, manual: true,
  });
  assert.deepEqual(estadoPainelHabilidades(sementil, [sementil], null, { campanhaMini: true, auto: true }), {
    dono: sementil, controlador: sementil, manual: false,
  });
  assert.deepEqual(estadoPainelHabilidades(chefe, [sementil], sementil, { campanhaMini: false }), {
    dono: chefe, controlador: null, manual: false,
  });
});


test('N354: após trocar de aliado, um clique na carta anterior não é válido', () => {
  const primeiro = a('a0', 'Sementil');
  const segundo = a('a1', 'Gotalume');
  const painelAnterior = { dataset: { dono: primeiro.id } };
  assert.equal(cartaPertenceAoAtor(painelAnterior, primeiro), true);
  assert.equal(cartaPertenceAoAtor(painelAnterior, segundo), false);
  assert.equal(cartaPertenceAoAtor({ dataset: { dono: segundo.id } }, segundo), true);
});

test('Mini mostra o próximo aliado, mas aguarda ação/onda antes de habilitar comandos', () => {
  const agora = { id: 'a1', lado: 'a', hp: 45 };
  const anterior = { id: 'a0', lado: 'a', hp: 30 };
  const aliados = [anterior, agora];
  const durante = estadoPainelHabilidades(agora, aliados, anterior, { campanhaMini: true, auto: false, bloqueioAnimacao: true });
  assert.equal(durante.controlador, agora);
  assert.equal(durante.dono, agora);
  assert.equal(durante.manual, false);
  assert.equal(estadoPainelHabilidades(agora, aliados, anterior, { campanhaMini: true, auto: false }).manual, true);
  assert.equal(estadoPainelHabilidades(agora, aliados, anterior, { campanhaMini: true, auto: true }).manual, false);
  assert.equal(estadoPainelHabilidades(agora, aliados, anterior, { bloqueioAnimacao: true }).manual, true);
});
