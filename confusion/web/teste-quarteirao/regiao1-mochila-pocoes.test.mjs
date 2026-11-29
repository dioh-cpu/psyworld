import test from 'node:test';
import assert from 'node:assert/strict';
import { itensPocoesXpParaMochila } from './regiao1-ui-idle.js';

test('Mochila separa visualmente XP do Domador e XP de Onírico sem duplicar estoque antigo', () => {
  const save = { idle: { hw: { pocoes: { pocao_xp_p: 2, pocao_xp_m: 1, pocao_xp_g: 3 } } } };
  const antes = structuredClone(save);
  const itens = itensPocoesXpParaMochila(save.idle.hw.pocoes);

  assert.equal(itens.length, 6);
  assert.deepEqual(itens.map((it) => it.alvo), ['domador', 'onirico', 'domador', 'onirico', 'domador', 'onirico']);
  for (const [id, saldo] of Object.entries(save.idle.hw.pocoes)) {
    const linhas = itens.filter((it) => it.id === id);
    assert.equal(linhas.length, 2);
    assert.deepEqual(linhas.map((it) => it.qtd), [saldo, saldo]);
    assert.equal(linhas[0].ic, `../../../assets/confusion/interface/eventos/halloween/itens/${id}.webp`);
    assert.notEqual(linhas[0].icAlvo, linhas[1].icAlvo);
  }
  assert.deepEqual(save, antes, 'a projeção da mochila não muda nem migra o save legado');
});

test('Mochila ignora saldos inválidos ou zerados sem criar campos no save', () => {
  const legado = { pocao_xp_p: 0, pocao_xp_m: -2, pocao_xp_g: 'inválido' };
  const antes = structuredClone(legado);
  assert.deepEqual(itensPocoesXpParaMochila(legado), []);
  assert.deepEqual(legado, antes);
});
