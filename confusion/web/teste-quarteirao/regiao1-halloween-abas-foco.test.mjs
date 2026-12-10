import assert from 'node:assert/strict';
import test from 'node:test';
import { renderizarAbaHalloweenComFoco } from './regiao1-halloween.js';

test('trocar seção de Halloween mantém foco no botão recriado, mas não o captura de outro controle', () => {
  const ownerDocument = { activeElement: null };
  const origem = { ownerDocument };
  let renderizado = false, recebeuFoco = false;
  const modal = { querySelector(seletor) {
    assert.ok(renderizado);
    assert.equal(seletor, '#hw-abas [data-aba="2"]');
    return { focus(opcoes) {
      recebeuFoco = true;
      assert.deepEqual(opcoes, { preventScroll: true });
    } };
  } };
  const render = (zerarScroll) => {
    renderizado = true;
    ownerDocument.activeElement = null;
    assert.equal(zerarScroll, true);
  };
  ownerDocument.activeElement = origem;
  renderizarAbaHalloweenComFoco(modal, origem, 2, render);
  assert.ok(renderizado && recebeuFoco);

  renderizado = recebeuFoco = false;
  ownerDocument.activeElement = { id: 'body' };
  renderizarAbaHalloweenComFoco(modal, origem, 2, render);
  assert.ok(renderizado && !recebeuFoco);
});
