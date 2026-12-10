import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderizarPainelMissoes, tratarCliqueMissoes } from './regiao1-missoes-ui.js';

const saveMarco = () => ({ idle: { exp: { pulls: 50, tickets: 5 } } });
const id = 'marco_invocacoes_permanentes_50';

test('ao coletar pelo botão focado, o marco mantém contexto, posição e crédito', (t) => {
  const save = saveMarco();
  const antes = renderizarPainelMissoes(save, 0);
  assert.match(antes, /data-mis-marco-chave="invocacoes-permanentes"\s+aria-label="Realize 50 invocações no Banner Permanente: Disponível" tabindex="-1"/);
  const doc = globalThis.document;
  const efeitos = [];
  const corpo = { scrollTop: 100 };
  const simboloNode = globalThis.Node;
  globalThis.Node = { DOCUMENT_POSITION_FOLLOWING: 4 };
  let tab, adiante = false;
  const botao = { focus() { efeitos.push('cabeçalho'); } };
  const trilha = { querySelectorAll: () => [botao] };
  globalThis.document = {
    activeElement: {
      dataset: { misColetar: id },
      closest() {
        return { dataset: { misMarcoChave: 'invocacoes-permanentes' }, getBoundingClientRect: () => ({ top: 50 }) };
      },
    },
    querySelectorAll(sel) {
      assert.equal(sel, '#modal-exp [data-mis-marco-chave]');
      assert.deepEqual(efeitos, ['salvar', 'toast', 'render']);
      return [{
        dataset: { misMarcoChave: 'invocacoes-permanentes' },
        closest: (sel) => sel === '#exp-corpo' ? corpo : trilha,
        addEventListener(tipo, fn) { assert.equal(tipo, 'keydown'); tab = fn; },
        compareDocumentPosition: () => adiante ? 4 : 2,
        getBoundingClientRect: () => ({ top: 90 }),
        focus(op) { efeitos.push('foco'); assert.deepEqual(op, { preventScroll: true }); },
      }];
    },
  };
  t.after(() => {
    if (doc === undefined) delete globalThis.document; else globalThis.document = doc;
    if (simboloNode === undefined) delete globalThis.Node; else globalThis.Node = simboloNode;
  });
  const contexto = {
    save,
    salvar() { efeitos.push('salvar'); },
    mostrarToast(texto) { assert.match(texto, /10.*ticket/i); efeitos.push('toast'); },
    render() { efeitos.push('render'); },
  };
  assert.equal(tratarCliqueMissoes({ misColetar: id }, contexto), true);
  assert.deepEqual(efeitos, ['salvar', 'toast', 'render', 'foco']);
  const evento = { key: 'Tab', preventDefault() { efeitos.push('tab redirecionado'); } };
  adiante = true;
  tab(evento);
  assert.equal(efeitos.at(-1), 'foco');
  adiante = false;
  tab(evento);
  assert.deepEqual(efeitos.slice(-2), ['tab redirecionado', 'cabeçalho']);
  assert.equal(corpo.scrollTop, 140);
  assert.equal(save.idle.exp.tickets, 15);
  assert.match(renderizarPainelMissoes(save, 0), /data-mis-marco-chave="invocacoes-permanentes"\s+aria-label="Realize 100 invocações no Banner Permanente: Em andamento" tabindex="-1"/);
});

test('coleta sem foco no botão não toma o foco de outro controle', (t) => {
  const save = saveMarco();
  const doc = globalThis.document;
  globalThis.document = {
    activeElement: { dataset: {} },
    querySelectorAll() { assert.fail('não deve buscar outro alvo'); },
  };
  t.after(() => { if (doc === undefined) delete globalThis.document; else globalThis.document = doc; });
  const contexto = { save, salvar() {}, mostrarToast() {}, render() {} };
  assert.equal(tratarCliqueMissoes({ misColetar: id }, contexto), true);
  assert.equal(save.idle.exp.tickets, 15);
});
