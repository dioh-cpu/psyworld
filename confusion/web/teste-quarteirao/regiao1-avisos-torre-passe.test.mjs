import test from 'node:test';
import assert from 'node:assert/strict';
import { criarEstadoInicial } from './regiao1-estado.js';
import { garantirEstadoIdle, resumoEventosAtuais } from './regiao1-idle.js';
import { criarControladorIdleUI } from './regiao1-ui-idle.js';
import { iniciarHalloween } from './regiao1-halloween.js';
import { chanceDropDoce } from './regiao1-halloween-regras.js';

function prepararDom(t) {
  const antes = { window: globalThis.window, document: globalThis.document, setInterval: globalThis.setInterval, Option: globalThis.Option };
  t.after(() => {
    for (const [nome, valor] of Object.entries(antes)) {
      if (valor === undefined) delete globalThis[nome]; else globalThis[nome] = valor;
    }
  });
  const ids = new Map();
  const el = (id) => {
    if (!ids.has(id)) ids.set(id, elemento());
    return ids.get(id);
  };
  const elemento = () => ({
    innerHTML: '', style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    setAttribute() {}, getAttribute() { return null; }, removeAttribute() {}, toggleAttribute() {},
    append() {}, appendChild() {}, addEventListener() {}, removeEventListener() {},
    replaceChildren() { this.innerHTML = ''; },
    querySelector(q) { return el(q.startsWith('#') ? q.slice(1) : q); },
    querySelectorAll: () => [], getContext: () => null,
  });
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  globalThis.document = {
    getElementById: el, querySelector: () => null, querySelectorAll: () => [],
    createElement: elemento, documentElement: elemento(), head: elemento(), body: elemento(),
  };
  globalThis.setInterval = () => 0;
  globalThis.Option = class { constructor(texto) { this.textContent = texto; } };
  return el;
}

test('N40: HUD e Passe não anunciam os eventos indisponíveis do protótipo', (t) => {
  const el = prepararDom(t), save = criarEstadoInicial();
  garantirEstadoIdle(save);
  const aberto = Array.from({ length: 24 }, (_, h) => Date.UTC(2026, 11, 9, h))
    .find(ms => resumoEventosAtuais(ms).raid.aberto);
  assert.ok(aberto);
  t.mock.method(Date, 'now', () => aberto);
  const ev = resumoEventosAtuais();
  const ui = criarControladorIdleUI({ getSave: () => save, abrirModal() {} });
  el('barra-buffs').innerHTML = 'anúncio anterior';
  ui.atualizarHudIdle();
  assert.equal(el('barra-buffs').innerHTML, '');
  ui.abrirTemporada();
  const html = el('temp-resumo').innerHTML;
  assert.match(html, /Calendário do Passe/);
  assert.doesNotMatch(html, /Evento Semanal|Raid/);
  assert.ok(!html.includes(ev.semanal.nome) && !html.includes(ev.raid.boss.nome));
});

test('N68: a Torre de Halloween mostra a chance base por vitória e a adicional por inimigo na batalha jogada', (t) => {
  const el = prepararDom(t), save = criarEstadoInicial();
  const idle = garantirEstadoIdle(save);
  idle.campanhaMini = { capitulosConcluidos: { 8: true } };
  const hw = iniciarHalloween({
    getSave: () => save, abrirModal() {}, fecharModal() {}, salvar() {}, mostrarToast() {},
    tela: { aberta: () => false }, batalhaBloqueando: () => false,
  });
  hw.abrir(2);
  const html = el('hw-corpo').innerHTML;
  const pct = modo => chanceDropDoce({ modo }).toLocaleString('pt-BR', { style: 'percent' });
  assert.match(html, /Torre de Halloween/);
  assert.ok(html.includes(`Chance base: ${pct('andar')} por vitória no andar`));
  assert.ok(html.includes(`mais ${pct('abate')} por inimigo derrotado`));
  assert.doesNotMatch(html, /1% por andar/);
});
