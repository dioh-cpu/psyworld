import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const fonte = readFileSync(new URL('./regiao1-batalha-tela.js', import.meta.url), 'utf8');
const inicio = fonte.indexOf('    if (extraTopoHtml !== novoExtra)');
const fim = fonte.indexOf('    const textoVelocidade', inicio);
assert.ok(inicio >= 0 && fim > inicio);
const repintar = new Function('document', 'extra', 'extraTopoHtml', 'novoExtra', fonte.slice(inicio, fim));

test('trocar o estado de Avançar auto conserva foco só se a ação estava focada', () => {
  for (const focoNoBotao of [true, false]) {
    const antigo = {};
    const chamadas = [];
    repintar({ activeElement: focoNoBotao ? antigo : {} }, {
      set innerHTML(_html) { chamadas.push('repintar'); },
      querySelector: (sel) => sel === '[data-hw-auto]' ? antigo : {
        focus: ({ preventScroll }) => chamadas.push(['focar', sel, preventScroll]),
      },
    }, 'desligado', 'ligado');
    assert.deepEqual(chamadas, focoNoBotao ? ['repintar', ['focar', '[data-hw-auto]:enabled', true]] : ['repintar']);
  }
});
