import test from 'node:test';
import assert from 'node:assert/strict';
import { atributosBaseCodex } from './regiao1-codex-base.js';
import { fichaOnirico } from './regiao1-criacao-regras.js';
import { entradasCodex } from './regiao1-codex-ui.js';

test('atributos de referência conferem com motor da Mini no Nv.1/1★, sem nível nem equipamento do save', () => {
  const entrada = Object.freeze({
    nome: 'Gotalume', tierOrigem: 4, nivel: 300, estrelas: 30,
    equip: Object.freeze({ vidaFlat: 100_000, ataquePct: 1, velocidadeFlat: 20 }),
  });
  const f = fichaOnirico({ especie: 'Gotalume', nivel: 1, estrelas: 1, tier: 4 });
  const esperado = { hp: f.hp, ataque: f.ataque, defesa: f.defesa, velocidade: f.velocidade, nivel: 1, tier: 4 };
  assert.deepEqual(atributosBaseCodex(entrada), esperado);
  assert.notDeepEqual(atributosBaseCodex({ nome: 'Gotalume', tierOrigem: 5 }), esperado);
});

test('não deduz a origem da evolução e preserva tier de cópia ou de fonte fixa confirmada', () => {
  const base = atributosBaseCodex({ nome: 'Vaelirion', tier: 5, formaFase: 3 });
  assert.equal(base.tier, null);
  assert.equal(base.nivel, 1);
  assert.equal(atributosBaseCodex({ nome: 'Vaelirion', tierOrigem: true }).tier, null);
  assert.equal(atributosBaseCodex({ nome: 'Vaelirion', tierOrigem: '4' }).tier, 4);
  const halloween = atributosBaseCodex({ nome: 'Abyssar' });
  assert.equal(halloween.tier, 5);
  assert.equal(atributosBaseCodex({ nome: 'Abyssar', tierOrigem: 3 }).tier, 3);
  assert.equal(atributosBaseCodex({ nome: 'Espírito da Floresta' }).tier, 5);
});

test('entradas anunciadas do Passe sem espécie registrada no motor não inventam atributos', () => {
  const catalogo = entradasCodex({}, Date.UTC(2026, 11, 2, 12));
  const dinossauro = catalogo.find(e => e.nome === 'Tiranox');
  assert.ok(dinossauro);
  assert.equal(atributosBaseCodex(dinossauro), null);
  assert.equal(atributosBaseCodex({ nome: 'nao-existe', tierOrigem: 5 }), null);
  assert.equal(atributosBaseCodex({ nome: '__proto__' }), null);
  assert.equal(atributosBaseCodex(null), null);
});
