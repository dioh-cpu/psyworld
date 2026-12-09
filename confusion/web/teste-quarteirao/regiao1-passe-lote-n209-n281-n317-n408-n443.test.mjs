import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarEstadoInicial, sanitizarIdleProgressao } from './regiao1-estado.js';
import {
  PASSE_CFG, passeDe, resgatarPasse, comprarPassePremium, comprarNivelPasse,
  premioNivelPremium,
} from './regiao1-passe-regras.js';
import { garantirEstadoIdle } from './regiao1-idle.js';
import { equiparMolduraPerfil } from './regiao1-perfil-regras.js';

// Lote Passe e Perfil (N209, N281, N317, N408, N443): o Premium pagando
// Tickets de Halloween fora da edição do evento, a moldura equipada fora do
// cartão do Domador, o sanitizador sem validar fragmentosSonho, o ovo T5
// marcado antes do push (N408, já corrigido na base — regressão) e o
// comprarNivelPasse sem guarda de save.recompensas. Cada teste falha no HEAD
// e passa depois do fix, exceto a regressão N408 (passa antes e depois);
// valores válidos passam intactos (só validação de tipo / guarda).

const dia = (ano, mes1, d) => new Date(ano, mes1 - 1, d, 12, 0, 0);
const DEZ = dia(2026, 12, 28); // fim de dezembro: cota liberada ~nv. 100, dentro da janela do Halloween
const JAN = dia(2027, 1, 5);   // fora da janela do Halloween (EDICAO fim 2026-12-31)
const DMS_DEZ = DEZ.getTime();
const DMS_JAN = JAN.getTime();

function saveNv(nivel, agoraMs, { ovos = [], premium = false } = {}) {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, agoraMs);
  s.recompensas.diamantes = premium ? 5000 : 0;
  if (premium) assert.equal(comprarPassePremium(s, agoraMs).ok, true, 'Premium comprado');
  const p = passeDe(s, agoraMs);
  p.xp = nivel * PASSE_CFG.xpPorNivel;
  p.resgatado = 0;
  p.resgatadoPremium = 0;
  s.idle.mochila = s.idle.mochila || {};
  s.idle.mochila.ovos = ovos;
  return s;
}

function ticketsHw(save) {
  return Number(save.idle?.hw?.tickets) || 0;
}

// ---------- N209: Tickets de Halloween só dentro da edição do evento ----------
test('N209: dentro da janela o Premium paga os Tickets de Halloween (controle)', () => {
  assert.equal(premioNivelPremium(2).tipo, 'ticketsEvento', 'nv. 2 Premium é ticketsEvento');
  const s = saveNv(12, DMS_DEZ, { premium: true });
  const r = resgatarPasse(s, DMS_DEZ);
  assert.equal(ticketsHw(s), 4, 'níveis 2 e 12 pagam 2 tickets cada dentro da janela');
  assert.equal(r.pagosPremium.filter((p) => p.tipo === 'ticketsEvento').length, 2, 'os dois prêmios são listados como pagos');
});

test('N209: fora da janela o Premium NÃO paga nem lista os Tickets de Halloween', () => {
  const s = saveNv(12, DMS_JAN, { premium: true });
  const r = resgatarPasse(s, DMS_JAN);
  assert.equal(ticketsHw(s), 0, 'nenhum ticket de Halloween fora da janela (evento encerrado em 2026-12-31)');
  assert.equal(r.pagosPremium.filter((p) => p.tipo === 'ticketsEvento').length, 0, 'o prêmio sazonal não é listado como pago');
  assert.equal(passeDe(s, DMS_JAN).resgatadoPremium, 12, 'o nível é consumido do mesmo jeito (sem substituto)');
});

test('N209: fora da janela os demais prêmios Premium seguem pagos', () => {
  const s = saveNv(12, DMS_JAN, { premium: true });
  const r = resgatarPasse(s, DMS_JAN);
  // nv. 4 e 6 são tickets mensais/quinzenais; nv. 1, 3, 7, 9, 11 são diamantes em dobro.
  assert.ok(r.pagosPremium.some((p) => p.tipo === 'ticketsMensais'), 'tickets mensais seguem pagos');
  assert.ok(r.pagosPremium.some((p) => p.tipo === 'ticketsQuinzenais'), 'tickets quinzenais seguem pagos');
  assert.ok(r.pagosPremium.some((p) => p.tipo === 'diamantes'), 'diamantes seguem pagos');
  assert.equal(r.pagosPremium.length, 10, 'só os 2 prêmios sazonais somem da lista (12 níveis − 2 ticketsEvento)');
});

// ---------- N281: moldura equipada no cartão do Domador ----------
function elementoFalso() {
  return {
    style: { setProperty() {}, removeProperty() {}, getPropertyValue: () => '' }, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute() {}, getAttribute: () => null, removeAttribute() {}, addEventListener() {}, appendChild() {}, append() {},
    replaceChildren() {}, insertAdjacentHTML() {},
    querySelector: () => elementoFalso(), querySelectorAll: () => [], remove() {}, focus() {}, click() {},
    closest: () => null, matches: () => false, scrollIntoView() {},
    getContext: () => null, getBoundingClientRect: () => ({ width: 0, height: 0, left: 0, top: 0 }),
    children: [], childNodes: [],
  };
}
async function controladorDomador(t, save) {
  const anteriores = { document: globalThis.document, window: globalThis.window, Option: globalThis.Option };
  t.after(() => {
    for (const [chave, valor] of Object.entries(anteriores)) {
      if (valor === undefined) delete globalThis[chave]; else globalThis[chave] = valor;
    }
  });
  globalThis.Option = class { constructor(texto) { this.textContent = texto; this.value = texto; } };
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  const porId = new Map();
  const el = (id) => {
    if (!porId.has(id)) porId.set(id, elementoFalso());
    return porId.get(id);
  };
  globalThis.document = {
    getElementById: (id) => el(id),
    createElement: () => elementoFalso(),
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {}, removeEventListener() {},
    documentElement: {
      style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} },
      toggleAttribute() {}, setAttribute() {}, getAttribute: () => null, removeAttribute() {},
    },
    head: { appendChild() {} }, body: { appendChild() {}, classList: { add() {}, remove() {}, toggle() {} } },
    visibilityState: 'visible',
  };
  const { criarControladorIdleUI } = await import('./regiao1-ui-idle.js');
  const ui = criarControladorIdleUI({
    getSave: () => save,
    salvar: () => {},
    mostrarToast: () => {},
    abrirModal: () => {}, fecharModal: () => {},
  });
  return { ui, htmlDe: (id) => String(el(id).innerHTML || '') };
}

test('N281: o cartão do Domador exibe a moldura equipada (padrão farol)', async (t) => {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, DMS_DEZ);
  const { ui, htmlDe } = await controladorDomador(t, s);
  ui.abrirMochila('domador');
  const html = htmlDe('domador-card-perfil');
  assert.match(html, /dom-retrato-moldura/, 'o cartão contém o <img> da moldura');
  assert.match(html, /perfil\/farol\.png/, 'a moldura exibida é a equipada (farol, padrão)');
});

test('N281: o cartão acompanha a moldura equipada quando ela muda', async (t) => {
  const s = criarEstadoInicial();
  garantirEstadoIdle(s, DMS_DEZ);
  // Ignaraz na equipe desbloqueia a moldura ignaraz (conquista).
  s.idle.equipe = [{ especie: 'Ignaraz', nivel: 20, xp: 0, raridade: 5, forma: 'natural', uid: 'o0' }];
  assert.equal(equiparMolduraPerfil(s, 'ignaraz').ok, true, 'moldura ignaraz equipada');
  const { ui, htmlDe } = await controladorDomador(t, s);
  ui.abrirMochila('domador');
  const html = htmlDe('domador-card-perfil');
  assert.match(html, /dom-retrato-moldura/, 'o cartão contém o <img> da moldura');
  assert.match(html, /perfil\/ignaraz\.png/, 'a moldura exibida é a equipada (ignaraz)');
  assert.doesNotMatch(html, /perfil\/farol\.png/, 'a moldura antiga não aparece no cartão');
});

// ---------- N317: sanitizador valida mochila.fragmentosSonho ----------
test('N317: fragmentosSonho string numérica é coagida e não-numérica descartada', () => {
  const out = sanitizarIdleProgressao({ mochila: { fragmentosSonho: { fogo: '10', terra: 5, agua: 'x', luz: 0 } } });
  assert.deepEqual(out.mochila.fragmentosSonho, { fogo: 10, terra: 5 }, 'string numérica vira número; não-numérica e zero somem (ausente ≡ 0)');
});

test('N317: fragmentosSonho não-objeto vira {} e válido passa intacto', () => {
  assert.deepEqual(sanitizarIdleProgressao({ mochila: { fragmentosSonho: 'x' } }).mochila.fragmentosSonho, {});
  assert.deepEqual(sanitizarIdleProgressao({ mochila: { fragmentosSonho: 42 } }).mochila.fragmentosSonho, {});
  assert.deepEqual(
    sanitizarIdleProgressao({ mochila: { ovos: [], fragmentosSonho: { fogo: 3, terra: 7 } } }).mochila.fragmentosSonho,
    { fogo: 3, terra: 7 },
    'válido passa intacto',
  );
  assert.equal('fragmentosSonho' in sanitizarIdleProgressao({ mochila: { ovos: [] } }).mochila, false, 'ausente continua ausente');
  // Mochila ausente continua ausente; os demais campos da mochila seguem intactos.
  assert.equal('mochila' in sanitizarIdleProgressao({}), false, 'mochila ausente continua ausente');
  const comOutros = sanitizarIdleProgressao({ mochila: { ovos: [], fragmentosSonho: { fogo: '4' }, outroCampo: 'mantido' } });
  assert.equal(comOutros.mochila.outroCampo, 'mantido', 'demais campos da mochila intactos');
});

test('N317: resgatar prêmio do Passe soma fragmentosSonho, não concatena', () => {
  assert.equal(premioNivelPremium(5).tipo, 'fragmentosSonho', 'nv. 5 Premium é fragmentosSonho');
  assert.equal(premioNivelPremium(5).elemento, 'terra', 'nv. 5 Premium é do elemento terra');
  const s = saveNv(5, DMS_DEZ, { premium: true });
  s.idle.mochila.fragmentosSonho = { terra: '10' };
  // O load aplica o sanitizador (desserializarEstado, regiao1-estado.js:1464);
  // o teste reproduz esse caminho antes de resgatar, como os lotes anteriores.
  s.idle = sanitizarIdleProgressao(s.idle);
  assert.strictEqual(s.idle.mochila.fragmentosSonho.terra, 10, 'o load normaliza a string antes do resgate');
  resgatarPasse(s, DMS_DEZ);
  assert.strictEqual(s.idle.mochila.fragmentosSonho.terra, 15, "'10' + 5 soma 15, não concatena '105'");
});

// ---------- N408 (regressão): o ovo T5 é empurrado antes de marcar como pago ----------
test('N408 (regressão): com mochila.ovos string o ovo T5 é entregue e a flag só marca depois', () => {
  const s = saveNv(100, DMS_DEZ, { ovos: 'x', premium: true });
  const r = resgatarPasse(s, DMS_DEZ);
  assert.ok(Array.isArray(s.idle.mochila.ovos), 'mochila.ovos virou array');
  const ovosT5 = s.idle.mochila.ovos.filter((o) => o.tipo === 'ovoT5');
  assert.equal(ovosT5.length, 3, '3 ovos T5 entregues: grátis 100, Premium 50 e 100');
  const p = passeDe(s, DMS_DEZ);
  assert.equal(p.t5Pagos['2026-12'], true, 'T5 grátis marcado como pago');
  assert.equal(p.t5PremiumPagos['2026-12:ovoT5Permanente'], true, 'T5 Premium 50 marcado como pago');
  assert.equal(p.t5PremiumPagos['2026-12:ovoT5Temporada'], true, 'T5 Premium 100 marcado como pago');
  const r2 = resgatarPasse(s, DMS_DEZ);
  assert.equal(s.idle.mochila.ovos.filter((o) => o.tipo === 'ovoT5').length, 3, 'retentativa não duplica os ovos');
  assert.equal(r2.pagos.length + r2.pagosPremium.length, 0, 'retentativa não paga nada de novo');
});

// ---------- N443: comprarNivelPasse com save.recompensas ausente ----------
test('N443: comprarNivelPasse sem save.recompensas retorna { ok:false } em vez de lançar', () => {
  const s = saveNv(1, DMS_DEZ, {});
  delete s.recompensas;
  const r = comprarNivelPasse(s, DMS_DEZ);
  assert.equal(r.ok, false, 'sem diamantes, a compra é recusada com motivo');
  assert.match(r.motivo, /150/, 'o motivo cita o preço do nível');
});

test('N443: comprarNivelPasse com recompensas e diamantes suficientes compra o nível (controle)', () => {
  const s = saveNv(1, DMS_DEZ, {});
  s.recompensas.diamantes = 500;
  const r = comprarNivelPasse(s, DMS_DEZ);
  assert.equal(r.ok, true, 'compra ok');
  assert.equal(r.nivel, 2, 'comprou o nível 2');
  assert.equal(s.recompensas.diamantes, 350, 'debitou 150 💎');
});
