import test from 'node:test';
import assert from 'node:assert/strict';
import { ESPECIES } from '../species.js';
import { CATALOGO_DINOSSAUROS } from './regiao1-dinossauros-dados.js';
import { bonusCodex } from './regiao1-idle.js';
import { aplicarFiltroFormaCodex, avancoPaginaCodex, entradasCodex, filtrarEntradasCodex } from './regiao1-codex-ui.js';

const dezembro = new Date(2026, 11, 2);
test('catálogo lista todo registro público e o elenco realmente liberado, sem protótipos', () => {
  const entradas = entradasCodex({}, dezembro);
  const nomes = new Set(entradas.map((e) => e.nome));
  assert.equal(nomes.size, entradas.length);
  assert.ok(Object.keys(ESPECIES).every((nome) => nomes.has(nome)));
  for (const nome of ['Tiranox', 'Tricerax', 'Veloxar', 'Pteronox', 'Espírito da Floresta', 'Golem de Ametista']) assert.ok(nomes.has(nome), nome);
  assert.ok(!nomes.has('Guardião do Sino')); // apelido do encontro; não há registro de espécie
  const elenco = new Set(['Tiranox', 'Tricerax', 'Veloxar', 'Pteronox']);
  const projetos = CATALOGO_DINOSSAUROS.filter((d) => !elenco.has(d.nome) && !Object.hasOwn(ESPECIES, d.nome));
  assert.ok(projetos.length > 0);
  assert.ok(projetos.every((d) => !nomes.has(d.nome)));
  assert.ok(entradas.every((e) => e.estado === 'desconhecido'));
  assert.ok(entradas.find((e) => e.nome === 'Cristalino').arte.endsWith('/sprite-front.png'));
});
test('pegar a coleção para exibir preserva save e pontos; distingue descoberta, posse atual e captura antiga', () => {
  const idle = {
    equipe: [{ especie: 'Gotalume' }, { especie: 'Nome só no save', arte: 'assets/test.png' }],
    codex: { especies: { Cristalino: { visto:true, abates:2 }, Abyssar: { visto:true, capturas:1 } }, areasVisitadas:{c0:true}, bosses:{} },
  };
  const antes = structuredClone(idle);
  const bonusAntes = bonusCodex(idle);
  const entradas = entradasCodex(idle, dezembro);
  const ponto = (nome) => entradas.find((e) => e.nome === nome);
  assert.equal(ponto('Gotalume').estado, 'obtido');
  assert.equal(ponto('Abyssar').estado, 'obtido');
  assert.equal(ponto('Cristalino').estado, 'visto');
  assert.equal(ponto('Cristalino').abates, 2);
  assert.equal(ponto('Vaelith').estado, 'desconhecido');
  assert.equal(ponto('Nome só no save'), undefined);
  // Gotalume e o nome só no save estão na equipe: contam como obtidos (25 cada) além dos 40 do registro.
  assert.equal(bonusAntes.pontos, 90);
  assert.deepEqual(bonusCodex(idle), bonusAntes);
  assert.deepEqual(idle, antes);
});
test('boss já derrotado é visto sem ganhar um segundo registro', () => {
  const idle = { codex: { bosses: { BOSS_E: true } } };
  const antes = structuredClone(idle);
  const boss = entradasCodex(idle, dezembro).find((e) => e.nome === 'Espírito da Floresta');
  assert.equal(boss.estado, 'visto');
  assert.equal(bonusCodex(idle).pontos, 40);
  assert.deepEqual(idle, antes);
});
test('nome sem acentos, status e elemento filtram juntos; arte inválida não é reutilizada', () => {
  const todas = entradasCodex({ equipe:[{ especie:'Coroa Solar', arte:'assets/../private.png' }], codex:{especies:{}} }, dezembro);
  const sel = filtrarEntradasCodex(todas, { busca:'  COROA SOLAR ', estado:'obtido', elemento:'luz' });
  assert.equal(sel.length, 1);
  assert.equal(sel[0].arte, 'assets/monsters/coroa-solar/sprite-front.png');
  assert.ok(filtrarEntradasCodex(todas, { busca:'titA de cinza', estado:'desconhecido', elemento:'fogo' }).length);
  assert.equal(filtrarEntradasCodex(todas, { busca:'titA de cinza', estado:'visto' }).length, 0);
});

test('paginação do Códex não pula conteúdo em grades baixas', () => {
  for (const altura of [1, 8, 18, 61, 101, 188, 453]) {
    assert.ok(avancoPaginaCodex(altura) > 0);
    assert.ok(avancoPaginaCodex(altura) <= altura);
  }
  assert.equal(avancoPaginaCodex(61), 51);
  assert.equal(avancoPaginaCodex(453), 443);
});

test('Códex: arte do exemplar shiny sem arte própria recebe o filtro brilhante; inicial shiny usa a arte shiny', () => {
  const idle = { equipe: [
    { especie: 'Nebulimperatriz', tier: 6, shiny: true, arte: 'assets/nebulimperatriz-f5-banner-transparente.webp' },
    { especie: 'Brasinha', tier: 1, shiny: true },
    { especie: 'Gotalume', tier: 1 },
  ], codex: { especies: {} } };
  const entradas = entradasCodex(idle, dezembro);
  const neb = entradas.find((e) => e.nome === 'Nebulimperatriz');
  assert.equal(neb.arteBrilhante, true);
  const bra = entradas.find((e) => e.nome === 'Brasinha');
  assert.match(bra.arte, /brasinha-shiny\.webp$/);
  assert.equal(bra.arteBrilhante, false);
  assert.equal(entradas.find((e) => e.nome === 'Gotalume').arteBrilhante, false);
});

test('Códex: trocar a forma exibida atualiza o filtro brilhante da arte', () => {
  const props = new Map();
  const img = { dataset: {}, style: { setProperty: (k, v) => props.set(k, v), removeProperty: (k) => props.delete(k) } };
  const entrada = { nome: 'Nebulimperatriz', possesPorForma: [[{ shiny: true }], [{ shiny: false }], []] };
  aplicarFiltroFormaCodex(img, entrada, 0);
  assert.ok(img.dataset.brilhante);
  assert.match(props.get('--cw-brilho'), /url\(#cw-brilho-/);
  aplicarFiltroFormaCodex(img, entrada, 1);
  assert.equal(img.dataset.brilhante, undefined);
  assert.equal(props.has('--cw-brilho'), false);
  aplicarFiltroFormaCodex(img, entrada, 2);
  assert.equal(img.dataset.brilhante, undefined);
});

test('Códex: o elemento do card segue a roupa do exemplar mostrado', () => {
  const idle = { equipe: [
    { especie: 'Brasinha', tier: 1, shiny: true, inicial: true, formaFase: 1 },
    { especie: 'Gotalume', tier: 1 },
  ], codex: { especies: {} } };
  const entradas = entradasCodex(idle, dezembro);
  const bra = entradas.find((e) => e.nome === 'Brasinha');
  assert.match(bra.arte, /brasinha-shiny\.webp$/);
  assert.equal(bra.elemento, 'eletrico');
  assert.equal(entradas.find((e) => e.nome === 'Gotalume').elemento, 'agua');
  assert.equal(entradas.find((e) => e.nome === 'Ignavor').elemento, 'fogo');
});
