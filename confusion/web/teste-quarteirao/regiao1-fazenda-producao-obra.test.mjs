import test from 'node:test';
import assert from 'node:assert/strict';
import { FAB } from './regiao1-exp-dados.js';
import { avancar, coletarTudo, configurarTaxaProducaoFazenda, enfileirarObras, HORA, marcarPeriodoComoLiquidado, prontoParaColetar } from './regiao1-gestao-regras.js';

const inicio = 2_000_000_000_000;
function curral({ nivel = 0, leite = 0 } = {}) {
  const s = { materiais: { fibra: 20, leite }, estruturas: nivel ? { cur: { tipo: 'curral', nivel } } : {} };
  configurarTaxaProducaoFazenda(s, 1);
  avancar(s, FAB, inicio);
  const { entraram } = enfileirarObras(s, FAB, ['cur'], inicio);
  assert.equal(entraram.length, 1);
  return [s, entraram[0].fimEm];
}

test('Fazenda: retorno depois de melhoria contabiliza o nível novo a partir do fim da obra', () => {
  const [s, fim] = curral({ nivel: 1 });
  const retorno = fim + HORA;
  assert.equal(avancar(s, FAB, retorno).concluidas.length, 1);
  assert.equal(prontoParaColetar(s, FAB).cur.qtd, 24);
  assert.equal(coletarTudo(s, FAB, retorno).recebido.leite, 24);
  assert.deepEqual(coletarTudo(s, FAB, retorno).recebido, {});
});

test('Fazenda: posto novo produz desde o fim da obra e preserva pendente com estoque cheio', () => {
  const [s, fim] = curral({ leite: 99 });
  const retorno = fim + HORA;
  const recibo = coletarTudo(s, FAB, retorno);
  assert.deepEqual(recibo.recebido, { leite: 1 });
  assert.deepEqual(recibo.pendente, { leite: 11 });
  assert.deepEqual(coletarTudo(s, FAB, retorno).recebido, {});
});

test('Fazenda: melhoria durante período liquidado não paga produção retroativa', () => {
  const [s, fim] = curral({ nivel: 1 });
  const retorno = fim + HORA;
  marcarPeriodoComoLiquidado(s, FAB, inicio, retorno);
  assert.equal(avancar(s, FAB, retorno).concluidas.length, 1);
  assert.deepEqual(prontoParaColetar(s, FAB), {});
  assert.equal(coletarTudo(s, FAB, retorno + HORA).recebido.leite, 24);
});

test('Fazenda: posto novo também pula o intervalo já pago pelo offline', () => {
  const [s, fim] = curral();
  const retorno = fim + HORA;
  marcarPeriodoComoLiquidado(s, FAB, inicio, retorno);
  assert.equal(avancar(s, FAB, retorno).concluidas.length, 1);
  assert.deepEqual(prontoParaColetar(s, FAB), {});
  assert.equal(coletarTudo(s, FAB, retorno + HORA).recebido.leite, 12);
});
