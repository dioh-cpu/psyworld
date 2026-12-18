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
  assert.match(h3[1], /min-width\s*:/);
  assert.match(h3[1], /text-overflow\s*:\s*ellipsis/);
  assert.match(css, /#modal-exp \.exp-card > \.modal-head > :is\(\.btn-voltar-refugio,#exp-fechar\) \{[^}]*flex\s*:\s*none/);
});

test('no celular deitado, o título do menu não some quando aparece "Rever tutorial" (Guilda em 568×320)', () => {
  const h3 = css.match(/#modal-exp \.exp-card > \.modal-head > h3 \{([^}]*)\}/);
  const min = (h3[1].match(/min-width\s*:\s*([\d.]+)(px|em)/) || []);
  const px = min[2] === 'em' ? Number(min[1]) * 15 : Number(min[1] || 0);
  assert.ok(px >= 60, `título com largura mínima (era 0 e sumia); veio ${min[0] || 'nada'}`);
  const rever = css.match(/#modal-exp \.exp-card > \.modal-head > #exp-rever \{([^}]*)\}/);
  assert.ok(rever, 'regra compacta para Rever tutorial');
  assert.match(rever[1], /white-space\s*:\s*nowrap/);
  assert.match(rever[1], /flex\s*:\s*none/);
});
