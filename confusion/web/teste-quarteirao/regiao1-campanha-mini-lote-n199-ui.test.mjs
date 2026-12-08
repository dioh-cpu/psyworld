import test from 'node:test';
import assert from 'node:assert/strict';
import { premiosVisiveisCampanhaMini } from './regiao1-campanha-mini.js';

// N199/UI: o aviso de bolsa cheia aparece no resultado da vitória.
// Arquivo separado do teste de regras: a UI importa módulos que podem
// registrar o gerador real de relíquias e mascarar o fallback do N425.
test('N199/UI: reliquiasSemVaga vira aviso em extras', () => {
  const out = premiosVisiveisCampanhaMini({ ouro: 100, reliquiasSemVaga: { comum: 2, incomum: 1 } });
  assert.equal(out.ouro, 100);
  assert.equal(out.extras.length, 1);
  assert.match(out.extras[0], /Bolsa de Relíquias cheia/);
  assert.match(out.extras[0], /2× Comum/);
  assert.match(out.extras[0], /1× Incomum/);
});

test('N199/UI: sem reliquiasSemVaga retorna os mesmos prêmios sem aviso', () => {
  const premios = { ouro: 100, reliquias: [{ id: 'rel_1' }] };
  assert.equal(premiosVisiveisCampanhaMini(premios), premios);
  assert.equal(premiosVisiveisCampanhaMini({}).extras, undefined);
  assert.equal(premiosVisiveisCampanhaMini(null), null);
});
