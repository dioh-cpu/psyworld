import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { calaboucosDe, CALABOUCOS_POR_ID } from './regiao1-calaboucos-regras.js';
import { previaInimigosCalabouco, renderizarPainelCalaboucos } from './regiao1-calaboucos-ui.js';

test('Forja Rubra andar 3: a prévia conserva nome, nível, elemento e arte reais do combate', () => {
  const dados = CALABOUCOS_POR_ID['forja-rubra'].niveis[2];
  assert.equal(dados.inimigos[1][0], 'Ignaraz', 'espécie de origem do catálogo');
  const lista = previaInimigosCalabouco(dados.inimigos);
  assert.deepEqual(lista.map(({ nome, nivel, elemento, chefe }) => [nome, nivel, elemento, chefe]), [
    ['Salamandra-forja', 55, 'fogo', true],
    ['Cobrabúfalo', 51, 'neutro', false],
    ['Cerifogo', 51, 'fogo', false],
  ]);
  assert.match(lista[0].retrato, /estrategia\/reinos\/09\/chefe\.png$/);
  assert.ok(lista.every(({ retrato }) => retrato));
});

test('Calabouços: preview só após desbloquear o andar, sem mudar saldo nem sorteios', () => {
  const save = criarEstadoInicial(), estado = { calId: 'forja-rubra', nivel: 3, elementoFiltro: 'todos' };
  const cal = calaboucosDe(save);
  cal.moedas = 120;
  const bloqueado = renderizarPainelCalaboucos(save, estado);
  assert.match(bloqueado, /desbloqueie este andar/i);
  assert.doesNotMatch(bloqueado, /Salamandra-forja/);
  cal.maiorNivel['forja-rubra'] = 2;
  const aberto = renderizarPainelCalaboucos(save, estado);
  assert.match(aberto, /Salamandra-forja/);
  assert.match(aberto, /1 garantida · 30% de chance de uma segunda/);
  assert.match(aberto, /Limite de melhoria: \+10/);
  assert.match(aberto, /120 moedas por peça/);
  assert.equal(cal.moedas, 120);
  assert.equal(save.idle.reliquias.bolsa.length, 0);
});
