import test from 'node:test';
import assert from 'node:assert/strict';
import { explicarElencoPreviaEndless } from './regiao1-campanha-mini.js';

test('Somente a prévia Endless informa que retratos e vantagens são exemplos', () => {
  let aviso = null;
  const heading = { textContent: 'Inimigos por onda', after(p) { aviso = p; } };
  const previa = {
    ownerDocument: { createElement(tag) {
      assert.equal(tag, 'p');
      return { setAttribute(nome, valor) { this[nome] = valor; } };
    } },
    querySelector(seletor) {
      assert.equal(seletor, 'h5');
      return heading;
    },
  };
  const painel = { querySelector(seletor) {
    assert.equal(seletor, '.cm-previa-fase');
    return previa;
  } };
  explicarElencoPreviaEndless(painel, { escondida: false });
  assert.equal(heading.textContent, 'Inimigos por onda');
  assert.equal(aviso, null);
  explicarElencoPreviaEndless(painel, { escondida: true });
  assert.equal(heading.textContent, 'Exemplos de inimigos');
  assert.equal(aviso['data-cm-endless-exemplo'], '');
  assert.equal(aviso.textContent, 'O elenco é sorteado ao entrar. Retratos e vantagens são exemplos.');
});
