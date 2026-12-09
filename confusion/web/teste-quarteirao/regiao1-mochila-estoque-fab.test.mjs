import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { criarEstadoInicial, desserializarEstado, serializarEstado } from './regiao1-estado.js';
import { avancarFab, fabEstado } from './regiao1-exp-regras.js';
import { FAB } from './regiao1-exp-dados.js';
import { coletarTudo, enfileirarObras, fabricarLote } from './regiao1-gestao-regras.js';
import { itensFazendaOficinaMochila } from './regiao1-mochila-estoque-fab.js';

test('Itens vê materiais de uma coleta real e consumíveis da Oficina sem alterar a carteira', () => {
  const s = criarEstadoInicial();
  s.idle = { exp: { fazenda: true, oficina: true } };
  const fab = fabEstado(s);
  const t = Date.UTC(2026, 11, 9);
  fab.materiais.fibra = 20;
  assert.equal(enfileirarObras(fab, FAB, ['cur'], t).entraram.length, 1);
  avancarFab(s, t + 30_000);
  avancarFab(s, t + 30_000 + 3_600_000);
  assert.equal(coletarTudo(fab, FAB, t + 30_000 + 3_600_000).recebido.leite, 12);
  const tProducao = t + 30_000 + 3_600_000;
  assert.equal(fabricarLote(fab, FAB, 'tonico', 1, tProducao).ok, true);
  avancarFab(s, tProducao + 20_000);
  const carregado = desserializarEstado(serializarEstado(s));
  const antes = structuredClone(carregado);
  const listados = itensFazendaOficinaMochila(carregado);
  assert.deepEqual(listados.map(x => [x.nome, x.cat, x.qtd]), [
    ['Fibra', 'Material', 12],
    ['Leite', 'Material', 11],
    ['Tônico de Lucidez', 'Oficina', 1],
  ]);
  assert.match(listados[2].ic, /\/tonico\.webp$/);
  assert.deepEqual(carregado, antes);
});

test('Itens não soma a réplica legada e conserva visualização antiga se não há estoque canônico', () => {
  const s = { idle: { estrategia: { fab: { materiais: { madeira: 8, fibra: 30 }, gestao: { itens: { tonico: 9 } } } } } };
  assert.deepEqual(itensFazendaOficinaMochila(s).map(x => x.qtd), [8, 30, 9]);
  s.idle.exp = { fab: { materiais: { fibra: 5 }, gestao: { itens: { tonico: 1 } } } };
  assert.deepEqual(itensFazendaOficinaMochila(s).map(x => [x.nome, x.qtd]), [['Fibra', 5], ['Tônico de Lucidez', 1]]);
});

test('abrir a categoria Itens da Mochila atualiza o estoque após uma coleta', () => {
  const tela = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
  assert.match(tela, /if \(mochilaCat === 'itens'\) renderItensMochila\(ctx\.getSave\(\)\)/);
  assert.match(tela, /listaItens = \[\.\.\.tickets, \.\.\.itensFazendaOficinaMochila\(save\), \.\.\.pocoes\]/);
});
