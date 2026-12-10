import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const fonte = readFileSync(new URL('./regiao1-arena-editor.js', import.meta.url), 'utf8');
const inicio = fonte.indexOf("arena.campo.addEventListener('click'");
const fim = fonte.indexOf('const setas', inicio);
assert.ok(inicio >= 0 && fim > inicio);
const instalar = new Function('arena', 'unidades', 'selecionada', 'selecionar', fonte.slice(inicio, fim));

test('Arena 4×4 seleciona o cartão com ativação nativa sem mexer na posição', () => {
  let clique;
  const selecionado = { x: 16, y: 28 }, outro = { x: 36, y: 42 };
  const unidades = new Map([['a0', selecionado], ['a1', outro]]);
  const acoes = [];
  instalar({ campo: { addEventListener(tipo, cb) { assert.equal(tipo, 'click'); clique = cb; } } },
    unidades, selecionado, (unidade) => acoes.push(unidade));
  for (const id of [null, 'a0', 'a1']) {
    clique({ target: { closest: () => id ? { dataset: { un: id } } : null } });
  }
  assert.deepEqual(acoes, [outro]);
  assert.deepEqual(outro, { x: 36, y: 42 });
});
