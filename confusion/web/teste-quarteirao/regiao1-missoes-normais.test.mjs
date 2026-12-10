import test from 'node:test';
import assert from 'node:assert/strict';
import { planoMissoesNormais, renderizarMissoesNormais, mostrarSelecaoMissoesNormais } from './regiao1-missoes-normais-ui.js';

test('guia lê saves antigos sem adicionar estado nem mexer nos prêmios', () => {
  const save = { idle: { campanhaMini: { fases: { '1-1': { vencida: true, estrelas: 2 } } } }, recompensas: { diamantes: 9 } };
  const antes = structuredClone(save);
  const p = planoMissoesNormais(save);
  assert.equal(p.proxima.id, '1-2');
  assert.equal(p.fase.id, '1-2');
  assert.equal(p.caps.length, 12);
  assert.equal(p.fases.length, 10);
  assert.match(renderizarMissoesNormais(save), /Vencer a fase 1-2/);
  assert.deepEqual(save, antes);
});

test('ao concluir um capítulo aponta à próxima fase sem dar a oculta como obrigatória', () => {
  const fases = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`1-${i + 1}`, { vencida: true, estrelas: 3 }]));
  const save = { idle: { campanhaMini: { fases, primeiraVitoriaPagas: { '1-3': true }, capitulosConcluidos: { 1: true } } } };
  const p = planoMissoesNormais(save, { capitulo: 1, fase: '1-3' });
  assert.equal(p.proxima.id, '2-1');
  assert.equal(p.fase.id, '1-3');
  assert.equal(p.premioRecebido, true);
  assert.equal(p.fases.length, 11);
  assert.match(renderizarMissoesNormais(save, { capitulo: 1, fase: '1-3' }), /Recompensa base da primeira vitória · recebida/);
});

test('fases bloqueadas podem ser consultadas, mas não têm botão para burlar o mapa', () => {
  const save = {};
  const p = planoMissoesNormais(save, { capitulo: 2, fase: '2-3' });
  assert.equal(p.fase.id, '2-3');
  assert.equal(p.fase.desbloqueada, false);
  const html = renderizarMissoesNormais(save, { capitulo: 2, fase: '2-3' });
  assert.match(html, /Conclua o Capítulo 1/);
  assert.match(html, / data-mis-normal-ir="1-1"/);
  assert.doesNotMatch(html, / data-mis-normal-ir="2-3"/);
  assert.deepEqual(save, {});
});

test('mostra a fase ativa dentro da lista sem rolar o modal ou mover o foco', () => {
  let posicao = { top: 450, bottom: 494 };
  const fase = { getBoundingClientRect: () => posicao };
  const lista = { scrollTop: 0, clientTop: 1, clientHeight: 145, getBoundingClientRect: () => ({ top: 100 }), querySelector: () => fase };
  const modal = { querySelector: () => lista };
  mostrarSelecaoMissoesNormais(modal);
  assert.equal(lista.scrollTop, 248);
  posicao = { top: 150, bottom: 194 };
  mostrarSelecaoMissoesNormais(modal);
  assert.equal(lista.scrollTop, 248);
  posicao = { top: 80, bottom: 124 };
  mostrarSelecaoMissoesNormais(modal);
  assert.equal(lista.scrollTop, 227);
});
