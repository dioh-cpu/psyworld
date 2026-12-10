import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('o ramo de navegação Relíquias/Essências foca a aba ativa depois de recriar os botões', () => {
  const s = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  const inicio = s.indexOf('    if (d.aba !== undefined) {');
  const trecho = s.slice(inicio, s.indexOf("    if (painel === 'descanso'", inicio));
  assert.match(trecho, /render\(true\);\s*if \(painel === 'reliquias' \|\| \(painel === 'missoes' && aba === 2\)\) \{\s*modal\.querySelector\('#exp-abas \[data-aba\]\[aria-selected="true"\]'\)\?\.focus\(\{ preventScroll: true \}\)/);
});
