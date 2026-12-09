import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { criarEstadoInicial, desserializarEstado, serializarEstado } from './regiao1-estado.js';
import { caixaMateriaisLojaDisponivel, comprarLoja, hwDe } from './regiao1-halloween-regras.js';

const comprar = (save, confirmado = true) => comprarLoja(save, 'materiais', undefined, { confirmado });
function novo() {
  const save = criarEstadoInicial();
  hwDe(save).doces = 10;
  return save;
}

test('N53: sem estoque legado, caixa indisponível na prévia e na compra; não cobra nem registra recibo', () => {
  const s = novo();
  for (const estrategia of [undefined, {}, { r1: {} }, { r1: { materiais: [] } }, { r1: { materiais: { madeira: 'corrompida' } } },
    { r1: { materiais: Object.freeze({ madeira: 1, pedra: 2 }) } }]) {
    if (estrategia === undefined) delete s.idle.estrategia;
    else s.idle.estrategia = estrategia;
    assert.equal(caixaMateriaisLojaDisponivel(s), false);
    assert.equal(comprar(s, false).precisaConfirmar, undefined);
    assert.equal(comprar(s).indisponivel, true);
    assert.equal(hwDe(s).doces, 10);
    assert.equal(hwDe(s).loja.materiais, undefined);
    assert.equal(s.idle.estrategia, estrategia);
  }
});

test('N53: com estoque anterior, cada compra confirmada mantém o custo e entrega 20 madeira e 20 pedra', () => {
  const s = novo();
  s.idle.estrategia = { r1: { materiais: { madeira: 7, pedra: 9, outro: 4 } } };
  assert.equal(caixaMateriaisLojaDisponivel(s), true);
  assert.match(comprar(s, false).motivo, /2🍬/);
  assert.equal(hwDe(s).doces, 10);
  assert.equal(comprar(s).ok, true);
  const r = desserializarEstado(serializarEstado(s));
  assert.deepEqual(r.idle.estrategia.r1.materiais, { madeira: 27, pedra: 29, outro: 4 });
  assert.equal(hwDe(r).doces, 8);
  assert.equal(hwDe(r).loja.materiais, 1);
  assert.equal(comprar(r).ok, true);
  assert.deepEqual(r.idle.estrategia.r1.materiais, { madeira: 47, pedra: 49, outro: 4 });
});

test('N53: loja usa a mesma validação do estoque e informa indisponibilidade', () => {
  const ui = readFileSync(new URL('./regiao1-halloween.js', import.meta.url), 'utf8');
  assert.match(ui, /!H\.caixaMateriaisLojaDisponivel\(save\(\)\)/);
  assert.match(ui, /!semEstoque && !esgotado && saldo >= it\.custo \? '' : 'disabled'/);
  assert.match(ui, /data-hw-estoque-legado>\$\{esc\(H\.MOTIVO_CAIXA_MATERIAIS_HW\)\}/);
});
