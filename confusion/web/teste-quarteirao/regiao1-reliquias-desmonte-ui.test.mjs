import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { concederReliquia } from './regiao1-reliquias-regras.js';
import { renderizarPainelReliquias, tratarCliqueReliquias } from './regiao1-reliquias-ui.js';

function fixture() {
  const save = criarEstadoInicial();
  garantirEstadoIdle(save);
  const item = concederReliquia(save, { parte: 'anel', raridade: 'mitica', elemento: 'planta', rng: () => .5 }).reliquia;
  let focos = 0, salvamentos = 0, renders = 0, partida = save;
  const cancelar = { focus: () => { focos++; } };
  const confirmar = { disabled: false };
  const status = { hidden: true };
  const vizinho = { dataset: { relItem: 'vizinho' }, focus: () => { focos++; } };
  const modal = { querySelectorAll: () => [vizinho], querySelector: () => null };
  const cartao = { nextElementSibling: vizinho };
  const listeners = {};
  const dlg = {
    dataset: {}, style: {}, setAttribute: () => {},
    querySelector: s => s.endsWith('cancelar]') ? cancelar : s.endsWith('confirmar]') ? confirmar : status,
    addEventListener: (e, fn) => { listeners[e] = fn; },
    showModal: () => { dlg.open = true; }, close: () => { dlg.open = false; listeners.close(); },
    remove: () => { dlg.removido = true; },
  };
  const doc = { querySelector: () => dlg.open ? dlg : null, createElement: () => dlg, body: { append: () => {} } };
  const origem = { ownerDocument: doc, isConnected: true, closest: s => s === '#modal-exp' ? modal : cartao, focus: () => { focos++; } };
  const opcoes = { save, getSave: () => partida, salvar: () => { salvamentos++; }, render: () => { renders++; }, mostrarToast: () => {}, origem };
  const abrir = () => tratarCliqueReliquias({ relDesm: item.id }, opcoes);
  return { save, item, abrir, dlg, cancelar, confirmar, status, origem, estado: () => ({ focos, salvamentos, renders }),
    trocarPartida: () => { partida = criarEstadoInicial(); } };
}

test('ícone de desmontagem tem nome acessível, com parte, raridade, reforço e elemento', () => {
  const f = fixture();
  const html = renderizarPainelReliquias(f.save, 0, {});
  assert.match(html, /aria-label="Desmontar Anel \+0 · Mítica · Planta"/);
});

test('abrir e cancelar preserva inventário; só confirmar chama a regra de desmontagem', () => {
  const f = fixture();
  const ouro = f.save.recompensas.gold;
  assert.equal(f.abrir(), true);
  assert.match(f.dlg.innerHTML, /Anel \+0 · Mítica · Planta/);
  assert.match(f.dlg.innerHTML, /data-rel-desmonte-cancelar autofocus/);
  assert.equal(f.save.idle.reliquias.bolsa[0].id, f.item.id);
  assert.deepEqual(f.estado(), { focos: 0, salvamentos: 0, renders: 0 });
  f.cancelar.onclick();
  assert.equal(f.save.recompensas.gold, ouro);
  assert.equal(f.save.idle.reliquias.bolsa.length, 1);
  assert.deepEqual(f.estado(), { focos: 1, salvamentos: 0, renders: 0 });

  const g = fixture();
  assert.equal(g.abrir(), true);
  g.confirmar.onclick();
  g.confirmar.onclick();
  assert.equal(g.save.idle.reliquias.bolsa.length, 0);
  assert.ok(g.save.recompensas.gold > ouro);
  assert.deepEqual(g.estado(), { focos: 1, salvamentos: 1, renders: 1 });
});

test('confirmação não altera partida antiga nem peça que ficou protegida no intervalo', () => {
  for (const trocar of [true, false]) {
    const f = fixture();
    assert.equal(f.abrir(), true);
    if (trocar) f.trocarPartida();
    else f.item.trancada = true;
    f.confirmar.onclick();
    assert.equal(f.save.idle.reliquias.bolsa.length, 1);
    assert.equal(f.status.hidden, false);
    assert.match(f.status.textContent, trocar ? /partida mudou/ : /trancada/);
    assert.equal(f.confirmar.disabled, true);
    assert.deepEqual(f.estado(), { focos: 1, salvamentos: 0, renders: 0 });
  }
});
