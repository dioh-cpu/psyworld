import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { calaboucosDe, CALABOUCOS_POR_ID } from './regiao1-calaboucos-regras.js';
import { enquadramentoRetratoCalabouco, previaInimigosCalabouco, renderizarPainelCalaboucos } from './regiao1-calaboucos-ui.js';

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
  cal.moedas = 1000;
  const bloqueado = renderizarPainelCalaboucos(save, estado);
  assert.match(bloqueado, /desbloqueie este andar/i);
  assert.doesNotMatch(bloqueado, /Salamandra-forja/);
  cal.maiorNivel['forja-rubra'] = 2;
  const aberto = renderizarPainelCalaboucos(save, estado);
  assert.match(aberto, /Salamandra-forja/);
  assert.match(aberto, /1 garantida · 30% de chance de uma segunda/);
  assert.match(aberto, /Limite de melhoria: \+10/);
  assert.match(aberto, /1\.000 moedas de calabouço/);
  assert.equal(cal.moedas, 1000);
  assert.equal(save.idle.reliquias.bolsa.length, 0);
});

test('Retratos de Calabouços centralizam silhueta translada, preservam forma e dão margem', () => {
  const casos = [
    [{ x0: .66, x1: .91, y0: .23, y1: .70 }, 1300, 500],
    [{ x0: .16, x1: .60, y0: .04, y1: .92 }, 500, 1200],
    [{ x0: .56, x1: .58, y0: .23, y1: .25 }, 1000, 1000],
    [{ x0: 0, x1: 1, y0: 0, y1: 1 }, 1000, 1000],
  ];
  for (const [b, largura, altura] of casos) {
    const r = enquadramentoRetratoCalabouco(b, largura, altura);
    const ex = [r.x + r.w * b.x0, r.x + r.w * b.x1];
    const ey = [r.y + r.h * b.y0, r.y + r.h * b.y1];
    assert.ok(ex[0] >= .099 && ey[0] >= .099 && ex[1] <= .901 && ey[1] <= .901);
    assert.ok(Math.abs(ex[0] + ex[1] - 1) < 1e-9);
    assert.ok(Math.abs(ey[0] + ey[1] - 1) < 1e-9);
    assert.ok(Math.abs(r.w / r.h - largura / altura) < 1e-9);
    assert.ok(Math.max(r.w, r.h) <= 3.000001);
  }
  assert.equal(enquadramentoRetratoCalabouco(null, 500, 700), null);
});

test('Calabouços de Luz e Trevas ganham aviso do capítulo, sem ações nem prévia enquanto bloqueados', () => {
  const save = criarEstadoInicial(), estado = { nivel: 1 };
  const cal = calaboucosDe(save);
  cal.moedas = 1000;
  for (const [id, elemento] of [['templo-alvorecer','luz'], ['cripta-velada','fantasma']]) {
    const html = renderizarPainelCalaboucos(save, { ...estado, calId: id, elementoFiltro: elemento });
    assert.match(html, /Conclua o capítulo 8 da Campanha Mini/);
    assert.doesNotMatch(html, /data-cal-retrato\s+onerror/);
    assert.match(html, /data-cal-lutar="[^"]+" disabled/);
    assert.match(html, /data-cal-rapida="[^"]+" disabled/);
    assert.match(html, /data-cal-invocar="[^"]+" disabled/);
  }
  save.idle.campanhaMini = { capitulosConcluidos: { 8: true } };
  const aberto = renderizarPainelCalaboucos(save, { ...estado, calId: 'cripta-velada', elementoFiltro: 'fantasma' });
  assert.match(aberto, /Ceifador velado/);
  assert.doesNotMatch(aberto, /data-cal-invocar="[^"]+" disabled/);
  assert.equal(cal.moedas, 1000);
});
