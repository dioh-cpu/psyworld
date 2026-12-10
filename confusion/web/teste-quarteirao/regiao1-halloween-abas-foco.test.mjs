import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { renderizarAbaHalloweenComFoco, rotuloCompraLojaHalloween } from './regiao1-halloween.js';

test('trocar seção de Halloween mantém foco no botão recriado, mas não o captura de outro controle', () => {
  const ownerDocument = { activeElement: null };
  const origem = { ownerDocument };
  let renderizado = false, recebeuFoco = false;
  const modal = { querySelector(seletor) {
    assert.ok(renderizado);
    assert.equal(seletor, '#hw-abas [data-aba="2"]');
    return { focus(opcoes) {
      recebeuFoco = true;
      assert.deepEqual(opcoes, { preventScroll: true });
    } };
  } };
  const render = (zerarScroll) => {
    renderizado = true;
    ownerDocument.activeElement = null;
    assert.equal(zerarScroll, true);
  };
  ownerDocument.activeElement = origem;
  renderizarAbaHalloweenComFoco(modal, origem, 2, render);
  assert.ok(renderizado && recebeuFoco);

  renderizado = recebeuFoco = false;
  ownerDocument.activeElement = { id: 'body' };
  renderizarAbaHalloweenComFoco(modal, origem, 2, render);
  assert.ok(renderizado && !recebeuFoco);
});

test('Escape cancela somente a confirmação de compra ativa na Loja de Halloween', () => {
  const fonte = readFileSync(new URL('./regiao1-halloween.js', import.meta.url), 'utf8');
  const handler = fonte.match(/modal\.addEventListener\('keydown', \(e\) => \{(\s*if \(e\.key !== 'Escape'[\s\S]*?)\n  \}\);/)?.[1];
  assert.ok(handler);
  const tecla = new Function('e', 'confirmar', 'aba', 'modal', handler);
  for (const [key, defaultPrevented, confirmar, aba, aberto, encontrou, esperado] of [
    ['Escape', false, 'ovo', 3, true, true, true],
    ['Escape', false, null, 3, true, true, false],
    ['Escape', false, 'ovo', 1, true, true, false],
    ['Escape', false, 'ovo', 3, false, true, false],
    ['Escape', false, 'ovo', 3, true, false, false],
    ['Escape', true, 'ovo', 3, true, true, false],
    ['Enter', false, 'ovo', 3, true, true, false],
  ]) {
    const efeitos = [];
    const e = {
      key, defaultPrevented, preventDefault() { efeitos.push('prevenir'); },
      stopPropagation() { efeitos.push('parar'); },
    };
    const modal = {
      classList: { contains: classe => classe === 'aberto' && aberto },
      querySelector(seletor) {
        assert.equal(seletor, '[data-cancelar]');
        if (encontrou) return { click() { efeitos.push('cancelar'); } };
      },
    };
    tecla(e, confirmar, aba, modal);
    assert.deepEqual(efeitos, esperado ? ['prevenir', 'parar', 'cancelar'] : []);
  }
});

test('trocar dificuldade da Torre de Halloween anuncia a seleção e restaura apenas o foco de origem', () => {
  const fonte = readFileSync(new URL('./regiao1-halloween.js', import.meta.url), 'utf8');
  assert.match(fonte, /data-dif="\${k \+ 1}" aria-pressed="\${dif === k \+ 1}"/);
  const handler = fonte.match(/if \(d\.dif\) \{([\s\S]*?)\n    \}/)?.[1];
  assert.ok(handler);
  const selecionar = new Function('d', 't', 'document', 'modal', 'render',
    'let dif = 1; (() => {' + handler + '})(); return dif;');
  for (const tinhaFoco of [true, false]) {
    const eventos = [], origem = {};
    const document = { activeElement: tinhaFoco ? origem : {} };
    const modal = { querySelector(seletor) {
      assert.equal(seletor, '[data-dif="2"]:enabled');
      return { focus: opcoes => { assert.deepEqual(opcoes, { preventScroll: true }); eventos.push('foco'); } };
    } };
    assert.equal(selecionar({ dif: '2' }, origem, document, modal, () => eventos.push('render')), 2);
    assert.deepEqual(eventos, tinhaFoco ? ['render', 'foco'] : ['render']);
  }
});

test('atalho Adventurer informa ao Permanente se deve continuar navegação pelo teclado', () => {
  const src = readFileSync(new URL('./regiao1-halloween.js', import.meta.url), 'utf8');
  const trecho = src.match(/if \(d\.hwAdventurer\) \{([\s\S]*?)\n    \}/)?.[1];
  assert.ok(trecho);
  const abrir = new Function('t', 'document', 'fecharModal', 'window', trecho);
  for (const focado of [false, true]) {
    const t = {}, acoes = [];
    abrir(t, { activeElement: focado ? t : null }, id => acoes.push(id), {
      regiaoExp: { abrir: (painel, aba, origem, opcoes) => acoes.push([painel, aba, origem, opcoes]) },
    });
    assert.deepEqual(acoes, ['modal-hw', ['oniricos', 0, 'campanha', { focarBannerPermanente: focado }]]);
  }
  const expansao = readFileSync(new URL('./regiao1-expansao.js', import.meta.url), 'utf8');
  assert.match(expansao, /if \(p === 'oniricos' && focarBannerPermanente\) \{\s*modal\.querySelector\('\.inv-rail \[data-inv-banner-semanal="0"\]:enabled'\)\?\.focus\(\{ preventScroll: true \}\)/);
});

test('Sazonal aberto pela Invocação mantém ciclo de Tab só enquanto estiver à frente', () => {
  const fonte = readFileSync(new URL('./regiao1-halloween.js', import.meta.url), 'utf8');
  assert.match(fonte, /else if \(retornoBanner\) \$\('#hw-fechar'\)\?\.focus/);
  const handler = fonte.match(/modal\.addEventListener\('keydown', \(e\) => \{(\s*if \(e\.key !== 'Tab'[\s\S]*?)\n  \}\);/)?.[1];
  assert.ok(handler);
  const tecla = new Function('e', 'retornoBanner', 'modal', 'document', handler);
  for (const [shiftKey, indice, retorno, sobreposto, esperado] of [
    [false, 2, true, false, ['prevenir', 0]],
    [true, 0, true, false, ['prevenir', 2]],
    [false, 1, true, false, []],
    [false, 2, false, false, []],
    [false, 2, true, true, []],
  ]) {
    const efeitos = [], botoes = [0,1,2].map(i => ({
      tabIndex: 0, getClientRects: () => [{}], closest: () => null, focus: () => efeitos.push(i),
    }));
    const modal = { classList: { contains: () => true }, style: { zIndex: '10' }, querySelectorAll: () => botoes };
    const doc = { activeElement: botoes[indice], querySelector: () => false,
      querySelectorAll: () => sobreposto ? [modal, { style: { zIndex: '11' } }] : [modal] };
    tecla({ key:'Tab', shiftKey, preventDefault: () => efeitos.push('prevenir') }, retorno, modal, doc);
    assert.deepEqual(efeitos, esperado);
  }
});

test('controle da Loja de Halloween anuncia bloqueio em vez de oferecer compra indisponível', () => {
  const item = { nome: 'Ovo do evento', custo: 400, moeda: 'doces', saldo: 500 };
  const nome = dados => rotuloCompraLojaHalloween({ ...item, ...dados });
  assert.equal(nome({ jaTem: true }), 'Já adquirido: Ovo do evento');
  assert.equal(nome({ limiteConta: true, saldo: 0 }), 'Limite da conta atingido: Ovo do evento');
  assert.equal(nome({ limiteDiario: true }), 'Limite diário atingido: Ovo do evento');
  assert.equal(nome({ saldo: 399 }), 'Saldo insuficiente para Ovo do evento: custa 400 doces');
  assert.match(nome({ semEstoque: true }), /^Ovo do evento: /);
  assert.equal(nome({ confirmando: true }), 'Confirmar compra de Ovo do evento por 400 doces');
  assert.equal(nome({ saldo: 400 }), 'Comprar Ovo do evento por 400 doces');
});
