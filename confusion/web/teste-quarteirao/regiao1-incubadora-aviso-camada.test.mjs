import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

const fonte = readFileSync(new URL('./regiao1-ui-idle.js', import.meta.url), 'utf8');

test('aviso de nascimento aparece no diálogo de eclosão nativo e sobrevive ao fechamento', () => {
  const trecho = fonte.match(/const revelacaoOvo = [\s\S]*?(?=\n    aviso.textContent =)/)?.[0];
  assert.ok(trecho);
  const aviso = { parentNode: null };
  let aoFechar, escutas = 0;
  function painel() { return { append(el) { el.parentNode = this; } }; }
  const revelacao = { ...painel(), addEventListener(tipo, fn, opts) {
    assert.equal(tipo, 'close');
    assert.equal(opts.once, true);
    aoFechar = fn;
    escutas++;
  } };
  const fazenda = painel(), body = painel();
  let noTopo = revelacao;
  const document = { body, querySelector(seletor) {
    if (seletor === 'dialog.rv:modal') return noTopo;
    if (seletor === '#cw-fazenda-visita[open]') return fazenda;
    return null;
  } };
  const mostrar = () => runInNewContext(`(() => {${trecho}})()`, { aviso, document });
  mostrar();
  mostrar();
  assert.equal(aviso.parentNode, revelacao);
  assert.equal(escutas, 1);
  aoFechar();
  assert.equal(aviso.parentNode, body);
  noTopo = null;
  mostrar();
  assert.equal(aviso.parentNode, fazenda);
});
