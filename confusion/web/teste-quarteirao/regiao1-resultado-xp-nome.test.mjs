import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('./regiao1-menus-celular.js', import.meta.url), 'utf8');

test('no celular, o nível que sobe não espreme o nome do Onírico até uma letra', () => {
  const regra = css.match(/#res-batalha-overlay \.rb-xp-identidade \{([^}]*)\}/);
  assert.ok(regra, 'regra da identidade no resultado');
  assert.match(regra[1], /flex-wrap\s*:\s*wrap/, 'o "Nv. 33 → 34 · +XP" desce de linha em vez de cortar o nome');
});
