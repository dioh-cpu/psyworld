// Efeitos provisórios do Brasinha Shiny elétrico (pedido do usuário, 17/12/2026):
// queimadura vira paralisia (alvo único) ou confusão (área); a suprema pode atordoar.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import { EFEITOS } from './regiao1-batalha-habilidades.js';
import { criarUnidade } from './regiao1-estrategia-regras.js';
import { configurarSupremaMini, INDICE_SUPREMA_MINI } from './regiao1-mini-suprema.js';

const tela = readFileSync(new URL('./regiao1-batalha-tela.js', import.meta.url), 'utf8');
const ini = tela.indexOf('const TROCA_EFEITO_ROUPA');
const fim = tela.indexOf('// A prévia de equipe usa');
const ctx = {};
runInNewContext(`${tela.slice(ini, fim).replace('export function', 'function')}\nthis.kitComElementoDaRoupa = kitComElementoDaRoupa;`, ctx);
// Objetos do vm têm outro Object.prototype: normaliza antes de comparar.
const kitComElementoDaRoupa = (...a) => JSON.parse(JSON.stringify(ctx.kitComElementoDaRoupa(...a)));

const KIT = [
  { id: 'brasa_imperial', alvo: 'um', elemento: 'fogo', efeitos: [{ id: 'queimadura', turnos: 3, chance: 0.7 }] },
  { id: 'juba_flamejante', alvo: 'todos', elemento: 'fogo', efeitos: [{ id: 'queimadura', turnos: 2, chance: 0.5 }] },
  { id: 'rugido_dourado', alvo: 'aliados', elemento: 'fogo', efeitos: [{ id: 'ataque_alto', turnos: 2, chance: 1 }] },
];

test('paralisia e confusão existem, tiram a vez com 50% e dão choque por turno', () => {
  for (const id of ['paralisia', 'confusao']) {
    assert.equal(EFEITOS[id].debuff, true);
    assert.equal(EFEITOS[id].cc, true);
    assert.equal(EFEITOS[id].dot, true);
    assert.equal(EFEITOS[id].chanceCC, 0.5);
  }
});

test('roupa elétrica troca a queimadura: paralisia no alvo único e confusão na área, mantendo turnos e chance', () => {
  const k = kitComElementoDaRoupa(KIT, 'eletrico');
  assert.deepEqual(k[0].efeitos, [{ id: 'paralisia', turnos: 3, chance: 0.7 }]);
  assert.deepEqual(k[1].efeitos, [{ id: 'confusao', turnos: 2, chance: 0.5 }]);
  assert.deepEqual(k[2].efeitos, KIT[2].efeitos);
  assert.ok(k.every((h) => h.elemento === 'eletrico'));
});

test('outras roupas continuam com a queimadura do kit', () => {
  const k = kitComElementoDaRoupa(KIT, 'terra');
  assert.equal(k[0].efeitos[0].id, 'queimadura');
  assert.equal(k[1].efeitos[0].id, 'queimadura');
  assert.equal(k[0].elemento, 'terra');
});

test('suprema do Brasinha elétrico tem 50% de chance de atordoar; a de fogo não', () => {
  const eletrico = criarUnidade({ id: 'a0', especie: 'Brasinha', nivel: 32, lado: 'a', elemento: 'eletrico', formaFase: 1 });
  configurarSupremaMini(eletrico);
  assert.deepEqual(eletrico.kit[INDICE_SUPREMA_MINI].efeitos, [{ id: 'atordoamento', turnos: 1, chance: 0.5 }]);
  const fogo = criarUnidade({ id: 'a1', especie: 'Brasinha', nivel: 32, lado: 'a', formaFase: 1 });
  configurarSupremaMini(fogo);
  assert.deepEqual(fogo.kit[INDICE_SUPREMA_MINI].efeitos || [], []);
});

test('roupa de fogo troca o congelamento por queimadura, mantendo turnos e chance', () => {
  const kit = [{ id: 'fenda_estelar', alvo: 'todos', elemento: 'agua', efeitos: [{ id: 'congelamento', turnos: 1, chance: 0.45 }] },
    { id: 'arco_ciano', alvo: 'um', elemento: 'agua', efeitos: [{ id: 'ataque_baixo', turnos: 2, chance: 0.6 }] }];
  const k = kitComElementoDaRoupa(kit, 'fogo');
  assert.deepEqual(k[0].efeitos, [{ id: 'queimadura', turnos: 1, chance: 0.45 }]);
  assert.deepEqual(k[1].efeitos, kit[1].efeitos);
  assert.ok(k.every((h) => h.elemento === 'fogo'));
});

test('roupa de trevas troca a queimadura por sangramento só no golpe de alvo único', () => {
  const k = kitComElementoDaRoupa(KIT, 'trevas');
  assert.deepEqual(k[0].efeitos, [{ id: 'sangramento', turnos: 3, chance: 0.7 }]);
  assert.deepEqual(k[1].efeitos, KIT[1].efeitos);
  assert.deepEqual(k[2].efeitos, KIT[2].efeitos);
});

test('roupa sem troca (terra) só muda o elemento', () => {
  const k = kitComElementoDaRoupa(KIT, 'terra');
  assert.deepEqual(k.map((h) => h.efeitos), KIT.map((h) => h.efeitos));
  assert.ok(k.every((h) => h.elemento === 'terra'));
});
