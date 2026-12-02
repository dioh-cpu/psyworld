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

// +30% de HP/ATQ/DEF base do shiny (DESIGN_SHINY.md), confirmado pelo usuário em 02/12/2026.
import { ehShiny, bonusInimigoShiny } from './regiao1-mutacao-regras.js';
import { bonusCombateIndividuo } from './regiao1-progressao.js';
import { criarUnidade } from './regiao1-estrategia-regras.js';

test('shiny e brilhante contam como shiny; a prévia visual não dá bônus', () => {
  assert.equal(ehShiny({ shiny: true }), true);
  assert.equal(ehShiny({ brilhante: true }), true);
  assert.equal(ehShiny({ especie: 'Brasinha' }), false);
  assert.equal(ehBrilhante({ especie: 'Brasinha', shiny: true }), true);
});

test('Onírico shiny tem +30% de HP/ATQ/DEF base, sem compor tier nem estrelas', () => {
  const base = { especie: 'Brasinha', nivel: 20, tier: 3, estrelas: 7 };
  for (const marca of [{ shiny: true }, { brilhante: true }]) {
    const n = bonusCombateIndividuo(base), s = bonusCombateIndividuo({ ...base, ...marca });
    for (const k of ['hp', 'atk', 'def']) assert.ok(Math.abs(s[k] - n[k] - 0.3) < 1e-9, `${k} ${JSON.stringify(marca)}`);
    const un = criarUnidade({ id: 'a0', especie: 'Brasinha', nivel: 20, lado: 'a', bonus: n });
    const us = criarUnidade({ id: 'a0', especie: 'Brasinha', nivel: 20, lado: 'a', bonus: s });
    const ub = criarUnidade({ id: 'a0', especie: 'Brasinha', nivel: 20, lado: 'a', bonus: {} });
    // diferença = 30% do atributo base (sem tier/estrelas), com arredondamento
    const crua = criarUnidade({ id: 'a0', especie: 'Brasinha', nivel: 20, lado: 'a', bonus: { _jaTemTier: true, _jaTemEstrelas: true } });
    assert.ok(Math.abs((us.hpMax - un.hpMax) - crua.hpMax * 0.3) <= 1, `hp ${us.hpMax} ${un.hpMax} ${crua.hpMax}`);
    assert.ok(Math.abs((us.atk - un.atk) - crua.atk * 0.3) <= 1);
    assert.ok(ub.hpMax > 0);
  }
});

test('inimigo shiny recebe o mesmo +30% somado ao bônus do encontro', () => {
  assert.deepEqual(bonusInimigoShiny({ bonus: { hp: 0.5 } }), { hp: 0.5 });
  assert.deepEqual(bonusInimigoShiny(undefined), {});
  assert.deepEqual(bonusInimigoShiny({ brilhante: true, bonus: { hp: 0.5 } }), { hp: 0.8, atk: 0.3, def: 0.3 });
  assert.deepEqual(bonusInimigoShiny({ shiny: true }), { hp: 0.3, atk: 0.3, def: 0.3 });
});
