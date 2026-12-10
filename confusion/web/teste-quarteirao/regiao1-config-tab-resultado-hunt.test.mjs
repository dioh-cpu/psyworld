import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

test('o trap de Tab de Configurações cede ao resultado da Hunt acima dele', () => {
  const fonte = readFileSync(new URL('./regiao1.js', import.meta.url), 'utf8');
  const inicio = fonte.indexOf('  const modalNoTopo = pilhaModais.at(-1);');
  const fim = fonte.indexOf('  const alvo = e.target instanceof Element', inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  let resultadoVisivel = true, foco, impedido = false;
  const botao = () => ({ tabIndex: 0, getClientRects: () => [{}], focus() { foco = this; } });
  const primeiro = botao(), ultimo = botao();
  const document = {
    get activeElement() { return foco; },
    getElementById(id) {
      if (id === 'modal-config') return { querySelectorAll: () => [primeiro, ultimo] };
      if (id === 'res-batalha-overlay') return { getClientRects: () => resultadoVisivel ? [{}] : [] };
      return null;
    },
    querySelector: () => null,
  };
  const tecla = vm.runInNewContext(`(e) => { ${fonte.slice(inicio, fim)} }`, { document, pilhaModais: ['modal-config'] });
  const tab = { key: 'Tab', preventDefault() { impedido = true; } };
  foco = ultimo;
  tecla(tab);
  assert.equal(impedido, false);
  assert.equal(foco, ultimo);
  resultadoVisivel = false;
  tecla(tab);
  assert.equal(impedido, true);
  assert.equal(foco, primeiro);
  tecla({ ...tab, shiftKey: true });
  assert.equal(foco, ultimo);
});
