import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('./regiao1-menus-celular.js', import.meta.url), 'utf8');

test('no celular deitado, o cabeçalho dos menus não quebra linha e o ✕ fica no canto (568×320)', () => {
  const head = css.match(/#modal-exp \.exp-card > \.modal-head \{([^}]*)\}/);
  assert.ok(head, 'regra do cabeçalho do #modal-exp');
  assert.match(head[1], /flex-wrap\s*:\s*nowrap/);
  const h3 = css.match(/#modal-exp \.exp-card > \.modal-head > h3 \{([^}]*)\}/);
  assert.ok(h3, 'regra do título');
  assert.match(h3[1], /min-width\s*:\s*0/);
  assert.match(h3[1], /text-overflow\s*:\s*ellipsis/);
  assert.match(css, /#modal-exp \.exp-card > \.modal-head > :is\(\.btn-voltar-refugio,#exp-fechar\) \{[^}]*flex\s*:\s*none/);
});
