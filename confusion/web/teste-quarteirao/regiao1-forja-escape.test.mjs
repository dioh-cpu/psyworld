import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('Escape fica na Forja de Fusão e mantém o fechamento nativo do diálogo', () => {
  const fonte = readFileSync(new URL('./regiao1-fusao-reliquias-ui.js', import.meta.url), 'utf8');
  const trecho = fonte.slice(fonte.indexOf('export function abrirFusaoReliquias'), fonte.indexOf('    #rel-fusao-dialog{width:'));
  assert.match(trecho, /dlg\.addEventListener\('keydown', \(evento\) => \{\s*if \(evento\.key === 'Escape'\) evento\.stopPropagation\(\);\s*\}\)/);
  assert.doesNotMatch(trecho, /preventDefault/);
});
