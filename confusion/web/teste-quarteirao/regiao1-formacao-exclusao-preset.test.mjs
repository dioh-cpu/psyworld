import assert from 'node:assert/strict';
import test from 'node:test';
import { abrirConfirmacaoExclusaoPreset } from './regiao1-expansao.js';

test('Excluir time descreve o alvo e inicia no Cancelar, não na ação destrutiva', () => {
  const aviso = {};
  let focoAtual;
  const botao = (id) => ({
    attrs: {},
    setAttribute(nome, valor) { this.attrs[nome] = valor; },
    focus() { assert.equal(painel.hidden, false); focoAtual = id; },
  });
  const confirmar = botao('confirmar');
  const cancelar = botao('cancelar');
  const nos = {
    '[data-form-excluir-texto]': aviso,
    '[data-form-excluir]': confirmar,
    '[data-form-cancelar-exclusao]': cancelar,
  };
  const painel = { hidden: true, dataset: {}, querySelector: (sel) => nos[sel] };
  for (const nome of ['Expedição', 'Torre da Maré']) {
    abrirConfirmacaoExclusaoPreset(painel, nome);
    assert.equal(painel.dataset.nome, nome);
    assert.equal(focoAtual, 'cancelar');
    assert.equal(aviso.textContent, `Excluir “${nome}”?`);
    assert.ok(aviso.id);
    assert.equal(confirmar.attrs['aria-describedby'], aviso.id);
    assert.equal(cancelar.attrs['aria-describedby'], aviso.id);
    painel.hidden = true;
    focoAtual = undefined;
  }
});
