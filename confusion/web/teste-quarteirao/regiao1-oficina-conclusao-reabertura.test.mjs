import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarEstadoInicial, serializarEstado, desserializarEstado } from './regiao1-estado.js';
import { FAB } from './regiao1-exp-dados.js';
import * as R from './regiao1-exp-regras.js';
import { fabricarLote } from './regiao1-gestao-regras.js';

const texto = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
const corpoProcessar = texto.split('    const ev = R.avancarFab(save());')[1].split('    return ev;')[0];
const processar = new Function('R', 'save', 'FAB', 'resumosOficina', 'salvar', 'mostrarToast', 'avisar', 'const ev = R.avancarFab(save());' + corpoProcessar + 'return ev;');
test('Fazenda consumir o evento da Oficina antes do relógio não perde o recibo nem paga duas vezes', () => {
  const s = criarEstadoInicial();
  const t0 = 2_000_000_000_000;
  R.liberarFazenda(s, t0);
  Object.assign(R.fabEstado(s).materiais, { fibra: 4, leite: 2 });
  assert.ok(fabricarLote(R.fabEstado(s), FAB, 'tonico', 2, t0).ok);
  let ativo = s;
  const relogio = { avancarFab: s => R.avancarFab(s, t0 + 40_000) };
  const recibos = new WeakMap([[s, { t: 'Fabricação', p: ['lote na fila'] }]]);
  let persistido;
  const executar = (avisar) => processar(relogio, () => ativo, FAB, recibos,
    () => { persistido = serializarEstado(ativo); }, () => assert.fail('Toque na Fazenda é silencioso'), avisar);
  assert.equal(executar(false).fabricados.length, 1);
  assert.deepEqual(recibos.get(s), { t: 'Fabricação concluída', p: ['2× Tônico de Lucidez'] });
  assert.equal(executar(true).fabricados.length, 0);
  assert.equal(R.fabEstado(s).gestao.itens.tonico, 2);
  ativo = desserializarEstado(persistido);
  assert.equal(executar(true).fabricados.length, 0);
  assert.equal(R.fabEstado(ativo).gestao.itens.tonico, 2);
});

test('término do lote preserva o controle da Oficina quando existe e usa o recibo só se sumir', () => {
  const inicio = texto.indexOf('if (aba === 2 && (eventos.fabricados.length || eventos.pocoesMovidas))');
  const trecho = texto.slice(inicio, texto.indexOf('} else if (aba === 2)', inicio));
  const rodar = new Function('aba', 'eventos', '$', 'document', 'modal', 'render', trecho + '}');
  const foco = [];
  const atual = {hasAttribute: k => k === 'data-fabricar', getAttribute: () => '1'};
  const novo = {getAttribute: () => '1', focus: op => foco.push(['fabricar', op])};
  const recibo = {focus: op => foco.push(['recibo', op])};
  const corpo = {scrollTop: 123};
  let renderizacoes = 0;
  function rodada(aba, interno, controle) {
    rodar(aba, {fabricados:[{}]}, () => corpo, {activeElement:atual}, {
      contains: () => interno, querySelectorAll: () => controle ? [novo] : [], querySelector: () => recibo,
    }, () => { renderizacoes++; corpo.scrollTop = 0; });
  }
  rodada(1, true, false);
  assert.equal(renderizacoes, 0, 'clique rápido para outra aba não renderiza a Oficina');
  rodada(2, false, false);
  assert.deepEqual(foco, [], 'não toma o foco fora da Oficina');
  rodada(2, true, true);
  rodada(2, true, false);
  assert.deepEqual(foco, [['fabricar',{preventScroll:true}], ['recibo',{preventScroll:true}]]);
  assert.equal(corpo.scrollTop, 123);
});
