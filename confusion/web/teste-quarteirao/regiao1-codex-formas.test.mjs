import test from 'node:test';
import assert from 'node:assert/strict';
import { entradasCodex, filtrarEntradasCodex, formasHalloweenCodex } from './regiao1-codex-ui.js';
import { LINHAGENS_HW } from './regiao1-halloween-dados.js';
import { bonusCodex } from './regiao1-idle.js';

const data = new Date(2026, 11, 2);
test('só as quatro linhagens de Halloween com três artes oficiais recebem seletor', () => {
  const variantes = entradasCodex({}, data).filter((e) => e.formas.length);
  assert.deepEqual(variantes.map((e) => e.nome), ['Abobrisco', 'Mortálio', 'Velalume', 'Vitrarco']);
  for (const { nome, formas } of variantes) {
    assert.deepEqual(formas.map((f) => f.arte), LINHAGENS_HW.find((e) => e.especie === nome).arte);
    assert.equal(new Set(formas.map((f) => f.arte)).size, 3);
    assert.deepEqual(formas.map((f) => f.faixa), ['T1–T2', 'T3–T4', 'T5']);
  }
  assert.deepEqual(formasHalloweenCodex('Abyssar'), []);
  assert.deepEqual(formasHalloweenCodex('Velalume').map((f) => f.nome), ['Velalume', 'Velabrasa', 'Velafantasma']);
});
test('nome de forma é alias de busca, não espécie nova nem descoberta nova', () => {
  const idle = {
    equipe: [{ especie: 'Abobrisco', tierHW: 5 }],
    codex: { especies: { Abobrisco: { visto:true, capturas:1 } }, areasVisitadas:{}, bosses:{} },
  };
  const antes = structuredClone(idle);
  const bonusAntes = bonusCodex(idle);
  const entradas = entradasCodex(idle, data);
  for (const [busca, especie] of [
    ['ABOBRUXO', 'Abobrisco'], ['Abobralto', 'Abobrisco'],
    ['velabrasa', 'Velalume'], ['velafantasma', 'Velalume'],
    ['mortereo', 'Mortálio'], ['mortuario', 'Mortálio'],
    ['Vitraguarda', 'Vitrarco'], ['vitrabastiao', 'Vitrarco'],
  ]) {
    const r = filtrarEntradasCodex(entradas, { busca });
    assert.equal(r.length, 1, busca);
    assert.equal(r[0].nome, especie);
    assert.equal(entradas.filter((e) => e.nome === especie).length, 1);
  }
  const obtidos = filtrarEntradasCodex(entradas, { busca:'abobralto', estado: 'obtido', elemento: 'planta' });
  assert.equal(obtidos.length, 1);
  assert.equal(obtidos[0].formaPreferida, 2);
  assert.deepEqual(filtrarEntradasCodex(entradas, { busca:'abobralto', estado: 'desconhecido' }), []);
  assert.deepEqual(idle, antes);
  assert.deepEqual(bonusCodex(idle), bonusAntes);
});

test('Filtros do Códex preservam Formas abertas, fechadas e temporariamente ocultas', async () => {
  const { guardarEstadoDasFormas } = await import('./regiao1-codex-ui.js');
  const estado = new Map([['Ausente pelo filtro', true], ['Abobrisco', false]]);
  const painel = (nome, open) => ({ open, closest: () => ({ dataset: { cxNome: nome } }) });
  guardarEstadoDasFormas({ querySelectorAll: () => [painel('Abobrisco', true), painel('Velalume', false)] }, estado);
  assert.deepEqual([...estado], [['Ausente pelo filtro', true], ['Abobrisco', true], ['Velalume', false]]);
  guardarEstadoDasFormas({ querySelectorAll: () => [painel('Abobrisco', false)] }, estado);
  assert.equal(estado.get('Abobrisco'), false, 'respeita fechamento manual antes do próximo filtro');
});

test('filtros guardam Ficha e Formas independentemente, inclusive de espécie ocultada', async () => {
  const { guardarEstadoDasFormas } = await import('./regiao1-codex-ui.js');
  const formas = new Map([['Mortálio', true]]);
  const fichas = new Map([['Mortálio', false]]);
  const painel = (nome, open) => ({ open, closest: () => ({ dataset: { cxNome: nome } }) });
  const grade = {
    querySelectorAll(seletor) {
      if (seletor === '[data-cx-formas]') return [painel('Velalume', true)];
      assert.equal(seletor, '[data-cx-ficha]');
      return [painel('Velalume', false), painel('Sementil', true)];
    },
  };
  guardarEstadoDasFormas(grade, formas, fichas);
  assert.deepEqual([...formas], [['Mortálio', true], ['Velalume', true]]);
  assert.deepEqual([...fichas], [['Mortálio', false], ['Velalume', false], ['Sementil', true]]);
  guardarEstadoDasFormas({ querySelectorAll: () => [] }, formas, fichas);
  assert.equal(fichas.get('Sementil'), true);
});
