import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PRECO_TICKET_RAPIDA_MINI } from './regiao1-campanha-mini-regras.js';

test('cotação de tickets rápidos não exibe custo para quantidades inválidas', () => {
  const fonte = readFileSync(new URL('./regiao1-campanha-mini.js', import.meta.url), 'utf8');
  const trecho = fonte.slice(fonte.indexOf('  function abrirCompraRapida()'), fonte.indexOf('  let repeticao = null;'));
  const fn = trecho.match(/const atualizar = \(\) => \{([\s\S]*?)\n    \};/)?.[1];
  assert.ok(fn);
  const atualizar = new Function('input', 'aviso', 'estado', 'saldoTicketsRapidaMini', 'PRECO_TICKET_RAPIDA_MINI', fn);
  const cotar = quantidade => {
    const aviso = {};
    atualizar({ valueAsNumber: quantidade }, aviso, {}, () => 2, PRECO_TICKET_RAPIDA_MINI);
    return aviso.textContent;
  };
  assert.equal(cotar(10), `Saldo: 2 tickets · Total: ${10 * PRECO_TICKET_RAPIDA_MINI} diamantes`);
  for (const qtd of [1.5, 0, -3, NaN, Number.MAX_SAFE_INTEGER]) {
    assert.match(cotar(qtd), /Total: — diamantes · Digite uma quantidade inteira válida\./);
  }
});
