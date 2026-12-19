import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { numeroMetrica } from './regiao1-vitoria-mini-ui.js';

test('dano acima de 1 milhão vira "mi" e o resto continua inteiro', () => {
  assert.equal(numeroMetrica(22870064).replace(/\s/g, ' '), '22,9 mi');
  assert.equal(numeroMetrica(469578), '469.578');
  assert.equal(numeroMetrica(42), '42');
});

test('ícone de XP sai dos três prêmios lado a lado em celular deitado', () => {
  const css = readFileSync(new URL('./regiao1-menus-celular.js', import.meta.url), 'utf8');
  assert.match(css, /#res-batalha-overlay \.rb-mini-col \.rb-xp-icon \{ display:none; \}/);
});

test('objetivo de 3 estrelas mostra o nome do elemento com acento', async () => {
  const { FASES_CAMPANHA_POR_ID } = await import('./regiao1-campanha-mini-regras.js');
  const textos = Object.values(FASES_CAMPANHA_POR_ID).map((f) => f.condicaoEstrela3?.texto || '').filter((t) => t.includes('elemento'));
  assert.ok(textos.length > 0);
  assert.ok(textos.every((t) => !/elemento (eletrico|dragao|aco|fogo|agua)\b/.test(t)), textos.find((t) => /elemento [a-z]/.test(t)));
});
