import test from 'node:test';
import assert from 'node:assert/strict';
import { ESPECIES, LINHAS, inicialDaEspecie } from '../species.js';
import { RAMPAS_BRILHANTE, PALETA_DA_FAMILIA, GAMA_DA_FAMILIA, paletaBrilhante, idFiltroBrilhante, svgFiltroBrilhante, tabelaRampa, ehBrilhante, attrsBrilhante } from './regiao1-brilhante.js';

test('toda espécie do catálogo tem paleta brilhante definida pela família', () => {
  for (const especie of Object.keys(ESPECIES)) {
    const familia = inicialDaEspecie(especie) || especie;
    assert.ok(PALETA_DA_FAMILIA[familia], `${especie} (${familia}) sem paleta`);
    assert.ok(RAMPAS_BRILHANTE[paletaBrilhante(especie)], `${especie} aponta para rampa inexistente`);
  }
});

test('as três formas de uma linha brilham com a mesma paleta e o mesmo filtro', () => {
  for (const l of LINHAS) {
    const ids = new Set([l.inicial, l.atual, l.evolucao].map(idFiltroBrilhante));
    assert.equal(ids.size, 1, l.id);
  }
});

test('Brasinha mantém a paleta original do Kit (feita pelo Dot)', () => {
  assert.equal(paletaBrilhante('Brasinha'), 'brasa');
  assert.equal(paletaBrilhante('Ignaraz'), 'brasa');
  assert.deepEqual(tabelaRampa('brasa'), ['0.024 0.349 0.722 0.961 1', '0.012 0.024 0.102 0.431 0.949', '0.024 0.11 0.161 0.18 0.631']);
  assert.equal(GAMA_DA_FAMILIA.Brasinha, undefined);
});

test('rampas: 5 tons hex, do escuro ao claro, e todas usadas', () => {
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).reduce((a, c, i) => a + c * [0.213, 0.715, 0.072][i], 0);
  for (const [id, tons] of Object.entries(RAMPAS_BRILHANTE)) {
    assert.equal(tons.length, 5, id);
    tons.forEach((t) => assert.match(t, /^#[0-9a-f]{6}$/, id));
    for (let i = 1; i < 5; i++) assert.ok(lum(tons[i]) > lum(tons[i - 1]), `${id} fora de ordem no tom ${i}`);
  }
  const usadas = new Set(Object.values(PALETA_DA_FAMILIA));
  for (const id of Object.keys(RAMPAS_BRILHANTE)) assert.ok(usadas.has(id), `${id} sem uso`);
});

test('filtro: sem cor, gama opcional e mapa de 5 tons; espécie fora do catálogo também recebe paleta fixa', () => {
  const svg = svgFiltroBrilhante('Penumbrio');
  assert.match(svg, /^<filter id="cw-brilho-penumbrio"/);
  assert.match(svg, /type="saturate" values="0"/);
  assert.match(svg, /type="gamma"/);
  assert.equal((svg.match(/type="table"/g) || []).length, 3);
  assert.equal(paletaBrilhante('Chefe Inédito'), paletaBrilhante('Chefe Inédito'));
  assert.ok(RAMPAS_BRILHANTE[paletaBrilhante('Chefe Inédito')]);
});

test('só quem tem brilhante: true recebe o visual; sem DOM não quebra', () => {
  assert.equal(ehBrilhante({ especie: 'Gotalume' }), false);
  assert.equal(ehBrilhante({ especie: 'Gotalume', brilhante: true }), true);
  assert.equal(ehBrilhante(null), false);
  assert.equal(attrsBrilhante({ especie: 'Gotalume' }), '');
  assert.match(attrsBrilhante({ especie: 'Gotalume', brilhante: true }), /data-brilhante="\w+" style="--cw-brilho:url\(#cw-brilho-gotalume\)"/);
});
