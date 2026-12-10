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


test('ticket rápido volta ao botão recriado só quando uma compra descartou o foco anterior', () => {
  const fonte = readFileSync(new URL('./regiao1-campanha-mini.js', import.meta.url), 'utf8');
  const trecho = fonte.slice(fonte.indexOf('  function abrirCompraRapida()'), fonte.indexOf('  let repeticao = null;'));
  const fechar = trecho.match(/caixa\.addEventListener\('close', \(\) => \{([\s\S]*?)\n    \}, \{ once: true \}\);/)?.[1];
  assert.ok(fechar);
  const rodar = new Function('caixa', 'compraConfirmada', 'getSave', 'estado', 'visao', 'faseSelId',
    'faseDaCompra', 'document', 'modal', 'body', fechar);
  const estado = {};
  function simular(compra, modalSobre = false, origemNativa = false, compraAindaNaFase = true) {
    let removeu = false, foco = '';
    const doc = { body: {}, querySelector: () => modalSobre ? {} : null };
    doc.activeElement = origemNativa ? {} : doc.body;
    rodar({ remove() { removeu = true; } }, compra, () => estado, estado, 'mapa', '1-1',
      compraAindaNaFase ? '1-1' : '1-2', doc, { classList: { contains: () => true } },
      { querySelector: seletor => ({ focus() { foco = seletor; } }) });
    assert.equal(removeu, true);
    return foco;
  }
  assert.equal(simular(true), '[data-cm-comprar-rapida]:enabled');
  assert.equal(simular(false), '');
  assert.equal(simular(true, true), '');
  assert.equal(simular(true, false, true), '');
  assert.equal(simular(true, false, false, false), '');
});
