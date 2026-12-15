import test from 'node:test';
import assert from 'node:assert/strict';
import { coordenadasTrilhaMini, proximaFaseAposVitoriaMini, travaBatalhaRapidaMini } from './regiao1-campanha-mini.js';
import { CAPITULOS_CAMPANHA_MINI, FASES_CAMPANHA_POR_ID } from './regiao1-campanha-mini-regras.js';

test('Vale: conserva as 10 coordenadas e a posição da fase escondida', () => {
  assert.deepEqual(coordenadasTrilhaMini(1, 10), {
    pontos: [[10,74],[20,56],[30,72],[40,48],[50,32],[60,56],[69,74],[78,52],[86,66],[92,34]],
    escondida: [50,78],
  });
});

test('todos os capítulos longos têm pinos únicos no mapa inclusive a escondida', () => {
  for (const cap of CAPITULOS_CAMPANHA_MINI.slice(1)) {
    const { pontos, escondida } = coordenadasTrilhaMini(cap.capitulo, cap.fases.length);
    const todos = [...pontos, escondida];
    assert.equal(pontos.length, cap.fases.length);
    assert.equal(new Set(todos.map(String)).size, todos.length);
    assert.ok(todos.every(([x,y]) => x >= 8 && x <= 92 && y >= 12 && y <= 88));
    // Uma vista útil de 340 × 210/254 ainda separa as bordas dos pinos (o maior é 50px).
    for (const [i,p] of todos.entries()) for (const q of todos.slice(i+1)) {
      assert.ok(Math.abs(p[0]-q[0])*3.36 >= 50 || Math.abs(p[1]-q[1])*(pontos.length>15 ? 2.50 : 2.06)>=50);
    }
    assert.equal(cap.faseEscondida.requisitoEstrelas, cap.fases.length * 3);
  }
});

test('pós-vitória segue até a última fase regular real, sem avançar à escondida', () => {
  for (const [de, para] of [['2-10','2-11'],['2-11','2-12'],['2-12','2-13'],['2-13',null],['2-escondida',null],['3-14','3-15'],['4-19','4-20'],['1-10',null]]) {
    assert.equal(proximaFaseAposVitoriaMini(FASES_CAMPANHA_POR_ID[de]), para, de);
  }
});

test('Batalha Rápida da Mini: duplo clique na mesma fase não gasta o segundo ticket', () => {
  const agora = 1_000_000;
  assert.equal(travaBatalhaRapidaMini('rapida-mini:1-1', agora), true);
  assert.equal(travaBatalhaRapidaMini('rapida-mini:1-1', agora + 120), false);
  assert.equal(travaBatalhaRapidaMini('rapida-mini:1-2', agora + 120), true);
  assert.equal(travaBatalhaRapidaMini('rapida-mini:1-1', agora + 800), true);
});
