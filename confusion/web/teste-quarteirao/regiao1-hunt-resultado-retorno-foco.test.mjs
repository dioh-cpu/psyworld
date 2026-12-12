import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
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

test('lista de caçadas volta ao início só ao trocar capítulo ou elemento', () => {
  const fonte = readFileSync(new URL('./regiao1-idle-hunts-ui.js', import.meta.url), 'utf8');
  const i = fonte.indexOf('  function render()');
  const fim = fonte.indexOf('  async function iniciarHunt', i);
  assert.ok(i >= 0 && fim > i);
  const trilha = { scrollLeft: 35, querySelectorAll: () => [] };
  const lista = { scrollTop: 180 };
  const corpo = {
    dataset: { cap: '2', elemento: 'voador' },
    querySelectorAll: () => [],
    querySelector: sel => ({ '.ih-fases': lista, '.ih-els': trilha, '.ih-info': {} })[sel],
  };
  const render = runInNewContext(`(capAtual, elAtual) => { ${fonte.slice(i, fim)}; render() }`, {
    modal: { querySelector: () => corpo }, getSave: () => ({}),
    garantirElementoDoCap: () => [], listarHuntsDoCapitulo: () => [],
    capitulosLiberadosMini: () => [], esc: x => x,
    atualizarTrecho(no, html) { no.innerHTML = html; },
  });
  render(2, 'voador');
  assert.equal(lista.scrollTop, 180);
  render(2, 'fogo');
  assert.equal(lista.scrollTop, 0);
  assert.equal(trilha.scrollLeft, 35);
  lista.scrollTop = 240;
  render(2, 'fogo');
  assert.equal(lista.scrollTop, 240);
  render(3, 'fogo');
  assert.equal(lista.scrollTop, 0);
  assert.equal(trilha.scrollLeft, 0);
  assert.equal(corpo.dataset.elemento, 'fogo');
});
test('recarregar com Hunt minimizada não impede o Refúgio, sem liberar outros painéis', () => {
  const fonte = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  const i = fonte.indexOf('    const refugioComHuntMinimizada');
  const fim = fonte.indexOf("    if (p === 'campanhaMini'", i);
  assert.ok(i >= 0 && fim > i);
  const permite = runInNewContext(`(p, ativa, minimizada, visivel, bloqueada) => {
    const tela = { minimizada: () => minimizada, aberta: () => visivel };
    const window = { regiaoIdleHunts: { emAndamento: () => ativa } };
    const batalhaBloqueando = () => bloqueada;
    ${fonte.slice(i, fim)}
    return true;
  }`);
  assert.equal(permite('descanso', true, true, false, true), true);
  assert.equal(permite('descanso', false, true, false, true), undefined);
  assert.equal(permite('descanso', true, false, true, true), undefined);
  assert.equal(permite('equipe', true, true, false, true), undefined);
  assert.equal(permite('descanso', false, false, false, false), true);
});

test('resultado repete e refoca o checkpoint atual, preservando partida iniciada da onda 1', () => {
  const fonte = readFileSync(new URL('./regiao1-idle-hunts-ui.js', import.meta.url), 'utf8');
  const inicio = fonte.indexOf('const ondaRepetir =');
  const fim = fonte.indexOf('\n      },\n', inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  for (const [partida, atual, esperado] of [[1, 21, 1], [11, 11, 11], [11, 21, 21]]) {
    const acoes = [];
    runInNewContext(fonte.slice(inicio, fim), {
      s: { inicio: partida, ondasVencidas: 10, ciclosConcluidos: 1, premios: {} },
      hunt: { id: 'hunt', nome: 'Terra', capitulo: 1, elemento: 'terra' },
      save: {}, progressoHuntIdle: () => ({ inicio: atual }),
      estado: 'Encerrada', motivo: 'fuga', xpTotal: 0, xpParticipantes: [], estatisticas: [], estatisticasInimigos: [],
      premiosVisiveisCampanhaMini: () => ({}), modal: {}, abrir() {},
      mostrarResultadoBatalha(op) { op.onRepetir(); op.onVoltar(); },
      iniciarHunt: (id, onda) => acoes.push(['repetir', id, onda]),
      focarRetornoResultadoHunt: (_modal, id, onda) => acoes.push(['foco', id, onda]),
    });
    assert.deepEqual(acoes, [['repetir', 'hunt', esperado], ['foco', 'hunt', esperado]]);
  }
});
