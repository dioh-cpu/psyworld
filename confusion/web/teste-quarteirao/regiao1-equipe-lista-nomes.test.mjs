import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('./regiao1-menus-celular.js', import.meta.url), 'utf8');

test('no celular, a lista de Oníricos da Equipe não quebra o nome no meio ("Cindrap/o")', () => {
  const lista = css.match(/\.eq-sheet\.cel-dividido \.eq-sheet-roster-list \{([^}]*)\}/);
  assert.ok(lista, 'regra da lista no celular');
  const min = Number((lista[1].match(/minmax\((\d+)px/) || [])[1]);
  assert.ok(min >= 190, `cartão com pelo menos 190px (era 150px, 51px para o nome); veio ${min}`);
  const nome = css.match(/\.eq-sheet\.cel-dividido \.eq-roster-info > b \{([^}]*)\}/);
  assert.ok(nome, 'regra do nome');
  assert.match(nome[1], /overflow-wrap\s*:\s*normal/);
  assert.match(nome[1], /white-space\s*:\s*nowrap/);
  assert.match(nome[1], /text-overflow\s*:\s*ellipsis/);
});
