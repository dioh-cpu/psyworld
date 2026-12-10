import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const ler = nome => readFileSync(new URL(nome, import.meta.url), 'utf8');

test('a ordem de navegação da visita começa em Voltar e segue aos postos, sem trocar as camadas do cenário', () => {
  const js = ler('./regiao1-fazenda-visita.js');
  assert.match(js, /volta\.autofocus = true/);
  assert.match(js, /dialog\.append\(cab,cena,detalhes\)/);
  assert.match(ler('./regiao1-mochila-arte.css'), /\.cw-fv-cab\{[^}]*z-index:1/);
  assert.match(js, /origem\.focus\(\{preventScroll:true\}\)/);
});
