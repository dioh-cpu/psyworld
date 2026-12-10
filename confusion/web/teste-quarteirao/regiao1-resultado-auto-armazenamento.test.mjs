import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const fonte = readFileSync(new URL('./regiao1-resultado-ui.js', import.meta.url), 'utf8');
const inicio = fonte.indexOf('const CHAVE_AUTO_PROXIMA');
const fim = fonte.indexOf('const COR_RAR', inicio);
assert.ok(inicio >= 0 && fim > inicio);
const novoControle = new Function('localStorage', fonte.slice(inicio, fim) + 'return { lerAutoProxima, guardarAutoProxima };');

test('a preferência de Próxima usa a mesma chave e sobrevive a uma nova sessão com armazenamento', () => {
  const base = new Map();
  const storage = { getItem: (k) => base.get(k), setItem: (k, v) => base.set(k, v) };
  const liga = novoControle(storage);
  assert.equal(liga.lerAutoProxima(), false);
  liga.guardarAutoProxima(true);
  assert.equal(base.get('cw_auto_prox'), '1');
  const desliga = novoControle(storage);
  assert.equal(desliga.lerAutoProxima(), true);
  desliga.guardarAutoProxima(false);
  assert.equal(base.get('cw_auto_prox'), '0');
});

test('armazenamento ausente ou rejeitando operações conserva a escolha só no controle desta sessão', () => {
  const negado = () => { throw new Error('Armazenamento desativado'); };
  for (const storage of [undefined, null, { getItem: negado, setItem: negado }, { getItem: () => '0', setItem: negado }]) {
    const controle = novoControle(storage);
    assert.equal(controle.lerAutoProxima(), false);
    controle.guardarAutoProxima(true);
    assert.equal(controle.lerAutoProxima(), true);
    assert.equal(novoControle(storage).lerAutoProxima(), false);
    controle.guardarAutoProxima(false);
    assert.equal(controle.lerAutoProxima(), false);
  }
});
