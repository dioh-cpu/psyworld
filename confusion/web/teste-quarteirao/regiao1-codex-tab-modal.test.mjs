import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

const fonte = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');

test('Códex mantém os limites de Tab apenas quando está na frente', () => {
  const listener = fonte.match(/modalCodex\?\.addEventListener\('keydown', (evento => \{[\s\S]*?\n  \})\);/)?.[1];
  assert.ok(listener);
  const efeitos = [];
  const no = nome => ({ tabIndex: 0, matches: () => false, closest: () => null,
    getClientRects: () => [1], focus: () => efeitos.push(nome) });
  const inicio = no('início'), meio = no('meio'), fim = no('fim'), oculto = no('oculto');
  oculto.closest = seletor => seletor === 'details:not([open])' ? {
    querySelector: () => ({ contains: () => false }),
  } : null;
  const modalCodex = { style: { zIndex: '48' }, classList: { contains: () => true },
    querySelectorAll: () => [inicio, meio, fim, oculto] };
  let dialogo = null, modais = [modalCodex];
  const document = { activeElement: inicio, querySelector: () => dialogo, querySelectorAll: () => modais };
  const handler = runInNewContext(listener, { modalCodex, document, getComputedStyle: () => ({ visibility: 'visible' }) });
  const disparar = (ativo, shiftKey = false) => {
    document.activeElement = ativo;
    handler({ key: 'Tab', shiftKey, preventDefault: () => efeitos.push('contido') });
  };
  disparar(inicio, true);
  disparar(fim);
  disparar(meio);
  assert.deepEqual(efeitos, ['contido', 'fim', 'contido', 'início']);
  modais = [modalCodex, { style: { zIndex: '50' } }];
  disparar(fim);
  modais = [modalCodex];
  dialogo = {};
  disparar(fim);
  assert.equal(efeitos.length, 4, 'quem está por cima controla o próprio foco');
});
