import test from 'node:test';
import assert from 'node:assert/strict';
import { rotularOndaPreviaEndless } from './regiao1-campanha-mini.js';

test('A prévia Endless usa o número de entrada após cada checkpoint, sem retocar ondas normais', () => {
  const titulo = { textContent: 'Onda 1' };
  const painel = { querySelector(seletor) {
    assert.equal(seletor, '.cm-previa-onda summary b');
    return titulo;
  } };
  rotularOndaPreviaEndless({ querySelector() { throw new Error('Mini normal não renumera'); } }, { escondida: false });
  for (const inicio of [1, 11, 21]) {
    titulo.textContent = 'Onda 1';
    rotularOndaPreviaEndless(painel, { escondida: true, endless: { inicio } });
    assert.equal(titulo.textContent, `Onda ${inicio}`);
  }
});
