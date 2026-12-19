import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ler = (f) => readFileSync(new URL(`./${f}`, import.meta.url), 'utf8');

test('Recompensas Offline dizem Ouro, com milhar em pt-BR', () => {
  const js = ler('regiao1-ui-idle.js');
  assert.doesNotMatch(js, /🪙 Gold:/);
  assert.match(js, /🪙 Ouro: <b>\+\$\{Number\(resumo\.gold \|\| 0\)\.toLocaleString\('pt-BR'\)\}<\/b>/);
});

test('bônus do Idle e atributo Sorte dizem Ouro', () => {
  const js = ler('regiao1-idle.js');
  assert.match(js, /'\+3% Ouro e \+4% Fazenda por ponto'/);
  assert.doesNotMatch(js, /· Gold ×|\} Gold`/);
});
