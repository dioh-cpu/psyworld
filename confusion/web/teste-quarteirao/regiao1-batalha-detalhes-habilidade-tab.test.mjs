import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const fonte = readFileSync(new URL('./regiao1-batalha-tela.js', import.meta.url), 'utf8');
const inicio = fonte.indexOf("    const fecharFicha = dlg.querySelector('[data-tb-ficha-fechar]');");
const fim = fonte.indexOf("    dlg.addEventListener('close'", inicio);
assert.ok(inicio >= 0 && fim > inicio);
const instalar = new Function('dlg', fonte.slice(inicio, fim));

test('Tab e Shift+Tab se mantêm em Fechar na ficha de habilidade da arena', () => {
  let tecla, click;
  const log = [];
  const fechar = {
    addEventListener: (tipo, cb) => { assert.equal(tipo, 'click'); click = cb; },
    focus: ({ preventScroll }) => log.push(['foco', preventScroll]),
  };
  const dlg = {
    querySelector: (seletor) => { assert.equal(seletor, '[data-tb-ficha-fechar]'); return fechar; },
    addEventListener: (tipo, cb) => { assert.equal(tipo, 'keydown'); tecla = cb; },
    close: () => log.push('fecha'),
  };
  instalar(dlg);
  for (const shiftKey of [false, true]) tecla({ key: 'Tab', shiftKey, preventDefault: () => log.push('intercepta') });
  assert.deepEqual(log, ['intercepta', ['foco', true], 'intercepta', ['foco', true]]);
  log.length = 0;
  tecla({ key: 'Escape' });
  tecla({ key: 'Tab', defaultPrevented: true });
  assert.deepEqual(log, []);
  click({ stopPropagation: () => log.push('isola') });
  assert.deepEqual(log, ['isola', 'fecha']);
});
