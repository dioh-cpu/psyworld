import test from 'node:test';
import assert from 'node:assert/strict';
import { previaLoteReforcoNaMini } from './regiao1-fusao-reliquias-ui.js';
import { previaEquipamentoMini } from './regiao1-ficha-equip-mini.js';
import { planoReforco, reforcarReliquiaLote } from './regiao1-reforco-lote.js';
import { concederReliquia, equiparReliquia } from './regiao1-reliquias-regras.js';

const montar = (nivel, gold = 100000) => {
  const membro = { uid: 'ini0', especie: 'Sementil', elemento: 'planta', formaFase: 1, tier: 4, nivel, estrelas: 1 };
  const save = { idle: { equipe: [membro] }, recompensas: { gold, diamantes: 123 } };
  const { reliquia } = concederReliquia(save, { parte: 'coroa', principalAttr: 'vida_flat', conjunto: 'vigor', elemento: 'planta', raridade: 'incomum', rng: () => 0 });
  assert.ok(equiparReliquia(save, membro.uid, reliquia.id).ok);
  return { save, membro, id: reliquia.id };
};

test('prevê quando a Coroa sobe sem aumentar o HP real no nível 22', () => {
  const { save, membro, id } = montar(22);
  const plano = planoReforco(save, id, 5);
  const original = structuredClone(save);
  assert.equal(previaLoteReforcoNaMini(save, membro, id, plano).hp, 0);
  assert.deepEqual(save, original);
});

test('cada lote prevê os atributos após o reforço real, inclusive sem saldo para comprá-lo', () => {
  const { save, membro, id } = montar(100, 0);
  const original = structuredClone(save);
  const antes = previaEquipamentoMini(save, membro);
  for (const qtd of [1, 5, 10]) {
    const plano = planoReforco(save, id, qtd);
    assert.equal(plano.ok, false);
    const previsto = previaLoteReforcoNaMini(save, membro, id, plano);
    const copia = structuredClone(save);
    copia.recompensas.gold = plano.ouro;
    assert.ok(reforcarReliquiaLote(copia, id, qtd).ok);
    const depois = previaEquipamentoMini(copia, membro);
    assert.deepEqual(previsto, Object.fromEntries(['hp','atk','def'].map(k => [k, depois[k].total - antes[k].total])));
    if (qtd === 10) assert.ok(previsto.hp > 0);
  }
  assert.deepEqual(save, original);
});

test('sem peça equipada ou lote acima do teto não apresenta ganho enganoso', () => {
  const { save, membro, id } = montar(22);
  assert.equal(previaLoteReforcoNaMini(save, membro, id, { qtd: 10 }), null);
  save.idle.reliquias.equipadas[membro.uid] = {};
  assert.equal(previaLoteReforcoNaMini(save, membro, id, planoReforco(save, id, 1)), null);
});
