import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

const ui = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
const handler = ui.match(/const atualizarAposAtributo = (\(id = null\) => \{[\s\S]*?\n      \});/)?.[1];

function reabrir(id, habilitado) {
  const corpo = { scrollTop: 300 };
  const chamadas = [];
  const botao = { focus: ({ preventScroll }) => chamadas.push(['atributo', preventScroll]) };
  const secao = {
    focus: ({ preventScroll }) => chamadas.push(['titulo', preventScroll]),
    scrollIntoView: ({ block }) => chamadas.push(['rolar titulo', block]),
  };
  const domEl = { querySelector: (seletor) => {
    assert.equal(seletor, '[data-add-attr="sor"]:not(:disabled)');
    return habilitado ? botao : null;
  } };
  assert.ok(handler, 'manipulador de foco do Domador');
  runInNewContext(`(${handler})(id)`, {
    id, domEl, abrirMochila: () => { corpo.scrollTop = 0; },
    $: (sel) => sel === 'mochila-corpo' ? corpo : secao,
  });
  assert.equal(corpo.scrollTop, 300, 'restaura a rolagem antes de direcionar o foco');
  return chamadas;
}

test('o último ponto do Domador leva foco visível ao título, preserva rolagem nas ações intermediárias e revela o título ao redistribuir', () => {
  assert.deepEqual(reabrir('sor', true), [['atributo', true]]);
  assert.deepEqual(reabrir('sor', false), [['titulo', false]]);
  assert.deepEqual(reabrir(null, false), [['titulo', true], ['rolar titulo', 'nearest']]);
});
