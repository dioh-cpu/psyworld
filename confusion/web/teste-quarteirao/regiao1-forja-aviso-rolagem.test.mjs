import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('aviso de rolagem da grade da Forja não cobre o botão Fundir', () => {
  const js = readFileSync(new URL('./regiao1-fusao-reliquias-ui.js', import.meta.url), 'utf8');
  assert.match(js, /#rel-fusao-dialog \.rf-grid\[data-cw-scroll-hint\]::after\{content:none\}/);
});
