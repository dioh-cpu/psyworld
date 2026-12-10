import assert from 'node:assert/strict';
import { test } from 'node:test';
import { focarRetornoResultadoHunt } from './regiao1-idle-hunts-ui.js';

test('retorno seleciona a ação da Hunt, com fallback ao filtro e respeito à Config sobreposta', () => {
  let foco = null;
  const botao = (nome, dataset = {}) => ({ dataset, getClientRects: () => [1], focus: () => { foco = nome; }, addEventListener() {} });
  const reiniciar = botao('1', { ihIniciar: 'hunt', ihOnda: '1' });
  const checkpoint = botao('11', { ihIniciar: 'hunt', ihOnda: '11' });
  const filtro = botao('filtro');
  const modal = {
    classList: { contains: k => k === 'aberto' },
    getClientRects: () => [1],
    style: { zIndex: '46' },
    querySelectorAll: () => [reiniciar, checkpoint],
    querySelector: s => s.includes('data-ih-el') ? filtro : null,
  };
  const config = { getClientRects: () => [1], style: { zIndex: '44' } };
  const documento = { querySelector: s => s.includes('modal-config') ? config : null };
  focarRetornoResultadoHunt(modal, 'hunt', 11, documento);
  assert.equal(foco, '11');
  focarRetornoResultadoHunt(modal, 'hunt', 21, documento);
  assert.equal(foco, '1');
  focarRetornoResultadoHunt(modal, 'outra', 11, documento);
  assert.equal(foco, 'filtro');
  config.style.zIndex = '48';
  focarRetornoResultadoHunt(modal, 'hunt', 11, documento);
  assert.equal(foco, 'filtro');
});

test('Tab da última ação refoca o filtro, sem interceptar Shift+Tab', (t) => {
  let foco = '', tab, prevencoes = 0;
  const noAnterior = globalThis.Node;
  globalThis.Node = { DOCUMENT_POSITION_FOLLOWING: 4 };
  t.after(() => { if (noAnterior === undefined) delete globalThis.Node; else globalThis.Node = noAnterior; });
  const fim = {
    dataset: { ihIniciar: 'hunt', ihOnda: '1' }, tabIndex: 0,
    getClientRects: () => [1], compareDocumentPosition: () => 0,
    focus: () => { foco = 'hunt'; },
    addEventListener(tipo, funcao) { if (tipo === 'keydown') tab = funcao; },
  };
  const filtro = { focus: () => { foco = 'filtro'; } };
  const modal = {
    classList: { contains: () => true }, getClientRects: () => [1],
    querySelectorAll: () => [fim], querySelector: () => filtro,
  };
  focarRetornoResultadoHunt(modal, 'hunt', 1, { querySelector: () => null });
  assert.equal(foco, 'hunt');
  const evento = { key: 'Tab', preventDefault: () => { prevencoes++; } };
  tab({ ...evento, shiftKey: true });
  assert.equal(foco, 'hunt');
  tab(evento);
  assert.equal(foco, 'filtro');
  assert.equal(prevencoes, 1);
});
