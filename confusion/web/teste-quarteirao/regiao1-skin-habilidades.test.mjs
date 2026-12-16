import test from 'node:test';
import assert from 'node:assert/strict';
import { paletaSkinHabilidades, filtroSkinHabilidades, acentoSkinHabilidades, attrsSkinHabilidade } from './regiao1-skin-habilidades.js';

test('skin normal não muda a cor das habilidades', () => {
  for (const especie of ['Sementil', 'Gotalume', 'Brasinha', 'Vermelita']) {
    const u = { especie, elemento: 'planta', formaFase: 1 };
    assert.equal(paletaSkinHabilidades(u), null);
    assert.equal(filtroSkinHabilidades(u), '');
    assert.equal(attrsSkinHabilidade(u), '');
    assert.equal(acentoSkinHabilidades(u), null);
  }
});

test('outono e shiny do Sementil saem do verde', () => {
  const outono = { especie: 'Sementil', elemento: 'planta', formaFase: 1, visualInicial: 'gratis' };
  const shiny = { especie: 'Sementil', elemento: 'planta', formaFase: 1, shiny: true };
  assert.equal(paletaSkinHabilidades(outono), 'fenix');
  assert.equal(paletaSkinHabilidades(shiny), 'galaxia');
  assert.match(filtroSkinHabilidades(shiny), /^hue-rotate\(\d+deg\)/);
  assert.notEqual(filtroSkinHabilidades(outono), filtroSkinHabilidades(shiny));
  assert.match(attrsSkinHabilidade(shiny), /data-hab-skin="galaxia"/);
});

test('shiny de qualquer espécie segue a paleta da arte; neutro usa sépia', () => {
  assert.ok(paletaSkinHabilidades({ especie: 'Vermelita', elemento: 'fogo', shiny: true }));
  assert.match(filtroSkinHabilidades({ especie: 'Vermelita', elemento: 'neutro', brilhante: true }), /^sepia/);
});

test('roupinha sem arte própria na forma evoluída não troca a cor', () => {
  assert.equal(paletaSkinHabilidades({ especie: 'Brotavel', elemento: 'planta', formaFase: 2, visualInicial: 'gratis' }), null);
});
