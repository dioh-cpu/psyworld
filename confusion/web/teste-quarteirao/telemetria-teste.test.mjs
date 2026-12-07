import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deveAtivar,
  ehSistemaAntigo,
  temEstadoInvalido,
  rotuloBotao,
  escolherTela,
  elementoVisivel,
  criarEvento,
  criarBuffer,
  criarDedup,
} from './telemetria-teste.js';

test('deveAtivar só liga com ?telemetria=1', () => {
  assert.equal(deveAtivar('?telemetria=1'), true);
  assert.equal(deveAtivar('?mapa=C0&testeLocal=1&telemetria=1'), true);
  assert.equal(deveAtivar('?mapa=C0&testeLocal=1'), false);
  assert.equal(deveAtivar('?telemetria=0'), false);
  assert.equal(deveAtivar(''), false);
  assert.equal(deveAtivar(null), false);
});

test('criarEvento tem o formato do contrato (origem, tipo, ts, tela, detalhe)', () => {
  const ev = criarEvento('clique', { rotulo: 'Lutar' }, 'batalha', 1000, 1500);
  assert.equal(ev.origem, 'cw-telemetria');
  assert.equal(ev.tipo, 'clique');
  assert.equal(ev.t, 500);
  assert.equal(ev.tela, 'batalha');
  assert.equal(ev.detalhe.rotulo, 'Lutar');
  assert.equal(typeof ev.ts, 'string');
  assert.equal(ev.sistemaAntigo, false);
});

test('criarEvento marca sistema antigo (campanha, sanidade, reino, Nebulimperatriz)', () => {
  assert.equal(criarEvento('tela', {}, 'sanidade', 0, 0).sistemaAntigo, true);
  assert.equal(criarEvento('clique', { rotulo: 'Reino 2' }, 'mapa', 0, 0).sistemaAntigo, true);
  assert.equal(criarEvento('batalha', { linha: 'Nebulimperatriz usou Véu' }, 'batalha', 0, 0).sistemaAntigo, true);
  assert.equal(criarEvento('clique', { rotulo: 'Lutar' }, 'batalha', 0, 0).sistemaAntigo, false);
});

test('rotuloBotao usa texto, aria-label ou id', () => {
  assert.equal(rotuloBotao({ innerText: '  Lutar  ', getAttribute: () => null }), 'Lutar');
  assert.equal(rotuloBotao({ innerText: '', textContent: '', id: '', getAttribute: (n) => (n === 'aria-label' ? 'Fechar' : null) }), 'Fechar');
  assert.equal(rotuloBotao({ innerText: '', textContent: '', id: 'btn-lutar', getAttribute: () => null }), '#btn-lutar');
  assert.equal(rotuloBotao(null), '');
});

test('escolherTela pega o primeiro candidato visível', () => {
  assert.equal(escolherTela([{ nome: 'modal:exp', visivel: false }, { nome: 'batalha', visivel: true }, { nome: 'mapa', visivel: true }]), 'batalha');
  assert.equal(escolherTela([{ nome: 'mapa', visivel: true }]), 'mapa');
  assert.equal(escolherTela([]), 'jogo');
});

test('elementoVisivel respeita tamanho e display/visibilidade', () => {
  const el = { getBoundingClientRect: () => ({ width: 100, height: 50 }) };
  assert.equal(elementoVisivel(el, { display: 'block', visibility: 'visible' }), true);
  assert.equal(elementoVisivel(el, { display: 'none' }), false);
  assert.equal(elementoVisivel(el, { visibility: 'hidden' }), false);
  assert.equal(elementoVisivel({ getBoundingClientRect: () => ({ width: 0, height: 0 }) }, {}), false);
  assert.equal(elementoVisivel(null, {}), false);
});

test('temEstadoInvalido detecta NaN e undefined em texto', () => {
  assert.equal(temEstadoInvalido('HP: NaN/150'), true);
  assert.equal(temEstadoInvalido('Ouro: undefined'), true);
  assert.equal(temEstadoInvalido('HP: 120/150 · Ouro: 31000'), false);
  assert.equal(temEstadoInvalido(''), false);
});

test('ehSistemaAntigo cobre campanha, NPC, sanidade, reinos, heróis x vilão', () => {
  for (const palavra of ['campanha', 'NPC', 'sanidade', 'reino', 'heróis', 'vilão', 'Nebulimperatriz']) {
    assert.equal(ehSistemaAntigo(`tela ${palavra}`), true, palavra);
  }
  assert.equal(ehSistemaAntigo('batalha contra o chefe'), false);
});

test('criarBuffer é FIFO com teto de 500', () => {
  const b = criarBuffer(3);
  b.push({ tipo: 'a' });
  b.push({ tipo: 'b' });
  b.push({ tipo: 'c' });
  b.push({ tipo: 'd' });
  assert.deepEqual(b.todos().map((e) => e.tipo), ['b', 'c', 'd']);
  assert.equal(b.tamanho(), 3);
  b.limpar();
  assert.equal(b.tamanho(), 0);
});

test('criarDedup ignora repetição dentro da janela e libera depois', () => {
  const d = criarDedup(60_000);
  assert.equal(d.jaVisto('erro:x', 1000), false);
  assert.equal(d.jaVisto('erro:x', 2000), true);
  assert.equal(d.jaVisto('erro:y', 2000), false);
  assert.equal(d.jaVisto('erro:x', 1000 + 60_001), false);
});
