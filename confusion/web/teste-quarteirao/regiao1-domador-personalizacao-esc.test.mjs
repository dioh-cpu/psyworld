import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const fonte = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');
const bloco = fonte.match(/    const fecharPersonalizacao = \(\) => \{[\s\S]*?^    \}\);\n(?=    persEl.querySelectorAll)/m)?.[0];

function personalizar() {
  assert.ok(bloco, 'os dois caminhos compartilham a mesma rotina de fechar');
  const acoes = [];
  let superior = false, click, keydown;
  runInNewContext("let persAberto = true;\n" + bloco, {
    save: {}, st: {}, renderizarCardDomador: () => acoes.push('render'),
    $: (id) => id === 'btn-dom-personalizar' ? { focus: () => acoes.push('foco') } :
      { addEventListener: (tipo, cb) => { assert.equal(tipo, 'click'); click = cb; } },
    document: { querySelector: () => superior },
    persEl: { querySelector: () => ({
      addEventListener: (tipo, cb) => { assert.equal(tipo, 'keydown'); keydown = cb; },
    }) },
  });
  return { acoes, click, modalSuperior: () => { superior = true; },
    tecla: (key, defaultPrevented = false) => keydown({ key, defaultPrevented,
      preventDefault: () => acoes.push('previne'), stopPropagation: () => acoes.push('isola') }),
  };
}

test('Escape na personalização fecha só a seção e devolve foco como o botão Fechar', () => {
  const a = personalizar();
  a.tecla('Enter');
  assert.deepEqual(a.acoes, []);
  a.tecla('Escape');
  assert.deepEqual(a.acoes, ['previne', 'isola', 'render', 'foco']);
  const b = personalizar();
  b.click();
  assert.deepEqual(b.acoes, ['render', 'foco']);
});

test('Escape já tratado ou de diálogo nativo acima não fecha a personalização', () => {
  const a = personalizar();
  a.tecla('Escape', true);
  a.modalSuperior();
  a.tecla('Escape');
  assert.deepEqual(a.acoes, []);
});
