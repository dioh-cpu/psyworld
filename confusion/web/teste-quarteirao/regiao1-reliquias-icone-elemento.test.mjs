import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { renderizarPainelReliquias } from './regiao1-reliquias-ui.js';

const AQUI = dirname(fileURLToPath(import.meta.url));

test('Essências: todo ícone de elemento aponta para um arquivo que existe (Neutro inclusive)', () => {
  const save = { idle: { equipe: [], campanhaMini: { capitulosConcluidos: {} } }, recompensas: { gold: 0, xp: 0, diamantes: 0 } };
  const html = renderizarPainelReliquias(save, 1, {});
  const srcs = [...html.matchAll(/<img src="([^"]*\/assets\/confusion\/interface\/[^"]+\.png)"/g)].map((m) => m[1]);
  assert.ok(srcs.length > 0, 'a aba Essências deveria mostrar ícones de elemento');
  const faltando = srcs.filter((s) => !existsSync(resolve(AQUI, s)));
  assert.deepEqual(faltando, []);
});
