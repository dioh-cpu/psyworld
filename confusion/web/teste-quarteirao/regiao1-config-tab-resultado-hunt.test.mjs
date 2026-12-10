import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('o trap de Tab de Configurações cede ao resultado da Hunt acima dele', () => {
  const fonte = readFileSync(new URL('./regiao1.js', import.meta.url), 'utf8');
  const inicio = fonte.indexOf("  if (!e.defaultPrevented && e.key === 'Tab' && pilhaModais.at(-1) === 'modal-config') {");
  assert.ok(inicio >= 0);
  const trecho = fonte.slice(inicio, fonte.indexOf('  const alvo = e.target instanceof Element', inicio));
  assert.match(trecho, /if \(document.getElementById\('res-batalha-overlay'\)\?\.getClientRects\(\).length\) return;\s*const mod/);
  assert.match(trecho, /\(e.shiftKey \? controles.at\(-1\) : controles\[0\]\)\.focus\(\)/);
});
