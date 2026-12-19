import test from 'node:test';
import assert from 'node:assert/strict';
import { fichaOnirico } from './regiao1-criacao-regras.js';

const brasinha = (extra) => ({ uid: 'ini0', especie: 'Brasinha', nivel: 40, inicial: true, origem: 'inicial', formaFase: 1, tier: 4, ...extra });

test('a ficha da Equipe mostra o kit da roupa vestida, igual à batalha', () => {
  const shiny = fichaOnirico(brasinha({ shiny: true, visualInicial: 'shiny' }));
  assert.equal(shiny.elemento, 'eletrico');
  assert.ok(shiny.kitCombate.every((h) => !h.elemento || h.elemento === 'eletrico'), JSON.stringify(shiny.kitCombate.map((h) => h.elemento)));
  const efeitos = shiny.kitCombate.flatMap((h) => (h.efeitos || []).map((e) => e.id));
  assert.ok(!efeitos.includes('queimadura'));
  assert.ok(efeitos.includes('paralisia') || efeitos.includes('confusao'));
  assert.ok(shiny.habilidades.flatMap((h) => h.efeitos.map((e) => e.id)).every((id) => id !== 'queimadura'));
});

test('sem roupa elemental o kit continua o natural', () => {
  const normal = fichaOnirico(brasinha({ visualInicial: 'normal' }));
  assert.equal(normal.elemento, 'fogo');
  assert.ok(normal.kitCombate.flatMap((h) => (h.efeitos || []).map((e) => e.id)).includes('queimadura'));
});
