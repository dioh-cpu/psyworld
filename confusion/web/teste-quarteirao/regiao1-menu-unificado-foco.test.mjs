import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { destinoTabMochila } from './regiao1-mochila-foco.js';

const ler = (nome) => readFileSync(new URL(nome, import.meta.url), 'utf8');

test('Menu Unificado pelo Refúgio movimenta foco e Tab somente no drawer, sem roubar do subpainel', () => {
  const tela = ler('./regiao1-ui-idle.js');
  const inicio = tela.indexOf('  const modalMenu =');
  const fim = tela.indexOf("  $('btn-menu-geral')", inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  const doc = { body: {}, activeElement: null };
  const no = () => ({
    tabIndex: 0, isConnected: true, getClientRects: () => [1],
    matches: () => false,
    focus() { doc.activeElement = this; },
  });
  const anterior = no(), primeiro = no(), fechar = no(), ultimo = no(), subpainel = no();
  const bloqueado = { ...no(), matches: sel => sel === ':disabled' };
  const invisivel = { ...no(), getClientRects: () => [] };
  let aberto = false, teclado, mudou;
  const menu = {
    addEventListener(_, fn) { teclado = fn; },
    classList: { contains: () => aberto },
    contains: el => [primeiro, fechar, ultimo].includes(el),
    querySelector: () => fechar,
    querySelectorAll: () => [primeiro, invisivel, fechar, bloqueado, ultimo],
  };
  const campos = { 'modal-menu': menu, 'chk-hud-clean': {}, 'chk-economia': {} };
  const contexto = {
    $: id => campos[id], ctx: { getSave: () => ({}) },
    garantirEstadoIdle: () => ({ config: {} }),
    getComputedStyle: () => ({ visibility: 'visible' }),
    abrir: () => { aberto = true; },
    fechar: () => { aberto = false; doc.activeElement = doc.body; },
    document: doc, destinoTabMochila,
    MutationObserver: class { constructor(fn) { mudou = fn; } observe() {} },
  };
  const abrirDoMenu = tela.split('\n').find(l => l.includes('const abrirDoMenu ='));
  const api = runInNewContext(`${tela.slice(inicio,fim)}\n${abrirDoMenu}\n({ renderizarMenu, abrirDoMenu })`, contexto);
  function tab(shiftKey) {
    let cancelado = false;
    teclado({ key: 'Tab', shiftKey, preventDefault() { cancelado = true; } });
    return cancelado;
  }
  api.renderizarMenu();
  assert.equal(doc.activeElement, null, 'outros chamadores não pedem gerenciamento de foco');
  assert.equal(tab(false), false);
  aberto = false;
  api.renderizarMenu({ devolverFoco: () => anterior });
  assert.equal(doc.activeElement, fechar);
  primeiro.focus();
  assert.ok(tab(true));
  assert.equal(doc.activeElement, ultimo);
  assert.ok(tab(false));
  assert.equal(doc.activeElement, primeiro);
  contexto.fechar();
  mudou();
  assert.equal(doc.activeElement, anterior);
  api.renderizarMenu({ devolverFoco: () => anterior });
  api.abrirDoMenu(() => subpainel.focus());
  mudou();
  assert.equal(doc.activeElement, subpainel);
  assert.equal(tab(false), false);
  assert.match(ler('./regiao1-expansao.js'), /dest === 'menu'[\s\S]*?abrirMenu\?\.\(\{\s*devolverFoco:/);
});
